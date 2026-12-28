import { CONFIG } from '../config';
import type { Random } from './fish';
import type { Collection, EventKind, FishSpecies, PlaceId, Rarity, Spot, WaterEffect } from './types';
import type { World } from './world';

/** Picks the next spot worth aiming for. Tasik Rimba always has one, and golden water can turn up anywhere. `golden` is how many times more often. */
export function newSpot(place: PlaceId, random: Random, golden = 1): Spot | null {
  const { goldenChance, from, to } = CONFIG.waters.spot;
  const kind = random() < goldenChance * golden ? 'golden' : place === 'lake' ? 'lily' : null;
  return kind && { kind, at: from + (to - from) * random(), casts: 1 };
}

/** The same thing after a cast. It has moved, and it is gone after its last cast. */
export function moveSpot(spot: Spot | null, random: Random): Spot | null {
  if (!spot || spot.casts <= 1) return null;
  const { from, to } = CONFIG.waters.spot;
  return { ...spot, at: from + (to - from) * random(), casts: spot.casts - 1 };
}

/** Picks one, where a higher weight is more likely. */
function pickWeighted<Item>(items: Item[], weightOf: (item: Item) => number, random: Random): Item | undefined {
  let roll = random() * items.reduce((sum, item) => sum + weightOf(item), 0);
  return items.find((item) => (roll -= weightOf(item)) < 0);
}

/** Now and then, a rare event after a catch. */
export function newEvent(place: PlaceId, collection: Collection, world: World, random: Random): Spot | null {
  const { events, waters, rarityOdds } = CONFIG;
  const catches = [...collection.values()].reduce((sum, { count }) => sum + count, 0);
  if (catches < events.firstCatches || random() >= events.chance) return null;
  const local = CONFIG.fish.filter((fish) => fish.place === place && world.isBiting(fish));
  const swimming: Record<EventKind, FishSpecies[]> = {
    school: local.filter(({ rarity }) => events.schoolRarities.includes(rarity)),
    box: [],
    // Trophies are always of a kind the player knows.
    giant: local.filter(({ id, weightMax }) => collection.has(id) && weightMax >= events.giantFrom),
  };
  const kinds = (Object.keys(events.odds) as EventKind[]).filter((kind) => kind === 'box' || swimming[kind].length > 0);
  const kind = pickWeighted(kinds, (option) => events.odds[option], random);
  if (!kind) return null;
  const options = swimming[kind];
  const alike = (rarity: Rarity) => options.filter((fish) => fish.rarity === rarity).length;
  const isNeeded = ({ id }: FishSpecies) => (kind === 'giant' ? !collection.get(id)?.trophies : !collection.has(id));
  const weightOf = (fish: FishSpecies) => (rarityOdds.far[fish.rarity] / alike(fish.rarity)) * (isNeeded(fish) ? events.needed : 1);
  const fish = pickWeighted(options, weightOf, random);
  const { from, to } = waters.spot;
  return { kind, at: from + (to - from) * random(), casts: events.casts[kind], fish };
}

const EVENTS: Spot['kind'][] = ['school', 'box', 'giant'];
export const isEvent = (spot: Spot | null): spot is Spot & { kind: EventKind } => spot !== null && EVENTS.includes(spot.kind);

/** `distance` is how far the cast went, from 0 to 1. On the kelong it is how deep. */
export const isOnSpot = (spot: Spot | null, distance: number): spot is Spot =>
  spot !== null && Math.abs(distance - spot.at) <= CONFIG.waters.spot.reach;

/** Paya Bakau: the part of the power bar where the fish are at this tide. */
export function tideSpot(tide: number): number {
  const { high, low } = CONFIG.waters.tide;
  return low + (high - low) * tide;
}

/**
 * How good a cast is, from 0 to 1. Longer is better, but at Paya Bakau it must land where the tide has taken the fish.
 * Anything else worth aiming for is good wherever it is.
 */
export function castQuality(place: PlaceId, distance: number, spot: Spot | null, tide: number): number {
  if (place !== 'mangrove') return distance;
  const quality = Math.max(0, 1 - Math.abs(distance - tideSpot(tide)) / CONFIG.waters.tide.falloff);
  return isOnSpot(spot, distance) ? Math.max(quality, distance) : quality;
}

/** Whether to praise and count the cast. At Paya Bakau it has to land where the fish are. */
export const isGreatCast = (place: PlaceId, distance: number, tide: number): boolean =>
  place === 'mangrove' ? Math.abs(distance - tideSpot(tide)) <= CONFIG.waters.tide.reach : distance >= CONFIG.cast.greatPower;

/** How the place, the weather and the spot change what bites. */
export function waterEffect(place: PlaceId, distance: number, spot: Spot | null, world: World): WaterEffect {
  const { waters } = CONFIG;
  const isRaining = world.weather === 'rain';
  const effects: Partial<WaterEffect>[] = [];
  if (spot && spot.kind !== 'box') effects.push(waters[spot.kind]);
  if (isRaining) effects.push({ wait: waters.rainWait });
  if (place === 'lake' && world.part === 'dawn') effects.push({ luck: waters.dawnLuck });
  if (place === 'reef' && distance >= waters.deepFrom) effects.push({ size: waters.deepSize });
  if (place === 'ice') {
    effects.push({ size: 1 + (waters.iceDepthSize - 1) * distance });
    if (isRaining) effects.push({ size: waters.stormSize });
  }
  const total: WaterEffect = { luck: 1, size: 1, trophy: 1, wait: 1 };
  for (const effect of effects) {
    for (const key of Object.keys(effect) as (keyof WaterEffect)[]) total[key] *= effect[key] ?? 1;
  }
  return total;
}
