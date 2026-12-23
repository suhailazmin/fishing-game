import type { CatchRecord, CaughtFish, Collection } from './types';

/** Adds a catch and says whether it is a new species or a new heaviest fish. */
export function addCatch(collection: Collection, { species, weight }: CaughtFish): CatchRecord {
  const entry = collection.get(species.id);
  if (!entry) {
    collection.set(species.id, { count: 1, heaviest: weight });
    return 'new-species';
  }
  entry.count += 1;
  if (weight <= entry.heaviest) return 'none';
  entry.heaviest = weight;
  return 'new-heaviest';
}
