import { CONFIG } from '../config';
import type { CaughtFish, Landing } from './types';

/** How a catch is shown. A trophy of any species gets the biggest landing. */
export const landingOf = ({ species, isTrophy }: CaughtFish): Landing =>
  CONFIG.landings[isTrophy ? 'legendary' : species.rarity];

/** Beats are the stars that light up on the card, and then the cup of a trophy. */
const beatCount = ({ species, isTrophy }: CaughtFish): number =>
  CONFIG.rarityStars[species.rarity] + (isTrophy ? 1 : 0);

/** Seconds after landing when a beat comes. The first one is 1. */
export function beatTime(caught: CaughtFish, beat: number): number {
  const { card, firstBeat, beatGap } = landingOf(caught);
  return card + firstBeat + (beat - 1) * beatGap;
}

/** When the last beat has come, so everything is on the card. */
export const fullTime = (caught: CaughtFish): number => beatTime(caught, beatCount(caught));

/** When a press moves on to the next cast. */
export const readyTime = (caught: CaughtFish): number => fullTime(caught) + landingOf(caught).rest;

/** What happened between two moments of a landing. Sound, vibration and drawing all use this, so they stay together. */
export interface LandingMoment {
  cardOpened: boolean;
  /** The newest beat, or 0 for none. Skipping ahead passes several at once. */
  beat: number;
  isLastBeat: boolean;
}

export function landingMoment(caught: CaughtFish, before: number, now: number): LandingMoment {
  const passed = (at: number) => before < at && now >= at;
  const last = beatCount(caught);
  let beat = 0;
  for (let i = 1; i <= last; i++) if (passed(beatTime(caught, i))) beat = i;
  return { cardOpened: passed(landingOf(caught).card), beat, isLastBeat: beat === last };
}
