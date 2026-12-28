// Checks that relaxed mode helps a slow player, and that the normal game stays as it was.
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
const { startFight, startReeling, updateFight } = await vite.ssrLoadModule('/src/game/fight.ts');
const { newProgress } = await vite.ssrLoadModule('/src/game/progress.ts');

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
const STEP = 1 / 60;

/** Someone who only looks at the bar and reacts late. Returns how the fight ends. */
function slowPlayer(species, isRelaxed, seed, delay = 0.35) {
  const random = seeded(seed);
  const fish = { species, weight: (species.weightMin + species.weightMax) / 2, isTrophy: false };
  const fight = startFight(fish, TACKLE, 0.6, species.place, false, random, isRelaxed);
  const seen = [];
  let reeling = true;
  for (let time = 0; time < 180; time += STEP) {
    seen.push(fight.tension);
    const tension = seen[Math.max(0, seen.length - Math.round(delay / STEP))];
    if (reeling && tension > 0.62) reeling = false;
    else if (!reeling && tension < 0.42) {
      reeling = true;
      startReeling(fight);
    }
    const result = updateFight(fight, fish, TACKLE, reeling, STEP, random);
    if (result !== 'ongoing') return result;
  }
  return 'too long';
}

test('a slow player lands more fish in relaxed mode, of every rarity', () => {
  for (const rarity of ['common', 'uncommon', 'rare', 'epic', 'legendary']) {
    const wins = (isRelaxed) => {
      let landed = 0;
      let fights = 0;
      for (const species of CONFIG.fish.filter((fish) => fish.rarity === rarity)) {
        for (let seed = 1; seed <= 25; seed++, fights++) if (slowPlayer(species, isRelaxed, seed) === 'landed') landed += 1;
      }
      return landed / fights;
    };
    const normal = wins(false);
    const relaxed = wins(true);
    if (process.env.SHOW) console.log(rarity, normal.toFixed(2), relaxed.toFixed(2));
    assert.ok(relaxed >= normal, `${rarity}: ${relaxed} is less than ${normal}`);
    assert.ok(relaxed >= 0.6, `${rarity}: only ${relaxed}`);
  }
});

/** Casts, and waits until a fish bites. */
function biteWith(isRelaxed) {
  const game = new Game(new Map(), newProgress(), () => {}, seeded(5), () => '2026-12-28');
  game.isRelaxed = isRelaxed;
  game.press();
  game.update(0.5);
  game.release();
  for (let i = 0; i < 2000 && game.phase.kind !== 'bite'; i++) game.update(STEP);
  assert.equal(game.phase.kind, 'bite');
  return game;
}

test('there is more time to hook the fish, and only in relaxed mode', () => {
  const normal = biteWith(false).phase;
  const relaxed = biteWith(true).phase;
  const time = CONFIG.bite.hookWindow[normal.fish.species.rarity];
  assert.equal(relaxed.fish.species.id, normal.fish.species.id);
  assert.equal(normal.hookWindow, time);
  assert.equal(relaxed.hookWindow, time * CONFIG.relaxed.hookTime);
});

test('the normal fight is as it was', () => {
  const game = biteWith(false);
  game.press();
  const { fight } = game.phase;
  assert.equal(fight.snapTime, CONFIG.reel.snapTime);
  assert.equal(fight.slipTime, CONFIG.reel.slipTime);
  assert.equal(fight.moveWarning, CONFIG.moves.warning);
  assert.equal(fight.pullScale, 1);
});
