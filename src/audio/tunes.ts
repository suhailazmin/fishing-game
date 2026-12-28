import type { PlaceId } from '../game/types';

/** What plays the melody. The notes under it are always plucked. */
export type Voice = 'flute' | 'strings' | 'squeezebox' | 'gongs';

/** A note and how many steps it lasts. Notes have piano numbers: 60 is middle C, and one more is half a tone up. 0 is a rest. */
export type Note = [pitch: number, steps: number];

export interface Bar {
  /** Four notes from low to high, which are plucked one by one. */
  chord: [number, number, number, number];
  /** Its steps add up to the length of the bar. */
  melody: Note[];
}

export interface Tune {
  voice: Voice;
  /** Seconds for one step. */
  step: number;
  /** Which note of the chord is plucked at each step of a bar, or null for none. */
  plucks: (0 | 1 | 2 | 3 | null)[];
  bars: Bar[];
}

/** One tune for each place, made for this game. No note is below 48, because phone speakers cannot play deeper ones. */
export const TUNES: Record<PlaceId, Tune> = {
  /** Calm and open: a bamboo flute over a sape, on the five notes sape players use. */
  lake: {
    voice: 'flute',
    step: 0.36,
    plucks: [0, null, 1, 2, 3, null, 2, 1],
    bars: [
      { chord: [50, 57, 62, 66], melody: [[78, 3], [76, 1], [74, 4]] },
      { chord: [59, 62, 66, 71], melody: [[71, 2], [74, 2], [76, 4]] },
      { chord: [55, 59, 62, 67], melody: [[78, 2], [81, 2], [78, 1], [76, 1], [74, 2]] },
      { chord: [57, 64, 69, 71], melody: [[76, 6], [0, 2]] },
      { chord: [50, 57, 62, 66], melody: [[81, 3], [78, 1], [76, 4]] },
      { chord: [55, 59, 62, 67], melody: [[74, 2], [76, 2], [71, 4]] },
      { chord: [57, 64, 69, 71], melody: [[69, 2], [71, 2], [74, 2], [76, 2]] },
      { chord: [50, 57, 62, 66], melody: [[74, 6], [0, 2]] },
    ],
  },
  /** Bright and bouncy, like a joget at a village party. */
  reef: {
    voice: 'strings',
    step: 0.2,
    plucks: [0, null, 2, 1, null, 3],
    bars: [
      { chord: [55, 62, 67, 71], melody: [[71, 2], [72, 1], [74, 3]] },
      { chord: [52, 59, 64, 67], melody: [[76, 2], [74, 1], [71, 3]] },
      { chord: [50, 57, 62, 66], melody: [[72, 2], [71, 1], [69, 3]] },
      { chord: [55, 62, 67, 71], melody: [[71, 3], [67, 3]] },
      { chord: [55, 62, 67, 71], melody: [[71, 2], [72, 1], [74, 3]] },
      { chord: [52, 59, 64, 67], melody: [[76, 2], [78, 1], [79, 3]] },
      { chord: [50, 57, 62, 66], melody: [[78, 2], [76, 1], [74, 2], [76, 1]] },
      { chord: [55, 62, 67, 71], melody: [[74, 6]] },
      { chord: [60, 64, 67, 72], melody: [[79, 3], [76, 3]] },
      { chord: [55, 62, 67, 71], melody: [[74, 2], [71, 1], [74, 3]] },
      { chord: [60, 64, 67, 72], melody: [[72, 2], [74, 1], [76, 3]] },
      { chord: [55, 62, 67, 71], melody: [[74, 6]] },
      { chord: [60, 64, 67, 72], melody: [[76, 2], [74, 1], [72, 3]] },
      { chord: [55, 62, 67, 71], melody: [[71, 2], [72, 1], [74, 3]] },
      { chord: [50, 57, 62, 66], melody: [[72, 1], [71, 1], [69, 1], [66, 3]] },
      { chord: [55, 62, 67, 71], melody: [[67, 4], [0, 2]] },
    ],
  },
  /** Slow and a little lonely, and it sways like the open sea. */
  ice: {
    voice: 'squeezebox',
    step: 0.42,
    plucks: [0, 1, 2, 3, 2, 1],
    bars: [
      { chord: [57, 64, 69, 72], melody: [[76, 4], [74, 2]] },
      { chord: [53, 60, 65, 69], melody: [[72, 3], [69, 3]] },
      { chord: [55, 62, 67, 71], melody: [[71, 2], [72, 2], [74, 2]] },
      { chord: [48, 55, 64, 67], melody: [[76, 6]] },
      { chord: [48, 55, 64, 67], melody: [[79, 4], [76, 2]] },
      { chord: [55, 62, 67, 71], melody: [[74, 3], [72, 3]] },
      { chord: [52, 59, 64, 67], melody: [[71, 2], [69, 2], [67, 2]] },
      { chord: [57, 64, 69, 72], melody: [[69, 5], [0, 1]] },
    ],
  },
  /** Strange and secret: small gongs, with notes close to those of a gamelan. */
  mangrove: {
    voice: 'gongs',
    step: 0.32,
    plucks: [0, 2, null, 3, 1, null, 2, 3],
    bars: [
      { chord: [52, 59, 64, 71], melody: [[71, 2], [72, 2], [71, 4]] },
      { chord: [52, 59, 64, 71], melody: [[67, 2], [65, 2], [64, 4]] },
      { chord: [53, 60, 65, 72], melody: [[0, 2], [72, 2], [76, 2], [77, 2]] },
      { chord: [48, 55, 60, 67], melody: [[76, 6], [0, 2]] },
      { chord: [52, 59, 64, 71], melody: [[77, 1], [76, 1], [72, 2], [71, 4]] },
      { chord: [53, 60, 65, 72], melody: [[72, 2], [67, 2], [65, 4]] },
      { chord: [48, 55, 60, 67], melody: [[64, 2], [65, 2], [67, 2], [71, 2]] },
      { chord: [52, 59, 64, 71], melody: [[64, 6], [0, 2]] },
    ],
  },
};
