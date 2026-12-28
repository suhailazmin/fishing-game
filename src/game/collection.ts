import type { CatchRecord, CaughtFish, Collection } from './types';

/** Adds a catch and says whether it is a new species, a trophy or a new heaviest fish. */
export function addCatch(collection: Collection, { species, weight, isTrophy }: CaughtFish, isClean: boolean): CatchRecord {
  const entry = collection.get(species.id);
  if (!entry) {
    collection.set(species.id, { count: 1, heaviest: weight, trophies: isTrophy ? 1 : 0, clean: isClean ? 1 : 0 });
    return 'new-species';
  }
  entry.count += 1;
  if (isClean) entry.clean += 1;
  const isHeaviest = weight > entry.heaviest;
  if (isHeaviest) entry.heaviest = weight;
  if (isTrophy) {
    entry.trophies += 1;
    return 'trophy';
  }
  return isHeaviest ? 'new-heaviest' : 'none';
}
