import { CONFIG } from '../config';
import type { World } from './world';
import type { CaughtFish, FishSpecies, PlaceId, Rarity, RodSpec } from './types';

/** Returns a number from 0 up to (not including) 1, like Math.random. */
export type Random = () => number;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const LUCKY: Rarity[] = ['rare', 'epic', 'legendary'];

function pickSpecies(castDistance: number, place: PlaceId, luck: number, world: World, random: Random): FishSpecies {
  const local = CONFIG.fish.filter((fish) => fish.place === place && world.isBiting(fish));
  const { near, far } = CONFIG.rarityOdds;
  const oddsOf = (rarity: Rarity) => {
    const odds = lerp(near[rarity], far[rarity], castDistance);
    if (!LUCKY.includes(rarity)) return odds;
    const isTimed = local.some((fish) => fish.rarity === rarity && fish.bites);
    return odds * luck * (isTimed ? CONFIG.timedBonus : 1);
  };
  const rarities = (Object.keys(near) as Rarity[]).filter((rarity) =>
    local.some((fish) => fish.rarity === rarity),
  );
  const total = rarities.reduce((sum, rarity) => sum + oddsOf(rarity), 0);

  let roll = random() * total;
  const rarity = rarities.find((r) => (roll -= oddsOf(r)) < 0) ?? rarities[0];

  const options = local.filter((fish) => fish.rarity === rarity);
  const species = options[Math.floor(random() * options.length)];
  if (!species) throw new Error(`CONFIG.fish needs a fish that always bites in ${place}`);
  return species;
}

/** Longer casts (`castDistance` nearer 1) and luckier rods give better odds. */
export function rollFish(
  castDistance: number,
  place: PlaceId,
  { luck }: RodSpec,
  world: World,
  random: Random,
): CaughtFish {
  const species = pickSpecies(castDistance, place, luck, world, random);
  const size = random() ** lerp(CONFIG.weightCurve.near, CONFIG.weightCurve.far, castDistance);
  const weight = species.weightMin + (species.weightMax - species.weightMin) * size;
  return { species, weight: Math.round(weight * 100) / 100 };
}
