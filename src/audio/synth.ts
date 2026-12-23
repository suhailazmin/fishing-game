import { CONFIG } from '../config';

export interface Tone {
  from: number;
  to?: number;
  length: number;
  volume: number;
  shape?: OscillatorType;
  delay?: number;
}

export interface Hiss {
  from: number;
  to: number;
  length: number;
  volume: number;
  filter?: BiquadFilterType;
  delay?: number;
}

/** Makes simple sounds from scratch: tones and filtered noise. No audio files. */
export class Synth {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private rain: GainNode | null = null;

  constructor(private muted: boolean) {}

  get isMuted(): boolean {
    return this.muted;
  }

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

  /** Loudness of the falling rain, from 0 to 1. */
  setRain(level: number): void {
    if (!this.context || !this.rain) return;
    this.rain.gain.setTargetAtTime(level * CONFIG.sound.rainVolume, this.context.currentTime, 0.2);
  }

  /** Silences everything while the tab is hidden. */
  setPaused(paused: boolean): void {
    if (!this.context) return;
    if (paused) this.context.suspend().catch(() => {});
    else this.resume();
  }

  tone({ from, to = from, length, volume, shape = 'sine', delay = 0 }: Tone): void {
    const { context, master } = this;
    if (!context || !master || !this.canPlay()) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
    oscillator.connect(this.envelope(start, length, volume)).connect(master);
    oscillator.start(start);
    oscillator.stop(start + length + 0.05);
  }

  hiss({ from, to, length, volume, filter = 'lowpass', delay = 0 }: Hiss): void {
    const { context, master, noise } = this;
    if (!context || !master || !noise || !this.canPlay()) return;
    const start = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const shaper = context.createBiquadFilter();
    shaper.type = filter;
    shaper.frequency.setValueAtTime(from, start);
    shaper.frequency.exponentialRampToValueAtTime(to, start + length);
    source.connect(shaper).connect(this.envelope(start, length, volume)).connect(master);
    source.start(start, Math.random());
    source.stop(start + length + 0.05);
  }

  private canPlay(): boolean {
    return !this.muted && this.context?.state === 'running';
  }

  private masterVolume(): number {
    return this.muted ? 0 : CONFIG.sound.volume;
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

    this.noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    this.startWater(context, this.master, this.noise);
    this.rain = this.startRain(context, this.master, this.noise);
  }

  /** Steady rain that is silent until `setRain` turns it up. */
  private startRain(context: AudioContext, master: GainNode, noise: AudioBuffer): GainNode {
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2600;
    filter.Q.value = 0.5;
    const level = context.createGain();
    level.gain.value = 0;
    source.connect(filter).connect(level).connect(master);
    source.start();
    return level;
  }

  /** Soft lapping water that never stops. */
  private startWater(context: AudioContext, master: GainNode, noise: AudioBuffer): void {
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const level = context.createGain();
    level.gain.value = CONFIG.sound.waterVolume;
    const swell = context.createOscillator();
    swell.frequency.value = 0.17;
    const swellAmount = context.createGain();
    swellAmount.gain.value = CONFIG.sound.waterVolume * 0.6;
    swell.connect(swellAmount).connect(level.gain);
    source.connect(filter).connect(level).connect(master);
    source.start();
    swell.start();
  }

  private envelope(start: number, length: number, volume: number): GainNode {
    const gain = this.context!.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.012, length * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    return gain;
  }
}
