import { CONFIG } from '../config';
import type { Random } from './fish';
import type { PlaceId, Spot, WaterEffect } from './types';
import type { World } from './world';

/** Picks the next spot worth aiming for. Tasik Rimba always has one, and golden water can turn up anywhere. */
export function newSpot(place: PlaceId, random: Random): Spot | null {
  const { goldenChance, from, to } = CONFIG.waters.spot;
  const kind = random() < goldenChance ? 'golden' : place === 'lake' ? 'lily' : null;
  return kind && { kind, at: from + (to - from) * random() };
}

/** `distance` is how far the cast went, from 0 to 1. On the kelong it is how deep. */
export const isOnSpot = (spot: Spot | null, distance: number): spot is Spot =>
  spot !== null && Math.abs(distance - spot.at) <= CONFIG.waters.spot.reach;

/** How the place, the weather and the spot change what bites. */
export function waterEffect(place: PlaceId, distance: number, spot: Spot | null, world: World): WaterEffect {
  const { waters } = CONFIG;
  const isRaining = world.weather === 'rain';
  const effects: Partial<WaterEffect>[] = [];
  if (spot) effects.push(waters[spot.kind]);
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
