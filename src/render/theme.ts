import type { Rarity } from '../game/types';

export const COLORS = {
  foam: '#ffffff',
  wood: '#a5805f',
  woodLight: '#c19a74',
  woodDark: '#755743',
  rope: '#dcc596',
  concrete: '#c2bcae',
  concreteLight: '#ddd7c8',
  concreteShade: '#a5a196',
  concreteDark: '#85837c',
  railing: '#f6f6f1',
  railingShade: '#c3cbcf',
  lampWhite: '#eef6ff',
  tyre: '#33373a',
  metal: '#9aa7ab',
  metalDark: '#4b5558',
  lampGlass: '#ffe3a1',
  skin: '#eab894',
  skinShade: '#d79f7c',
  nose: '#e09a7c',
  noseShine: '#f8d5bd',
  beard: '#f4efe5',
  beardShade: '#d8cfc2',
  scarf: '#e0a640',
  shirt: '#d9654f',
  shirtCheck: 'rgba(120, 35, 30, 0.35)',
  shirtShade: '#bf5342',
  vest: '#6d7f55',
  vestLight: '#84966a',
  vestDark: '#57683f',
  trousers: '#40617a',
  trousersLight: '#5b7d97',
  trousersDark: '#344f65',
  boots: '#5c4333',
  bootLight: '#7d5f49',
  bootSole: '#3f2d23',
  hat: '#e9cf95',
  hatShade: '#cfb277',
  hatWeave: 'rgba(140, 105, 55, 0.4)',
  hatBand: '#a9573f',
  hatBandLight: '#c4745a',
  feather: '#4d8f9c',
  corkDark: '#a97c4d',
  line: '#ffffff',
  aim: 'rgba(255, 240, 170, 0.45)',
  bobber: '#e2654f',
  text: '#28434d',
  textLight: '#ffffff',
  panel: '#fbf8f0',
  glass: 'rgba(20, 44, 60, 0.62)',
  /** The wooden boards behind the messages and bars. */
  board: '#6b4c39',
  boardGrain: 'rgba(50, 30, 20, 0.32)',
  boardShadow: 'rgba(20, 30, 40, 0.35)',
  groove: '#3f2d23',
  barShine: 'rgba(255, 255, 255, 0.32)',
  barMark: 'rgba(63, 45, 35, 0.55)',
  tightStripe: 'rgba(150, 40, 30, 0.35)',
  barFull: '#f0b45f',
  barFullLight: '#f8d08c',
  alert: '#e2654f',
  tensionLoose: '#8db4cf',
  tensionSafe: '#7fbf8b',
  tensionTight: '#e2654f',
  slotEmpty: '#c6d5d8',
  slotWater: '#d3eaec',
  slotWaterEmpty: '#aebfc5',
  silhouette: '#5b7480',
  star: '#e9ad3d',
  praise: '#2f8f6b',
  starEmpty: '#d9d5c8',
  trophy: '#d99a1c',
  trophyShade: '#a8730f',
  trophyEmpty: 'rgba(40, 67, 77, 0.14)',
  bronze: '#b8754a',
  silver: '#93a3ab',
  gold: '#d99a1c',
  coin: '#efb73e',
  coinShade: '#c98a1e',
  coinLight: '#fbdc8a',
  button: '#2f8f6b',
  timeOff: '#6b777a',
  buttonOff: '#c9cdc6',
  buttonOffText: '#5c6a6c',
};

export const RARITY_COLORS: Record<Rarity, string> = {
  common: '#607c86',
  uncommon: '#3f7d4d',
  rare: '#3f74b5',
  epic: '#8558a8',
  legendary: '#a36c08',
};

/** The colours of each rod, by its id. */
export const ROD_LOOKS: Record<string, { rod: string; light: string; grip: string; reel: string }> = {
  old: { rod: '#5a3d2b', light: '#8a6246', grip: '#cfa06b', reel: '#9aa7ab' },
  river: { rod: '#3f7d5b', light: '#76b48c', grip: '#d8b27c', reel: '#c3cdd0' },
  pro: { rod: '#2f5f9c', light: '#6fa3dd', grip: '#3b4650', reel: '#dfe6e8' },
  master: { rod: '#7c4a97', light: '#d6a5e8', grip: '#4a3550', reel: '#eebd4c' },
};

/** The colours of each reel, by its id. The basic one has the colour of the rod it came with. */
export const REEL_COLORS: Record<string, string> = {
  fast: '#e0683c',
  smooth: '#5fb0a0',
  sea: '#3a6ea8',
};

/** Each line in the water, and the darker threads on its spool. */
export const LINE_LOOKS: Record<string, { color: string; shade: string }> = {
  basic: { color: '#ffffff', shade: '#c3cdd0' },
  thick: { color: '#f2d06a', shade: '#c99f35' },
  sinking: { color: '#a9b98a', shade: '#74855a' },
  clear: { color: '#cdeef6', shade: '#93cbdc' },
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const RARITY_NAMES: Record<Rarity, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};
