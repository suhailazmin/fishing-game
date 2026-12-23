export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type Range = [min: number, max: number];

/** How a fish fights. Pull is measured in tension added per second. */
export interface FightStyle {
  /** Pull that never stops. */
  steadyPull: number;
  /** Extra pull during a burst. */
  burstPull: Range;
  burstTime: Range;
  calmTime: Range;
  /** Seconds until the fish is fully tired. */
  tireTime: number;
}

export type PlaceId = 'lake' | 'reef' | 'ice';

export interface Place {
  id: PlaceId;
  name: string;
  /** Coins to open it. The first place is free. */
  price: number;
  /** Fish from here sell for this many times more. */
  coinBonus: number;
}

export interface RodSpec {
  id: string;
  name: string;
  price: number;
  /** How hard fish pull with this rod. Lower is easier. */
  pull: number;
  /** Reeling speed: 1.1 is 10% faster. */
  speed: number;
  /** Rare, epic and legendary fish bite this many times more often. */
  luck: number;
}

/** What a goal counts. A rarity counts catches of that rarity or better. */
export type GoalMeasure = Rarity | 'species' | 'heaviest' | 'great-casts' | 'streak' | 'rods' | 'places';

export interface Goal {
  id: string;
  text: string;
  measure: GoalMeasure;
  target: number;
  /** Coins paid when it is done. */
  reward: number;
}

/** A daily challenge. A catch counts when it fits everything that is filled in. */
export interface Challenge {
  id: string;
  text: string;
  level: 'easy' | 'medium' | 'hard';
  /** 'row' starts again when a fish gets away. */
  measure: 'catch' | 'row' | 'great-cast';
  target: number;
  /** Coins paid when it is done. */
  reward: number;
  fish?: string;
  rarities?: Rarity[];
  minWeight?: number;
  during?: BiteTime;
}

export interface DailyTask {
  /** Id of the challenge. */
  id: string;
  count: number;
}

export interface Daily {
  /** The day these are for, like 2026-12-31. */
  date: string;
  /** The player has opened the Goals screen since they started. */
  seen: boolean;
  tasks: DailyTask[];
}

/** Everything the player has earned, apart from the fish collection. */
export interface Progress {
  coins: number;
  /** Ids of rods owned, and the one in use. */
  rods: string[];
  rod: string;
  places: PlaceId[];
  place: PlaceId;
  goalsDone: string[];
  daily: Daily;
  /** Time of day to continue from, in seconds. */
  clock: number;
  greatCasts: number;
  /** Fish caught in a row, now and at best. */
  streak: number;
  bestStreak: number;
}

/** A finished goal or challenge, shown on screen for a moment. */
export interface Notice {
  text: string;
  reward: number;
  age: number;
}

export type Screen = 'fish' | 'shop' | 'map' | 'goals';

export type DayPart = 'evening' | 'night' | 'dawn' | 'day';
export type Weather = 'clear' | 'rain';
/** In Frost Bay, rain falls as snow. */
export type BiteTime = DayPart | 'rain';

export interface FishSpecies {
  id: string;
  name: string;
  place: PlaceId;
  rarity: Rarity;
  weightMin: number;
  weightMax: number;
  /** Bites only at any of these times. Leave out for a fish that always bites. */
  bites?: BiteTime[];
  fight: FightStyle;
}

export type MissReason = 'early' | 'late' | 'snapped' | 'slipped';

export interface CaughtFish {
  species: FishSpecies;
  weight: number;
}

export interface CollectionEntry {
  count: number;
  heaviest: number;
}

/** Caught species by fish id. Species not caught yet are missing. */
export type Collection = Map<string, CollectionEntry>;

export type CatchRecord = 'new-species' | 'new-heaviest' | 'none';

export interface Fight {
  elapsed: number;
  /** 0 is completely loose, 1 is as tight as it gets. */
  tension: number;
  /** Metres of line still to reel in. */
  line: number;
  startLine: number;
  pull: number;
  bursting: boolean;
  burstStrength: number;
  /** Time until the fish switches between calm and bursting. */
  moodTimeLeft: number;
  /** Time since the player last started to reel, and since they last yanked the line by tapping. */
  sincePress: number;
  sinceYank: number;
  /** Built-up time spent too tight or too loose. */
  tightTime: number;
  looseTime: number;
}

/**
 * The game is always in exactly one phase.
 * `distance` is how far the bobber went, from 0 (nearest) to 1 (farthest).
 * `times` is the time of day and weather when the fish bit.
 */
export type Phase =
  | { kind: 'idle' }
  | { kind: 'charging'; elapsed: number; power: number }
  | { kind: 'casting'; elapsed: number; duration: number; distance: number }
  | { kind: 'waiting'; timeLeft: number; distance: number }
  | { kind: 'bite'; timeLeft: number; hookWindow: number; distance: number; fish: CaughtFish; times: BiteTime[] }
  | { kind: 'reeling'; reeling: boolean; distance: number; fish: CaughtFish; times: BiteTime[]; fight: Fight }
  | { kind: 'caught'; elapsed: number; caught: CaughtFish; coins: number; record: CatchRecord }
  /** `place` is the page shown on the fish screen. */
  | { kind: 'menu'; screen: Screen; place: PlaceId }
  | { kind: 'missed'; elapsed: number; reason: MissReason };
