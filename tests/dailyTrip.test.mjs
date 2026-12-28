// Checks the Daily Trip: the same for everyone, one try, and the player's own game stays as it was.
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
const { newProgress } = await vite.ssrLoadModule('/src/game/progress.ts');
const { dailyOffers, dailyPlace, dailyWorld, randomFrom } = await vite.ssrLoadModule('/src/game/dailyTrip.ts');
const { newTrip } = await vite.ssrLoadModule('/src/game/trip.ts');
const { collectionFrom, progressFrom } = await vite.ssrLoadModule('/src/storage.ts');

const STEP = 1 / 60;
const { trips } = CONFIG;
/** Days whose place is the lake, which everyone has, and the swamp. */
const dayAt = (place) => Array.from({ length: 4 }, (_, i) => `2027-03-0${i + 1}`).find((date) => dailyPlace(date) === place);
const LAKE_DAY = dayAt('lake');
const SWAMP_DAY = dayAt('mangrove');

function newGame(date, changes = {}, fish = { perch: { count: trips.from, heaviest: 1, trophies: 1, clean: 1 } }) {
  const progress = { ...newProgress(), movesSeen: CONFIG.moveTips.map(({ id }) => id), goalsDone: CONFIG.goals.map(({ id }) => id), ...changes };
  return new Game(new Map(Object.entries(fish)), progress, () => {}, Math.random, () => date);
}
const wait = (game, seconds) => {
  for (let time = 0; time < seconds; time += STEP) game.update(STEP);
};
function open(game) {
  game.openMenu('map');
  assert.equal(game.openDaily(), true);
  wait(game, trips.inputDelay + 0.1);
}
/** Casts, and lands the fish or lets it go. Returns the fish. */
function cast(game, isLanded = true) {
  game.press();
  game.update(0.7);
  game.release();
  for (let i = 0; i < 2000 && game.phase.kind !== 'bite'; i++) game.update(STEP);
  const { fish } = game.phase;
  if (!isLanded) {
    wait(game, CONFIG.result.missedMessageTime + 2);
    return fish;
  }
  game.press();
  game.phase.fight.line = 0.001;
  game.update(STEP);
  assert.equal(game.phase.kind, 'caught');
  wait(game, 10);
  game.press();
  return fish;
}
/** Plays to the end. Returns everything that should be the same for each player. */
function play(game) {
  const seen = [];
  for (let i = 0; i < 40 && game.phase.kind !== 'trip-end'; i++) {
    if (game.phase.kind === 'boost') {
      seen.push(game.phase.options.map(({ id }) => id).join());
      wait(game, trips.inputDelay + 0.1);
      game.chooseBoost(0);
    } else {
      const { species, weight, isTrophy } = cast(game);
      seen.push(`${species.id} ${weight} ${isTrophy} ${game.spot?.kind} ${game.spot?.at}`);
    }
  }
  assert.equal(game.phase.kind, 'trip-end');
  return seen;
}
/** Closes the game and opens it again from what was saved. */
const reopen = (game, date) => {
  const copy = JSON.parse(JSON.stringify(game.progress));
  const fish = JSON.parse(JSON.stringify({ fish: Object.fromEntries(game.collection) }));
  return new Game(collectionFrom(fish), progressFrom(copy), () => {}, Math.random, () => date);
};

test('a beginner and an expert get the same trip', () => {
  const everyFish = Object.fromEntries(CONFIG.fish.map(({ id, weightMax }) => [id, { count: 9, heaviest: weightMax, trophies: 0, clean: 0 }]));
  const expert = { places: CONFIG.places.map(({ id }) => id), place: 'ice', rods: ['old', 'master'], rod: 'master', lines: ['basic', 'clear'], line: 'clear', bait: 'lucky', baits: { lucky: 9 }, clock: 333 };
  for (const date of [LAKE_DAY, SWAMP_DAY]) {
    const trip = (game) => {
      open(game);
      game.startDaily();
      return play(game);
    };
    assert.deepEqual(trip(newGame(date)), trip(newGame(date, expert, everyFish)));
  }
});

test('other days bring other trips, in every place', () => {
  const days = Array.from({ length: 28 }, (_, i) => `2027-02-${String(i + 1).padStart(2, '0')}`);
  assert.equal(new Set(days.map(dailyPlace)).size, CONFIG.places.length);
  assert.equal(new Set(days.map((date) => dailyWorld(date).clock)).size, days.length);
  assert.ok(new Set(days.map((date) => dailyOffers(date, newTrip('lake', 0)).map(({ id }) => id).join())).size > 20);
  assert.equal(new Set(days.map((date) => dailyWorld(date).weather)).size, 2);
});

test('the time and weather stand still, and the player has their own back after it', () => {
  const game = newGame(SWAMP_DAY, { clock: 100 });
  const spot = { kind: 'box', at: 0.5, casts: 2 };
  game.spot = spot;
  open(game);
  assert.equal(game.place, 'mangrove');
  assert.equal(game.tackle.rod.id, 'pro');
  const { clock } = game.world;
  game.startDaily();
  wait(game, 30);
  assert.equal(game.world.clock, clock);
  game.endTrip();
  assert.equal(game.trip, null);
  assert.equal(game.place, 'lake');
  assert.equal(game.tackle.rod.id, 'old');
  assert.equal(game.spot, spot);
  assert.ok(game.world.clock >= 100 && game.world.clock < 102);
  assert.equal(game.clock, game.world.clock);
});

test('fish from a place that is not open only give points', () => {
  const game = newGame(SWAMP_DAY, { coins: 7, streak: 3 });
  const before = JSON.stringify([...game.collection]);
  open(game);
  game.startDaily();
  wait(game, 1);
  game.chooseBoost(0);
  cast(game);
  cast(game, false);
  assert.ok(game.trip.points > 0);
  assert.equal(game.progress.coins, 7);
  assert.equal(game.progress.streak, 3);
  assert.deepEqual(game.progress.places, ['lake']);
  assert.equal(JSON.stringify([...game.collection]), before);
});

test('fish from an open place count as always', () => {
  const game = newGame(LAKE_DAY);
  open(game);
  game.startDaily();
  wait(game, 1);
  game.chooseBoost(0);
  const { species } = cast(game);
  assert.ok(game.progress.coins > 0);
  assert.ok(game.collection.has(species.id));
  assert.deepEqual(game.progress.tripBest, {}, 'the best score of a normal trip is another one');
});

test('closing the game changes nothing about the trip, and does not bring a cast back', () => {
  const whole = newGame(LAKE_DAY);
  open(whole);
  whole.startDaily();
  const all = play(whole);

  let game = newGame(LAKE_DAY);
  const seen = [];
  for (let i = 0; i < 40; i++) {
    open(game);
    if (game.phase.kind === 'trip-end') break;
    game.startDaily();
    if (game.phase.kind === 'boost') {
      seen.push(game.phase.options.map(({ id }) => id).join());
      wait(game, 1);
      game.chooseBoost(0);
    } else if (game.phase.kind === 'idle') {
      const { species, weight, isTrophy } = cast(game);
      seen.push(`${species.id} ${weight} ${isTrophy} ${game.spot?.kind} ${game.spot?.at}`);
    }
    game = reopen(game, LAKE_DAY);
  }
  assert.deepEqual(seen, all);

  const cheat = newGame(LAKE_DAY);
  open(cheat);
  cheat.startDaily();
  wait(cheat, 1);
  cheat.chooseBoost(0);
  cheat.press();
  cheat.update(0.7);
  cheat.release();
  while (cheat.phase.kind === 'casting') cheat.update(STEP);
  const after = reopen(cheat, LAKE_DAY);
  open(after);
  assert.equal(after.trip.used, 1);
  assert.deepEqual(after.trip.marks, ['lost']);
});

test('there is one try and one reward a day', () => {
  const game = newGame(SWAMP_DAY);
  assert.equal(game.isDailyWaiting, true);
  open(game);
  game.startDaily();
  play(game);
  const { points, marks, used } = game.trip;
  assert.equal(marks.length, used);
  assert.equal(game.progress.coins, trips.daily.reward);
  assert.equal(game.progress.dailyBest, points);
  assert.equal(game.isDailyWaiting, false);
  wait(game, 1);
  assert.equal(game.startTrip(), false);
  game.press();
  assert.equal(game.trip, null);

  const later = reopen(game, SWAMP_DAY);
  open(later);
  assert.equal(later.phase.kind, 'trip-end');
  assert.equal(later.trip.points, points);
  assert.equal(later.progress.coins, trips.daily.reward);
  const tomorrow = reopen(game, '2027-06-01');
  assert.equal(tomorrow.isDailyWaiting, true);
  open(tomorrow);
  assert.equal(tomorrow.trip.used, 0);
});

test('a trip can be finished after midnight, and the next one still waits', () => {
  let date = LAKE_DAY;
  const game = new Game(new Map([['perch', { count: 10, heaviest: 1, trophies: 1, clean: 1 }]]), { ...newProgress(), movesSeen: CONFIG.moveTips.map(({ id }) => id) }, () => {}, Math.random, () => date);
  open(game);
  game.startDaily();
  date = '2027-06-01';
  play(game);
  assert.equal(game.progress.dailyTrip.date, LAKE_DAY);
  assert.equal(game.progress.dailyTrip.isDone, true);
  assert.equal(game.isDailyWaiting, true);
});

test('there are enough boosts for every pick', () => {
  assert.ok(CONFIG.trips.boosts.length >= trips.boostAt.length * trips.offers);
});

test('the numbers are the same on every device', () => {
  const random = randomFrom('2026-12-28 fish 1');
  assert.deepEqual([random(), random(), random()], [0.5468187665101141, 0.0012732141185551882, 0.6274189364630729]);
});
