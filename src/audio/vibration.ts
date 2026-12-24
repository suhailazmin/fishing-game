import { CONFIG } from '../config';
import { activeMove } from '../game/fight';
import { landingMoment, landingOf } from '../game/landing';
import type { Fight, Phase, Rarity } from '../game/types';

/** Milliseconds of buzzing, then of pause, then of buzzing again, and so on. */
type Pattern = number[];

const BITE: Pattern = [70, 50, 70];
const TROPHY: Pattern = [60, 50, 60, 50, 220];
const MOVE_WARNING: Pattern = [45, 45, 45];
const JUMP_LANDING: Pattern = [50];
const LEAP: Pattern = [35];
const SLAM: Pattern = [70];
const STAR: Pattern = [25];
/** For the last star. Rarer fish buzz longer. */
const LANDED: Record<Rarity, Pattern> = {
  common: [40],
  uncommon: [70],
  rare: [120],
  epic: [60, 40, 160],
  legendary: [60, 40, 60, 40, 280],
};
const SNAPPED: Pattern = [250];

/** Only phones and tablets that can buzz. iPhones cannot, and computers only say they can. */
export const canVibrate = (): boolean =>
  typeof navigator.vibrate === 'function' && window.matchMedia('(pointer: coarse)').matches;

/** Watches the game and buzzes the phone to match. Never changes the game. */
export class Vibration {
  private lastKind: Phase['kind'] = 'idle';
  private lastElapsed = 0;
  private lastMove: Fight['move'] = null;
  private wasInAir = false;

  constructor(public isOn: boolean) {}

  update(phase: Readonly<Phase>): void {
    if (phase.kind !== this.lastKind) this.playChange(phase);
    this.lastKind = phase.kind;

    if (phase.kind === 'caught') this.playLanding(phase);
    this.lastElapsed = phase.kind === 'caught' ? phase.elapsed : 0;

    const fight = phase.kind === 'reeling' ? phase.fight : null;
    const move = fight?.move ?? null;
    if (move && move !== this.lastMove) this.buzz(MOVE_WARNING);
    this.lastMove = move;
    const isInAir = fight !== null && activeMove(fight) === 'jump';
    if (this.wasInAir && !isInAir && fight) this.buzz(JUMP_LANDING);
    this.wasInAir = isInAir;
  }

  /** A short buzz, so the player feels what they switched on. */
  test(): void {
    this.buzz(MOVE_WARNING);
  }

  private playChange(phase: Readonly<Phase>): void {
    if (phase.kind === 'bite') this.buzz(BITE);
    if (phase.kind === 'reeling' && phase.fish.isTrophy) this.buzz(TROPHY);
    if (phase.kind === 'box') this.buzz(BITE);
    // A common fish only buzzes once, with its card.
    if (phase.kind === 'caught' && landingOf(phase.caught) !== CONFIG.landings.common) this.buzz(LEAP);
    if (phase.kind === 'missed' && phase.reason === 'snapped') this.buzz(SNAPPED);
  }

  private playLanding({ caught, elapsed }: Extract<Phase, { kind: 'caught' }>): void {
    const { cardOpened, beat, isLastBeat } = landingMoment(caught, this.lastElapsed, elapsed);
    if (beat && isLastBeat) this.buzz(LANDED[caught.isTrophy ? 'legendary' : caught.species.rarity]);
    else if (beat) this.buzz(STAR);
    else if (cardOpened && landingOf(caught).slams) this.buzz(SLAM);
  }

  private buzz(pattern: Pattern): void {
    if (this.isOn) navigator.vibrate(pattern);
  }
}
