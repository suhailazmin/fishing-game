import { CONFIG } from './config';
import { newProgress } from './game/progress';
import type { Collection, CollectionEntry, Daily, Progress } from './game/types';

export const STORAGE_KEY = 'fishing-game.collection';
const VERSION = 1;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

function isEntry(value: unknown): value is CollectionEntry {
  return (
    isObject(value) &&
    Number.isInteger(value.count) &&
    (value.count as number) > 0 &&
    Number.isFinite(value.heaviest) &&
    (value.heaviest as number) > 0
  );
}

/** Reads the saved collection. Anything damaged is skipped, so the game always starts. */
export function loadCollection(): Collection {
  const collection: Collection = new Map();
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!isObject(saved) || !isObject(saved.fish)) return collection;
    for (const { id } of CONFIG.fish) {
      const entry = saved.fish[id];
      if (isEntry(entry)) collection.set(id, { count: entry.count, heaviest: entry.heaviest });
    }
  } catch (error) {
    console.warn('Could not read the saved collection, starting empty.', error);
  }
  return collection;
}

export function saveCollection(collection: Collection): void {
  try {
    const data = { version: VERSION, fish: Object.fromEntries(collection) };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    // Storage can be full or blocked. The game still works, but will forget on reload.
    console.warn('Could not save the collection.', error);
  }
}

export const PROGRESS_KEY = 'fishing-game.progress';

/** Keeps only the ids that exist in the game, and always the free first one. */
function ownedFrom<Id extends string>(saved: unknown, options: { id: Id }[]): Id[] {
  const list: unknown[] = Array.isArray(saved) ? saved : [];
  return options.filter(({ id }, i) => i === 0 || list.includes(id)).map(({ id }) => id);
}

/** Returns null if anything is damaged, and the game then starts today's challenges again. */
function dailyFrom(saved: unknown): Daily | null {
  if (!isObject(saved) || typeof saved.date !== 'string' || !Array.isArray(saved.tasks)) return null;
  const tasks = saved.tasks.flatMap((task: unknown) => {
    if (!isObject(task) || !Number.isSafeInteger(task.count) || (task.count as number) < 0) return [];
    const challenge = CONFIG.challenges.find(({ id }) => id === task.id);
    return challenge ? [{ id: challenge.id, count: Math.min(challenge.target, task.count as number) }] : [];
  });
  return tasks.length === saved.tasks.length ? { date: saved.date, seen: saved.seen === true, tasks } : null;
}

/** Reads coins, rods, places and goals. Anything damaged falls back to a fresh start. */
export function loadProgress(): Progress {
  const progress = newProgress();
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? 'null');
    if (!isObject(saved)) return progress;
    for (const name of ['coins', 'greatCasts', 'streak', 'bestStreak'] as const) {
      const value = saved[name];
      if (Number.isSafeInteger(value) && (value as number) >= 0) progress[name] = value as number;
    }
    if (Number.isFinite(saved.clock) && (saved.clock as number) >= 0) progress.clock = saved.clock as number;
    progress.rods = ownedFrom(saved.rods, CONFIG.rods);
    progress.places = ownedFrom(saved.places, CONFIG.places);
    progress.rod = progress.rods.find((id) => id === saved.rod) ?? progress.rod;
    progress.place = progress.places.find((id) => id === saved.place) ?? progress.place;
    const baits = isObject(saved.baits) ? saved.baits : {};
    for (const { id, price } of CONFIG.baits) {
      const count = baits[id];
      if (price > 0 && Number.isSafeInteger(count) && (count as number) > 0) progress.baits[id] = count as number;
    }
    if (typeof saved.bait === 'string' && progress.baits[saved.bait]) progress.bait = saved.bait;
    progress.daily = dailyFrom(saved.daily) ?? progress.daily;
    const done: unknown[] = Array.isArray(saved.goalsDone) ? saved.goalsDone : [];
    progress.goalsDone = CONFIG.goals.filter(({ id }) => done.includes(id)).map(({ id }) => id);
  } catch (error) {
    console.warn('Could not read the saved progress, starting fresh.', error);
  }
  return progress;
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ version: VERSION, ...progress }));
  } catch (error) {
    console.warn('Could not save the progress.', error);
  }
}

const MUTED_KEY = 'fishing-game.muted';

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_KEY) === 'yes';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTED_KEY, muted ? 'yes' : 'no');
  } catch {
    // Not saved, so the choice only lasts until the page is reloaded.
  }
}
