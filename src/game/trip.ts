import { CONFIG } from '../config';
import { sizeOf, type Random } from './fish';
import type { Boost, BoostPoints, CaughtFish, Collection, PlaceId, Rarity, Tackle, Trip } from './types';

const RARE: Rarity[] = ['rare', 'epic', 'legendary'];

/** How many more fish to catch before trips open. */
export const catchesToTrips = (collection: Collection): number =>
  Math.max(0, CONFIG.trips.from - [...collection.values()].reduce((sum, { count }) => sum + count, 0));

export const newTrip = (place: PlaceId, best: number): Trip => ({
  place, casts: CONFIG.trips.casts, used: 0, boosts: [], points: 0, row: 0, bestFish: null, before: best, marks: [], daily: null, askedToEnd: 0,
});

const boostsOf = ({ boosts }: Trip): Boost[] => CONFIG.trips.boosts.filter(({ id }) => boosts.includes(id));

/** All the boosts of a trip together, for one of the things they change. */
export const boostTotal = (trip: Trip | null, key: 'luck' | 'size' | 'trophy' | 'pull' | 'snap' | 'hook' | 'golden'): number =>
  trip ? boostsOf(trip).reduce((total, boost) => total * (boost[key] ?? 1), 1) : 1;

/** The player's own tackle, changed by the boosts. */
export const boostTackle = ({ rod, reel, line }: Tackle, trip: Trip): Tackle => ({
  rod: { ...rod, pull: rod.pull * boostTotal(trip, 'pull') },
  reel,
  line: {
    ...line,
    luck: line.luck * boostTotal(trip, 'luck'),
    size: line.size * boostTotal(trip, 'size'),
    snap: line.snap * boostTotal(trip, 'snap'),
  },
});

export const isOver = ({ used, casts }: Trip): boolean => used >= casts;

/** True when it is time to pick the next boost. */
export const isBoostDue = ({ boosts, used }: Trip): boolean =>
  boosts.length < CONFIG.trips.boostAt.filter((at) => used >= at).length;

/** Some boosts to pick from, all different, and none the player has already. */
export function offerBoosts({ boosts }: Trip, random: Random): Boost[] {
  const left = CONFIG.trips.boosts.filter(({ id }) => !boosts.includes(id));
  const offers: Boost[] = [];
  while (offers.length < CONFIG.trips.offers && left.length > 0) {
    offers.push(...left.splice(Math.floor(random() * left.length), 1));
  }
  return offers;
}

export function addBoost(trip: Trip, { id, casts = 0 }: Boost): void {
  trip.boosts.push(id);
  trip.casts += casts;
}

/** What a fish scores now, before it is counted. */
export function pointsFor(trip: Trip, fish: CaughtFish, isClean: boolean): number {
  const { points, trophyPoints, cleanPoints, rowPoints } = CONFIG.trips;
  const { species, isTrophy } = fish;
  const boosts = boostsOf(trip);
  const fits: Record<keyof BoostPoints, boolean> = {
    all: true,
    common: species.rarity === 'common',
    rare: RARE.includes(species.rarity),
    trophy: isTrophy,
    plain: !isTrophy,
    clean: isClean,
    messy: !isClean,
    last: isOver(trip),
    early: !isOver(trip),
  };
  let times = isTrophy ? trophyPoints : 1;
  if (isClean) times *= cleanPoints;
  times *= 1 + trip.row * boosts.reduce((most, { row }) => row ?? most, rowPoints);
  for (const boost of boosts) {
    for (const key of Object.keys(boost.points ?? {}) as (keyof BoostPoints)[]) {
      if (fits[key]) times *= boost.points?.[key] ?? 1;
    }
  }
  return Math.round(points[species.rarity] * (1 + sizeOf(fish)) * times);
}

/** Adds a catch to the score, and returns its points. */
export function countForTrip(trip: Trip, fish: CaughtFish, isClean: boolean): number {
  const points = pointsFor(trip, fish, isClean);
  trip.points += points;
  trip.row += 1;
  // It was marked as lost when the cast began.
  trip.marks[trip.marks.length - 1] = fish.isTrophy ? 'trophy' : fish.species.rarity;
  if (points > (trip.bestFish?.points ?? 0)) trip.bestFish = { id: fish.species.id, points };
  return points;
}

/** Uses up a cast. Until a fish is landed, it counts as lost. */
export function useCast(trip: Trip): void {
  trip.used += 1;
  trip.marks.push('lost');
}
