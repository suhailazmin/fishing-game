import { CONFIG } from '../config';
import type { PlaceId } from '../game/types';
import { tideAt } from '../game/world';

export type Rgb = [r: number, g: number, b: number];

export const css = ([r, g, b]: Rgb, alpha = 1): string =>
  `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha})`;

export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const hex = (value: string): Rgb => [
  parseInt(value.slice(1, 3), 16),
  parseInt(value.slice(3, 5), 16),
  parseInt(value.slice(5, 7), 16),
];

const COLOR_NAMES = [
  'skyTop', 'skyMiddle', 'skyLow', 'sun', 'cloud', 'mountain', 'mountainShade',
  'hillFar', 'hillNear', 'tree', 'treeDark', 'waterTop', 'waterMiddle', 'waterDeep',
  'sand', 'rock', 'weed', 'light', 'tint',
] as const;
type ColorName = (typeof COLOR_NAMES)[number];
type Colors = Record<ColorName, Rgb>;

const palette = (values: Record<ColorName, string>): Colors =>
  Object.fromEntries(COLOR_NAMES.map((name) => [name, hex(values[name])])) as Colors;

const DAY = palette({
  skyTop: '#7dbfdc', skyMiddle: '#b5dfe8', skyLow: '#f2f0da', sun: '#fff3c9', cloud: '#ffffff',
  mountain: '#9dbccb', mountainShade: '#88abbd',
  hillFar: '#9cc4a8', hillNear: '#74aa86', tree: '#4f8b6f', treeDark: '#3d765e',
  waterTop: '#63bcc6', waterMiddle: '#348ea3', waterDeep: '#1f6079',
  sand: '#a9a987', rock: '#4f7480', weed: '#3d8f72', light: '#e9fff4', tint: '#ffffff',
});

const SUNSET = palette({
  skyTop: '#6d83b8', skyMiddle: '#eba394', skyLow: '#ffdc9f', sun: '#fff0b5', cloud: '#ffd9c4',
  mountain: '#9a86aa', mountainShade: '#836f99',
  hillFar: '#b08c8c', hillNear: '#7f7a72', tree: '#4f6663', treeDark: '#3d5356',
  waterTop: '#d99a86', waterMiddle: '#5f7f9b', waterDeep: '#2b4b6c',
  sand: '#8f8379', rock: '#4a5a72', weed: '#3f7573', light: '#ffe2b0', tint: '#ffeedd',
});

const NIGHT = palette({
  skyTop: '#1d2f5c', skyMiddle: '#35548a', skyLow: '#6f91b5', sun: '#fff0b5', cloud: '#6f88b3',
  mountain: '#4b6491', mountainShade: '#3f5680',
  hillFar: '#3d6078', hillNear: '#2f5165', tree: '#264658', treeDark: '#1d394b',
  waterTop: '#4a80a0', waterMiddle: '#28527a', waterDeep: '#163355',
  sand: '#5b6d80', rock: '#2c4562', weed: '#2c6470', light: '#bfe0ff', tint: '#a9b6e0',
});

const DAWN = palette({
  skyTop: '#8a9fd2', skyMiddle: '#efbcc0', skyLow: '#ffe8c6', sun: '#fff4d2', cloud: '#ffeae4',
  mountain: '#a8a3c4', mountainShade: '#928eb4',
  hillFar: '#a3b3ae', hillNear: '#7ba093', tree: '#557f78', treeDark: '#446c69',
  waterTop: '#c4b3bd', waterMiddle: '#5c93ac', waterDeep: '#2b5b7a',
  sand: '#9c9a8b', rock: '#526f82', weed: '#3f8478', light: '#fff0dc', tint: '#fff6f1',
});

/** Colours that make each place its own. `amount` is how far the normal colour moves towards it. */
const PLACE_COLORS: Record<PlaceId, Partial<Record<ColorName, [color: Rgb, amount: number]>>> = {
  lake: {
    skyLow: [hex('#e6ecd2'), 0.35], mountain: [hex('#bdb8aa'), 0.8], mountainShade: [hex('#85877e'), 0.75],
    hillFar: [hex('#659a70'), 0.8], hillNear: [hex('#5a923c'), 0.75], tree: [hex('#33743f'), 0.8],
    treeDark: [hex('#123f2b'), 0.8],
    waterTop: [hex('#588a68'), 0.8], waterMiddle: [hex('#275f49'), 0.85], waterDeep: [hex('#0f352a'), 0.85],
    sand: [hex('#86835c'), 0.6], rock: [hex('#75807a'), 0.6], weed: [hex('#4a8a4c'), 0.6],
  },
  reef: {
    skyTop: [hex('#6a9fcc'), 0.4], skyMiddle: [hex('#a8c8de'), 0.25], skyLow: [hex('#e2e6e2'), 0.3],
    waterTop: [hex('#8ab6be'), 0.7], waterMiddle: [hex('#417f95'), 0.8], waterDeep: [hex('#1c4c66'), 0.8],
    sand: [hex('#d2c29c'), 0.7], rock: [hex('#8d8072'), 0.5], hillFar: [hex('#7c9f8c'), 0.7],
    hillNear: [hex('#6b9a4e'), 0.7], tree: [hex('#417d49'), 0.75], treeDark: [hex('#1f4a38'), 0.7],
    mountain: [hex('#8aa3b8'), 0.65], mountainShade: [hex('#6a849a'), 0.65],
  },
  ice: {
    skyTop: [hex('#7badd0'), 0.35], skyMiddle: [hex('#b4d2e2'), 0.25], skyLow: [hex('#dde9ea'), 0.3],
    waterTop: [hex('#6fb4bf'), 0.7], waterMiddle: [hex('#2a7a90'), 0.8], waterDeep: [hex('#124359'), 0.8],
    sand: [hex('#a49b7f'), 0.6], rock: [hex('#6c7874'), 0.5], weed: [hex('#4d8a66'), 0.5],
    hillFar: [hex('#6f9f86'), 0.6], hillNear: [hex('#5a8a4a'), 0.6], tree: [hex('#3b7350'), 0.7], treeDark: [hex('#1d4438'), 0.7],
  },
  mangrove: {
    skyTop: [hex('#83b0c4'), 0.35], skyMiddle: [hex('#c4d6cc'), 0.35], skyLow: [hex('#efe6c4'), 0.4],
    mountain: [hex('#a3b0a2'), 0.6], mountainShade: [hex('#84947f'), 0.6],
    hillFar: [hex('#7fa27c'), 0.75], hillNear: [hex('#6b9440'), 0.75], tree: [hex('#3f7638'), 0.8], treeDark: [hex('#1b3a24'), 0.8],
    waterTop: [hex('#a39d72'), 0.8], waterMiddle: [hex('#6b6b46'), 0.85], waterDeep: [hex('#2e3222'), 0.85],
    sand: [hex('#7b6a52'), 0.8], rock: [hex('#6d675a'), 0.6], weed: [hex('#667f42'), 0.6],
  },
};

/** Points in the day, from 0 to 1. Colours blend from one point to the next. */
const SKY_STEPS: [at: number, colors: Colors][] = [
  [0, SUNSET], [0.12, SUNSET], [0.24, NIGHT], [0.46, NIGHT], [0.56, DAWN], [0.62, DAWN],
  [0.7, DAY], [0.92, DAY], [1, SUNSET],
];
/** Height above the horizon: 0 is on it, 1 is the top of the sky. */
const SUN_STEPS: [number, number][] = [
  [0, 0.42], [0.12, 0.3], [0.22, -0.2], [0.5, -0.2], [0.58, 0.32], [0.75, 0.75], [0.88, 0.7], [1, 0.42],
];
const MOON_STEPS: [number, number][] = [
  [0, -0.2], [0.16, -0.2], [0.26, 0.6], [0.36, 0.72], [0.45, 0.6], [0.55, -0.2], [1, -0.2],
];
const NIGHT_STEPS: [number, number][] = [
  [0, 0.25], [0.12, 0.25], [0.24, 1], [0.46, 1], [0.56, 0.1], [0.62, 0.1], [0.7, 0], [0.92, 0], [1, 0.25],
];

/** Haze over the jungle lake, thickest in the morning. It changes only while the colours do. */
const MIST_STEPS: [number, number][] = [
  [0, 0.4], [0.12, 0.4], [0.24, 0.35], [0.46, 0.35], [0.56, 1], [0.62, 1], [0.7, 0.55], [0.92, 0.55], [1, 0.4],
];

function blend<T>(steps: [number, T][], at: number, join: (a: T, b: T, t: number) => T): T {
  const next = steps.findIndex(([time]) => time > at);
  const [startAt, start] = steps[Math.max(0, next - 1)]!;
  const [endAt, end] = steps[next]!;
  return join(start, end, (at - startAt) / (endAt - startAt));
}

const blendNumber = (a: number, b: number, t: number) => a + (b - a) * t;

const blendColors = (a: Colors, b: Colors, t: number) =>
  Object.fromEntries(COLOR_NAMES.map((name) => [name, mix(a[name], b[name], t)])) as Colors;

export interface Daylight extends Colors {
  place: PlaceId;
  rain: number;
  sunHeight: number;
  moonHeight: number;
  /** 0 in the day, 1 at night. Lamps and stars get brighter with it. */
  night: number;
  /** How thick the haze is, from 0 to 1. */
  mist: number;
  /** How high the water stands at Paya Bakau, from 0 to 1. */
  tide: number;
  /** Changes whenever the colours have changed enough to notice. */
  step: string;
}

const RAIN_CLOUD: Rgb = [138, 156, 172];

/** How many small steps each change of light is split into. */
const LIGHT_STEPS = 40;

function lightStepAt(at: number): string {
  const next = SKY_STEPS.findIndex(([time]) => time > at);
  const [startAt, start] = SKY_STEPS[next - 1]!;
  const [endAt, end] = SKY_STEPS[next]!;
  if (start === end) return `${next}`;
  return `${next}:${Math.floor(((at - startAt) / (endAt - startAt)) * LIGHT_STEPS)}`;
}

/** `clock` is the time of day in seconds. `rain` goes from 0 to 1 and turns the sky grey. */
export function getDaylight(clock: number, place: PlaceId, rain = 0): Daylight {
  const at = (clock / CONFIG.scenery.dayLength) % 1;
  const colors = blend(SKY_STEPS, at, blendColors);
  const night = blend(NIGHT_STEPS, at, blendNumber);
  for (const name of COLOR_NAMES) {
    const own = PLACE_COLORS[place][name];
    // At night, a place's own colours go dark along with everything else.
    if (own) colors[name] = mix(colors[name], mix(own[0], NIGHT[name], night * 0.8), own[1]);
  }
  for (const name of ['skyTop', 'skyMiddle', 'cloud'] as const) {
    const grey = mix(RAIN_CLOUD, NIGHT[name], night * 0.85);
    colors[name] = mix(colors[name], grey, rain * 0.6);
  }
  return {
    ...colors,
    place,
    rain,
    sunHeight: blend(SUN_STEPS, at, blendNumber),
    moonHeight: blend(MOON_STEPS, at, blendNumber),
    night,
    mist: blend(MIST_STEPS, at, blendNumber),
    tide: tideAt(clock),
    step: `${place}:${lightStepAt(at)}`,
  };
}
