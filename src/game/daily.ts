import { CONFIG } from '../config';
import type { BiteTime, CaughtFish, Challenge, Daily, DailyTask, PlaceId, Progress } from './types';

const LEVELS = ['easy', 'medium', 'hard'] as const;
const DAY = 24 * 60 * 60 * 1000;

/** Today's date where the player is, like 2026-12-31. */
export function localDate(): string {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** The Monday of a date's week, in the same form. */
export function mondayOf(date: string): string {
  const day = Math.floor(Date.parse(date) / DAY);
  // Day 0 was a Thursday.
  return new Date((day - ((day + 3) % 7)) * DAY).toISOString().slice(0, 10);
}

export const challengeOf = ({ id }: DailyTask): Challenge | undefined =>
  [...CONFIG.challenges, ...CONFIG.weeklyChallenges].find((challenge) => challenge.id === id);

/** What a challenge pays this player. It grows with the best place they have opened. */
export const challengeReward = ({ reward }: Pick<Challenge, 'reward'>, { places }: Progress): number =>
  reward * Math.max(1, ...CONFIG.places.filter(({ id }) => places.includes(id)).map(({ challengeBonus }) => challengeBonus));

/** Only asks for fish from places the player has opened. */
function isPossible({ fish }: Challenge, places: PlaceId[]): boolean {
  if (!fish) return true;
  const species = CONFIG.fish.find(({ id }) => id === fish);
  return species !== undefined && places.includes(species.place);
}

/** Picks one easy, one medium and one hard challenge. `turn` goes up by one each day or week, so they change every time. */
function tasksFor(challenges: Challenge[], turn: number, places: PlaceId[]): DailyTask[] {
  return LEVELS.flatMap((level) => {
    const options = challenges.filter((option) => option.level === level && isPossible(option, places));
    const pick = options[turn % options.length];
    return pick ? [{ id: pick.id, count: 0 }] : [];
  });
}

/** Starts new challenges when the day or the week has changed. */
export function refreshChallenges(progress: Progress, date: string): void {
  const { daily, weekly, places } = progress;
  const isOld = (list: Daily, start: string) => list.date !== start || list.tasks.length === 0;
  const day = Math.floor(Date.parse(date) / DAY);
  if (isOld(daily, date)) progress.daily = { date, seen: false, tasks: tasksFor(CONFIG.challenges, day, places) };
  const monday = mondayOf(date);
  // Counted from a Monday, so it goes up by one each week.
  const week = Math.floor((day + 3) / 7);
  if (isOld(weekly, monday)) progress.weekly = { date: monday, seen: false, tasks: tasksFor(CONFIG.weeklyChallenges, week, places) };
}

const allTasks = ({ daily, weekly }: Progress): DailyTask[] => [...daily.tasks, ...weekly.tasks];

/** Counts one event for every open challenge it fits, of the day and of the week. Returns the challenges this finished. */
function count(progress: Progress, fits: (challenge: Challenge) => boolean): Challenge[] {
  return allTasks(progress).flatMap((task) => {
    const challenge = challengeOf(task);
    if (!challenge || task.count >= challenge.target || !fits(challenge)) return [];
    task.count += 1;
    return task.count >= challenge.target ? [challenge] : [];
  });
}

export const countGreatCast = (progress: Progress): Challenge[] =>
  count(progress, ({ measure }) => measure === 'great-cast');

/** `times` is the time of day and weather during the catch. */
export const countCatch = (progress: Progress, { species, weight, isTrophy }: CaughtFish, times: BiteTime[]): Challenge[] =>
  count(
    progress,
    ({ measure, fish, rarities, minWeight = 0, during, trophy }) =>
      measure !== 'great-cast' &&
      (!fish || fish === species.id) &&
      (!rarities || rarities.includes(species.rarity)) &&
      weight >= minWeight &&
      (!trophy || isTrophy) &&
      (!during || times.includes(during)),
  );

/** Losing a fish starts "in a row" challenges again, unless they are done. */
export function breakRow(progress: Progress): void {
  for (const task of allTasks(progress)) {
    const challenge = challengeOf(task);
    if (challenge?.measure === 'row' && task.count < challenge.target) task.count = 0;
  }
}
