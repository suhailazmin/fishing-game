import { CONFIG } from '../config';
import { measureOf } from './goals';
import type { Collection, FishSpecies, MedalRecord, Progress } from './types';

/** From the lowest to the highest, in the same order as `medals` in the config. */
export const MEDALS = ['bronze', 'silver', 'gold'] as const;

/** How many medals a record has won, from 0 to 3. */
export const medalsWon = (record: MedalRecord, collection: Collection, progress: Progress): number =>
  record.medals.filter((target) => measureOf(record.measure, collection, progress) >= target).length;

/** The species of the heaviest fish caught. */
export function heaviestSpecies(collection: Collection): FishSpecies | undefined {
  const weightOf = ({ id }: FishSpecies) => collection.get(id)?.heaviest ?? 0;
  const caught = CONFIG.fish.filter(({ id }) => collection.has(id));
  return caught.sort((a, b) => weightOf(b) - weightOf(a))[0];
}

/** The rarest species caught. Of two that are equally rare, the one from the farther place. */
export function rarestSpecies(collection: Collection): FishSpecies | undefined {
  const { near } = CONFIG.rarityOdds;
  const caught = CONFIG.fish.filter(({ id }) => collection.has(id)).reverse();
  return caught.sort((a, b) => near[a.rarity] - near[b.rarity])[0];
}
