import { CONFIG } from '../config';
import type { Collection, CollectionEntry, Fight, FishSpecies } from './types';

/** The five shells of a fish. The first one is for catching it at all. */
export type Shell = 'found' | 'regular' | 'heavy' | 'trophy' | 'clean';
export const SHELLS: Shell[] = ['found', 'regular', 'heavy', 'trophy', 'clean'];

/** The weight in kilograms that counts as heavy. Rounded like the fish themselves. */
export const heavyFrom = ({ weightMin, weightMax }: FishSpecies): number =>
  Math.round((weightMin + (weightMax - weightMin) * CONFIG.shells.heavyFrom) * 100) / 100;

/** The shells won for a fish. */
export function shellsOf(species: FishSpecies, entry: CollectionEntry | undefined): Shell[] {
  if (!entry) return [];
  const won: Record<Shell, boolean> = {
    found: true,
    regular: entry.count >= CONFIG.shells.catches[species.rarity],
    heavy: entry.heaviest >= heavyFrom(species),
    trophy: entry.trophies > 0,
    clean: entry.clean > 0,
  };
  return SHELLS.filter((shell) => won[shell]);
}

/** The first shell still to win, or undefined with all five. */
export const nextShell = (species: FishSpecies, entry: CollectionEntry | undefined): Shell | undefined => {
  const won = shellsOf(species, entry);
  return SHELLS.find((shell) => !won.includes(shell));
};

export const totalShells = (collection: Collection): number =>
  CONFIG.fish.reduce((sum, species) => sum + shellsOf(species, collection.get(species.id)).length, 0);

/** True if the line never came near snapping or slipping. */
export const isCleanFight = ({ worstDanger }: Fight): boolean => worstDanger <= CONFIG.shells.cleanDanger;
