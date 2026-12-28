import { CONFIG } from './config';
import type { Volumes } from './audio/synth';
import type { Language } from './language';
import { checkBait, newProgress } from './game/progress';
import type { Challenge, Collection, CollectionEntry, Daily, DailyTrip, DecorSpec, Order, Orders, Progress, SoundMode, TripMark } from './game/types';

export const STORAGE_KEY = 'fishing-game.collection';
const VERSION = 1;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

function isEntry(value: unknown): value is Omit<CollectionEntry, 'trophies' | 'clean'> {
  return (
    isObject(value) &&
    Number.isInteger(value.count) &&
    (value.count as number) > 0 &&
    Number.isFinite(value.heaviest) &&
    (value.heaviest as number) > 0
  );
}

/** Builds a collection from saved data. Anything damaged is skipped, so the game always starts. */
export function collectionFrom(saved: unknown): Collection {
  const collection: Collection = new Map();
  if (!isObject(saved) || !isObject(saved.fish)) return collection;
  for (const { id } of CONFIG.fish) {
    const entry = saved.fish[id];
    if (!isEntry(entry)) continue;
    // Saves from before trophy fish existed have no number for them.
    const trophies = 'trophies' in entry && isCount(entry.trophies) ? Math.min(entry.count, entry.trophies) : 0;
    // The same for clean fights.
    const clean = 'clean' in entry && isCount(entry.clean) ? Math.min(entry.count, entry.clean) : 0;
    collection.set(id, { count: entry.count, heaviest: entry.heaviest, trophies, clean });
  }
  return collection;
}

export function loadCollection(): Collection {
  try {
    return collectionFrom(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'));
  } catch (error) {
    console.warn('Could not read the saved collection, starting empty.', error);
    return new Map();
  }
}

/** Returns false if it could not be saved, so the player can be told. */
export function saveCollection(collection: Collection): boolean {
  try {
    const data = { version: VERSION, fish: Object.fromEntries(collection) };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    // Storage can be full or blocked. The game still works, but will forget on reload.
    console.warn('Could not save the collection.', error);
    return false;
  }
}

export const PROGRESS_KEY = 'fishing-game.progress';

/** Keeps only the ids that exist in the game, and always the free first one. */
function ownedFrom<Id extends string>(saved: unknown, options: { id: Id }[]): Id[] {
  const list: unknown[] = Array.isArray(saved) ? saved : [];
  return options.filter(({ id }, i) => i === 0 || list.includes(id)).map(({ id }) => id);
}

/** The same for decorations, where nothing is free. Two boats would be in each other's way, so only the first is shown. */
function decorFrom(owned: unknown, shown: unknown): Pick<Progress, 'decor' | 'decorShown'> {
  const pick = (list: unknown, from: DecorSpec[]) => (Array.isArray(list) ? from.filter(({ id }) => list.includes(id)) : []);
  const decor = pick(owned, CONFIG.decor);
  const visible = pick(shown, decor);
  const boat = visible.find(({ isBoat }) => isBoat);
  const ids = (list: DecorSpec[]) => list.map(({ id }) => id);
  return { decor: ids(decor), decorShown: ids(visible.filter((item) => !item.isBoat || item === boat)) };
}

/** Returns null if anything is damaged, and the game then starts those challenges again. */
function dailyFrom(saved: unknown, challenges: Challenge[]): Daily | null {
  if (!isObject(saved) || typeof saved.date !== 'string' || !Array.isArray(saved.tasks)) return null;
  const tasks = saved.tasks.flatMap((task: unknown) => {
    if (!isObject(task) || !Number.isSafeInteger(task.count) || (task.count as number) < 0) return [];
    const challenge = challenges.find(({ id }) => id === task.id);
    return challenge ? [{ id: challenge.id, count: Math.min(challenge.target, task.count as number) }] : [];
  });
  return tasks.length === saved.tasks.length ? { date: saved.date, seen: saved.seen === true, tasks } : null;
}

/** Leaves out orders that are damaged. If none are left, new ones come. */
function ordersFrom(saved: unknown): Orders {
  if (!isObject(saved) || typeof saved.date !== 'string' || !Array.isArray(saved.list)) return newProgress().orders;
  const list = saved.list.flatMap((order: unknown): Order[] => {
    if (!isObject(order) || !isCount(order.minWeight)) return [];
    const villager = CONFIG.villagers.find(({ id }) => id === order.villager);
    const fish = CONFIG.fish.find(({ id }) => id === order.fish);
    if (!villager || !fish || order.minWeight > fish.weightMax) return [];
    return [{ villager: villager.id, fish: fish.id, minWeight: order.minWeight, isDone: order.isDone === true }];
  });
  return { date: saved.date, seen: saved.seen === true, list: list.slice(0, CONFIG.orders.count) };
}

const MARKS: TripMark[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'trophy', 'lost'];

/** Returns null if anything is damaged, and the player can then start the Daily Trip again. */
function dailyTripFrom(saved: unknown): DailyTrip | null {
  if (!isObject(saved) || typeof saved.date !== 'string' || !Array.isArray(saved.boosts) || !Array.isArray(saved.marks)) return null;
  const { used, points, row, bestFish } = saved;
  const marks = saved.marks.filter((mark): mark is TripMark => MARKS.includes(mark as TripMark));
  if (!isCount(used) || !isCount(points) || !isCount(row) || marks.length !== used) return null;
  const list: unknown[] = saved.boosts;
  const boosts = list.filter((id): id is string => CONFIG.trips.boosts.some((boost) => boost.id === id));
  const isKnown = isObject(bestFish) && CONFIG.fish.some(({ id }) => id === bestFish.id) && isCount(bestFish.points);
  const best = isKnown ? { id: bestFish.id as string, points: bestFish.points as number } : null;
  return { date: saved.date, used, boosts, points, row, bestFish: best, marks, isDone: saved.isDone === true };
}

/** Builds coins, rods, places and goals from saved data. Anything damaged falls back to a fresh start. */
export function progressFrom(saved: unknown): Progress {
  const progress = newProgress();
  if (!isObject(saved)) return progress;
  for (const name of ['coins', 'earned', 'greatCasts', 'streak', 'bestStreak', 'dailyBest'] as const) {
    const value = saved[name];
    if (Number.isSafeInteger(value) && (value as number) >= 0) progress[name] = value as number;
  }
  if (Number.isFinite(saved.clock) && (saved.clock as number) >= 0) progress.clock = saved.clock as number;
  progress.rods = ownedFrom(saved.rods, CONFIG.rods);
  // Saves from before reels and lines get the free ones.
  progress.reels = ownedFrom(saved.reels, CONFIG.reels);
  progress.lines = ownedFrom(saved.lines, CONFIG.lines);
  progress.hats = ownedFrom(saved.hats, CONFIG.hats);
  progress.bobbers = ownedFrom(saved.bobbers, CONFIG.bobbers);
  Object.assign(progress, decorFrom(saved.decor, saved.decorShown));
  progress.tanks = ownedFrom(saved.tanks, CONFIG.tanks);
  progress.tank = progress.tanks.find((id) => id === saved.tank) ?? progress.tank;
  // In the player's own order, because the first ones stay when the tank is too small.
  const tankFish: unknown[] = Array.isArray(saved.tankFish) ? saved.tankFish : [];
  progress.tankFish = [...new Set(tankFish)].filter((id): id is string => CONFIG.fish.some((fish) => fish.id === id));
  const things = (list: unknown) => CONFIG.tankDecor.map(({ id }) => id).filter((id) => Array.isArray(list) && list.includes(id));
  progress.tankDecor = things(saved.tankDecor);
  progress.tankDecorShown = things(saved.tankDecorShown).filter((id) => progress.tankDecor.includes(id));
  progress.places = ownedFrom(saved.places, CONFIG.places);
  progress.rod = progress.rods.find((id) => id === saved.rod) ?? progress.rod;
  progress.reel = progress.reels.find((id) => id === saved.reel) ?? progress.reel;
  progress.line = progress.lines.find((id) => id === saved.line) ?? progress.line;
  progress.hat = progress.hats.find((id) => id === saved.hat) ?? progress.hat;
  progress.bobber = progress.bobbers.find((id) => id === saved.bobber) ?? progress.bobber;
  progress.place = progress.places.find((id) => id === saved.place) ?? progress.place;
  // Saves from before coins were counted start from what the player has and what their rods and places cost.
  if (saved.earned === undefined) {
    const owned = [
      ...CONFIG.rods.filter(({ id }) => progress.rods.includes(id)),
      ...CONFIG.places.filter(({ id }) => progress.places.includes(id)),
    ];
    progress.earned = owned.reduce((sum, { price }) => sum + price, progress.coins);
  }
  const baits = isObject(saved.baits) ? saved.baits : {};
  for (const { id, price } of CONFIG.baits) {
    const count = baits[id];
    if (price > 0 && Number.isSafeInteger(count) && (count as number) > 0) progress.baits[id] = count as number;
  }
  if (typeof saved.bait === 'string' && progress.baits[saved.bait]) progress.bait = saved.bait;
  checkBait(progress);
  progress.daily = dailyFrom(saved.daily, CONFIG.challenges) ?? progress.daily;
  progress.weekly = dailyFrom(saved.weekly, CONFIG.weeklyChallenges) ?? progress.weekly;
  progress.orders = ordersFrom(saved.orders);
  const seen: unknown[] = Array.isArray(saved.movesSeen) ? saved.movesSeen : [];
  progress.movesSeen = CONFIG.moveTips.map(({ id }) => id).filter((id) => seen.includes(id));
  const best = isObject(saved.tripBest) ? saved.tripBest : {};
  for (const { id } of CONFIG.places) {
    const points = best[id];
    if (isCount(points) && points > 0) progress.tripBest[id] = points;
  }
  progress.dailyTrip = dailyTripFrom(saved.dailyTrip);
  const done: unknown[] = Array.isArray(saved.goalsDone) ? saved.goalsDone : [];
  progress.goalsDone = CONFIG.goals.filter(({ id }) => done.includes(id)).map(({ id }) => id);
  return progress;
}

export function loadProgress(): Progress {
  try {
    return progressFrom(JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? 'null'));
  } catch (error) {
    console.warn('Could not read the saved progress, starting fresh.', error);
    return newProgress();
  }
}

/** Returns false if it could not be saved, so the player can be told. */
export function saveProgress(progress: Progress): boolean {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ version: VERSION, ...progress }));
    return true;
  } catch (error) {
    console.warn('Could not save the progress.', error);
    return false;
  }
}

/**
 * Asks the browser not to clear the saved game by itself, for example when the device is low on space.
 * Most browsers decide without a question, and may say no. The player can still clear it.
 */
export async function askToKeepSaves(): Promise<void> {
  try {
    const { storage } = navigator;
    if (!(await storage.persisted())) await storage.persist();
  } catch {
    // Older browsers do not have this. The game is saved as before.
  }
}

const VOLUMES_KEY = 'fishing-game.volumes';

/** Full volume for anything missing or damaged. */
export function loadVolumes(): Volumes {
  let saved: unknown = null;
  try {
    saved = JSON.parse(localStorage.getItem(VOLUMES_KEY) ?? 'null');
  } catch {
    // Storage is blocked or damaged.
  }
  const volume = (value: unknown) => (isCount(value) && value <= 100 ? value : 100);
  const { music, effects, nature } = isObject(saved) ? saved : {};
  return { music: volume(music), effects: volume(effects), nature: volume(nature) };
}

export function saveVolumes(volumes: Volumes): void {
  try {
    localStorage.setItem(VOLUMES_KEY, JSON.stringify(volumes));
  } catch {
    // Not saved, so the choice only lasts until the page is reloaded.
  }
}

/** Kept on the device and not in the saved game, because a family can share one account or save code. */
const RELAXED_KEY = 'fishing-game.relaxed';

export function loadRelaxed(): boolean {
  try {
    return localStorage.getItem(RELAXED_KEY) === 'yes';
  } catch {
    return false;
  }
}

export function saveRelaxed(isRelaxed: boolean): void {
  try {
    localStorage.setItem(RELAXED_KEY, isRelaxed ? 'yes' : 'no');
  } catch {
    // Not saved, so the choice only lasts until the page is reloaded.
  }
}

const LANGUAGE_KEY = 'fishing-game.language';

/** The language the player picked. Until then, the one their device uses, if the game has it. */
export function loadLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    if (saved === 'en' || saved === 'ms') return saved;
  } catch {
    // Storage is blocked, so go by the device.
  }
  return /^ms\b/i.test(navigator.language) ? 'ms' : 'en';
}

export function saveLanguage(language: Language): void {
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // Not saved, so the choice only lasts until the page is reloaded.
  }
}

/** The name and the yes / no are from when there was only sound to switch off. */
const SOUND_KEY = 'fishing-game.muted';
const SOUND_WORDS: Record<SoundMode, string> = { sound: 'no', vibrate: 'vibrate', silent: 'yes' };

export function loadSoundMode(): SoundMode {
  try {
    const saved = localStorage.getItem(SOUND_KEY);
    if (saved === SOUND_WORDS.vibrate) return 'vibrate';
    return saved === SOUND_WORDS.silent ? 'silent' : 'sound';
  } catch {
    return 'sound';
  }
}

export function saveSoundMode(mode: SoundMode): void {
  try {
    localStorage.setItem(SOUND_KEY, SOUND_WORDS[mode]);
  } catch {
    // Not saved, so the choice only lasts until the page is reloaded.
  }
}
