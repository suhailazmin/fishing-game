import { CONFIG } from '../config';

export interface Tone {
  from: number;
  to?: number;
  length: number;
  volume: number;
  shape?: OscillatorType;
  delay?: number;
  /** Seconds to reach full volume. */
  attack?: number;
  /** From -1, on the left, to 1, on the right. */
  pan?: number;
}

export interface Hiss {
  from: number;
  to: number;
  length: number;
  volume: number;
  filter?: BiquadFilterType;
  delay?: number;
  attack?: number;
  pan?: number;
}

/** Sounds are in three groups, each with a volume of its own: the music, what happens in the game, and the place around it. */
export const CHANNELS = ['music', 'effects', 'nature'] as const;
export type Channel = (typeof CHANNELS)[number];
/** From 0 to 100. */
export type Volumes = Record<Channel, number>;

/** Anything that can play sounds: the synth itself for effects, or one channel of it. */
export type Player = Pick<Synth, 'tone' | 'hiss'>;

/** A steady sound made of filtered noise. */
interface Bed {
  filter: BiquadFilterType;
  pitch: number;
  /** Higher keeps a thinner slice of the noise. */
  sharp: number;
  /** Makes it louder and softer: times per second, and how much from 0 to 1. */
  pulses: [speed: number, amount: number][];
}

export const BED_NAMES = ['rain', 'lapping', 'waves', 'deep', 'wind', 'insects'] as const;
export type BedName = (typeof BED_NAMES)[number];

const BEDS: Record<BedName, Bed> = {
  rain: { filter: 'bandpass', pitch: 2600, sharp: 0.5, pulses: [] },
  /** Small waves at the edge of the lake. */
  lapping: { filter: 'lowpass', pitch: 420, sharp: 1, pulses: [[0.17, 0.6]] },
  /** Waves on a beach. */
  waves: { filter: 'lowpass', pitch: 760, sharp: 0.7, pulses: [[0.1, 0.65], [0.063, 0.3]] },
  /** The heavy swell of the open sea. */
  deep: { filter: 'lowpass', pitch: 340, sharp: 1, pulses: [[0.13, 0.55]] },
  wind: { filter: 'bandpass', pitch: 620, sharp: 1.6, pulses: [[0.071, 0.6], [0.19, 0.3]] },
  /** Jungle cicadas: a thin, fast buzz that comes and goes. */
  insects: { filter: 'bandpass', pitch: 5200, sharp: 7, pulses: [[31, 0.7], [0.09, 0.5]] },
};

/** Seconds of noise that repeat. Too short, and the ear hears it go round. */
const NOISE_LENGTH = 5;

/** Makes simple sounds from scratch: tones and filtered noise. No audio files. */
export class Synth {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private readonly channels = new Map<Channel, GainNode>();
  private noise: AudioBuffer | null = null;
  private readonly beds = new Map<BedName, { level: GainNode; volume: number }>();

  constructor(
    private muted: boolean,
    private volumes: Volumes,
  ) {}

  /** Browsers only allow sound after a press, so this must run from one. */
  unlock(): void {
    if (!this.context) this.start();
    if (this.context?.state !== 'running' && !document.hidden) this.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (!this.context || !this.master) return;
    this.master.gain.setTargetAtTime(this.masterVolume(), this.context.currentTime, 0.03);
  }

  setVolumes(volumes: Volumes): void {
    this.volumes = { ...volumes };
    for (const [name, channel] of this.channels) {
      channel.gain.setTargetAtTime(this.channelVolume(name), this.context!.currentTime, 0.03);
    }
  }

  /** Plays on one channel, such as the sounds of nature. */
  on(channel: Channel): Player {
    return { tone: (tone) => this.tone(tone, channel), hiss: (hiss) => this.hiss(hiss, channel) };
  }

  /** Seconds on the clock that sounds are played by, or null while nothing can be heard. It stands still while the tab is hidden. */
  get clock(): number | null {
    return this.context && this.canPlay() ? this.context.currentTime : null;
  }

  /** Turns a steady sound up or down, softly. */
  setBed(name: BedName, volume: number): void {
    const bed = this.beds.get(name);
    if (!this.context || !bed) return;
    // Runs every frame, so skip changes nobody can hear.
    if (Math.abs(volume - bed.volume) < 0.0005 && (volume > 0 || bed.volume === 0)) return;
    bed.volume = volume;
    bed.level.gain.setTargetAtTime(volume, this.context.currentTime, 0.6);
  }

  /** Silences everything while the tab is hidden. */
  setPaused(paused: boolean): void {
    if (!this.context) return;
    if (paused) this.context.suspend().catch(() => {});
    else this.resume();
  }

  tone({ from, to = from, length, volume, shape = 'sine', delay = 0, attack, pan = 0 }: Tone, channel: Channel = 'effects'): void {
    const { context } = this;
    const output = this.channels.get(channel);
    if (!context || !output || !this.canPlay()) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
    oscillator.connect(this.envelope(start, length, volume, attack)).connect(this.side(pan, output));
    oscillator.start(start);
    oscillator.stop(start + length + 0.05);
  }

  hiss({ from, to, length, volume, filter = 'lowpass', delay = 0, attack, pan = 0 }: Hiss, channel: Channel = 'effects'): void {
    const { context, noise } = this;
    const output = this.channels.get(channel);
    if (!context || !output || !noise || !this.canPlay()) return;
    const start = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const shaper = context.createBiquadFilter();
    shaper.type = filter;
    shaper.frequency.setValueAtTime(from, start);
    shaper.frequency.exponentialRampToValueAtTime(to, start + length);
    source.connect(shaper).connect(this.envelope(start, length, volume, attack)).connect(this.side(pan, output));
    source.start(start, Math.random());
    source.stop(start + length + 0.05);
  }

  private canPlay(): boolean {
    return !this.muted && this.context?.state === 'running';
  }

  private masterVolume(): number {
    return this.muted ? 0 : CONFIG.sound.volume;
  }

  /** Squared, because the ear hears half the power as much more than half as loud. */
  private channelVolume(channel: Channel): number {
    return (this.volumes[channel] / 100) ** 2;
  }

  private resume(): void {
    // A refusal only means the browser wants another press first.
    this.context?.resume().catch(() => {});
  }

  private start(): void {
    try {
      this.context = new AudioContext();
    } catch {
      return; // No sound on this device. The game plays on silently.
    }
    const { context } = this;
    this.master = context.createGain();
    this.master.gain.value = this.masterVolume();
    this.master.connect(context.destination);
    for (const name of CHANNELS) {
      const channel = context.createGain();
      channel.gain.value = this.channelVolume(name);
      channel.connect(this.master);
      this.channels.set(name, channel);
    }

    this.noise = context.createBuffer(1, context.sampleRate * NOISE_LENGTH, context.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const nature = this.channels.get('nature')!;
    for (const name of BED_NAMES) this.beds.set(name, { level: this.startBed(context, nature, this.noise, BEDS[name]), volume: 0 });
  }

  /** Starts a steady sound and returns its volume control. */
  private startBed(context: AudioContext, output: GainNode, noise: AudioBuffer, bed: Bed): GainNode {
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = bed.filter;
    filter.frequency.value = bed.pitch;
    filter.Q.value = bed.sharp;
    let end: AudioNode = source.connect(filter);
    for (const [speed, amount] of bed.pulses) {
      const pulse = context.createGain();
      const wave = context.createOscillator();
      wave.frequency.value = speed;
      const depth = context.createGain();
      depth.gain.value = amount;
      wave.connect(depth).connect(pulse.gain);
      wave.start();
      end = end.connect(pulse);
    }
    const level = context.createGain();
    level.gain.value = 0;
    end.connect(level).connect(output);
    source.start(0, Math.random() * noise.duration);
    return level;
  }

  /** Puts a sound on the left or the right. Old browsers play it in the middle. */
  private side(pan: number, output: GainNode): AudioNode {
    if (!pan || !this.context?.createStereoPanner) return output;
    const panner = this.context.createStereoPanner();
    panner.pan.value = pan;
    panner.connect(output);
    return panner;
  }

  private envelope(start: number, length: number, volume: number, attack = Math.min(0.012, length * 0.2)): GainNode {
    const gain = this.context!.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    return gain;
  }
}
