// Checks which fish are in the aquarium, and buying tanks and things for it.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const vite = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
  logLevel: 'error',
});
after(() => vite.close());
const { CONFIG } = await vite.ssrLoadModule('/src/config.ts');
const { fillTank, fishInTank, toggleTankFish } = await vite.ssrLoadModule('/src/game/aquarium.ts');
const { newProgress } = await vite.ssrLoadModule('/src/game/progress.ts');
const { progressFrom } = await vite.ssrLoadModule('/src/storage.ts');

const [SMALL, HOME] = CONFIG.tanks;
const caught = (ids, trophies = []) => new Map(ids.map((id) => [id, { count: 1, heaviest: 1, trophies: trophies.includes(id) ? 1 : 0 }]));
const all = () => caught(CONFIG.fish.map(({ id }) => id));

test('an empty tank gets trophies first, then the rarest fish', () => {
  const common = CONFIG.fish.find(({ rarity }) => rarity === 'common').id;
  const progress = newProgress();
  const collection = all();
  collection.get(common).trophies = 1;
  fillTank(progress, collection);
  assert.equal(progress.tankFish.length, SMALL.room);
  assert.equal(progress.tankFish[0], common);
  for (const id of progress.tankFish.slice(1)) assert.equal(CONFIG.fish.find((fish) => fish.id === id).rarity, 'legendary');
});

test('a full tank takes no more fish until one is taken out', () => {
  const progress = newProgress();
  const collection = all();
  const ids = CONFIG.fish.slice(0, SMALL.room + 1).map(({ id }) => id);
  for (const id of ids.slice(0, -1)) assert.equal(toggleTankFish(progress, collection, id), true);
  const extra = ids.at(-1);
  assert.equal(toggleTankFish(progress, collection, extra), false);
  assert.equal(toggleTankFish(progress, collection, ids[0]), true);
  assert.equal(toggleTankFish(progress, collection, extra), true);
  assert.deepEqual(fishInTank(progress, collection), ids.slice(1));
});

test('only caught fish can be in the tank', () => {
  const progress = newProgress();
  assert.equal(toggleTankFish(progress, caught(['carp']), 'perch'), false);
  progress.tankFish = ['perch', 'carp'];
  assert.deepEqual(fishInTank(progress, caught(['carp'])), ['carp']);
});

test('the fish that do not fit in a smaller tank come back in the larger one', () => {
  const collection = all();
  const progress = { ...newProgress(), tank: HOME.id };
  fillTank(progress, collection);
  progress.tank = SMALL.id;
  assert.equal(fishInTank(progress, collection).length, SMALL.room);
  progress.tank = HOME.id;
  assert.equal(fishInTank(progress, collection).length, HOME.room);
});

test('a damaged aquarium keeps what is right', () => {
  const saved = { tanks: ['home', 'gone'], tank: 'hall', tankFish: ['perch', 'gone', 'perch', 5, 'carp'], tankDecor: ['jar'], tankDecorShown: ['wreck', 'jar'] };
  const { tanks, tank, tankFish, tankDecor, tankDecorShown } = progressFrom(saved);
  assert.deepEqual({ tanks, tank, tankFish, tankDecor, tankDecorShown }, { tanks: ['small', 'home'], tank: 'small', tankFish: ['perch', 'carp'], tankDecor: ['jar'], tankDecorShown: ['jar'] });
});
