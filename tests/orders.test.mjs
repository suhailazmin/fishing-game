// Checks the villagers' orders and the bonus for fish caught in a row.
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
const { fillOrder, orderedFish, orderReward, refreshOrders } = await vite.ssrLoadModule('/src/game/orders.ts');
const { coinsFor, newProgress, streakBonus, withBonus } = await vite.ssrLoadModule('/src/game/progress.ts');
const { progressFrom } = await vite.ssrLoadModule('/src/storage.ts');

const TODAY = '2026-12-28';
const fishOf = (id) => CONFIG.fish.find((fish) => fish.id === id);
const order = (fish, minWeight = 0, villager = 'ros') => ({ villager, fish, minWeight, isDone: false });
const withOrders = (...list) => ({ ...newProgress(), orders: { date: TODAY, seen: true, list } });

/** Lands this fish at once. */
function land(progress, id, weight) {
  const game = new Game(new Map(), progress, () => {}, () => 0.5, () => TODAY);
  game.press();
  game.update(0.5);
  game.release();
  for (let i = 0; i < 2000 && game.phase.kind !== 'bite'; i++) game.update(1 / 60);
  const caught = { species: fishOf(id), weight, isTrophy: false };
  game.phase.fish = caught;
  game.press();
  game.phase.fight.line = 0.001;
  game.update(1 / 60);
  assert.equal(game.phase.kind, 'caught');
  return { game, caught };
}

test('orders ask for different fish that can be caught, from as many open places as there are orders', () => {
  for (const places of [['lake'], ['lake', 'reef'], ['lake', 'reef', 'ice'], ['lake', 'reef', 'ice', 'mangrove']]) {
    for (let i = 0; i < 300; i++) {
      const progress = { ...newProgress(), places };
      refreshOrders(progress, TODAY, Math.random);
      const { list } = progress.orders;
      assert.equal(list.length, CONFIG.orders.count);
      assert.equal(new Set(list.map(({ fish }) => fish)).size, list.length);
      assert.equal(new Set(list.map(({ villager }) => villager)).size, list.length);
      const from = new Set(list.map((one) => orderedFish(one).place));
      assert.equal(from.size, Math.min(places.length, CONFIG.orders.count));
      assert.ok([...from].every((place) => places.includes(place)));
      for (const one of list) {
        const { weightMin, weightMax, rarity } = orderedFish(one);
        assert.ok(['common', 'uncommon', 'rare'].includes(rarity));
        assert.ok(one.minWeight <= weightMin + (weightMax - weightMin) * 0.5, `${one.fish} of ${one.minWeight} kg`);
        assert.ok(orderReward(one, progress) > 0);
      }
    }
  }
});

test('new ones come on a new day, or when all are done', () => {
  const progress = withOrders(order('perch'), order('carp', 0, 'din'));
  const { orders } = progress;
  orders.list[0].isDone = true;
  refreshOrders(progress, TODAY, Math.random);
  assert.equal(progress.orders, orders);
  orders.list[1].isDone = true;
  refreshOrders(progress, TODAY, Math.random);
  assert.notEqual(progress.orders, orders);
  assert.equal(progress.orders.seen, false);
  const second = progress.orders;
  refreshOrders(progress, '2026-12-29', Math.random);
  assert.notEqual(progress.orders, second);
});

test('only the right fish fills an order, and only once', () => {
  const progress = withOrders(order('catfish', 13), order('carp', 0, 'din'));
  const hand = (id, weight) => fillOrder(progress, { species: fishOf(id), weight, isTrophy: false })?.fish;
  assert.equal(hand('perch', 1), undefined);
  assert.equal(hand('catfish', 12.99), undefined);
  assert.equal(hand('catfish', 13), 'catfish');
  assert.equal(hand('catfish', 20), undefined);
  assert.equal(hand('carp', 1), 'carp');
});

test('they pay more in better places and for heavy fish', () => {
  const pay = (one, ...places) => orderReward(one, { ...newProgress(), places });
  assert.equal(pay(order('perch'), 'lake'), 30);
  assert.equal(pay(order('perch'), 'lake', 'reef'), 120);
  assert.equal(pay(order('pike', 7), 'lake', 'reef', 'ice'), 1440);
  assert.equal(pay(order('pike', 7), 'lake', 'reef', 'ice', 'mangrove'), 2160);
});

test('the game pays an order on top of the fish, once', () => {
  const progress = withOrders(order('perch'), order('carp', 0, 'din'));
  const { game, caught } = land(progress, 'perch', 1);
  const notices = game.notices.filter(({ text }) => text.startsWith('Order done'));
  assert.deepEqual(notices.map(({ text, reward }) => [text, reward]), [['Order done: Lampam for Mak Cik Ros', 30]]);
  const others = game.notices.reduce((sum, { reward }) => sum + reward, 0);
  assert.equal(game.progress.coins, coinsFor(caught) + others);
  assert.deepEqual(game.progress.orders.list.map(({ isDone }) => isDone), [true, false]);
});

test('damaged orders are left out, and new ones come', () => {
  const good = order('perch');
  const list = [good, order('gone'), order('carp', 999), order('carp', -1), order('carp', 0, 'nobody'), null];
  assert.deepEqual(progressFrom({ orders: { date: TODAY, seen: true, list } }).orders.list, [good]);
  const empty = progressFrom({ orders: { date: TODAY, list: 5 } });
  refreshOrders(empty, TODAY, Math.random);
  assert.equal(empty.orders.list.length, 3);
});

test('the bonus grows from the second fish in a row, and stops at the most', () => {
  assert.deepEqual([0, 1, 2, 3, 11, 12, 500].map(streakBonus), [0, 0, 2, 4, 20, 20, 20]);
  assert.deepEqual([withBonus(5, 0), withBonus(5, 2), withBonus(100, 20)], [5, 6, 120]);
});

test('a catch sells for the bonus of the fish before it, and a lost fish ends it', () => {
  const { game, caught } = land({ ...withOrders(order('carp')), streak: 6 }, 'perch', 1);
  assert.equal(game.phase.bonus, 10);
  assert.equal(game.phase.coins, withBonus(coinsFor(caught), 10));
  assert.equal(game.progress.streak, 7);

  const lost = new Game(new Map(), { ...newProgress(), streak: 6 }, () => {}, () => 0.5, () => TODAY);
  lost.press();
  lost.update(0.5);
  lost.release();
  while (lost.phase.kind !== 'waiting') lost.update(1 / 60);
  lost.press();
  assert.equal(streakBonus(lost.progress.streak), 0);
});
