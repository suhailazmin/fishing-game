// Checks that an error in one frame does not stop the game, and that the player is told if it keeps failing.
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
const { FrameGuard } = await vite.ssrLoadModule('/src/frameGuard.ts');

function watched() {
  const log = { errors: 0, cleaned: 0, stuck: [] };
  const guard = new FrameGuard({
    onError: () => log.errors++,
    cleanUp: () => log.cleaned++,
    onStuck: (isStuck) => log.stuck.push(isStuck),
  });
  const fail = () => guard.run(() => { throw new Error('broken'); });
  return { log, guard, fail };
}

test('one failed frame is cleaned up, and the next one runs', () => {
  const { log, guard, fail } = watched();
  fail();
  let hasRun = false;
  guard.run(() => (hasRun = true));
  assert.ok(hasRun);
  assert.deepEqual(log, { errors: 1, cleaned: 1, stuck: [] });
});

test('the player is told once when it keeps failing, and the message goes when it works again', () => {
  const { log, guard, fail } = watched();
  for (let i = 0; i < 500; i++) fail();
  assert.deepEqual(log, { errors: 1, cleaned: 500, stuck: [true] });
  guard.run(() => {});
  guard.run(() => {});
  assert.deepEqual(log.stuck, [true, false]);
});

test('failed frames with good ones in between do not count together', () => {
  const { log, guard, fail } = watched();
  for (let i = 0; i < 500; i++) {
    fail();
    guard.run(() => {});
  }
  assert.deepEqual(log.stuck, []);
});
