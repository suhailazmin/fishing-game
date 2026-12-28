// Checks fishing trips: casts, boosts, points, and that they leave the normal game as it was.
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
const { addBoost, countForTrip, newTrip, offerBoosts, pointsFor } = await vite.ssrLoadModule('/src/game/trip.ts');

const STEP = 1 / 60;
const { trips } = CONFIG;
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const boost = (id) => trips.boosts.find((option) => option.id === id);
const fishOf = (rarity, isTrophy = false) => {
  const species = CONFIG.fish.find((fish) => fish.rarity === rarity);
  return { species, weight: isTrophy ? species.weightMax * 1.3 : species.weightMin, isTrophy };
};

function newGame(changes = {}, catches = trips.from, seed = 3) {
  const collection = new Map([['perch', { count: catches, heaviest: 1, trophies: 1, clean: 1 }]]);
  const progress = { ...newProgress(), movesSeen: CONFIG.moveTips.map(({ id }) => id), ...changes };
  let saves = 0;
  const game = new Game(collection, progress, () => (saves += 1), seeded(seed), () => '2026-12-28');
  return Object.assign(game, { saves: () => saves });
}
const wait = (game, seconds) => {
  for (let time = 0; time < seconds; time += STEP) game.update(STEP);
};
function startTrip(game, pick = 0) {
  game.openMenu('map');
  assert.equal(game.startTrip(), true);
  pickBoost(game, pick);
}
function pickBoost(game, pick = 0) {
  assert.equal(game.phase.kind, 'boost');
  wait(game, trips.inputDelay + 0.1);
  assert.equal(game.chooseBoost(pick), true);
}
/** Casts and pulls back before a bite. */
function loseCast(game) {
  game.press();
  assert.equal(game.phase.kind, 'charging');
  game.update(0.5);
  game.release();
  while (game.phase.kind === 'casting') game.update(STEP);
  game.press();
  assert.equal(game.phase.kind, 'missed');
  wait(game, CONFIG.result.missedMessageTime + 0.1);
}
/** Casts and lands whatever bites. */
function landFish(game) {
  game.press();
  game.update(0.5);
  game.release();
  for (let i = 0; i < 2000 && game.phase.kind !== 'bite'; i++) game.update(STEP);
  game.press();
  assert.equal(game.phase.kind, 'reeling');
  game.phase.fight.line = 0.001;
  game.update(STEP);
  assert.equal(game.phase.kind, 'caught');
}
const passCard = (game) => {
  wait(game, 10);
  game.press();
};

test('trips open after enough catches, and only from the map', () => {
  const beginner = newGame({}, trips.from - 1);
  beginner.openMenu('map');
  assert.equal(beginner.startTrip(), false);
  const game = newGame();
  assert.equal(game.startTrip(), false);
  startTrip(game);
  assert.equal(game.trip.casts, trips.casts + (boost(game.trip.boosts[0]).casts ?? 0));
});

test('a double press on the map travels, but does not start a trip', () => {
  const game = newGame({ places: ['lake', 'reef'] });
  game.openMenu('map');
  game.choosePlace('reef');
  assert.equal(game.startTrip(), false);
  wait(game, 1);
  assert.equal(game.startTrip(), true);
});

test('every cast counts, boosts come on time, and the trip ends', () => {
  const game = newGame();
  startTrip(game);
  const boostsAt = [0];
  while (game.phase.kind === 'idle') {
    loseCast(game);
    if (game.phase.kind !== 'boost') continue;
    boostsAt.push(game.trip.used);
    pickBoost(game);
  }
  assert.deepEqual(boostsAt, trips.boostAt);
  assert.equal(game.phase.kind, 'trip-end');
  assert.equal(game.trip.used, game.trip.casts);
  assert.equal(new Set(game.trip.boosts).size, 3);
  assert.deepEqual(game.progress.tripBest, {});
});

test('a hold that is let go of by accident uses no cast', () => {
  const game = newGame();
  startTrip(game);
  game.press();
  game.cancel();
  assert.equal(game.trip.used, 0);
});

test('a catch gives points and coins, and the best score is saved at once', () => {
  const game = newGame();
  startTrip(game);
  landFish(game);
  const { points, coins } = game.phase;
  assert.ok(points > 0 && coins > 0);
  assert.equal(game.progress.tripBest.lake, points);
  assert.ok(game.progress.coins >= coins);
  assert.ok(game.saves() > 0);
  passCard(game);
  loseCast(game);
  assert.equal(game.trip.row, 0);
});

test('a lower score does not replace the best one', () => {
  const game = newGame({ tripBest: { lake: 99999, reef: 5 } });
  startTrip(game);
  landFish(game);
  assert.deepEqual(game.progress.tripBest, { lake: 99999, reef: 5 });
});

test('only the Worm is used, and other bait stays', () => {
  const game = newGame({ bait: 'lucky', baits: { lucky: 3 } });
  startTrip(game);
  landFish(game);
  assert.equal(game.progress.bait, 'lucky');
  assert.deepEqual(game.progress.baits, { lucky: 3 });
});

test('screens stay closed on a trip, and what was in the water comes back after it', () => {
  const game = newGame();
  const spot = { kind: 'box', at: 0.5, casts: 2 };
  game.spot = spot;
  startTrip(game);
  assert.notEqual(game.spot, spot);
  assert.equal(game.canOpenMenu, false);
  game.openMenu('shop');
  assert.equal(game.phase.kind, 'idle');
  loseCast(game);
  game.endTrip();
  assert.equal(game.phase.kind, 'idle', 'the first press only asks');
  game.endTrip();
  assert.equal(game.phase.kind, 'trip-end');
  wait(game, 1);
  game.press();
  assert.equal(game.trip, null);
  assert.equal(game.spot, spot);
  assert.equal(game.canOpenMenu, true);
  assert.deepEqual(game.tackle.rod, CONFIG.rods[0]);
});

test('"Try again" starts a new trip', () => {
  const game = newGame();
  startTrip(game);
  loseCast(game);
  game.endTrip();
  game.endTrip();
  assert.equal(game.startTrip(), true);
  assert.equal(game.trip.used, 0);
  assert.equal(game.phase.kind, 'boost');
});

test('loading another game ends the trip', () => {
  const game = newGame();
  startTrip(game);
  game.replaceWith(new Map(), newProgress());
  assert.equal(game.trip, null);
  assert.equal(game.phase.kind, 'idle');
});

test('points follow the rarity, the weight, clean fights and fish in a row', () => {
  const trip = newTrip('lake', 0);
  assert.equal(pointsFor(trip, fishOf('common'), false), trips.points.common);
  assert.equal(pointsFor(trip, fishOf('legendary'), false), trips.points.legendary);
  assert.equal(pointsFor(trip, fishOf('common', true), false), trips.points.common * 4);
  assert.equal(pointsFor(trip, fishOf('common'), true), trips.points.common * trips.cleanPoints);
  countForTrip(trip, fishOf('rare'), false);
  assert.equal(pointsFor(trip, fishOf('common'), false), Math.round(trips.points.common * (1 + trips.rowPoints)));
  assert.equal(trip.bestFish.points, trips.points.rare);
});

test('boosts change the points of the right fish', () => {
  const pointsWith = (id, fish, isClean = false, used = 0) => {
    const trip = newTrip('lake', 0);
    addBoost(trip, boost(id));
    trip.used = used;
    // Points are whole numbers.
    return Number((pointsFor(trip, fish, isClean) / pointsFor(newTrip('lake', 0), fish, isClean)).toFixed(1));
  };
  assert.equal(pointsWith('small', fishOf('common')), 2.5);
  assert.equal(pointsWith('small', fishOf('uncommon')), 1);
  assert.equal(pointsWith('small', fishOf('epic')), 0.5);
  assert.equal(pointsWith('steady', fishOf('rare'), true), 1.5);
  assert.equal(pointsWith('steady', fishOf('rare')), 0.5);
  assert.equal(pointsWith('cup', fishOf('rare', true)), 3);
  assert.equal(pointsWith('last', fishOf('common'), false, trips.casts), 3);
  assert.equal(pointsWith('last', fishOf('common'), false, trips.casts - 1), 0.9);
});

test('the offers are all different, and never one the player has', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const trip = newTrip('lake', 0);
    trip.boosts = ['eyes', 'cup'];
    const ids = offerBoosts(trip, seeded(seed)).map(({ id }) => id);
    assert.equal(new Set([...ids, ...trip.boosts]).size, trips.offers + 2);
  }
});

test('no boost makes fish pull harder, so letting go always loosens the line', () => {
  assert.deepEqual(trips.boosts.filter(({ pull = 1 }) => pull > 1).map(({ id }) => id), []);
});
