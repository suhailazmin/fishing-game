// Checks Paya Bakau, where the best cast moves with the tide.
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
const { castQuality, isGreatCast, tideSpot } = await vite.ssrLoadModule('/src/game/waters.ts');
const { World, tideAt } = await vite.ssrLoadModule('/src/game/world.ts');

const { tide: TIDE } = CONFIG.waters;

test('the tide goes from high to low and back', () => {
  assert.equal(tideAt(0), 1);
  assert.ok(tideAt(TIDE.length / 2) < 1e-9);
  assert.ok(Math.abs(tideAt(TIDE.length) - 1) < 1e-9);
  assert.ok(Math.abs(tideSpot(1) - TIDE.high) < 1e-9);
  assert.equal(tideSpot(0), TIDE.low);
});

test('the best cast follows the tide, only at Paya Bakau', () => {
  for (const tide of [0, 0.25, 0.5, 1]) {
    const best = tideSpot(tide);
    assert.equal(castQuality('mangrove', best, null, tide), 1);
    assert.ok(isGreatCast('mangrove', best, tide));
    assert.ok(best - TIDE.reach >= 0 && best + TIDE.reach <= 1, 'the green box fits on the power bar');
  }
  assert.equal(castQuality('mangrove', 1, null, 0), 0);
  assert.equal(isGreatCast('mangrove', 1, 0), false);
  for (const place of ['lake', 'reef', 'ice']) {
    assert.equal(castQuality(place, 0.4, null, 1), 0.4);
    assert.ok(isGreatCast(place, 0.95, 1));
    assert.equal(isGreatCast(place, 0.3, 1), false);
  }
});

test('a spot is worth hitting at any tide', () => {
  const spot = { kind: 'golden', at: 0.85, casts: 1 };
  assert.equal(castQuality('mangrove', 0.85, spot, 0), 0.85);
  assert.ok(castQuality('mangrove', 0.6, spot, 0) < 0.5);
});

test('a cast keeps its quality when the tide turns before the bite', () => {
  const progress = { ...newProgress(), places: ['lake', 'mangrove'], place: 'mangrove' };
  const game = new Game(new Map(), progress, () => {}, () => 0.5, () => '2026-12-28');
  game.press();
  while (game.phase.power < tideSpot(game.world.tide)) game.update(0.005);
  game.release();
  const { quality, isGreat } = game.phase;
  assert.ok(quality > 0.95 && isGreat);
  while (game.phase.kind === 'casting') game.update(0.05);
  assert.equal(game.phase.quality, quality);
  assert.equal(progress.greatCasts, 1);
});

test('it has 20 fish, spread like in the other places, and some always bite', () => {
  const local = CONFIG.fish.filter(({ place }) => place === 'mangrove');
  assert.equal(local.length, 20);
  assert.ok(local.some(({ bites }) => !bites));
  assert.ok(new World(0, () => 0.5).isBiting(local[0]));
  for (const [rarity, count] of Object.entries({ common: 6, uncommon: 6, rare: 4, epic: 2, legendary: 2 })) {
    assert.equal(local.filter((fish) => fish.rarity === rarity).length, count, rarity);
  }
});
