// Checks the challenges: when the weekly ones change, what counts, and what they pay.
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
const { breakRow, challengeOf, challengeReward, countCatch, countGreatCast, mondayOf, refreshChallenges } = await vite.ssrLoadModule('/src/game/daily.ts');

const catchOf = (changes = {}) => ({ species: CONFIG.fish.find(({ rarity }) => rarity === 'common'), weight: 1, isTrophy: false, ...changes });
const only = (...ids) => ({ ...newProgress(), weekly: { date: '2026-12-28', seen: false, tasks: ids.map((id) => ({ id, count: 0 })) } });
const counts = ({ weekly }) => weekly.tasks.map(({ count }) => count);

test('a week starts on Monday, also across a new year', () => {
  for (const [date, monday] of [
    ['2026-12-27', '2026-12-21'],
    ['2026-12-28', '2026-12-28'],
    ['2027-01-03', '2026-12-28'],
    ['2027-01-04', '2027-01-04'],
    ['2028-02-29', '2028-02-28'],
  ]) assert.equal(mondayOf(date), monday, date);
});

test('they stay all week while the daily ones change, and start again on Monday', () => {
  const progress = newProgress();
  refreshChallenges(progress, '2026-12-28');
  const first = progress.weekly;
  assert.deepEqual(first.tasks.map((task) => challengeOf(task).level), ['easy', 'medium', 'hard']);
  first.tasks[0].count = 7;
  const { daily } = progress;
  refreshChallenges(progress, '2027-01-03');
  assert.equal(progress.weekly, first);
  assert.notEqual(progress.daily, daily);
  refreshChallenges(progress, '2027-01-04');
  assert.equal(progress.weekly.date, '2027-01-04');
  assert.deepEqual(counts(progress), [0, 0, 0]);
  assert.equal(progress.weekly.seen, false);
  first.tasks.forEach(({ id }, i) => assert.notEqual(progress.weekly.tasks[i].id, id));
});

test('the same three only come back after 60 weeks', () => {
  const seen = new Set();
  for (let week = 0; week < 60; week++) {
    const progress = newProgress();
    refreshChallenges(progress, new Date(Date.UTC(2026, 11, 28 + week * 7)).toISOString().slice(0, 10));
    seen.add(progress.weekly.tasks.map(({ id }) => id).join());
  }
  assert.equal(seen.size, 60);
});

test('only what fits is counted', () => {
  const progress = only('week-trophy-3', 'week-heavy-8', 'week-epic-5', 'week-night-15');
  countCatch(progress, catchOf(), ['day']);
  assert.deepEqual(counts(progress), [0, 0, 0, 0]);
  countCatch(progress, catchOf({ isTrophy: true, weight: 10 }), ['night', 'rain']);
  assert.deepEqual(counts(progress), [1, 1, 0, 1]);
  countCatch(progress, catchOf({ species: CONFIG.fish.find(({ rarity }) => rarity === 'epic') }), ['day']);
  assert.deepEqual(counts(progress), [1, 1, 1, 1]);
});

test('each one is finished once', () => {
  const progress = only('week-great-25');
  const finished = Array.from({ length: 30 }, () => countGreatCast(progress)).flat();
  assert.deepEqual(finished.map(({ id }) => id), ['week-great-25']);
  assert.deepEqual(counts(progress), [25]);
});

test('losing a fish starts "in a row" again, unless it is done', () => {
  const progress = only('week-row-10', 'week-any-40');
  for (let i = 0; i < 9; i++) countCatch(progress, catchOf(), ['day']);
  breakRow(progress);
  assert.deepEqual(counts(progress), [0, 9]);
  for (let i = 0; i < 10; i++) countCatch(progress, catchOf(), ['day']);
  breakRow(progress);
  assert.deepEqual(counts(progress), [10, 19]);
});

test('no weekly challenge has the id of a daily one', () => {
  const daily = CONFIG.challenges.map(({ id }) => id);
  assert.deepEqual(CONFIG.weeklyChallenges.filter(({ id }) => daily.includes(id)), []);
});

test('they pay more once a better place is open, wherever the player fishes', () => {
  const challenge = CONFIG.weeklyChallenges.find(({ id }) => id === 'week-any-40');
  const payFor = (...places) => challengeReward(challenge, { ...newProgress(), places });
  assert.deepEqual([payFor('lake'), payFor('lake', 'reef'), payFor('lake', 'reef', 'ice'), payFor('lake', 'reef', 'ice', 'mangrove')], [200, 400, 1000, 1600]);
});

test('the game pays the reward with the bonus', () => {
  const progress = { ...only('week-great-25'), places: ['lake', 'reef', 'ice'] };
  progress.weekly.tasks[0].count = 24;
  const game = new Game(new Map(), progress, () => {}, () => 0.5, () => '2026-12-28');
  game.press();
  game.update(CONFIG.cast.chargeTime);
  game.release();
  game.update(CONFIG.cast.flightTimeMax);
  const notice = game.notices.find(({ text }) => text.startsWith('Challenge done'));
  assert.equal(notice?.reward, 1000);
  assert.equal(progress.earned, game.notices.reduce((sum, { reward }) => sum + reward, 0));
});
