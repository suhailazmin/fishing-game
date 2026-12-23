import { CONFIG } from '../config';
import type { CaughtFish, Place, PlaceId, Progress, RodSpec } from './types';

const [firstRod] = CONFIG.rods;
const [firstPlace] = CONFIG.places;
if (!firstRod || !firstPlace) throw new Error('CONFIG needs at least one rod and one place');

export const newProgress = (): Progress => ({
  coins: 0,
  rods: [firstRod.id],
  rod: firstRod.id,
  places: [firstPlace.id],
  place: firstPlace.id,
  goalsDone: [],
  daily: { date: '', seen: false, tasks: [] },
  clock: 0,
  greatCasts: 0,
  streak: 0,
  bestStreak: 0,
});

export const currentRod = (progress: Progress): RodSpec =>
  CONFIG.rods.find(({ id }) => id === progress.rod) ?? firstRod;

const findPlace = (id: PlaceId): Place => CONFIG.places.find((place) => place.id === id) ?? firstPlace;

export const currentPlace = (progress: Progress): Place => findPlace(progress.place);

/** What a fish sells for. Rare and heavy fish are worth more, and so are far-away places. */
export function coinsFor({ species, weight }: CaughtFish): number {
  const size = (weight - species.weightMin) / (species.weightMax - species.weightMin);
  const { rarityValue, heavyBonus } = CONFIG.coins;
  return Math.round(rarityValue[species.rarity] * (1 + size * heavyBonus) * findPlace(species.place).coinBonus);
}
