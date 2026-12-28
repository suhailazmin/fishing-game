import { CONFIG } from '../config';
import type { World } from './world';
import type { Bait, CaughtFish, Collection, FishSpecies, PlaceId, Rarity, Spot, Tackle, WaterEffect } from './types';

/** Returns a number from 0 up to (not including) 1, like Math.random. */
export type Random = () => number;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const LUCKY: Rarity[] = ['rare', 'epic', 'legendary'];

function pickSpecies(
  castDistance: number,
  place: PlaceId,
  luck: number,
  { anyTime, likedBy }: Bait,
  world: World,
  random: Random,
): FishSpecies {
  const local = CONFIG.fish.filter((fish) => fish.place === place && (anyTime || world.isBiting(fish)));
  const { near, far } = CONFIG.rarityOdds;
  const oddsOf = (rarity: Rarity) => {
    const odds = lerp(near[rarity], far[rarity], castDistance);
    if (!LUCKY.includes(rarity)) return odds;
    // The bonus makes up for the times they stay away, so any-time bait goes without it.
    const isTimed = !anyTime && local.some((fish) => fish.rarity === rarity && fish.bites);
    return odds * luck * (isTimed ? CONFIG.timedBonus : 1);
  };
  const rarities = (Object.keys(near) as Rarity[]).filter((rarity) =>
    local.some((fish) => fish.rarity === rarity),
  );
  const total = rarities.reduce((sum, rarity) => sum + oddsOf(rarity), 0);

  let roll = random() * total;
  const rarity = rarities.find((r) => (roll -= oddsOf(r)) < 0) ?? rarities[0];

  /** How many times a fish is in the draw. */
  const shares = (fish: FishSpecies) => (world.isBiting(fish) ? 1 : CONFIG.awayBonus) * (likedBy?.includes(fish.id) ? CONFIG.likedBonus : 1);
  const options = local
    .filter((fish) => fish.rarity === rarity)
    .flatMap((fish) => Array<FishSpecies>(shares(fish)).fill(fish));
  const species = options[Math.floor(random() * options.length)];
  if (!species) throw new Error(`CONFIG.fish needs a fish that always bites in ${place}`);
  return species;
}

/** How big a fish is for its species: 0 is the lightest and 1 the heaviest. Trophies count as 1. */
export const sizeOf = ({ species, weight }: CaughtFish): number =>
  Math.min(1, (weight - species.weightMin) / (species.weightMax - species.weightMin));

/** Longer casts (`castDistance` nearer 1), luckier rods, lines and bait give better odds. `collection` decides which fish can be trophies. A school or a giant at `spot` decides the fish. */
export function rollFish(
  castDistance: number,
  place: PlaceId,
  { rod, line }: Tackle,
  bait: Bait,
  water: WaterEffect,
  world: World,
  collection: Collection,
  random: Random,
  spot: Spot | null = null,
): CaughtFish {
  const luck = rod.luck * line.luck * bait.luck * water.luck;
  const species = spot?.fish ?? pickSpecies(castDistance, place, luck, bait, world, random);
  const entry = collection.get(species.id);
  const { firstChance, nextChance, weight: heavier } = CONFIG.trophy;
  const trophyChance = entry ? (entry.trophies > 0 ? nextChance : firstChance) * bait.trophy * water.trophy : 0;
  const isTrophy = spot?.kind === 'giant' || random() < trophyChance;
  const curve = lerp(CONFIG.weightCurve.near, CONFIG.weightCurve.far, castDistance);
  const size = random() ** (curve / (bait.size * line.size * water.size));
  const weight = isTrophy
    ? species.weightMax * lerp(heavier[0], heavier[1], size)
    : lerp(species.weightMin, species.weightMax, size);
  return { species, weight: Math.round(weight * 100) / 100, isTrophy };
}
