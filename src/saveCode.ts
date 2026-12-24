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

/** Packs the whole game into text. Chat apps read _ and * as styling, so a code never has them. */
export function toSaveCode({ collection, progress }: SavedGame): string {
  // Ids are plain letters and dashes, which is all btoa can take.
  const data = btoa(JSON.stringify({ fish: Object.fromEntries(collection), progress })).replace(/=+$/, '');
  return `${MARK}-${checksum(data)}-${data}`;
}

/** Reads a code. Returns null if it is not one, or if part of it is missing. */
export function fromSaveCode(text: string): SavedGame | null {
  // Messages and emails can break a long code into lines.
  const [mark, sum, data, ...rest] = text.replace(/\s/g, '').split('-');
  if (mark !== MARK || !data || rest.length > 0 || sum !== checksum(data)) return null;
  try {
    const saved: unknown = JSON.parse(atob(data));
    if (typeof saved !== 'object' || saved === null || !('fish' in saved) || !('progress' in saved)) return null;
    return { collection: collectionFrom(saved), progress: progressFrom(saved.progress) };
  } catch {
    return null;
  }
}
