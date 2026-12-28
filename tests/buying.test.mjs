// Checks that the game asks before it buys something expensive, and says how many coins are missing.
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
const { costOf } = await vite.ssrLoadModule('/src/game/buying.ts');
const { computeAsk, computeLayout, computeMenu, computeNoticeRoom, menuTargetAt } = await vite.ssrLoadModule('/src/render/layout.ts');

function openShop(coins) {
  const game = new Game(new Map(), { ...newProgress(), coins }, () => {}, () => 0.5, () => '2026-12-28');
  game.openMenu('shop');
  return game;
}

test('cheap things are bought at once, and expensive ones only after a yes', () => {
  const game = openShop(5000);
  assert.equal(game.checkPrice('rods', 'river'), 'go');
  assert.equal(game.phase.asking, null);
  assert.equal(game.checkPrice('rods', 'pro'), 'ask');
  assert.equal(game.progress.coins, 5000);
  assert.equal(game.confirm(), null, 'a double press must not buy it');
  assert.notEqual(game.phase.asking, null);
  game.update(CONFIG.askDelay + 0.01);
  assert.equal(game.confirm().id, 'pro');
  assert.equal(game.phase.asking, null);
  assert.equal(game.confirm(), null);
});

test('going back from the question keeps the screen open', () => {
  const game = openShop(5000);
  game.checkPrice('rods', 'pro');
  game.goBack();
  assert.equal(game.phase.kind, 'menu');
  assert.equal(game.phase.asking, null);
});

test('too few coins gives one warning, however often it is pressed', () => {
  const game = openShop(0);
  for (let i = 0; i < 3; i++) assert.equal(game.checkPrice('rods', 'pro'), 'short');
  assert.equal(game.notices.length, 1);
  assert.match(game.notice.text, /1,500/);
  assert.equal(game.phase.asking, null);
  game.progress.coins = 5000;
  assert.equal(game.checkPrice('rods', 'pro'), 'ask');
  assert.equal(game.notices.length, 0, 'the old warning must not stay behind the question');
});

test('what the player owns costs nothing, on every shelf', () => {
  const progress = newProgress();
  const { rods, reels, lines, hats, bobbers, decor, tanks, tankDecor, places } = CONFIG;
  const shelves = { rods, reels, lines, style: [...hats, ...bobbers], decor, tanks, things: tankDecor, places };
  for (const [shelf, goods] of Object.entries(shelves)) {
    for (const { id, price } of goods) assert.equal(costOf(progress, shelf, id)?.price ?? 0, price, `${shelf} ${id}`);
  }
  progress.rods.push('pro');
  progress.tankDecor.push('turtle');
  assert.equal(costOf(progress, 'rods', 'pro'), null);
  assert.equal(costOf(progress, 'things', 'turtle'), null);
  assert.equal(costOf(progress, 'bait', 'worm'), null);
  progress.baits.big = 2;
  assert.equal(costOf(progress, 'bait', 'big'), null);
  progress.bait = 'big';
  assert.equal(costOf(progress, 'bait', 'big').price, 20);
});

const SIZES = [[320, 568], [390, 844], [844, 390], [700, 650], [1024, 768], [1440, 900], [2560, 1300]];

test('behind the question, nothing else can be pressed', () => {
  const game = openShop(5000);
  game.checkPrice('rods', 'pro');
  for (const [width, height] of SIZES) {
    const layout = computeLayout(width, height);
    const { cancel, buy, card } = computeAsk(layout);
    const at = (box) => menuTargetAt({ x: box.x + box.width / 2, y: box.y + box.height / 2 }, layout, game.phase, game.collection, 'lake');
    assert.equal(at(cancel).kind, 'cancel');
    assert.equal(at(buy).kind, 'buy');
    assert.equal(at(computeMenu(layout, 'shop', 4).close), null);
    assert.ok(card.x >= 0 && card.y >= 0 && card.y + card.height <= height, `${width} x ${height}`);
  }
});

test('messages cover no card, tab or button', () => {
  const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const counts = { fish: 10, shop: 8, map: 4, goals: 3, tank: 12 };
  for (const [width, height] of SIZES) {
    const layout = computeLayout(width, height);
    for (const [screen, count] of Object.entries(counts)) {
      const room = computeNoticeRoom(layout, screen);
      const { cards, tabs, close, nextSheet, daily } = computeMenu(layout, screen, count);
      for (const box of [...(screen === 'goals' ? [] : cards), ...tabs, close, nextSheet, daily]) {
        if (box) assert.ok(!overlaps(room, box), `${screen} at ${width} x ${height}`);
      }
    }
  }
});
