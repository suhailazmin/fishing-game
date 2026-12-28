// Checks the tips for special moves: the fight waits for each one, once.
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

const STEP = 1 / 60;

/** Hooks a fish that is about to make this move. */
function fightWith(move, progress = newProgress()) {
  let saves = 0;
  const game = new Game(new Map(), progress, () => void saves++, () => 0.5, () => '2026-12-28');
  game.press();
  game.update(0.5);
  game.release();
  for (let i = 0; i < 2000 && game.phase.kind !== 'bite'; i++) game.update(STEP);
  game.phase.fish = { species: CONFIG.fish.find(({ moves }) => moves?.includes(move)), weight: 1, isTrophy: false };
  game.press();
  const { fight } = game.phase;
  fight.move = { kind: move, warning: fight.moveWarning, timeLeft: CONFIG.moves[move].time };
  game.update(STEP);
  return { game, fight, countSaves: () => saves };
}

test('every special move has a tip', () => {
  const used = new Set([...CONFIG.fish.flatMap(({ moves = [] }) => moves), ...CONFIG.trophy.moves]);
  assert.deepEqual([...used].sort(), CONFIG.moveTips.map(({ id }) => id).sort());
});

test('the fight waits for a tip, and goes on with a press', () => {
  const { game, fight, countSaves } = fightWith('dash');
  assert.equal(game.phase.tip?.move, 'dash');
  assert.equal(game.isPaused, true);
  const before = JSON.stringify(fight);
  const saves = countSaves();

  // Too soon: this press was meant for the fight.
  game.release();
  game.press();
  assert.equal(game.isPaused, true);
  game.release();
  for (let time = 0; time < 10; time += STEP) game.update(STEP);
  assert.equal(JSON.stringify(fight), before, 'the fight must stand still');
  assert.deepEqual(game.progress.movesSeen, []);

  game.press();
  assert.equal(game.isPaused, false);
  assert.equal(game.phase.reeling, true);
  assert.deepEqual(game.progress.movesSeen, ['dash']);
  assert.equal(countSaves(), saves + 1);
  assert.ok(fight.move.warning > CONFIG.moves.warning * 0.9, 'there is still time to get ready');
  game.update(STEP);
  assert.equal(game.isPaused, false);
});

test('a tip comes only once for each move', () => {
  const progress = { ...newProgress(), movesSeen: ['dash'] };
  assert.equal(fightWith('dash', progress).game.isPaused, false);
  assert.equal(fightWith('jump', progress).game.phase.tip?.move, 'jump');
});

test('leaving the game during a tip needs only one press to go on', () => {
  const { game } = fightWith('roll');
  game.leave();
  game.update(CONFIG.tipDelay);
  game.press();
  assert.equal(game.isPaused, false);
});
