import { CONFIG } from '../config';
import type { Collection, FishSpecies, Progress, TankSpec } from './types';

const [firstTank] = CONFIG.tanks;
if (!firstTank) throw new Error('CONFIG needs at least one tank');

export const currentTank = ({ tank }: Progress): TankSpec => CONFIG.tanks.find(({ id }) => id === tank) ?? firstTank;

/** Every fish the player can put in the tank, a page at a time. */
export const caughtFish = (collection: Collection): FishSpecies[] => CONFIG.fish.filter(({ id }) => collection.has(id));

export const tankSheetCount = (collection: Collection): number =>
  Math.max(1, Math.ceil(caughtFish(collection).length / CONFIG.tankSheet));

export const fishOnTankSheet = (collection: Collection, sheet: number): FishSpecies[] =>
  caughtFish(collection).slice(sheet * CONFIG.tankSheet, (sheet + 1) * CONFIG.tankSheet);

/** The fish in the tank now. After moving to a smaller tank, the last ones do not fit. */
export const fishInTank = (progress: Progress, collection: Collection): string[] =>
  progress.tankFish.filter((id) => collection.has(id)).slice(0, currentTank(progress).room);

/** Puts the best fish in an empty tank: trophies first, then the rarest. */
export function fillTank(progress: Progress, collection: Collection): void {
  const score = ({ id, rarity }: FishSpecies) => (collection.get(id)?.trophies ? 10 : 0) + CONFIG.rarityStars[rarity];
  progress.tankFish = caughtFish(collection)
    .sort((a, b) => score(b) - score(a))
    .slice(0, currentTank(progress).room)
    .map(({ id }) => id);
}

/** Puts a fish in the tank or takes it out. Returns false if the tank is full. */
export function toggleTankFish(progress: Progress, collection: Collection, id: string): boolean {
  const inside = fishInTank(progress, collection);
  const isInside = inside.includes(id);
  if (!isInside && (!collection.has(id) || inside.length >= currentTank(progress).room)) return false;
  progress.tankFish = isInside ? inside.filter((other) => other !== id) : [...inside, id];
  return true;
}
