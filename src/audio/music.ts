import { CONFIG } from '../config';
import type { Phase, PlaceId } from '../game/types';
import type { Player, Synth } from './synth';
import { TUNES, type Tune, type Voice } from './tunes';

/** Seconds that notes are planned ahead, so a slow frame does not upset the rhythm. */
const AHEAD = 0.2;

const pitchOf = (note: number): number => 440 * 2 ** ((note - 69) / 12);

const VOICES: Record<Voice, (synth: Player, pitch: number, length: number, volume: number, delay: number) => void> = {
  flute: (synth, pitch, length, volume, delay) => {
    // Slides up into the note a little, like breath.
    synth.tone({ from: pitch * 0.985, to: pitch, length: length * 1.25, attack: 0.12, volume, delay });
    synth.tone({ from: pitch * 2, length, attack: 0.08, volume: volume * 0.12, delay });
  },
  strings: (synth, pitch, length, volume, delay) => {
    synth.tone({ from: pitch, length: Math.max(0.5, length * 1.3), volume, shape: 'triangle', delay });
    synth.tone({ from: pitch * 2, length: 0.2, volume: volume * 0.3, delay });
  },
  squeezebox: (synth, pitch, length, volume, delay) => {
    // Two reeds that are not quite the same, so the note shimmers.
    for (const reed of [0.998, 1.003]) synth.tone({ from: pitch * reed, length: length * 1.2, attack: 0.14, volume: volume * 0.75, shape: 'triangle', delay });
  },
  gongs: (synth, pitch, length, volume, delay) => {
    synth.tone({ from: pitch, length: length + 1.1, volume, delay });
    // The higher ring of metal.
    synth.tone({ from: pitch * 2.76, length: 0.45, volume: volume * 0.25, delay });
  },
};

/** The music of each place. It plays its tune, rests for a while so nature can be heard, and plays again. */
export class Music {
  private readonly player: Player;
  private place: PlaceId | null = null;
  /** The next step of the tune, and when it comes on the clock of the synth. Null when it has to be planned again. */
  private step = 0;
  private nextAt: number | null = null;
  /** Times this tune has played. Every other time it goes without its melody, so it does not get tiring. */
  private round = 0;

  constructor(
    private readonly synth: Synth,
    private readonly random: () => number = Math.random,
  ) {
    this.player = synth.on('music');
  }

  /** Call every frame. */
  update(place: PlaceId, phase: Phase['kind']): void {
    const { clock } = this.synth;
    if (clock === null) {
      // Muted, or the player is away. It starts again from the top.
      this.nextAt = null;
      return;
    }
    const { startAfter, rest, quietInFight, volume } = CONFIG.sound.music;
    if (place !== this.place || this.nextAt === null) {
      this.place = place;
      this.restart(clock + startAfter);
    }
    const tune = TUNES[place];
    // After a long frame, go on from now instead of playing everything that was missed at once.
    if (this.nextAt! < clock) this.nextAt = clock;
    // The bite and the fight have sounds of their own that the player must hear.
    const isBusy = phase === 'bite' || phase === 'reeling' || phase === 'caught';
    while (this.nextAt! < clock + AHEAD) {
      this.play(tune, this.nextAt! - clock, volume * (isBusy ? quietInFight : 1));
      this.step++;
      this.nextAt! += tune.step;
      if (this.step === tune.bars.length * tune.plucks.length) {
        this.step = 0;
        this.round++;
        this.nextAt! += rest[0] + this.random() * (rest[1] - rest[0]);
      }
    }
  }

  /** Plays the tune with its melody now, unless it is playing already. For someone who moves the volume slider. */
  sample(): void {
    const { clock } = this.synth;
    const isMelody = this.step > 0 && this.round % 2 === 0;
    if (clock !== null && !isMelody) this.restart(clock);
  }

  private restart(at: number): void {
    this.step = 0;
    this.round = 0;
    this.nextAt = at;
  }

  private play(tune: Tune, delay: number, volume: number): void {
    const length = tune.plucks.length;
    const bar = tune.bars[Math.floor(this.step / length)]!;
    const at = this.step % length;
    const pluck = tune.plucks[at];
    const { pluckVolume, pluckLength } = CONFIG.sound.music;
    if (pluck != null) this.player.tone({ from: pitchOf(bar.chord[pluck]), length: pluckLength, volume: volume * pluckVolume, shape: 'triangle', delay });
    if (this.round % 2 === 1) return;
    let start = 0;
    for (const [note, steps] of bar.melody) {
      if (start === at && note > 0) VOICES[tune.voice](this.player, pitchOf(note), steps * tune.step, volume, delay);
      start += steps;
    }
  }
}
