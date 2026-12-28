import { CONFIG } from '../config';
import type { CaughtFish, EventKind, Fight, FightMove, MissReason, Notice, Phase, Rarity, Spot } from '../game/types';
import { landingMoment, landingOf } from '../game/landing';
import { isEvent } from '../game/waters';
import type { Synth } from './synth';

/** Notes of a cheerful scale, in hertz. Rarer fish play more of them. */
const FANFARE = [523, 659, 784, 1047, 1319, 1568, 2093];
const FANFARE_NOTES: Record<Rarity, number> = {
  common: 3,
  uncommon: 4,
  rare: 5,
  epic: 6,
  legendary: 7,
};

/** Two quick notes that warn of each special move: up for a jump, down for a dive or a hiding place. */
const MOVE_NOTES: Record<FightMove, [number, number]> = {
  dash: [740, 740],
  jump: [520, 1040],
  dive: [520, 260],
  rally: [390, 520],
  hide: [440, 220],
  puff: [330, 990],
  roll: [620, 470],
};

/** A short tune when a rare event starts: quick for a school, bright for a box, deep and slow for a giant. */
const EVENT_TUNES: Record<EventKind, { notes: number[]; gap: number; length: number }> = {
  school: { notes: [784, 988, 784, 1175], gap: 0.09, length: 0.14 },
  box: { notes: [1047, 1319, 1568, 2093], gap: 0.12, length: 0.3 },
  giant: { notes: [98, 104, 78], gap: 0.45, length: 0.7 },
};

/** Watches the game and plays matching sounds. Never changes the game. */
export class Sounds {
  private lastKind: Phase['kind'] = 'idle';
  private lastElapsed = 0;
  private lastPowerStep = 0;
  private wasBursting = false;
  private lastMove: Fight['move'] = null;
  private nextClick = 0;
  private nextCreak = 0;
  private lastNotice: Notice | undefined;
  private lastCasts = 0;

  constructor(private readonly synth: Synth) {}

  update(phase: Readonly<Phase>, notice: Notice | undefined, spot: Spot | null, time: number): void {
    // Waits until the last catch is out of the way, like the words on screen.
    if (phase.kind !== 'caught' && phase.kind !== 'box') this.watchEvent(spot);
    // A warning can come before a notice that was heard already, which then comes back.
    if (!notice?.isWarning) {
      if (notice && notice !== this.lastNotice) this.coins(0.5);
      this.lastNotice = notice;
    }
    if (phase.kind !== this.lastKind) this.playChange(phase);
    this.lastKind = phase.kind;
    if (phase.kind === 'caught') this.playLanding(phase);
    const { boxPull } = CONFIG.events;
    if (phase.kind === 'box' && this.lastElapsed < boxPull && phase.elapsed >= boxPull) {
      this.coins();
      this.coins(0.25);
    }
    this.lastElapsed = phase.kind === 'caught' || phase.kind === 'box' ? phase.elapsed : 0;
    if (phase.kind === 'charging') this.playCharging(phase.power);
    if (phase.kind === 'reeling') this.playFight(phase, time);
  }

  private watchEvent(spot: Spot | null): void {
    const casts = isEvent(spot) ? spot.casts : 0;
    // More casts left than before means that this is a new one.
    if (isEvent(spot) && casts > this.lastCasts) {
      const { notes, gap, length } = EVENT_TUNES[spot.kind];
      notes.forEach((note, i) => {
        this.synth.tone({ from: note, length, volume: note < 200 ? 0.4 : 0.16, shape: 'triangle', delay: i * gap });
      });
    }
    this.lastCasts = casts;
  }

  /** Clinking coins, for buying something or finishing a goal. */
  coins(delay = 0): void {
    [988, 1319, 1760].forEach((note, i) => {
      this.synth.tone({ from: note, length: 0.16, volume: 0.13, shape: 'triangle', delay: delay + i * 0.07 });
    });
  }

  /** A soft click for small choices, and a low one for "not enough coins". */
  click(works: boolean): void {
    this.synth.tone({ from: works ? 520 : 220, to: works ? 700 : 170, length: 0.1, volume: 0.15 });
  }

  private playChange(phase: Readonly<Phase>): void {
    const { synth } = this;
    switch (phase.kind) {
      case 'charging':
        this.lastPowerStep = 0;
        break;
      case 'casting':
        synth.hiss({ from: 500, to: 2600, length: 0.32, volume: 0.35, filter: 'bandpass' });
        synth.tone({ from: 1500, to: 700, length: phase.duration, volume: 0.03 });
        break;
      case 'waiting':
        this.splash(0.3);
        synth.tone({ from: 420, to: 160, length: 0.14, volume: 0.25 });
        break;
      case 'bite':
        this.splash(0.5);
        synth.tone({ from: 880, length: 0.12, volume: 0.28, shape: 'triangle' });
        synth.tone({ from: 1320, length: 0.2, volume: 0.28, shape: 'triangle', delay: 0.1 });
        break;
      case 'reeling':
        this.wasBursting = false;
        this.splash(0.7);
        synth.tone({ from: 190, to: 70, length: 0.22, volume: 0.6 });
        if (phase.fish.isTrophy) this.playTrophyHooked();
        break;
      case 'box':
        this.splash(0.6);
        synth.tone({ from: 240, to: 120, length: 0.12, volume: 0.4 });
        break;
      case 'caught':
        this.playLeap(phase.caught);
        break;
      case 'missed':
        this.playMiss(phase.reason);
        break;
      case 'trip-end':
        this.coins();
        break;
      case 'boost':
      case 'daily':
      case 'menu':
        synth.tone({ from: 520, to: 780, length: 0.12, volume: 0.15 });
        break;
      case 'idle':
        break;
    }
  }

  /** Little ticks that rise in pitch with the power bar. */
  private playCharging(power: number): void {
    const step = Math.floor(power * 10);
    if (step === this.lastPowerStep) return;
    this.lastPowerStep = step;
    this.synth.tone({ from: 260 + step * 45, length: 0.05, volume: 0.1, shape: 'triangle' });
  }

  private playFight(phase: Extract<Phase, { kind: 'reeling' }>, time: number): void {
    const { fight, reeling } = phase;
    if (reeling && time > this.nextClick) {
      const pitch = 1100 + fight.tension * 900;
      this.synth.tone({ from: pitch, to: pitch * 0.7, length: 0.025, volume: 0.13, shape: 'square' });
      this.nextClick = time + 0.075;
    }
    if (fight.tension > fight.tightLimit && time > this.nextCreak) {
      this.synth.tone({ from: 150, to: 230, length: 0.16, volume: 0.16, shape: 'sawtooth' });
      this.nextCreak = time + 0.2;
    }
    if (fight.move && fight.move !== this.lastMove) {
      MOVE_NOTES[fight.move.kind].forEach((note, i) => {
        this.synth.tone({ from: note, length: 0.13, volume: 0.22, shape: 'triangle', delay: i * 0.12 });
      });
    }
    this.lastMove = fight.move;
    if (fight.bursting && !this.wasBursting) this.splash(0.3 + fight.burstStrength * 0.6);
    this.wasBursting = fight.bursting;
  }

  /** A deep, rising call: something big is on the hook. */
  private playTrophyHooked(): void {
    [196, 294, 392, 587].forEach((note, i) => {
      this.synth.tone({ from: note, length: 0.3, volume: 0.24, shape: 'triangle', delay: 0.12 + i * 0.12 });
    });
  }

  /** The fish bursts out. Slow leaps get a rising sound, and a column of water a deep boom. */
  private playLeap(caught: CaughtFish): void {
    const { card, splash, column, slowMotion } = landingOf(caught);
    this.splash(Math.min(1.4, splash));
    if (column > 0) this.synth.tone({ from: 95, to: 38, length: 0.7, volume: 0.6 });
    if (slowMotion > 0) {
      this.synth.tone({ from: 165, to: 660, length: card, volume: 0.1, shape: 'triangle' });
      this.synth.hiss({ from: 300, to: 3200, length: card, volume: 0.12, filter: 'bandpass' });
    }
  }

  /** A thump as the card slams down, a higher note for each star, and a fanfare on the last one. */
  private playLanding({ caught, elapsed }: Extract<Phase, { kind: 'caught' }>): void {
    const { cardOpened, beat, isLastBeat } = landingMoment(caught, this.lastElapsed, elapsed);
    const { slams, shake } = landingOf(caught);
    if (cardOpened && slams) {
      this.synth.tone({ from: 150, to: 45, length: 0.3, volume: 0.35 + shake * 0.35 });
      this.synth.hiss({ from: 1400, to: 200, length: 0.18, volume: shake * 0.4 });
    }
    if (!beat) return;
    if (isLastBeat) this.playFanfare(caught.isTrophy ? 'legendary' : caught.species.rarity);
    else this.synth.tone({ from: FANFARE[beat - 1] ?? 523, length: 0.2, volume: 0.22, shape: 'triangle' });
  }

  private playFanfare(rarity: Rarity): void {
    const count = FANFARE_NOTES[rarity];
    FANFARE.slice(0, count).forEach((note, i) => {
      const isLast = i === count - 1;
      const delay = i * 0.09;
      const length = isLast ? 0.7 : 0.22;
      this.synth.tone({ from: note, length, volume: 0.22, shape: 'triangle', delay });
      this.synth.tone({ from: note / 2, length, volume: 0.12, delay });
    });
  }

  private playMiss(reason: MissReason): void {
    const { synth } = this;
    if (reason === 'snapped') {
      synth.hiss({ from: 5000, to: 900, length: 0.12, volume: 0.6, filter: 'highpass' });
      synth.tone({ from: 900, to: 110, length: 0.3, volume: 0.3, shape: 'sawtooth' });
    }
    const delay = reason === 'snapped' ? 0.3 : 0;
    synth.tone({ from: 392, to: 370, length: 0.2, volume: 0.16, shape: 'triangle', delay });
    synth.tone({ from: 311, to: 280, length: 0.4, volume: 0.16, shape: 'triangle', delay: delay + 0.2 });
  }

  private splash(power: number): void {
    const length = 0.2 + power * 0.35;
    this.synth.hiss({ from: 2600, to: 350, length, volume: 0.2 + power * 0.4 });
    this.synth.hiss({ from: 5000, to: 1800, length: length * 0.6, volume: power * 0.12, filter: 'bandpass', delay: 0.05 });
  }
}
