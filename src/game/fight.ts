import { CONFIG } from '../config';
import type { Random } from './fish';
import type { CaughtFish, Fight, Range, RodSpec } from './types';

export type FightResult = 'ongoing' | 'landed' | 'snapped' | 'slipped';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const pick = ([min, max]: Range, random: Random) => lerp(min, max, random());

export function startFight(fish: CaughtFish, castDistance: number, random: Random): Fight {
  const { lineNear, lineFar, startTension } = CONFIG.reel;
  const line = lerp(lineNear, lineFar, castDistance);
  return {
    elapsed: 0,
    tension: startTension,
    line,
    startLine: line,
    pull: 0,
    bursting: false,
    burstStrength: 0,
    // Every fight opens with a calm moment, so the player can settle in.
    moodTimeLeft: pick(fish.species.fight.calmTime, random),
    sincePress: Infinity,
    sinceYank: Infinity,
    tightTime: 0,
    looseTime: 0,
  };
}

/** The player starts to reel again. Doing it too quickly yanks the line tighter. */
export function startReeling(fight: Fight): void {
  if (fight.sincePress < CONFIG.reel.yankGap) {
    fight.tension = Math.min(1, fight.tension + CONFIG.reel.yankTension);
    fight.sinceYank = 0;
  }
  fight.sincePress = 0;
}

/** Moves the fight forward and says how it stands. `reeling` is true while the player holds. */
export function updateFight(
  fight: Fight,
  fish: CaughtFish,
  rod: RodSpec,
  reeling: boolean,
  dt: number,
  random: Random,
): FightResult {
  const { reel } = CONFIG;
  const { species, weight } = fish;
  const style = species.fight;
  fight.elapsed += dt;
  fight.sincePress += dt;
  fight.sinceYank += dt;

  // Fish switch between calm moments and bursts. The style decides how long and how strong.
  fight.moodTimeLeft -= dt;
  if (fight.moodTimeLeft <= 0) {
    fight.bursting = !fight.bursting;
    fight.moodTimeLeft = pick(fight.bursting ? style.burstTime : style.calmTime, random);
    fight.burstStrength = pick(style.burstPull, random);
  }

  const size = (weight - species.weightMin) / (species.weightMax - species.weightMin);
  const tiredness = lerp(1, reel.tiredStrength, Math.min(1, fight.elapsed / style.tireTime));
  const targetPull =
    (style.steadyPull + (fight.bursting ? fight.burstStrength : 0)) *
    (1 + size * reel.heavyBonus) *
    rod.pull *
    tiredness;
  const pullStep = reel.pullRamp * dt;
  fight.pull += clamp(targetPull - fight.pull, -pullStep, pullStep);

  const tensionChange = (reeling ? reel.tensionRise : -reel.tensionFall) + fight.pull;
  fight.tension = clamp(fight.tension + tensionChange * dt, 0, 1);

  const lineChange = fight.pull * reel.runSpeed - (reeling ? reel.reelSpeed * rod.speed : 0);
  fight.line = clamp(fight.line + lineChange * dt, 0, fight.startLine);

  // Danger builds up while outside the safe zone and fades again inside it.
  fight.tightTime = Math.max(0, fight.tightTime + (fight.tension > reel.tightLimit ? dt : -dt));
  fight.looseTime = Math.max(0, fight.looseTime + (fight.tension < reel.looseLimit ? dt : -dt));

  if (fight.tightTime >= reel.snapTime) return 'snapped';
  if (fight.looseTime >= reel.slipTime) return 'slipped';
  return fight.line <= 0 ? 'landed' : 'ongoing';
}
