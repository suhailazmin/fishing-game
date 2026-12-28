// Checks the five shells of each fish, and that a clean fight is possible with every one of them.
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
const { heavyFrom, isCleanFight, nextShell, shellsOf, totalShells } = await vite.ssrLoadModule('/src/game/mastery.ts');
const { addCatch } = await vite.ssrLoadModule('/src/game/collection.ts');
const { startFight, startReeling, updateFight } = await vite.ssrLoadModule('/src/game/fight.ts');
const { Game } = await vite.ssrLoadModule('/src/game/game.ts');
const { newProgress } = await vite.ssrLoadModule('/src/game/progress.ts');

const STEP = 1 / 60;
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const fishNamed = (id) => CONFIG.fish.find((fish) => fish.id === id);

test('each shell is won by its own rule', () => {
  const perch = fishNamed('perch');
  const entry = (changes) => ({ count: 1, heaviest: perch.weightMin, trophies: 0, clean: 0, ...changes });
  assert.deepEqual(shellsOf(perch, undefined), []);
  assert.deepEqual(shellsOf(perch, entry({})), ['found']);
  assert.deepEqual(shellsOf(perch, entry({ count: 9 })), ['found']);
  assert.deepEqual(shellsOf(perch, entry({ count: 10 })), ['found', 'regular']);
  assert.deepEqual(shellsOf(perch, entry({ heaviest: heavyFrom(perch) - 0.01 })), ['found']);
  assert.deepEqual(shellsOf(perch, entry({ heaviest: heavyFrom(perch) })), ['found', 'heavy']);
  assert.deepEqual(shellsOf(perch, entry({ trophies: 1 })), ['found', 'trophy']);
  assert.deepEqual(shellsOf(perch, entry({ clean: 1 })), ['found', 'clean']);
  assert.equal(nextShell(perch, entry({ clean: 1 })), 'regular');
  assert.equal(nextShell(perch, { count: 10, heaviest: perch.weightMax, trophies: 1, clean: 1 }), undefined);
});

test('the last medal needs every shell there is', () => {
  const all = new Map(CONFIG.fish.map(({ id, weightMax }) => [id, { count: 10, heaviest: weightMax, trophies: 1, clean: 1 }]));
  assert.equal(totalShells(all), CONFIG.fish.length * 5);
  assert.equal(CONFIG.records.find(({ measure }) => measure === 'shells').medals[2], totalShells(all));
});

test('only clean fights are counted as clean', () => {
  const collection = new Map();
  const caught = { species: fishNamed('perch'), weight: 1, isTrophy: false };
  for (const isClean of [false, true, false]) addCatch(collection, caught, isClean);
  assert.deepEqual(collection.get('perch'), { count: 3, heaviest: 1, trophies: 0, clean: 1 });
});

/** Plays until a fish is landed, with a fight that is clean or not. */
function landWith(worstDanger, collection) {
  const game = new Game(collection, newProgress(), () => {}, seeded(5), () => '2026-12-28');
  game.press();
  game.update(0.5);
  game.release();
  for (let i = 0; i < 2000 && game.phase.kind !== 'bite'; i++) game.update(STEP);
  game.press();
  assert.equal(game.phase.kind, 'reeling');
  const { fight, fish } = game.phase;
  Object.assign(fight, { line: 0.001, worstDanger });
  game.update(STEP);
  assert.equal(game.phase.kind, 'caught');
  return { entry: game.collection.get(fish.species.id), shellNotices: game.notices.filter(({ text }) => text.includes('shell:')).length };
}

test('landing a fish in the game counts the fight, and tells about new shells once', () => {
  assert.equal(landWith(0.9, new Map()).entry.clean, 0);
  const clean = landWith(0.1, new Map());
  assert.equal(clean.entry.clean, 1);
  assert.equal(clean.shellNotices, 1);
  const nothingNew = new Map(CONFIG.fish.map(({ id, weightMax }) => [id, { count: 10, heaviest: weightMax, trophies: 1, clean: 1 }]));
  assert.equal(landWith(0.1, nothingNew).shellNotices, 0);
});

/** Where to keep the marker during each move, or after its warning. */
const AIM = { dash: [0.24, 0.3], jump: [0.55, 0.72], dive: [0.32, 0.46], hide: [0.56, 0.68], puff: [0.28, 0.36], roll: [0.46, 0.54], rally: [0.4, 0.58] };

/** Someone who reads the warnings, and reacts after a quarter of a second. Returns true for a clean fight. */
function fightsCleanly(species, tackle, seed) {
  const random = seeded(seed);
  const fish = { species, weight: (species.weightMin + species.weightMax) / 2, isTrophy: false };
  const fight = startFight(fish, tackle, 0.6, species.place, false, random);
  const seen = [];
  let reeling = true;
  for (let time = 0; time < 180; time += STEP) {
    seen.push([fight.tension, fight.move?.kind]);
    const [tension, move] = seen[Math.max(0, seen.length - 1 - Math.round(0.25 / STEP))];
    const [low, high] = AIM[move] ?? [0.42, 0.6];
    if (reeling && tension > high) reeling = false;
    else if (!reeling && tension < low && fight.sincePress >= CONFIG.reel.yankGap) {
      reeling = true;
      startReeling(fight);
    }
    const result = updateFight(fight, fish, tackle, reeling, STEP, random);
    if (result !== 'ongoing') return result === 'landed' && isCleanFight(fight);
  }
  return false;
}

test('every fish can be landed in a clean fight, with a reel and line that suit it', () => {
  const [rod] = CONFIG.rods.slice(-1);
  const sets = CONFIG.reels.flatMap((reel) => CONFIG.lines.slice(0, 2).map((line) => ({ rod, reel, line })));
  const tooHard = CONFIG.fish.filter((species) => {
    const isFair = (tackle) => Array.from({ length: 20 }, (_, i) => fightsCleanly(species, tackle, i + 1)).filter(Boolean).length >= 6;
    return !sets.some(isFair);
  });
  assert.deepEqual(tooHard.map(({ id }) => id), []);
});
