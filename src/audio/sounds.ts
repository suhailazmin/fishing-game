import type { Fight, FightMove, MissReason, Notice, Phase, Rarity } from '../game/types';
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

/** Two quick notes that warn of each special move: up for a jump, down for a dive. */
const MOVE_NOTES: Record<FightMove, [number, number]> = {
  dash: [740, 740],
  jump: [520, 1040],
  dive: [520, 260],
  rally: [390, 520],
};

/** Watches the game and plays matching sounds. Never changes the game. */
export class Sounds {
  private lastKind: Phase['kind'] = 'idle';
  private lastPowerStep = 0;
  private wasBursting = false;
  private lastMove: Fight['move'] = null;
  private nextClick = 0;
  private nextCreak = 0;
  private nextAnimal = 4;
  private lastNotice: Notice | undefined;

  constructor(private readonly synth: Synth) {}

  /** `night` goes from 0 in the day to 1 at night, and picks birds or crickets. */
  update(phase: Readonly<Phase>, notice: Notice | undefined, time: number, night: number): void {
    if (notice && notice !== this.lastNotice) this.coins(0.5);
    this.lastNotice = notice;
    if (phase.kind !== this.lastKind) this.playChange(phase);
    this.lastKind = phase.kind;
    if (phase.kind === 'charging') this.playCharging(phase.power);
    if (phase.kind === 'reeling') this.playFight(phase, time);
    if (time > this.nextAnimal) {
      this.playAnimal(night);
      this.nextAnimal = time + 5 + Math.random() * 7;
    }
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
      case 'caught':
        this.splash(0.9);
        this.playFanfare(phase.caught.isTrophy ? 'legendary' : phase.caught.species.rarity);
        break;
      case 'missed':
        this.playMiss(phase.reason);
        break;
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

  private playFanfare(rarity: Rarity): void {
    const count = FANFARE_NOTES[rarity];
    FANFARE.slice(0, count).forEach((note, i) => {
      const isLast = i === count - 1;
      const delay = 0.3 + i * 0.1;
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

  private playAnimal(night: number): void {
    if (night > 0.5) {
      for (let i = 0; i < 6; i++) {
        this.synth.tone({ from: 4100, length: 0.035, volume: 0.025, delay: i * 0.065 });
      }
      return;
    }
    const pitch = 2100 + Math.random() * 900;
    for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) {
      this.synth.tone({ from: pitch, to: pitch * 1.35, length: 0.09, volume: 0.035, delay: i * 0.15 });
    }
  }
}
