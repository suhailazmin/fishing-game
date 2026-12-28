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

/**
 * A special move, with a warning first. Each needs its own answer:
 * dash: let go. jump: reel in. dive: keep the line looser. rally: keep going, it takes back some line.
 * hide: keep the line tight to pull it out. puff: let go, and it floats up. roll: stay in the middle.
 */
export type FightMove = 'dash' | 'jump' | 'dive' | 'rally' | 'hide' | 'puff' | 'roll';

/** What to do about a move, told once. */
export interface MoveTip {
  id: FightMove;
  text: string;
}

export type PlaceId = 'lake' | 'reef' | 'ice' | 'mangrove';

export interface Place {
  id: PlaceId;
  name: string;
  /** Coins to open it. The first place is free. */
  price: number;
  /** Fish from here sell for this many times more. */
  coinBonus: number;
  /** Challenges pay this many times more once it is open. */
  challengeBonus: number;
  /** The same for orders. */
  orderBonus: number;
}

/** The rare events: a school of one kind of fish, a box of coins, and a trophy fish. */
export type EventKind = 'school' | 'box' | 'giant';

/** Something in the water worth aiming for. `at` is a cast distance from 0 to 1. */
export interface Spot {
  kind: 'lily' | 'golden' | EventKind;
  at: number;
  /** It is gone after this many casts. */
  casts: number;
  /** The fish that bites there, for a school or a giant. */
  fish?: FishSpecies;
}

/** How the water changes a bite. Each number multiplies the normal value. */
export interface WaterEffect {
  luck: number;
  size: number;
  trophy: number;
  /** Time until a fish bites. */
  wait: number;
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

export interface ReelSpec {
  id: string;
  name: string;
  price: number;
  /** What it is better and worse at, in a few words. */
  good: string;
  bad: string;
  /** Reeling speed. */
  speed: number;
  /** How quickly the line tightens while reeling, and loosens while letting go. */
  rise: number;
  fall: number;
}

/** A hat or a bobber. */
export interface StyleSpec {
  id: string;
  name: string;
  price: number;
}
/** A decoration or a boat. */
export interface DecorSpec extends StyleSpec {
  isBoat: boolean;
}

export interface LineSpec {
  id: string;
  name: string;
  price: number;
  good: string;
  bad: string;
  /** Works like a rod's luck, on top of it. */
  luck: number;
  /** Higher makes heavy fish more common. */
  size: number;
  /** Time until a fish bites. */
  wait: number;
  /** Time it can be too tight before it snaps. */
  snap: number;
}

/** Everything the player fishes with, apart from the bait. */
export interface Tackle {
  rod: RodSpec;
  reel: ReelSpec;
  line: LineSpec;
}

export interface Bait {
  id: string;
  name: string;
  /** What it does. Bait with `likedBy` shows those fish instead. */
  text?: string;
  /** Coins for one pack. */
  price: number;
  /** Works like a rod's luck, on top of it. */
  luck: number;
  /** Higher makes heavy fish more common. */
  size: number;
  /** Trophy fish bite this many times more often. */
  trophy: number;
  /** Fish bite at any time of day and in any weather. */
  anyTime: boolean;
  /** The only place where it is sold and used. Without one, it is for everywhere. */
  place?: PlaceId;
  /** Ids of the fish that like it. They bite more often than others as rare as them. */
  likedBy?: string[];
}

/** What a goal counts. A rarity counts catches of that rarity or better. */
export type GoalMeasure = Rarity | 'species' | 'trophies' | 'shells' | 'trip' | 'heaviest' | 'great-casts' | 'streak' | 'rods' | 'gear' | 'places' | 'rarest' | 'earned';

export interface Goal {
  id: string;
  text: string;
  measure: GoalMeasure;
  target: number;
  /** Coins paid when it is done. */
  reward: number;
}

/** A lifetime record in the journal, with a bronze, a silver and a gold medal to win. */
export interface MedalRecord {
  name: string;
  measure: GoalMeasure;
  /** What each medal needs. For 'rarest', 1 is common and 5 is legendary. */
  medals: [bronze: number, silver: number, gold: number];
}

/** A daily or weekly challenge. A catch counts when it fits everything that is filled in. */
export interface Challenge {
  id: string;
  text: string;
  level: 'easy' | 'medium' | 'hard';
  /** 'row' starts again when a fish gets away. */
  measure: 'catch' | 'row' | 'great-cast';
  target: number;
  /** Coins paid when it is done, before the bonus of the best open place. */
  reward: number;
  fish?: string;
  rarities?: Rarity[];
  minWeight?: number;
  during?: BiteTime;
  /** Only trophy fish count. */
  trophy?: boolean;
}

export interface DailyTask {
  /** Id of the challenge. */
  id: string;
  count: number;
}

export interface Daily {
  /** The day these are for, like 2026-12-31. For weekly ones, the Monday. */
  date: string;
  /** The player has seen them on the Goals screen since they started. */
  seen: boolean;
  tasks: DailyTask[];
}

/** Someone who orders fish. */
export interface Villager {
  id: string;
  name: string;
}

export interface Order {
  /** Ids of who asks, and of the fish. */
  villager: string;
  fish: string;
  /** In kilograms. 0 if any size will do. */
  minWeight: number;
  isDone: boolean;
}

export interface Orders {
  /** The day they came, like 2026-12-31. */
  date: string;
  /** The player has seen them on the Goals screen. */
  seen: boolean;
  list: Order[];
}

/** Everything the player has earned, apart from the fish collection. */
export interface Progress {
  coins: number;
  /** All coins ever earned, also the ones already spent. */
  earned: number;
  /** Ids of rods owned, and the one in use. */
  rods: string[];
  rod: string;
  /** The same for reels and lines. */
  reels: string[];
  reel: string;
  lines: string[];
  line: string;
  /** And for hats and bobbers, which change nothing but looks. */
  hats: string[];
  hat: string;
  bobbers: string[];
  bobber: string;
  /** Decorations and boats owned, and the ones on show. */
  decor: string[];
  decorShown: string[];
  /** Tanks owned and the one in use, the fish in it, and the things owned and on show in it. */
  tanks: string[];
  tank: string;
  tankFish: string[];
  tankDecor: string[];
  tankDecorShown: string[];
  /** Id of the bait in use, and how many are left of each bought kind. */
  bait: string;
  baits: Record<string, number>;
  places: PlaceId[];
  place: PlaceId;
  goalsDone: string[];
  daily: Daily;
  /** The same for the challenges of the week. */
  weekly: Daily;
  orders: Orders;
  /** Time of day to continue from, in seconds. */
  clock: number;
  greatCasts: number;
  /** Fish caught in a row, now and at best. */
  streak: number;
  bestStreak: number;
  /** Special moves whose tip the player has read. */
  movesSeen: FightMove[];
  /** The best score of a fishing trip in each place. */
  tripBest: Partial<Record<PlaceId, number>>;
  /** The last Daily Trip played, and the best score of them all. */
  dailyTrip: DailyTrip | null;
  dailyBest: number;
}

/** What became of a cast on a trip: the rarity of the fish, a trophy, or nothing. */
export type TripMark = Rarity | 'trophy' | 'lost';

/** A Daily Trip as it is saved, so the player can go on after closing the game. */
export interface DailyTrip {
  /** Like 2026-12-31. */
  date: string;
  used: number;
  boosts: string[];
  points: number;
  row: number;
  bestFish: { id: string; points: number } | null;
  marks: TripMark[];
  isDone: boolean;
}

/** How many times the points a boost gives, for the fish that fit. */
export interface BoostPoints {
  all?: number;
  common?: number;
  /** Rare fish or better. */
  rare?: number;
  trophy?: number;
  /** Any fish that is not a trophy. */
  plain?: number;
  /** Landed in a clean fight, or not. */
  clean?: number;
  messy?: number;
  /** The last cast of the trip, or any before it. */
  last?: number;
  early?: number;
}

/** Something to pick on a fishing trip, with a good and a bad side. All numbers are "times", apart from `casts` and `row`. */
export interface Boost {
  id: string;
  name: string;
  good: string;
  bad: string;
  luck?: number;
  size?: number;
  trophy?: number;
  /** How hard fish pull, and the time a line that is too tight lasts. */
  pull?: number;
  snap?: number;
  /** Time to hook a fish. */
  hook?: number;
  /** The chance of golden water. */
  golden?: number;
  /** More casts. */
  casts?: number;
  /** Takes the place of `rowPoints` in the config. */
  row?: number;
  points?: BoostPoints;
}

/** A fishing trip: a few casts for as many points as possible. Only its score is saved, apart from the Daily Trip. */
export interface Trip {
  place: PlaceId;
  casts: number;
  used: number;
  /** Ids of the boosts picked. */
  boosts: string[];
  points: number;
  /** Fish caught in a row on this trip. */
  row: number;
  bestFish: { id: string; points: number } | null;
  /** The best score here before this trip, or of any Daily Trip. */
  before: number;
  /** One for each cast. */
  marks: TripMark[];
  /** The date of a Daily Trip, or null for any other. */
  daily: string | null;
  /** Seconds left to press "End trip" a second time. */
  askedToEnd: number;
}

/** A finished goal or challenge, or a new medal, shown on screen for a moment. */
export interface Notice {
  text: string;
  /** Coins paid. 0 for a medal. */
  reward: number;
  age: number;
  /** Tells the player that something did not work, so it makes no happy sound. */
  isWarning?: boolean;
}

export type Screen = 'fish' | 'shop' | 'map' | 'goals' | 'tank';

/** The pages of the aquarium: the tank itself, the fish to put in it, and tanks and things to buy. */
export type TankPage = 'view' | 'fish' | 'tanks' | 'things';

export type ShopPage = 'rods' | 'reels' | 'lines' | 'bait' | 'style' | 'decor';

/** Everywhere that something can be bought: the pages of the shop, the map and the aquarium. */
export type Shelf = ShopPage | 'places' | 'tanks' | 'things';

/** Something expensive that the player pressed. The game asks before it is bought. */
export interface Asking {
  shelf: Shelf;
  id: string;
  name: string;
  price: number;
  elapsed: number;
}

/** The pages of the Goals screen. */
export type GoalsPage = 'today' | 'week' | 'orders';

/** The pages of the journal: the fish of each place, and the player's records. */
export type JournalPage = PlaceId | 'records';

export type DayPart = 'evening' | 'night' | 'dawn' | 'day';
export type Weather = 'clear' | 'rain';
export type BiteTime = DayPart | 'rain';

export interface FishSpecies {
  id: string;
  name: string;
  /** A true fact or two, for the journal. The player reads it after catching one. */
  story: string;
  place: PlaceId;
  rarity: Rarity;
  weightMin: number;
  weightMax: number;
  /** Bites only at any of these times. Leave out for a fish that always bites. */
  bites?: BiteTime[];
  fight: FightStyle;
  /** Special moves it uses in a fight. Most easy fish have none. */
  moves?: FightMove[];
}

export type MissReason = 'early' | 'late' | 'snapped' | 'slipped';

export interface CaughtFish {
  species: FishSpecies;
  weight: number;
  /** A giant, heavier than its species normally gets. */
  isTrophy: boolean;
}

export interface CollectionEntry {
  count: number;
  heaviest: number;
  /** How many of them were trophy fish. */
  trophies: number;
  /** How many were landed in a clean fight. */
  clean: number;
}

/** How the phone answers the player. 'vibrate' is for a phone on silent. */
export type SoundMode = 'sound' | 'vibrate' | 'silent';

/** Caught species by fish id. Species not caught yet are missing. */
export type Collection = Map<string, CollectionEntry>;

/** How big the moment of landing a fish is. Times are in seconds. */
export interface Landing {
  /** When the card opens. Until then the fish is in the air. */
  card: number;
  /** From the card to the first star, and from each star to the next. */
  firstBeat: number;
  beatGap: number;
  /** From the last star until a press moves on. */
  rest: number;
  /** Size of the splash. 1 is a big one. */
  splash: number;
  /** Height of the column of water, or 0 for none. */
  column: number;
  /** How hard the screen shakes when the card opens, from 0 to 1. */
  shake: number;
  /** The card slams down and shakes too, with a thump. */
  slams: boolean;
  /** How much the leap slows down in the air, from 0 to 1. */
  slowMotion: number;
  /** How dark the scene gets, from 0 to 1. */
  dim: number;
  /** The fish is a dark shape until a golden flash shows it. */
  isHidden: boolean;
}

export type CatchRecord = 'new-species' | 'trophy' | 'new-heaviest' | 'none';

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
  /** How tired the fish is, from 0 to 1. */
  tired: number;
  /** The special move going on. `warning` runs out first, then `timeLeft`. */
  move: { kind: FightMove; warning: number; timeLeft: number } | null;
  /** Time until the next special move. */
  nextMove: number;
  /** Where the green zone ends now. A dive lowers it. */
  tightLimit: number;
  /** The current, from -1 (towards the player) to 1 (away). Always 0 where `hasCurrent` is false. */
  hasCurrent: boolean;
  current: number;
  /** Where the current is heading, and how long until it changes. */
  currentTarget: number;
  currentLeft: number;
  /** Breaks between special moves are this many times as long. */
  moveGap: number;
  /** Time since the player last started to reel, and since they last yanked the line by tapping. */
  sincePress: number;
  sinceYank: number;
  /** Seconds the line can be too tight before it snaps. */
  snapTime: number;
  /** Seconds the line can be too loose before the fish slips off. */
  slipTime: number;
  /** The fish pulls this many times as hard. Less than 1 in relaxed mode. */
  pullScale: number;
  /** Seconds a special move is announced. */
  moveWarning: number;
  /** Built-up time spent too tight or too loose. */
  tightTime: number;
  looseTime: number;
  /** The closest the line came to snapping or slipping off, from 0 to 1. */
  worstDanger: number;
}

/**
 * The game is always in exactly one phase.
 * `distance` is how far the bobber went, from 0 (nearest) to 1 (farthest).
 * `times` is the time of day and weather when the fish bit.
 * `ready` is when a press moves on from a catch.
 */
export type Phase =
  | { kind: 'idle' }
  | { kind: 'charging'; elapsed: number; power: number }
  /** `quality` is how good the cast is, from 0 to 1. The place decides what that means. */
  | { kind: 'casting'; elapsed: number; duration: number; distance: number; quality: number; isGreat: boolean }
  /** `spot` is the one the cast landed on, if any. */
  | { kind: 'waiting'; timeLeft: number; distance: number; quality: number; spot: Spot | null }
  | { kind: 'bite'; timeLeft: number; hookWindow: number; distance: number; fish: CaughtFish; times: BiteTime[] }
  /** `paused` is true after the player left the game, until the next press. `tip` is the special move being explained, and how long already. The fight waits for both. */
  | { kind: 'reeling'; reeling: boolean; paused: boolean; tip: { move: FightMove; age: number } | null; distance: number; fish: CaughtFish; times: BiteTime[]; fight: Fight }
  /** Pulling in a box of coins, and then looking inside. */
  | { kind: 'box'; elapsed: number; distance: number; coins: number }
  /** `bonus` is the percentage in `coins` for fish caught in a row. `points` is null outside fishing trips. */
  | { kind: 'caught'; elapsed: number; caught: CaughtFish; coins: number; bonus: number; points: number | null; record: CatchRecord; ready: number }
  /** `tankPage` is the page of the aquarium, and `tankSheet` counts the sheets of fish there. `journalPage` is the page shown on the fish screen, `shopPage` the one in the shop and `goalsPage` the one with the goals. `journalSheet` counts from 0, as a place has more fish than fit at once. `journalFish` is the id of the fish shown large, with its story. `asking` is what the player is about to buy. */
  | { kind: 'menu'; screen: Screen; journalPage: JournalPage; journalSheet: number; journalFish: string | null; shopPage: ShopPage; goalsPage: GoalsPage; tankPage: TankPage; tankSheet: number; asking: Asking | null }
  | { kind: 'missed'; elapsed: number; reason: MissReason }
  /** On a fishing trip: picking a boost, and the score at the end. */
  | { kind: 'boost'; elapsed: number; options: Boost[] }
  /** What today's Daily Trip is like, before it starts. */
  | { kind: 'daily'; elapsed: number }
  | { kind: 'trip-end'; elapsed: number };

/** An aquarium, with how many fish it has room for. */
export interface TankSpec extends StyleSpec {
  room: number;
}
