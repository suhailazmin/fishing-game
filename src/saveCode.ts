import { collectionFrom, progressFrom } from './storage';
import type { Collection, Progress } from './game/types';

export interface SavedGame {
  collection: Collection;
  progress: Progress;
}

/** Starts every code, so other text is easy to tell apart. Raise the number if the format changes. */
const MARK = 'FL1';

/** A short number made from the text. It changes if any part of a code is missing or wrong. */
function checksum(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return (hash >>> 0).toString(36);
}

/** The whole game as plain data, for a save code or an online save. */
export const packGame = ({ collection, progress }: SavedGame) => ({ fish: Object.fromEntries(collection), progress });

/** Reads packed data. Returns null if it is not a saved game. */
export function unpackGame(saved: unknown): SavedGame | null {
  if (typeof saved !== 'object' || saved === null || !('fish' in saved) || !('progress' in saved)) return null;
  return { collection: collectionFrom(saved), progress: progressFrom(saved.progress) };
}

/**
 * A short mark that is the same for two games with the same fish, coins and things. The time of day and
 * the challenges and orders do not count, because they change without the player doing anything.
 * Nor do the tips already read, which are not worth a question. They go online with the next change.
 */
export function sameGameMark(game: SavedGame): string {
  // Reading it back puts everything in the same order.
  const tidy = unpackGame(JSON.parse(JSON.stringify(packGame(game)))) ?? game;
  const { clock: _clock, daily: _daily, weekly: _weekly, orders: _orders, movesSeen: _movesSeen, hats, hat, bobbers, bobber, decor, decorShown, tanks, tank, tankFish, tankDecor, tankDecorShown, tripBest, dailyTrip, dailyBest, ...rest } = tidy.progress;
  // Players without any keep the mark they had before these things existed. If not, the first
  // visit after that update could ask them to choose between two games.
  const style = hats.length > 1 || bobbers.length > 1 ? { hats, hat, bobbers, bobber } : {};
  const scene = decor.length > 0 ? { decor, decorShown } : {};
  const hasAquarium = tanks.length > 1 || tankFish.length > 0 || tankDecor.length > 0;
  const aquarium = hasAquarium ? { tanks, tank, tankFish, tankDecor, tankDecorShown } : {};
  const trips = Object.keys(tripBest).length > 0 ? { tripBest } : {};
  const today = dailyTrip ? { dailyTrip, dailyBest } : {};
  // The same for fish without a clean fight.
  const fish = [...tidy.collection].map(([id, { clean, ...entry }]) => [id, clean > 0 ? { ...entry, clean } : entry]);
  const text = JSON.stringify([fish, { ...rest, ...style, ...scene, ...aquarium, ...trips, ...today }]);
  return `${checksum(text)}.${text.length}`;
}

/** Packs the whole game into text. Chat apps read _ and * as styling, so a code never has them. */
export function toSaveCode(game: SavedGame): string {
  // Ids are plain letters and dashes, which is all btoa can take.
  const data = btoa(JSON.stringify(packGame(game))).replace(/=+$/, '');
  return `${MARK}-${checksum(data)}-${data}`;
}

/** Reads a code. Returns null if it is not one, or if part of it is missing. */
export function fromSaveCode(text: string): SavedGame | null {
  // Messages and emails can break a long code into lines.
  const [mark, sum, data, ...rest] = text.replace(/\s/g, '').split('-');
  if (mark !== MARK || !data || rest.length > 0 || sum !== checksum(data)) return null;
  try {
    return unpackGame(JSON.parse(atob(data)));
  } catch {
    return null;
  }
}
