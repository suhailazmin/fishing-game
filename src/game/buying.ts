import { CONFIG } from '../config';
import { baitLeft } from './progress';
import type { Progress, Shelf } from './types';

/** What a press on something would cost now, or null if it costs nothing, for example because the player owns it. */
export function costOf(progress: Progress, shelf: Shelf, id: string): { name: string; price: number } | null {
  const { rods, reels, lines, hats, bobbers, decor, tanks, tankDecor, places, baits } = CONFIG;
  if (shelf === 'bait') {
    const bait = baits.find((option) => option.id === id);
    // A bait in use can be topped up.
    return bait && bait.price > 0 && (progress.bait === id || baitLeft(progress, id) === 0) ? bait : null;
  }
  const shelves: Record<Exclude<Shelf, 'bait'>, [goods: { id: string; name: string; price: number }[], owned: string[]]> = {
    rods: [rods, progress.rods],
    reels: [reels, progress.reels],
    lines: [lines, progress.lines],
    style: [[...hats, ...bobbers], [...progress.hats, ...progress.bobbers]],
    decor: [decor, progress.decor],
    tanks: [tanks, progress.tanks],
    things: [tankDecor, progress.tankDecor],
    places: [places, progress.places],
  };
  const [goods, owned] = shelves[shelf];
  return owned.includes(id) ? null : (goods.find((option) => option.id === id) ?? null);
}
