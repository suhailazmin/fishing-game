// Checks the bait of each place: which fish like it, and that it stays in its place.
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
const { Game } = await vite.ssrLoadModule('/src/game/game.ts');
const { rollFish } = await vite.ssrLoadModule('/src/game/fish.ts');
const { baitsAt, newProgress } = await vite.ssrLoadModule('/src/game/progress.ts');
const { progressFrom } = await vite.ssrLoadModule('/src/storage.ts');

/** Random numbers that are the same every time. */
function seeded(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const TACKLE = { rod: CONFIG.rods[0], reel: CONFIG.reels[0], line: CONFIG.lines[0] };
const WATER = { luck: 1, size: 1, trophy: 1, wait: 1 };
const local = CONFIG.baits.filter(({ place }) => place);

test('every fish likes exactly one bait, from its own place', () => {
  for (const { id, place } of CONFIG.fish) {
    assert.deepEqual(local.filter(({ likedBy }) => likedBy.includes(id)).map((bait) => bait.place), [place], id);
  }
  const known = new Set(CONFIG.fish.map(({ id }) => id));
  assert.deepEqual(local.flatMap(({ likedBy }) => likedBy).filter((id) => !known.has(id)), []);
});

test('each place sells the 4 baits for everywhere and 4 of its own', () => {
  for (const { id } of CONFIG.places) {
    const baits = baitsAt(id);
    assert.equal(baits.filter(({ place }) => !place).length, 4);
    assert.equal(baits.filter(({ place }) => place === id).length, 4);
    assert.equal(baits.length, 8);
  }
});

test('fish bite more often on the bait they like, but not rarer ones', () => {
  const rolls = 20000;
  const catches = (bait, place) => {
    const random = seeded(7);
    // At a time when all of them bite, so that only the bait makes a difference.
    const world = { isBiting: () => true };
    return Array.from({ length: rolls }, () => rollFish(1, place, TACKLE, bait, WATER, world, new Map(), random).species);
  };
  for (const { id: place } of CONFIG.places) {
    const plain = catches(CONFIG.baits[0], place);
    for (const bait of local.filter((option) => option.place === place)) {
      const caught = catches(bait, place);
      const fans = (list) => list.filter(({ id }) => bait.likedBy.includes(id)).length;
      assert.ok(fans(caught) > fans(plain) * 1.3, `${bait.id}: ${fans(caught)} against ${fans(plain)}`);
      for (const rarity of Object.keys(CONFIG.rarityStars)) {
        const share = (list) => list.filter((fish) => fish.rarity === rarity).length / rolls;
        assert.ok(Math.abs(share(caught) - share(plain)) < 0.02, `${bait.id} changes how many are ${rarity}`);
      }
    }
  }
});

test('bait of a place comes off the hook on a trip, and what is left is kept', () => {
  const progress = { ...newProgress(), coins: 100, places: ['lake', 'reef'] };
  const game = new Game(new Map(), progress, () => {}, () => 0.5, () => '2026-12-28');
  assert.equal(game.chooseBait('squid'), false);
  assert.equal(progress.coins, 100);
  assert.equal(game.chooseBait('frog'), true);
  game.choosePlace('lake');
  assert.equal(progress.bait, 'frog');
  game.choosePlace('reef');
  assert.equal(progress.bait, 'worm');
  assert.equal(progress.baits.frog, CONFIG.baitPack);
  game.chooseBait('big');
  game.choosePlace('lake');
  assert.equal(progress.bait, 'big');
  const { coins } = progress;
  assert.equal(game.chooseBait('frog'), true);
  assert.equal(progress.coins, coins, 'the old pack is used first');
});

test('a save with bait from another place loads with the free one', () => {
  const saved = { places: ['lake', 'reef'], baits: { frog: 3 }, bait: 'frog' };
  assert.equal(progressFrom({ ...saved, place: 'lake' }).bait, 'frog');
  const moved = progressFrom({ ...saved, place: 'reef' });
  assert.equal(moved.bait, 'worm');
  assert.deepEqual(moved.baits, { frog: 3 });
});
