import { CONFIG } from '../config';
import type { BiteTime, CaughtFish, Challenge, DailyTask, PlaceId, Progress } from './types';

const LEVELS = ['easy', 'medium', 'hard'] as const;
const DAY = 24 * 60 * 60 * 1000;

/** Today's date where the player is, like 2026-12-31. */
export function localDate(): string {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

export const challengeOf = ({ id }: DailyTask): Challenge | undefined =>
  CONFIG.challenges.find((challenge) => challenge.id === id);

/** Only asks for fish from places the player has opened. */
function isPossible({ fish }: Challenge, places: PlaceId[]): boolean {
  if (!fish) return true;
  const species = CONFIG.fish.find(({ id }) => id === fish);
  return species !== undefined && places.includes(species.place);
}

/** Picks one easy, one medium and one hard challenge. The date decides which, so they change every day. */
function tasksFor(date: string, places: PlaceId[]): DailyTask[] {
  const day = Math.floor(Date.parse(date) / DAY);
  return LEVELS.flatMap((level) => {
    const options = CONFIG.challenges.filter((option) => option.level === level && isPossible(option, places));
    const pick = options[day % options.length];
    return pick ? [{ id: pick.id, count: 0 }] : [];
  });
}

/** Starts new challenges when the date has changed. */
export function refreshDaily(progress: Progress, date: string): void {
  const { daily, places } = progress;
  if (daily.date === date && daily.tasks.length > 0) return;
  progress.daily = { date, seen: false, tasks: tasksFor(date, places) };
}

/** Counts one event for every open challenge it fits. Returns the challenges this finished. */
function count({ daily }: Progress, fits: (challenge: Challenge) => boolean): Challenge[] {
  return daily.tasks.flatMap((task) => {
    const challenge = challengeOf(task);
    if (!challenge || task.count >= challenge.target || !fits(challenge)) return [];
    task.count += 1;
    return task.count >= challenge.target ? [challenge] : [];
  });
}

export const countGreatCast = (progress: Progress): Challenge[] =>
  count(progress, ({ measure }) => measure === 'great-cast');

/** `times` is the time of day and weather during the catch. */
export const countCatch = (progress: Progress, { species, weight }: CaughtFish, times: BiteTime[]): Challenge[] =>
  count(
    progress,
    ({ measure, fish, rarities, minWeight = 0, during }) =>
      measure !== 'great-cast' &&
      (!fish || fish === species.id) &&
      (!rarities || rarities.includes(species.rarity)) &&
      weight >= minWeight &&
      (!during || times.includes(during)),
  );

/** Losing a fish starts "in a row" challenges again, unless they are done. */
export function breakRow({ daily }: Progress): void {
  for (const task of daily.tasks) {
    const challenge = challengeOf(task);
    if (challenge?.measure === 'row' && task.count < challenge.target) task.count = 0;
  }
}
