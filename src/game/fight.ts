import { CONFIG } from '../config';
import { sizeOf, type Random } from './fish';
import type { CaughtFish, Fight, FightMove, PlaceId, Range, Tackle } from './types';

export type FightResult = 'ongoing' | 'landed' | 'snapped' | 'slipped';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const pick = ([min, max]: Range, random: Random) => lerp(min, max, random());

export function startFight(
  fish: CaughtFish,
  { line: { snap } }: Tackle,
  castDistance: number,
  place: PlaceId,
  isRaining: boolean,
  random: Random,
  isRelaxed = false,
): Fight {
  const { waters, relaxed } = CONFIG;
  const dangerTime = isRelaxed ? relaxed.dangerTime : 1;
  const moveGap = isRaining ? waters.rainMoveGap : 1;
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
    tired: 0,
    move: null,
    nextMove: pick(CONFIG.moves.gap, random) * moveGap,
    moveGap,
    hasCurrent: place === 'reef',
    current: 0,
    currentTarget: 0,
    currentLeft: pick(waters.current.calm, random),
    tightLimit: CONFIG.reel.tightLimit,
    sincePress: Infinity,
    sinceYank: Infinity,
    snapTime: CONFIG.reel.snapTime * snap * dangerTime,
    slipTime: CONFIG.reel.slipTime * dangerTime,
    pullScale: isRelaxed ? relaxed.pull : 1,
    moveWarning: CONFIG.moves.warning * (isRelaxed ? relaxed.warning : 1),
    tightTime: 0,
    looseTime: 0,
    worstDanger: 0,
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

/** Runs the special moves: a warning, the move itself, then a break. */
function updateMove(fight: Fight, options: FightMove[], dt: number, random: Random): void {
  const { moves } = CONFIG;
  const { move } = fight;
  if (!move) {
    fight.nextMove -= dt;
    if (fight.nextMove > 0 || fight.line < moves.lastLine) return;
    const lineIn = 1 - fight.line / fight.startLine;
    const ready = options.filter((kind) => kind !== 'rally' || lineIn >= moves.rallyFrom);
    const kind = ready[Math.floor(random() * ready.length)];
    if (kind) fight.move = { kind, warning: fight.moveWarning, timeLeft: moves[kind].time };
    return;
  }
  if (move.warning > 0) {
    move.warning -= dt;
    if (move.warning <= 0 && move.kind === 'rally') fight.tired = Math.max(0, fight.tired - moves.rallyRest);
    return;
  }
  // Only a tight line pulls a fish out of its hiding place.
  if (move.kind !== 'hide' || fight.tension >= moves.hide.tension) move.timeLeft -= dt;
  if (move.timeLeft > 0) return;
  fight.move = null;
  fight.nextMove = pick(moves.gap, random) * fight.moveGap;
}

/** Calm water, then a current one way or the other, then calm again. */
function updateCurrent(fight: Fight, dt: number, random: Random): void {
  if (!fight.hasCurrent) return;
  const { calm, run, turnSpeed } = CONFIG.waters.current;
  fight.currentLeft -= dt;
  if (fight.currentLeft <= 0) {
    fight.currentTarget = fight.currentTarget !== 0 ? 0 : random() < 0.5 ? -1 : 1;
    fight.currentLeft = pick(fight.currentTarget === 0 ? calm : run, random);
  }
  const step = turnSpeed * dt;
  fight.current += clamp(fight.currentTarget - fight.current, -step, step);
}

/** The move the fish is making right now, once the warning is over. */
export const activeMove = ({ move }: Fight): FightMove | null => (move && move.warning <= 0 ? move.kind : null);

/** How far the move has come, from 0 to 1. 0 during the warning. */
export const moveProgress = ({ move }: Fight): number =>
  move && move.warning <= 0 ? 1 - move.timeLeft / CONFIG.moves[move.kind].time : 0;

/** Moves the fight forward and says how it stands. `reeling` is true while the player holds. */
export function updateFight(
  fight: Fight,
  fish: CaughtFish,
  { rod, reel: gear }: Tackle,
  reeling: boolean,
  dt: number,
  random: Random,
): FightResult {
  const { reel, moves, trophy } = CONFIG;
  const { current } = CONFIG.waters;
  const { species, isTrophy } = fish;
  const style = species.fight;
  fight.elapsed += dt;
  fight.sincePress += dt;
  fight.sinceYank += dt;

  // Common fish are easy even with a move of their own, so their trophies get the extra moves and strength too.
  const isEasy = !species.moves || species.rarity === 'common';
  const own = species.moves ?? [];
  updateMove(fight, isTrophy && isEasy ? [...own, ...trophy.moves] : own, dt, random);
  updateCurrent(fight, dt, random);
  const move = activeMove(fight);

  // Fish switch between calm moments and bursts. The style decides how long and how strong.
  // They stay calm around a special move, so the warning is easy to notice.
  if (fight.move) fight.bursting = false;
  else fight.moodTimeLeft -= dt;
  if (fight.moodTimeLeft <= 0) {
    fight.bursting = !fight.bursting;
    fight.moodTimeLeft = pick(fight.bursting ? style.burstTime : style.calmTime, random);
    fight.burstStrength = pick(style.burstPull, random);
  }

  const tireTime = style.tireTime * (isTrophy ? trophy.stamina : 1);
  fight.tired = Math.min(1, fight.tired + dt / tireTime);
  const strength = lerp(1, reel.tiredStrength, fight.tired) * (1 + sizeOf(fish) * reel.heavyBonus) * rod.pull * fight.pullScale;
  const trophyPull = isEasy ? trophy.extraPull : trophy.extraPullWithMoves;
  const steadyPull = style.steadyPull + (isTrophy ? trophyPull : 0);
  const extraPull = move ? moves[move].pull : fight.bursting ? fight.burstStrength : 0;
  const fishPull = (steadyPull + extraPull) * strength;
  // A dash is meant to be too strong, because the answer is to let go.
  const strongest = isTrophy && move !== 'dash' ? trophy.maxPull : Infinity;
  const targetPull = move === 'jump' ? extraPull : Math.min(fishPull, strongest);
  const pullStep = (move ? moves.ramp : reel.pullRamp) * dt;
  fight.pull += clamp(targetPull - fight.pull, -pullStep, pullStep);

  const fall = reel.tensionFall * gear.fall * (move === 'puff' ? moves.puff.fall : 1);
  let tensionChange = (reeling ? reel.tensionRise * gear.rise : -fall) + fight.pull + fight.current * current.tension;
  if (move === 'roll') {
    // Swings the marker evenly to both sides, so it ends where it would have been.
    const { swing, every, time } = moves.roll;
    const turn = (Math.PI * 2) / every;
    tensionChange += swing * turn * Math.cos(turn * time * moveProgress(fight));
  }
  fight.tension = clamp(fight.tension + tensionChange * dt, 0, 1);

  const run = fight.pull * reel.runSpeed + fight.current * current.line + (move === 'rally' ? moves.rallyRun : 0);
  let lineChange = run - (reeling ? reel.reelSpeed * rod.speed * gear.speed : 0);
  if (move === 'hide') lineChange = 0;
  if (move === 'puff') lineChange = reeling ? 0 : -moves.puff.float;
  fight.line = clamp(fight.line + lineChange * dt, 0, fight.startLine);

  const limit = move === 'dive' ? moves.diveLimit : reel.tightLimit;
  const limitStep = moves.limitSpeed * dt;
  fight.tightLimit += clamp(limit - fight.tightLimit, -limitStep, limitStep);

  // Danger builds up while outside the safe zone and fades again inside it.
  fight.tightTime = Math.max(0, fight.tightTime + (fight.tension > fight.tightLimit ? dt : -dt));
  fight.looseTime = Math.max(0, fight.looseTime + (fight.tension < reel.looseLimit ? dt : -dt));
  fight.worstDanger = Math.max(fight.worstDanger, fight.tightTime / fight.snapTime, fight.looseTime / fight.slipTime);

  if (fight.tightTime >= fight.snapTime) return 'snapped';
  if (fight.looseTime >= fight.slipTime) return 'slipped';
  return fight.line <= 0 ? 'landed' : 'ongoing';
}
