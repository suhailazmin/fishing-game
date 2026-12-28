import { CONFIG } from '../config';
import { totalShells } from './mastery';
import type { Collection, Goal, GoalMeasure, Progress, Rarity } from './types';

const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

function countAtLeast(collection: Collection, lowest: Rarity): number {
  const from = RARITIES.indexOf(lowest);
  return CONFIG.fish
    .filter((fish) => RARITIES.indexOf(fish.rarity) >= from)
    .reduce((sum, fish) => sum + (collection.get(fish.id)?.count ?? 0), 0);
}

/** What the player has reached so far. */
export function measureOf(measure: GoalMeasure, collection: Collection, progress: Progress): number {
  switch (measure) {
    case 'species':
      return collection.size;
    case 'trophies':
      return [...collection.values()].filter((entry) => entry.trophies > 0).length;
    case 'shells':
      return totalShells(collection);
    case 'trip':
      return Math.max(0, ...Object.values(progress.tripBest));
    case 'heaviest':
      return Math.max(0, ...[...collection.values()].map((entry) => entry.heaviest));
    case 'great-casts':
      return progress.greatCasts;
    case 'streak':
      return progress.bestStreak;
    case 'rods':
      return progress.rods.length;
    case 'gear':
      // Everyone has the free reel and line.
      return progress.reels.length + progress.lines.length - 2;
    case 'places':
      return progress.places.length;
    case 'rarest':
      return Math.max(0, ...CONFIG.fish.filter(({ id }) => collection.has(id)).map(({ rarity }) => RARITIES.indexOf(rarity) + 1));
    case 'earned':
      return progress.earned;
    default:
      return countAtLeast(collection, measure);
  }
}

/** How far along a goal is, from 0 up to its target. */
export const goalProgress = ({ measure, target }: Goal, collection: Collection, progress: Progress): number =>
  Math.min(target, measureOf(measure, collection, progress));

/** The goals to work on now: the first few that are not done. */
export const activeGoals = ({ goalsDone }: Progress): Goal[] =>
  CONFIG.goals.filter(({ id }) => !goalsDone.includes(id)).slice(0, CONFIG.goalsShown);
