// Checks that players never lose their progress: old saves, save codes and online saves must still load.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
/** Written by the older versions of the game themselves, so they are just like what players have. */
const OLD_SAVES = read('./oldSaves.json');
const IDS = read('./ids.json');

// Written out here on purpose. If the game used other names, every player would start from nothing.
const COLLECTION_KEY = 'fishing-game.collection';
const PROGRESS_KEY = 'fishing-game.progress';
const SOUND_KEY = 'fishing-game.muted';

const stored = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (key) => stored.get(key) ?? null, setItem: (key, value) => void stored.set(key, String(value)) },
});
beforeEach(() => stored.clear());

// Vite reads the game's TypeScript, the same way as when the game is built.
const vite = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
  logLevel: 'error',
});
after(() => vite.close());
const { CONFIG } = await vite.ssrLoadModule('/src/config.ts');
const { newProgress } = await vite.ssrLoadModule('/src/game/progress.ts');
const storage = await vite.ssrLoadModule('/src/storage.ts');
const { fromSaveCode, packGame, sameGameMark, toSaveCode, unpackGame } = await vite.ssrLoadModule('/src/saveCode.ts');

const copy = (value) => JSON.parse(JSON.stringify(value));
const priceOf = (goods, ids) => goods.filter(({ id }) => ids.includes(id)).reduce((sum, { price }) => sum + price, 0);

/** What a save gets for things that did not exist yet when it was made. */
const DEFAULTS = {
  // Coins the player has, and what their rods and places cost.
  earned: ({ coins, rods, places }) => coins + priceOf(CONFIG.rods, rods) + priceOf(CONFIG.places, places),
  reels: () => ['basic'],
  reel: () => 'basic',
  lines: () => ['basic'],
  line: () => 'basic',
  hats: () => ['straw'],
  hat: () => 'straw',
  bobbers: () => ['classic'],
  bobber: () => 'classic',
  decor: () => [],
  decorShown: () => [],
  tanks: () => ['small'],
  tank: () => 'small',
  tankFish: () => [],
  tankDecor: () => [],
  tankDecorShown: () => [],
  bait: () => 'worm',
  baits: () => ({}),
  daily: () => ({ date: '', seen: false, tasks: [] }),
  weekly: () => ({ date: '', seen: false, tasks: [] }),
  clock: () => 0,
  movesSeen: () => [],
  tripBest: () => ({}),
  dailyTrip: () => null,
  dailyBest: () => 0,
  orders: () => ({ date: '', seen: false, list: [] }),
};

/** The game that an old save must turn into: everything in it, and defaults for the rest. */
function expectedFrom({ collection, progress }) {
  const { version: _version, ...kept } = progress;
  const missing = Object.entries(DEFAULTS).filter(([name]) => !(name in kept));
  return {
    collection: new Map(Object.entries(collection.fish).map(([id, entry]) => [id, { trophies: 0, clean: 0, ...entry }])),
    progress: { ...kept, ...Object.fromEntries(missing.map(([name, make]) => [name, make(kept)])) },
  };
}

/** A game with something in every place, so that anything lost is noticed. */
const fullGame = () => ({
  collection: new Map(CONFIG.fish.map(({ id }, i) => [id, { count: i + 2, heaviest: i + 0.25, trophies: i % 3, clean: (i + 1) % 3 }])),
  progress: {
    coins: 1234,
    earned: 56789,
    rods: CONFIG.rods.map(({ id }) => id),
    rod: 'master',
    reels: CONFIG.reels.map(({ id }) => id),
    reel: 'sea',
    lines: CONFIG.lines.map(({ id }) => id),
    line: 'clear',
    hats: CONFIG.hats.map(({ id }) => id),
    hat: 'golden',
    bobbers: CONFIG.bobbers.map(({ id }) => id),
    bobber: 'durian',
    decor: CONFIG.decor.map(({ id }) => id),
    decorShown: ['pelita', 'wau', 'perahu'],
    tanks: CONFIG.tanks.map(({ id }) => id),
    tank: 'grand',
    tankFish: ['jerung-tukul', 'perch', 'bilis'],
    tankDecor: CONFIG.tankDecor.map(({ id }) => id),
    tankDecorShown: ['coral', 'turtle'],
    bait: 'lucky',
    baits: { big: 5, glow: 3, lucky: 1 },
    places: CONFIG.places.map(({ id }) => id),
    place: 'ice',
    goalsDone: CONFIG.goals.map(({ id }) => id),
    daily: { date: '2026-12-31', seen: true, tasks: [{ id: 'any-5', count: 4 }, { id: 'rain-3', count: 1 }] },
    weekly: { date: '2026-12-28', seen: true, tasks: [{ id: 'week-any-40', count: 31 }, { id: 'week-epic-5', count: 2 }] },
    clock: 321.5,
    greatCasts: 45,
    streak: 6,
    bestStreak: 17,
    movesSeen: ['dash', 'hide', 'roll'],
    tripBest: { lake: 4321, ice: 987 },
    dailyTrip: { date: '2026-12-31', used: 4, boosts: ['cup', 'eyes'], points: 1210, row: 2, bestFish: { id: 'pike', points: 640 }, marks: ['lost', 'common', 'rare', 'trophy'], isDone: false },
    dailyBest: 5150,
    orders: { date: '2026-12-31', seen: true, list: [{ villager: 'lim', fish: 'catfish', minWeight: 13, isDone: true }, { villager: 'ros', fish: 'bilis', minWeight: 0, isDone: false }] },
  },
});

for (const [kind, ids] of Object.entries(IDS)) {
  test(`no id of ${kind} was renamed, removed or left out of the list`, () => {
    const now = CONFIG[kind].map(({ id }) => id);
    assert.deepEqual(ids.filter((id) => !now.includes(id)), [], 'These ids are gone from config.ts, so players would lose them');
    assert.deepEqual(now.filter((id) => !ids.includes(id)), [], 'New ids: add them to tests/ids.json');
    assert.equal(new Set(now).size, now.length, 'Two have the same id');
  });
}

for (const old of OLD_SAVES) {
  test(`loads a save from ${old.from} (${old.adds})`, () => {
    stored.set(COLLECTION_KEY, JSON.stringify(old.collection));
    stored.set(PROGRESS_KEY, JSON.stringify(old.progress));
    const expected = expectedFrom(old);
    assert.deepEqual(storage.loadCollection(), expected.collection);
    assert.deepEqual(storage.loadProgress(), expected.progress);
  });

  if (old.code) {
    test(`loads a save code from ${old.from}`, () => assert.deepEqual(fromSaveCode(old.code), expectedFrom(old)));
  }
}

test('the full game used below has a value of its own for every part of the progress', () => {
  const { progress } = fullGame();
  for (const [name, value] of Object.entries(newProgress())) {
    assert.ok(name in progress, `Add "${name}" to fullGame() and DEFAULTS in this test`);
    assert.notDeepEqual(progress[name], value, `"${name}" must differ from a new game`);
  }
});

test('nothing is lost on reload', () => {
  const game = fullGame();
  storage.saveCollection(game.collection);
  storage.saveProgress(game.progress);
  assert.deepEqual([...stored.keys()].sort(), [COLLECTION_KEY, PROGRESS_KEY]);
  assert.deepEqual(storage.loadCollection(), game.collection);
  assert.deepEqual(storage.loadProgress(), game.progress);
});

test('nothing is lost in a save code, also if a message broke it into lines', () => {
  const code = toSaveCode(fullGame());
  assert.deepEqual(fromSaveCode(code), fullGame());
  assert.deepEqual(fromSaveCode(` ${code.replace(/.{60}/g, '$&\r\n')} `), fullGame());
});

test('nothing is lost in an online save', () => {
  assert.deepEqual(unpackGame(copy(packGame(fullGame()))), fullGame());
});

test('an online save counts as the same game when the database changes its order', () => {
  const flip = (value) =>
    Array.isArray(value) || typeof value !== 'object' || value === null
      ? value
      : Object.fromEntries(Object.entries(value).reverse().map(([key, part]) => [key, flip(part)]));
  assert.equal(sameGameMark(unpackGame(flip(copy(packGame(fullGame()))))), sameGameMark(fullGame()));

  const richer = fullGame();
  richer.progress.coins += 1;
  assert.notEqual(sameGameMark(richer), sameGameMark(fullGame()));
});

test('things that are only for looks do not make an old online save look like another game', () => {
  // The marks that older versions gave to these saves. Devices still remember such marks.
  const markOf = (version) => sameGameMark(fromSaveCode(OLD_SAVES.find(({ from }) => from === version).code));
  assert.equal(markOf('2026-12-28'), '12w4ieh.638');
  assert.equal(markOf('2026-12-28c'), '1askti5.699');
  assert.equal(markOf('807387a'), '18c6ody.550');
  for (const [name, value] of [['hat', 'songkok'], ['bobber', 'duck'], ['decorShown', ['cat']], ['tank', 'home'], ['tankFish', ['perch']], ['tankDecorShown', ['jar']], ['tripBest', { lake: 5000 }], ['dailyTrip', null]]) {
    const game = fullGame();
    game.progress[name] = value;
    assert.notEqual(sameGameMark(game), sameGameMark(fullGame()), `A new ${name} must be saved online`);
  }
});

test('fish without a clean fight do not make a save look like another game, but a clean fight does', () => {
  const game = fullGame();
  const mark = sameGameMark(game);
  const [first] = game.collection.values();
  first.clean += 1;
  assert.notEqual(sameGameMark(game), mark);
});

test('a damaged Daily Trip starts again, and boosts that are gone are left out', () => {
  const { dailyTrip } = fullGame().progress;
  const load = (changes) => storage.progressFrom({ dailyTrip: { ...dailyTrip, ...changes } }).dailyTrip;
  for (const changes of [{ date: 5 }, { used: 3 }, { points: -1 }, { marks: ['lost', 'common', 'rare', 'shoe'] }, { boosts: 'all' }]) {
    assert.equal(load(changes), null, JSON.stringify(changes));
  }
  assert.deepEqual(load({ boosts: ['gone', 'eyes'] }).boosts, ['eyes']);
  assert.equal(load({ bestFish: { id: 'gone', points: 5 } }).bestFish, null);
});

test('damaged trip scores are left out', () => {
  const { tripBest } = storage.progressFrom({ tripBest: { lake: 1200, reef: -5, ice: 'many', gone: 7 } });
  assert.deepEqual(tripBest, { lake: 1200 });
  assert.deepEqual(storage.progressFrom({ tripBest: 'all' }).tripBest, {});
});

test('only owned decorations are shown, and never two boats', () => {
  const saved = { decor: ['cat', 'sampan', 'perahu', 'gone'], decorShown: ['perahu', 'wau', 'sampan', 'cat'] };
  const { decor, decorShown } = storage.progressFrom(saved);
  assert.deepEqual(decor, ['cat', 'sampan', 'perahu']);
  assert.deepEqual(decorShown, ['cat', 'sampan']);
});

test('hats and bobbers share a shop page, so no two have the same id', () => {
  const ids = [...IDS.hats, ...IDS.bobbers];
  assert.equal(new Set(ids).size, ids.length);
});

test('a new player starts a new game', () => {
  assert.deepEqual(storage.loadCollection(), new Map());
  assert.deepEqual(storage.loadProgress(), newProgress());
});

test('a damaged save still starts the game', (t) => {
  t.mock.method(console, 'warn', () => {});
  for (const text of ['', '{', 'null', '[]', '5', '"text"', '{"fish":5}']) {
    stored.set(COLLECTION_KEY, text);
    stored.set(PROGRESS_KEY, text);
    assert.deepEqual(storage.loadCollection(), new Map(), text);
    assert.deepEqual(storage.loadProgress(), newProgress(), text);
  }
});

test('one damaged part does not take the rest with it', () => {
  const { progress } = fullGame();
  const saved = { ...copy(progress), coins: -5, rod: 'gone', daily: { date: 7 }, goalsDone: 'all' };
  const { coins, rod, daily, goalsDone } = newProgress();
  assert.deepEqual(storage.progressFrom(saved), { ...progress, coins, rod, daily, goalsDone });

  const fish = { carp: { count: 'many', heaviest: 1 }, perch: { count: 2, heaviest: 0.5, trophies: 1, clean: 2 } };
  assert.deepEqual(storage.collectionFrom({ fish }), new Map([['perch', fish.perch]]));
});

test('the game is told if a save worked, so it can warn the player', (t) => {
  t.mock.method(console, 'warn', () => {});
  const { collection, progress } = fullGame();
  assert.equal(storage.saveCollection(collection), true);
  assert.equal(storage.saveProgress(progress), true);
  t.mock.method(localStorage, 'setItem', () => {
    throw new Error('The storage is full');
  });
  assert.equal(storage.saveCollection(collection), false);
  assert.equal(storage.saveProgress(progress), false);
});

test('a wrong or cut off save code is refused', () => {
  const code = toSaveCode(fullGame());
  for (const wrong of ['', 'hello', code.slice(0, -4), code.slice(4), code.replace('FL1', 'FL9'), `${code}-more`]) {
    assert.equal(fromSaveCode(wrong), null, wrong.slice(0, 20));
  }
});

test('the volumes are kept, and damaged ones are full', () => {
  const full = { music: 100, effects: 100, nature: 100 };
  assert.deepEqual(storage.loadVolumes(), full);
  storage.saveVolumes({ music: 60, effects: 35, nature: 0 });
  assert.deepEqual(storage.loadVolumes(), { music: 60, effects: 35, nature: 0 });
  // Saved before there was music.
  stored.set('fishing-game.volumes', '{"effects":35,"nature":0}');
  assert.deepEqual(storage.loadVolumes(), { music: 100, effects: 35, nature: 0 });
  for (const text of ['{', '5', '[]', '{"effects":-1,"nature":"loud"}', '{"effects":101}']) {
    stored.set('fishing-game.volumes', text);
    assert.deepEqual(storage.loadVolumes(), full, text);
  }
});

test('the sound choice is kept, also from when it was only on or off', () => {
  for (const [saved, mode] of [['no', 'sound'], ['yes', 'silent'], ['vibrate', 'vibrate']]) {
    stored.set(SOUND_KEY, saved);
    assert.equal(storage.loadSoundMode(), mode);
    storage.saveSoundMode(mode);
    assert.equal(stored.get(SOUND_KEY), saved);
  }
});
