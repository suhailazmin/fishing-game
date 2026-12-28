import { CONFIG } from '../config';
import type { Random } from './fish';
import type { BiteTime, DayPart, FishSpecies, Range, Weather } from './types';

/** The tide at a time of day in seconds. It is only felt at Paya Bakau. */
export const tideAt = (clock: number): number => 0.5 + 0.5 * Math.cos((clock / CONFIG.waters.tide.length) * Math.PI * 2);

/** The time of day and the weather. Both decide which fish bite. */
export class World {
  weather: Weather = 'clear';
  /** How hard it is raining, from 0 to 1. Fades in and out. */
  rain = 0;
  /** Stops the time and the weather, for the Daily Trip. */
  isStill = false;
  private weatherLeft: number;

  /** `clock` is seconds since the first evening. */
  constructor(
    public clock: number,
    private readonly random: Random,
  ) {
    this.weatherLeft = this.pick(CONFIG.scenery.clearTime);
  }

  get part(): DayPart {
    const at = (this.clock / CONFIG.scenery.dayLength) % 1;
    const { night, dawn, day, evening } = CONFIG.scenery.partStarts;
    if (at < night || at >= evening) return 'evening';
    if (at < dawn) return 'night';
    return at < day ? 'dawn' : 'day';
  }

  /** How high the water stands, from 0 at low tide to 1 at high tide. */
  get tide(): number {
    return tideAt(this.clock);
  }

  /** Everything that is true now, such as night and rain. */
  get times(): BiteTime[] {
    return this.weather === 'rain' ? [this.part, 'rain'] : [this.part];
  }

  update(dt: number): void {
    if (this.isStill) return;
    this.clock += dt;
    this.weatherLeft -= dt;
    if (this.weatherLeft <= 0) {
      this.weather = this.weather === 'clear' ? 'rain' : 'clear';
      const { clearTime, rainTime } = CONFIG.scenery;
      this.weatherLeft = this.pick(this.weather === 'clear' ? clearTime : rainTime);
    }
    const step = dt / CONFIG.scenery.rainFadeTime;
    this.rain = Math.min(1, Math.max(0, this.rain + (this.weather === 'rain' ? step : -step)));
  }

  /** Fish without `bites` can be caught at any time. */
  isBiting({ bites }: FishSpecies): boolean {
    return !bites || this.times.some((time) => bites.includes(time));
  }

  private pick([min, max]: Range): number {
    return min + (max - min) * this.random();
  }
}
