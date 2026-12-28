import { CONFIG } from '../config';
import { sizeOf } from './fish';
import type { Bait, CaughtFish, Place, PlaceId, Progress, Tackle } from './types';

const [firstRod] = CONFIG.rods;
const [firstReel] = CONFIG.reels;
const [firstLine] = CONFIG.lines;
const [firstHat] = CONFIG.hats;
const [firstBobber] = CONFIG.bobbers;
const [firstPlace] = CONFIG.places;
const [firstBait] = CONFIG.baits;
const [firstTank] = CONFIG.tanks;
if (!firstRod || !firstReel || !firstLine || !firstHat || !firstBobber || !firstPlace || !firstBait || !firstTank) {
  throw new Error('CONFIG needs at least one rod, reel, line, hat, bobber, place, bait and tank');
}

/** The Worm. It is also the only bait on fishing trips. */
export const freeBait: Bait = firstBait;

export const newProgress = (): Progress => ({
  coins: 0,
  earned: 0,
  rods: [firstRod.id],
  rod: firstRod.id,
  reels: [firstReel.id],
  reel: firstReel.id,
  lines: [firstLine.id],
  line: firstLine.id,
  hats: [firstHat.id],
  hat: firstHat.id,
  bobbers: [firstBobber.id],
  bobber: firstBobber.id,
  decor: [],
  decorShown: [],
  tanks: [firstTank.id],
  tank: firstTank.id,
  tankFish: [],
  tankDecor: [],
  tankDecorShown: [],
  bait: firstBait.id,
  baits: {},
  places: [firstPlace.id],
  place: firstPlace.id,
  goalsDone: [],
  daily: { date: '', seen: false, tasks: [] },
  weekly: { date: '', seen: false, tasks: [] },
  orders: { date: '', seen: false, list: [] },
  clock: 0,
  greatCasts: 0,
  streak: 0,
  bestStreak: 0,
  movesSeen: [],
  tripBest: {},
  dailyTrip: null,
  dailyBest: 0,
});

export const currentTackle = (progress: Progress): Tackle => ({
  rod: CONFIG.rods.find(({ id }) => id === progress.rod) ?? firstRod,
  reel: CONFIG.reels.find(({ id }) => id === progress.reel) ?? firstReel,
  line: CONFIG.lines.find(({ id }) => id === progress.line) ?? firstLine,
});

export const currentBait = (progress: Progress): Bait =>
  CONFIG.baits.find(({ id }) => id === progress.bait) ?? firstBait;

/** The bait that is sold and works in a place. */
export const baitsAt = (here: PlaceId): Bait[] => CONFIG.baits.filter(({ place }) => !place || place === here);

/** The bait a fish likes best. */
export const favouriteBait = (fish: string): Bait | undefined => CONFIG.baits.find(({ likedBy }) => likedBy?.includes(fish));

/** Takes the free bait if the one in use is from another place. What is left of that one stays with the player. */
export const checkBait = (progress: Progress): void => {
  if (!baitsAt(progress.place).some(({ id }) => id === progress.bait)) progress.bait = firstBait.id;
};

/** How many of a bait are left. The free one never runs out. */
export const baitLeft = ({ baits }: Progress, id: string): number => (id === firstBait.id ? Infinity : (baits[id] ?? 0));

/** Takes one of the bait in use. Goes back to the free one when it was the last. */
export const useBait = (progress: Progress): void => {
  const { bait, baits } = progress;
  if (bait === firstBait.id) return;
  baits[bait] = Math.max(0, (baits[bait] ?? 0) - 1);
  if (baits[bait] === 0) progress.bait = firstBait.id;
};

const findPlace = (id: PlaceId): Place => CONFIG.places.find((place) => place.id === id) ?? firstPlace;

export const currentPlace = (progress: Progress): Place => findPlace(progress.place);

/** How many percent more the next fish sells for, after this many in a row. */
export function streakBonus(streak: number): number {
  const { percent, most } = CONFIG.coins.streak;
  return Math.min(most, Math.max(0, streak - 1) * percent);
}

/** The price with the bonus. Rounded up, so that it is always at least a coin. */
export const withBonus = (coins: number, percent: number): number => coins + Math.ceil((coins * percent) / 100);

/** What a fish sells for. Rare and heavy fish are worth more, and so are far-away places. */
export function coinsFor(fish: CaughtFish): number {
  const { species, isTrophy } = fish;
  const { rarityValue, heavyBonus } = CONFIG.coins;
  const trophyBonus = isTrophy ? CONFIG.trophy.coins : 1;
  const value = rarityValue[species.rarity] * (1 + sizeOf(fish) * heavyBonus) * trophyBonus;
  return Math.round(value * findPlace(species.place).coinBonus);
}
