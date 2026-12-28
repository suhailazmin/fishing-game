import { CONFIG } from '../config';
import type { Random } from './fish';
import { addBoost, newTrip } from './trip';
import type { Boost, Collection, DailyTrip, PlaceId, Tackle, Trip } from './types';
import { World } from './world';

const DAY = 24 * 60 * 60 * 1000;

/** Always gives the same numbers for the same text, on every device. */
export function randomFrom(text: string): Random {
  let seed = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) seed = Math.imul(seed ^ text.charCodeAt(i), 0x01000193);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Every place has its turn, also for players who have not opened it. */
export function dailyPlace(date: string): PlaceId {
  const day = Math.floor(Date.parse(date) / DAY);
  return CONFIG.places[day % CONFIG.places.length]?.id ?? 'lake';
}

/** A time of day and weather that do not change during the trip. */
export function dailyWorld(date: string): World {
  const random = randomFrom(`${date} world`);
  const world = new World(random() * CONFIG.scenery.dayLength, random);
  world.isStill = true;
  if (random() < CONFIG.trips.daily.rainChance) Object.assign(world, { weather: 'rain', rain: 1 });
  return world;
}

const find = <Item extends { id: string }>(items: Item[], id: string): Item => {
  const item = items.find((option) => option.id === id);
  if (!item) throw new Error(`CONFIG has no ${id} for the daily trip`);
  return item;
};

/** What everyone borrows. */
export const dailyTackle = (): Tackle => {
  const { rod, reel, line } = CONFIG.trips.daily;
  return { rod: find(CONFIG.rods, rod), reel: find(CONFIG.reels, reel), line: find(CONFIG.lines, line) };
};

/** As if every fish was caught before, so trophies are as common for everyone. */
export const everyFish: Collection = new Map(
  CONFIG.fish.map(({ id, weightMax }) => [id, { count: 1, heaviest: weightMax, trophies: 1, clean: 1 }]),
);

/** The boosts of a day to pick from. They are all different, so they do not depend on what the player picked before. */
export function dailyOffers(date: string, { boosts }: Trip): Boost[] {
  const random = randomFrom(`${date} boosts`);
  const left = [...CONFIG.trips.boosts];
  const mixed: Boost[] = [];
  while (left.length > 0) mixed.push(...left.splice(Math.floor(random() * left.length), 1));
  const { offers } = CONFIG.trips;
  return mixed.slice(boosts.length * offers, (boosts.length + 1) * offers);
}

/** Starts the trip of a day, or goes on where the player stopped. */
export function openDailyTrip(date: string, saved: DailyTrip | null, best: number): Trip {
  const trip: Trip = { ...newTrip(dailyPlace(date), best), daily: date };
  if (saved?.date !== date) return trip;
  for (const boost of CONFIG.trips.boosts) if (saved.boosts.includes(boost.id)) addBoost(trip, boost);
  const { used, points, row, bestFish, marks } = saved;
  return Object.assign(trip, { boosts: [...saved.boosts], used, points, row, bestFish, marks: [...marks] });
}

/** What is saved of the trip after each step. */
export const keepDailyTrip = ({ daily, used, boosts, points, row, bestFish, marks }: Trip, isDone: boolean): DailyTrip => ({
  date: daily ?? '', used, boosts: [...boosts], points, row, bestFish: bestFish && { ...bestFish }, marks: [...marks], isDone,
});
