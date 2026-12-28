import { CONFIG } from '../config';
import type { DayPart, Phase, PlaceId } from '../game/types';
import { BED_NAMES, type Player, type Synth } from './synth';

/** Everything that decides what a place sounds like now. */
export interface Surroundings {
  place: PlaceId;
  part: DayPart;
  /** How hard it rains, from 0 to 1. */
  rain: number;
}

/** A sound that comes now and then. `pan` is where it comes from: -1 is left, 1 is right. */
interface Call {
  play: (synth: Player, pan: number) => void;
  /** When it can be heard. Always, if missing. */
  parts?: DayPart[];
  /** Animals mostly hide from the rain. */
  inRain: boolean;
  /** Bigger numbers come up more often. */
  often: number;
}

const between = (from: number, to: number): number => from + Math.random() * (to - from);
/** How loud the calls are. Their notes stay above 130 or so, because phone speakers cannot play deeper ones. */
const { callVolume: LOUD } = CONFIG.sound;

/** A small forest bird: a few quick notes that slide up. */
function songbird(synth: Player, pan: number): void {
  const pitch = between(2100, 3000);
  const notes = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < notes; i++) synth.tone({ from: pitch, to: pitch * 1.35, length: 0.09, volume: 0.7 * LOUD, delay: i * 0.15, pan });
}

/** A barbet, high in a tree: the same hollow note again and again. */
function barbet(synth: Player, pan: number): void {
  const pitch = between(680, 800);
  for (let i = 0; i < 9; i++) synth.tone({ from: pitch, to: pitch * 0.94, length: 0.11, volume: 0.7 * LOUD, delay: i * 0.27, pan });
}

/** A gibbon far away at dawn: long whoops that climb. */
function gibbon(synth: Player, pan: number): void {
  for (let i = 0; i < 6; i++) {
    const pitch = 520 + i * 55;
    synth.tone({ from: pitch, to: pitch * 1.6, length: 0.62 - i * 0.05, attack: 0.2, volume: 0.6 * LOUD, delay: i * 0.72 - i * i * 0.03, pan });
  }
}

/** Crickets: a fast, high trill. */
function crickets(synth: Player, pan: number): void {
  const pitch = between(3900, 4400);
  for (let trill = 0; trill < 3; trill++) {
    for (let i = 0; i < 6; i++) synth.tone({ from: pitch, length: 0.035, volume: 0.5 * LOUD, delay: trill * 0.75 + i * 0.065, pan });
  }
}

/** A frog, and sometimes another one that answers from the other side. */
function frogs(synth: Player, pan: number): void {
  const croak = (delay: number, pitch: number, side: number) => {
    for (let i = 0; i < 7; i++) synth.tone({ from: pitch, to: pitch * 0.85, length: 0.04, volume: 1.1 * LOUD, shape: 'triangle', delay: delay + i * 0.036, pan: side });
  };
  const pitch = between(260, 340);
  croak(0, pitch, pan);
  croak(0.5, pitch, pan);
  if (Math.random() < 0.6) croak(1.15, pitch * 0.8, -pan);
}

/** Burung tukang, the nightjar that sounds like a carpenter: tok, tok, tok. */
function nightjar(synth: Player, pan: number): void {
  const knocks = 4 + Math.floor(Math.random() * 5);
  for (let i = 0; i < knocks; i++) {
    synth.tone({ from: 1150, to: 720, length: 0.07, volume: 0.85 * LOUD, delay: i * 0.55, pan });
  }
}

/** A tokay gecko under a roof. It says its own name: to-kay, to-kay. */
function gecko(synth: Player, pan: number): void {
  for (let i = 0; i < 4; i++) {
    synth.tone({ from: 620, to: 880, length: 0.12, volume: 0.6 * LOUD, shape: 'triangle', delay: i * 0.75, pan });
    synth.tone({ from: 560, to: 330, length: 0.24, volume: 0.7 * LOUD, shape: 'triangle', delay: i * 0.75 + 0.17, pan });
  }
}

/** A wave that rolls up the beach and drains away. */
function beachWave(synth: Player, pan: number): void {
  synth.hiss({ from: 500, to: 1700, length: 2.6, attack: 1.5, volume: 2.4 * LOUD, pan: pan * 0.5 });
  synth.hiss({ from: 2600, to: 900, length: 2.8, attack: 0.5, volume: 0.6 * LOUD, filter: 'bandpass', delay: 1.6, pan: pan * 0.5 });
}

/** A fishing boat that passes far away, from one side to the other. */
function boat(synth: Player, pan: number): void {
  const beats = 58;
  for (let i = 0; i < beats; i++) {
    const along = i / (beats - 1);
    const near = Math.sin(along * Math.PI);
    synth.tone({ from: 235 + near * 15, to: 130, length: 0.09, volume: (0.1 + near * 1.1) * LOUD, shape: 'triangle', delay: i * 0.15, pan: pan * (1 - along * 2) });
  }
}

/** A sea eagle: a high whistle that falls. */
function seaEagle(synth: Player, pan: number): void {
  for (let i = 0; i < 3; i++) {
    synth.tone({ from: 2350 - i * 120, to: 1650 - i * 90, length: 0.34, attack: 0.05, volume: 0.5 * LOUD, delay: i * 0.42, pan });
  }
}

/** Terns that fish around the kelong: short, scratchy cries. */
function terns(synth: Player, pan: number): void {
  const cries = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < cries; i++) {
    const delay = i * between(0.26, 0.34);
    synth.tone({ from: 2700, to: 1900, length: 0.16, volume: 0.28 * LOUD, shape: 'sawtooth', delay, pan });
    synth.hiss({ from: 3400, to: 2400, length: 0.14, volume: 0.3 * LOUD, filter: 'bandpass', delay, pan });
  }
}

/** Old wood that bends as the sea pushes the poles: a row of tiny cracks that speeds up, then slows. */
function creak(synth: Player, pan: number): void {
  const pitch = between(380, 500);
  let delay = 0;
  for (let i = 0; i < 22; i++) {
    const along = i / 21;
    synth.tone({ from: pitch * (1 + along * 0.4), to: pitch * 0.8, length: 0.028, volume: (0.6 + Math.sin(along * Math.PI) * 1.1) * LOUD, shape: 'triangle', delay, pan });
    delay += 0.052 - Math.sin(along * Math.PI) * 0.026;
  }
}

/** Water that slaps the poles under the floor. */
function slap(synth: Player, pan: number): void {
  for (let i = 0; i < 2; i++) {
    synth.hiss({ from: 1500, to: 380, length: 0.45, attack: 0.03, volume: (3.4 - i * 1.4) * LOUD, delay: i * 0.5, pan });
    synth.tone({ from: 260, to: 130, length: 0.16, volume: (1.2 - i * 0.5) * LOUD, delay: i * 0.5, pan });
  }
}

/** A ship's horn, far out at sea. */
function shipHorn(synth: Player, pan: number): void {
  for (const pitch of [185, 277]) synth.tone({ from: pitch, to: pitch * 0.985, length: 2.6, attack: 0.5, volume: 0.6 * LOUD, shape: 'triangle', pan });
}

/** A snapping shrimp in the roots: tiny, dry pops. */
function shrimps(synth: Player, pan: number): void {
  let delay = 0;
  for (let i = 0; i < 9; i++) {
    synth.hiss({ from: 4200, to: 2200, length: 0.025, volume: between(0.6, 1.5) * LOUD, filter: 'bandpass', delay, pan });
    delay += between(0.05, 0.32);
  }
}

/** A collared kingfisher: a loud, harsh laugh. */
function kingfisher(synth: Player, pan: number): void {
  for (let i = 0; i < 6; i++) {
    synth.tone({ from: 1750, to: 1300, length: 0.09, volume: 0.42 * LOUD, shape: 'sawtooth', delay: i * 0.17, pan });
  }
}

/** Mud that bubbles as the water comes and goes. */
function mudBubbles(synth: Player, pan: number): void {
  const pops = 4 + Math.floor(Math.random() * 4);
  for (let i = 0; i < pops; i++) {
    const pitch = between(240, 420);
    synth.tone({ from: pitch, to: pitch * 1.9, length: 0.07, volume: 0.9 * LOUD, delay: i * between(0.12, 0.24), pan });
  }
}

const CALLS: Record<PlaceId, Call[]> = {
  lake: [
    { play: songbird, parts: ['dawn', 'day', 'evening'], inRain: false, often: 4 },
    { play: barbet, parts: ['dawn', 'day'], inRain: false, often: 2 },
    { play: gibbon, parts: ['dawn'], inRain: false, often: 2 },
    { play: crickets, parts: ['evening', 'night'], inRain: false, often: 4 },
    { play: nightjar, parts: ['evening', 'night'], inRain: false, often: 2 },
    { play: frogs, parts: ['evening', 'night'], inRain: true, often: 3 },
    { play: frogs, parts: ['dawn', 'day'], inRain: true, often: 0.5 },
  ],
  reef: [
    { play: beachWave, inRain: true, often: 4 },
    { play: boat, parts: ['dawn', 'day', 'evening'], inRain: false, often: 1.5 },
    { play: seaEagle, parts: ['dawn', 'day'], inRain: false, often: 1.5 },
    { play: songbird, parts: ['dawn', 'day'], inRain: false, often: 1 },
    { play: crickets, parts: ['night'], inRain: false, often: 2 },
    { play: gecko, parts: ['evening', 'night'], inRain: false, often: 1.5 },
  ],
  ice: [
    { play: creak, inRain: true, often: 3 },
    { play: slap, inRain: true, often: 4 },
    { play: terns, parts: ['dawn', 'day', 'evening'], inRain: false, often: 2.5 },
    { play: shipHorn, parts: ['dawn', 'evening', 'night'], inRain: true, often: 0.7 },
  ],
  mangrove: [
    { play: shrimps, inRain: true, often: 3 },
    { play: mudBubbles, inRain: true, often: 3 },
    { play: kingfisher, parts: ['dawn', 'day', 'evening'], inRain: false, often: 2.5 },
    { play: songbird, parts: ['dawn', 'day'], inRain: false, often: 1.5 },
    { play: boat, parts: ['dawn', 'day', 'evening'], inRain: false, often: 0.8 },
    { play: crickets, parts: ['evening', 'night'], inRain: false, often: 3 },
    { play: frogs, parts: ['evening', 'night'], inRain: true, often: 2 },
  ],
};

/** The sound of the place itself: a steady background, with animals, boats and waves now and then. */
export class Ambience {
  private nextCall = 3;
  private lastCall: Call | undefined;

  private readonly nature: Player;

  constructor(private readonly synth: Synth) {
    this.nature = synth.on('nature');
  }

  update(now: Surroundings, phase: Phase['kind'], time: number): void {
    const { place, part, rain } = now;
    const { beds, insects, monsoonWind, callGap } = CONFIG.sound;
    for (const name of BED_NAMES) {
      let level = beds[place][name] ?? 0;
      if (name === 'rain') level *= rain;
      if (name === 'insects') level *= insects[part] * (1 - rain);
      if (name === 'wind') level *= 1 + rain * monsoonWind;
      this.synth.setBed(name, level);
    }

    if (time < this.nextCall) return;
    // The bite and the fight have sounds of their own that the player must hear.
    if (phase === 'bite' || phase === 'reeling' || phase === 'caught') {
      this.nextCall = time + 2;
      return;
    }
    const call = this.pick(now);
    call?.play(this.nature, between(-0.8, 0.8));
    this.lastCall = call;
    this.nextCall = time + between(...callGap);
  }

  /** Picks a sound that fits the time and weather, but not the same one twice. */
  private pick({ place, part, rain }: Surroundings): Call | undefined {
    const calls = CALLS[place].filter((call) => (!call.parts || call.parts.includes(part)) && (call.inRain || rain < 0.3));
    const fresh = calls.filter((call) => call !== this.lastCall);
    const choices = fresh.length > 0 ? fresh : calls;
    let left = Math.random() * choices.reduce((sum, { often }) => sum + often, 0);
    return choices.find(({ often }) => (left -= often) < 0);
  }
}
