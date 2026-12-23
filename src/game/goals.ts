import { CONFIG } from '../config';
import type { Collection, Goal, Progress, Rarity } from './types';

const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

function countAtLeast(collection: Collection, lowest: Rarity): number {
  const from = RARITIES.indexOf(lowest);
  return CONFIG.fish
    .filter((fish) => RARITIES.indexOf(fish.rarity) >= from)
    .reduce((sum, fish) => sum + (collection.get(fish.id)?.count ?? 0), 0);
}

/** How far along a goal is, from 0 up to its target. */
export function goalProgress({ measure, target }: Goal, collection: Collection, progress: Progress): number {
  const value = () => {
    switch (measure) {
      case 'species':
        return collection.size;
      case 'trophies':
        return [...collection.values()].filter((entry) => entry.trophies > 0).length;
      case 'heaviest':
        return Math.max(0, ...[...collection.values()].map((entry) => entry.heaviest));
      case 'great-casts':
        return progress.greatCasts;
      case 'streak':
        return progress.bestStreak;
      case 'rods':
        return progress.rods.length;
      case 'places':
        return progress.places.length;
      default:
        return countAtLeast(collection, measure);
    }
  };
  return Math.min(target, value());
}

/** The goals to work on now: the first few that are not done. */
export const activeGoals = ({ goalsDone }: Progress): Goal[] =>
  CONFIG.goals.filter(({ id }) => !goalsDone.includes(id)).slice(0, CONFIG.goalsShown);
