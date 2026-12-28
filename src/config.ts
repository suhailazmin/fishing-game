import type { WaterEffect, Bait, Boost, Challenge, DayPart, EventKind, FightMove, MoveTip, Villager, FishSpecies, Goal, Landing, LineSpec, MedalRecord, Place, PlaceId, Range, Rarity, ReelSpec, RodSpec, StyleSpec, DecorSpec, TankSpec } from './game/types';

/** All tuning values live here. Times are in seconds, weights in kilograms. */
export const CONFIG = {
  cast: {
    /** Time for the power bar to go from empty to full. It then goes back down. */
    chargeTime: 1.1,
    /** How long the bobber flies: shortest cast and longest cast. */
    flightTimeMin: 0.5,
    flightTimeMax: 1.0,
    /** Casts at least this strong count as great casts. */
    greatPower: 0.9,
  },

  bite: {
    /** Random wait before a fish bites. */
    waitMin: 2,
    waitMax: 6,
    /** How long the player has to hook the fish. Rarer fish let go sooner. */
    hookWindow: {
      common: 0.65,
      uncommon: 0.55,
      rare: 0.48,
      epic: 0.43,
      legendary: 0.4,
    } satisfies Record<Rarity, number>,
  },

  result: {
    /** Presses are ignored for this long after a result, so a late tap does not skip it. */
    inputDelay: 0.45,
    /** After skipping to the full card, it stays at least this long. */
    skipRest: 0.35,
    /** How long the "it got away" message stays before returning to idle. */
    missedMessageTime: 2,
  },

  /** Stars shown for each rarity, out of 5. */
  rarityStars: { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5 } satisfies Record<Rarity, number>,

  /**
   * The moment a fish is landed. Common ones stay quick, and each rarity adds something new.
   * Trophy fish use the legendary one.
   */
  landings: {
    common: {
      card: 0.35, firstBeat: 0, beatGap: 0, rest: 0.35,
      splash: 0.8, column: 0, shake: 0.25, slams: false, slowMotion: 0, dim: 0, isHidden: false,
    },
    uncommon: {
      card: 0.4, firstBeat: 0.15, beatGap: 0.12, rest: 0.23,
      splash: 1.1, column: 0, shake: 0.35, slams: false, slowMotion: 0, dim: 0, isHidden: false,
    },
    rare: {
      card: 0.45, firstBeat: 0.2, beatGap: 0.13, rest: 0.29,
      splash: 1.4, column: 0, shake: 0.65, slams: true, slowMotion: 0, dim: 0, isHidden: false,
    },
    epic: {
      card: 0.85, firstBeat: 0.2, beatGap: 0.13, rest: 0.26,
      splash: 1.7, column: 0, shake: 0.8, slams: true, slowMotion: 0.8, dim: 0.4, isHidden: false,
    },
    legendary: {
      card: 1.2, firstBeat: 0.25, beatGap: 0.15, rest: 0.25,
      splash: 2, column: 210, shake: 1, slams: true, slowMotion: 0.8, dim: 0.55, isHidden: true,
    },
  } satisfies Record<Rarity, Landing>,

  /** The fight. Tension goes from 0 (loose) to 1 (tight). */
  reel: {
    startTension: 0.4,
    /** Tension change per second while holding, and while letting go. */
    tensionRise: 0.7,
    /** Keep this above the strongest fish's pull, or easing off would not help. */
    tensionFall: 0.75,
    /** The safe zone is between these two. */
    looseLimit: 0.2,
    tightLimit: 0.8,
    /** Seconds outside the safe zone before the line snaps or the fish slips off. */
    snapTime: 0.7,
    slipTime: 1.1,
    /** Metres of line to reel in after the shortest and longest cast. */
    lineNear: 9,
    lineFar: 16,
    /** Metres reeled in per second while holding. */
    reelSpeed: 4.5,
    /** Metres per second a fish swims away for each point of pull. */
    runSpeed: 1.6,
    /** Reeling again this soon is a yank, which tightens the line. It stops fast tapping from winning. */
    yankGap: 0.4,
    yankTension: 0.14,
    /** How quickly a pull builds up. Lower gives more warning. */
    pullRamp: 1.6,
    /** The heaviest fish of a species pulls this much harder (0.15 = 15%). */
    heavyBonus: 0.15,
    /** Strength left once a fish is fully tired. */
    tiredStrength: 0.45,
  },

  /**
   * Relaxed mode, for anyone who wants more time. Coins, goals and fish are the same as without it.
   * All are "times", so 1 changes nothing.
   */
  relaxed: {
    /** Time to hook the fish. */
    hookTime: 2.2,
    /** Time outside the safe zone before the line snaps or the fish slips off. */
    dangerTime: 1.8,
    /** How hard fish pull. */
    pull: 0.8,
    /** How long a special move is announced. */
    warning: 1.6,
  },

  /** Special moves in a fight. */
  moves: {
    /** Seconds between moves, and how long the player is warned. */
    gap: [2.2, 4.2] as Range,
    warning: 0.65,
    /** No new moves with less line than this left, in metres. */
    lastLine: 2,
    /** How quickly a move's pull builds up. */
    ramp: 4,
    dash: { time: 0.8, pull: 0.85 },
    /** A jump slackens the line, so its pull is below zero. */
    jump: { time: 0.9, pull: -0.95 },
    dive: { time: 2.2, pull: 0.1 },
    rally: { time: 1.2, pull: 0.2 },
    /** Stuck in a rock: the line does not move. Its time only runs while the line is at least this tight. */
    hide: { time: 1, pull: 0.1, tension: 0.5 },
    /** Blown up like a ball: reeling does nothing. Let go, and it floats up by this many metres per second while the line loosens this much slower. */
    puff: { time: 2, pull: 0.1, float: 2.2, fall: 0.4 },
    /** The marker swings this far to each side, this many seconds for each swing. `middle` is where to be when it starts. */
    roll: { time: 2.8, pull: 0.1, swing: 0.28, every: 1.4, middle: [0.41, 0.59] as Range },
    /** During a dive the green zone ends here, and moves this far per second. */
    diveLimit: 0.6,
    limitSpeed: 0.5,
    /** A fish rallies once this much of the line is in. It gets strength back and takes line, in metres per second. */
    rallyFrom: 0.45,
    rallyRest: 0.4,
    rallyRun: 1.6,
  },

  /** The fight stops for one of these the first time a player meets each move. The ids are the moves, and saved games hold them. */
  moveTips: [
    { id: 'dash', text: 'The line gets tight fast. Let go until the fish calms down.' },
    { id: 'jump', text: 'The line goes slack. Hold to reel in until the fish lands.' },
    { id: 'dive', text: 'The green part gets smaller. Reel a little at a time.' },
    { id: 'rally', text: 'The fish gets some strength and line back. Keep going!' },
    { id: 'hide', text: 'It is stuck in a rock. Keep the marker in the gold part to pull it out.' },
    { id: 'puff', text: 'Reeling does not help now. Let go, and the fish floats up to you.' },
    { id: 'roll', text: 'The marker will swing to both sides. Get it into the gold part first.' },
  ] satisfies MoveTip[] as MoveTip[],
  /** Seconds before a press closes a tip, so a press meant for the fight does not. */
  tipDelay: 0.8,

  /** Giant fish that bite now and then, but only of a species the player has caught before. */
  trophy: {
    /** Chance of a trophy at each bite: the first one of a species, and after that. */
    firstChance: 0.12,
    nextChance: 0.05,
    /** Times the normal heaviest weight. */
    weight: [1.25, 1.6] as Range,
    /** Added to its steady pull. Species with special moves are hard already, so they get less, apart from common ones. */
    extraPull: 0.08,
    extraPullWithMoves: 0.02,
    /** Its pull can never get stronger than this, so letting go always helps. */
    maxPull: 0.6,
    /** Takes this many times longer to tire. */
    stamina: 1.5,
    /** Extra special moves for trophies of a species that has none, and of common ones. */
    moves: ['dash', 'rally'] as FightMove[],
    /** Sells for this many times the heaviest normal fish. */
    coins: 2,
  },

  /** What makes each place and the weather play differently. All are "times", so 1 changes nothing. */
  waters: {
    /** Places to aim for. They move after every cast. `at` and `reach` are parts of the power bar. */
    spot: { from: 0.3, to: 0.88, reach: 0.09, goldenChance: 0.1 },
    lily: { luck: 1.3, wait: 0.5 } satisfies Partial<WaterEffect> as Partial<WaterEffect>,
    /** A rare find, in any place. */
    golden: { luck: 3, size: 1.5, trophy: 3, wait: 0.4 } satisfies Partial<WaterEffect> as Partial<WaterEffect>,
    /** The rare events that bring fish. */
    school: { wait: 0.2 } satisfies Partial<WaterEffect> as Partial<WaterEffect>,
    giant: { wait: 0.7 } satisfies Partial<WaterEffect> as Partial<WaterEffect>,
    /** Fish bite sooner in rain, and make special moves sooner. */
    rainWait: 0.7,
    rainMoveGap: 0.75,
    /** Tasik Rimba at dawn. */
    dawnLuck: 1.4,
    /** Jeti Kampung: casts this long reach deep water, where fish are heavier. */
    deepFrom: 0.7,
    deepSize: 1.7,
    /** Kelong Laut: the deepest drop brings heavier fish, and so does monsoon rain. */
    iceDepthSize: 1.6,
    stormSize: 1.4,
    /**
     * Paya Bakau: the best cast moves with the tide, between these two parts of the power bar. High water lets the fish in
     * among the roots on the far side, and low water sends them back to the channel, nearer to the dock. A cast this far from the best one finds only what
     * the shortest cast would in the other places. `length` is the seconds from one high tide to the next.
     */
    tide: { length: 200, high: 0.85, low: 0.3, falloff: 0.5, reach: 0.08 },
    /** Jeti Kampung's current. It adds this much tension and takes this many metres of line per second. */
    current: { tension: 0.1, line: 0.9, calm: [1.5, 3] as Range, run: [2.2, 3.8] as Range, turnSpeed: 1.5 },
  },

  /** Rare events. They only turn up after a catch, so casting and pulling back at once does not bring more of them. */
  events: {
    /** Chance after each catch, once the player has caught this many fish. */
    chance: 0.1,
    firstCatches: 3,
    /** How common each one is next to the others, and how many casts it stays for. */
    odds: { school: 4, box: 3, giant: 2 } satisfies Record<EventKind, number>,
    casts: { school: 3, box: 2, giant: 2 } satisfies Record<EventKind, number>,
    /** Fish the player still needs (a new kind for a school, a first trophy for a giant) come this many times more often. */
    needed: 3,
    /** Rarer fish do not swim in schools. */
    schoolRarities: ['common', 'uncommon', 'rare'] as Rarity[],
    /** Only fish that grow at least this heavy, in kilograms, cast a giant shadow. */
    giantFrom: 3,
    /** Coins in a box, before the bonus of the place. */
    boxCoins: [20, 60] as Range,
    /** Seconds to pull a box in, and from then until a press moves on. */
    boxPull: 1.3,
    boxRest: 0.7,
  },

  sound: {
    /** Overall loudness, from 0 to 1. */
    volume: 0.5,
    /** The steady background of each place. */
    beds: {
      lake: { lapping: 0.045, insects: 0.1, rain: 0.07 },
      reef: { waves: 0.05, wind: 0.012, rain: 0.07 },
      ice: { deep: 0.075, wind: 0.03, rain: 0.07 },
      mangrove: { lapping: 0.035, insects: 0.075, rain: 0.07 },
    } as Record<PlaceId, Partial<Record<'rain' | 'lapping' | 'waves' | 'deep' | 'wind' | 'insects', number>>>,
    /** How loud the jungle insects are at each time. Rain quietens them. */
    insects: { evening: 1, night: 0.45, dawn: 0.35, day: 0.7 } satisfies Record<DayPart, number>,
    /** How much louder rain makes the wind (1 = double). */
    monsoonWind: 1.6,
    /** Birds, boats, creaking wood and the like: how loud, and the seconds between them. */
    callVolume: 0.05,
    callGap: [4, 10] as Range,
    /** The tunes themselves are in `audio/tunes.ts`. */
    music: {
      /** How loud the melody is, and the plucked notes under it (1 = as loud). */
      volume: 0.05,
      pluckVolume: 0.5,
      /** Seconds that a plucked note rings. */
      pluckLength: 1.1,
      /** Times the volume while a fish bites or fights, and on the card of a catch. */
      quietInFight: 0.4,
      /** Seconds before a tune starts in a new place, and between the end of a tune and the next time. */
      startAfter: 1.5,
      rest: [6, 14] as Range,
    },
  },

  scenery: {
    /** Seconds for a full day: evening, night, dawn and day. */
    dayLength: 480,
    /** When each part starts, from 0 to 1. The game opens at 0, in the evening. */
    partStarts: { night: 0.18, dawn: 0.5, day: 0.66, evening: 0.92 },
    /** How long dry and rainy spells last, and how long rain takes to start or stop. */
    clearTime: [90, 190] as Range,
    rainTime: [70, 120] as Range,
    rainFadeTime: 5,
  },

  coins: {
    /** What the lightest fish of each rarity sells for. */
    rarityValue: { common: 5, uncommon: 11, rare: 26, epic: 60, legendary: 140 } satisfies Record<Rarity, number>,
    /** The heaviest fish of a species sells for this much more (1 = double). */
    heavyBonus: 1,
    /**
     * Fish caught in a row sell for more: this many percent for each one after the first, up to `most`.
     * For a player who lands 9 of 10 fish, that is about 11% more coins.
     */
    streak: { percent: 2, most: 20 },
  },

  /** The first rod is free. Better rods help, but no rod can win a fight by itself. */
  rods: [
    { id: 'old', name: 'Old Rod', price: 0, pull: 1, speed: 1, luck: 1 },
    { id: 'river', name: 'River Rod', price: 150, pull: 0.92, speed: 1.06, luck: 1.2 },
    { id: 'pro', name: 'Pro Rod', price: 1500, pull: 0.84, speed: 1.12, luck: 1.5 },
    { id: 'master', name: 'Master Rod', price: 8000, pull: 0.76, speed: 1.18, luck: 2 },
  ] satisfies RodSpec[] as RodSpec[],

  /**
   * The first reel and line are free and change nothing. Each of the others is better at one thing and worse at another,
   * so they are a choice and not an upgrade. All numbers are "times", so 1 changes nothing.
   * Keep `fall` at 1 or more. If not, the strongest fish could tighten the line even while the player lets go.
   */
  reels: [
    { id: 'basic', name: 'Basic Reel', price: 0, good: 'Good at everything', bad: '', speed: 1, rise: 1, fall: 1 },
    { id: 'fast', name: 'Fast Reel', price: 500, good: 'Reels in faster', bad: 'Tightens faster', speed: 1.4, rise: 1.5, fall: 1 },
    { id: 'smooth', name: 'Smooth Reel', price: 1200, good: 'Tightens slower', bad: 'Reels in slower', speed: 0.8, rise: 0.6, fall: 1 },
    { id: 'sea', name: 'Sea Reel', price: 4000, good: 'Loosens faster', bad: 'Reels in slower', speed: 0.7, rise: 1, fall: 1.3 },
  ] satisfies ReelSpec[] as ReelSpec[],

  lines: [
    { id: 'basic', name: 'Basic Line', price: 0, good: 'Good for any fish', bad: '', luck: 1, size: 1, wait: 1, snap: 1 },
    { id: 'thick', name: 'Thick Line', price: 400, good: 'Slow to snap', bad: 'Fewer rare fish', luck: 0.5, size: 1, wait: 1, snap: 1.5 },
    { id: 'sinking', name: 'Sinking Line', price: 1500, good: 'Heavier fish', bad: 'Longer wait', luck: 1, size: 2, wait: 1.35, snap: 1 },
    { id: 'clear', name: 'Clear Line', price: 5000, good: 'More rare fish', bad: 'Snaps sooner', luck: 1.8, size: 1, wait: 1, snap: 0.8 },
  ] satisfies LineSpec[] as LineSpec[],

  /** Hats and bobbers are only for looks. The first ones are free. Keep every id different, also between the two lists. */
  hats: [
    { id: 'straw', name: 'Straw Hat', price: 0 },
    { id: 'songkok', name: 'Songkok', price: 500 },
    { id: 'terendak', name: 'Terendak', price: 1500 },
    { id: 'captain', name: "Captain's Hat", price: 4000 },
    { id: 'golden', name: 'Golden Hat', price: 12000 },
  ] satisfies StyleSpec[] as StyleSpec[],

  bobbers: [
    { id: 'classic', name: 'Red Bobber', price: 0 },
    { id: 'duck', name: 'Rubber Duck', price: 300 },
    { id: 'durian', name: 'Durian', price: 1000 },
    { id: 'firefly', name: 'Glow Bobber', price: 2500 },
  ] satisfies StyleSpec[] as StyleSpec[],

  /** For looks too, but none is free, and players can show as many as they like. Only one boat fits, though. */
  decor: [
    { id: 'pelita', name: 'Oil Lamps', price: 1500, isBoat: false },
    { id: 'cat', name: 'Cat', price: 3000, isBoat: false },
    { id: 'wau', name: 'Moon Kite', price: 6000, isBoat: false },
    { id: 'sampan', name: 'Sampan', price: 5000, isBoat: true },
    { id: 'perahu', name: 'Painted Boat', price: 10000, isBoat: true },
  ] satisfies DecorSpec[] as DecorSpec[],

  /** The aquarium is only for looks too, and gives players with everything else something to save for. A regular player earns about 12,000 coins an hour by then, so all of it takes about 19 hours. `room` is how many fish fit. */
  tanks: [
    { id: 'small', name: 'Small Tank', price: 0, room: 4 },
    { id: 'home', name: 'Home Tank', price: 4000, room: 8 },
    { id: 'grand', name: 'Grand Tank', price: 15000, room: 14 },
    { id: 'hall', name: 'Ocean Hall', price: 50000, room: 24 },
  ] satisfies TankSpec[] as TankSpec[],

  /** Things for in the tank. Each has a place of its own, so all of them fit together. */
  tankDecor: [
    { id: 'grass', name: 'Sea Grass', price: 1000 },
    { id: 'coral', name: 'Coral Garden', price: 2500 },
    { id: 'jar', name: 'Clay Jar', price: 4000 },
    { id: 'chest', name: 'Treasure Chest', price: 8000 },
    { id: 'clam', name: 'Giant Clam', price: 14000 },
    { id: 'wreck', name: 'Shipwreck', price: 25000 },
    { id: 'fort', name: 'Old Fort', price: 40000 },
    { id: 'turtle', name: 'Sea Turtle', price: 60000 },
  ] satisfies StyleSpec[] as StyleSpec[],
  /** How many fish to choose from are shown at once. */
  tankSheet: 12,

  /** Bait comes in packs. One is used up each time a fish bites. */
  baitPack: 5,
  /**
   * The first bait is free and never runs out. The ones with a `place` are only sold and used there. Every fish is in
   * the `likedBy` of exactly one of them. They change which fish bites but not how rare it is, so they do not bring more coins.
   */
  baits: [
    { id: 'worm', name: 'Worm', text: 'Good for any fish', price: 0, luck: 1, size: 1, trophy: 1, anyTime: false },
    { id: 'big', name: 'Big Bait', text: 'Brings heavier fish', price: 20, luck: 1, size: 3, trophy: 2, anyTime: false },
    { id: 'glow', name: 'Glow Bait', text: 'Ignores bite times', price: 40, luck: 1, size: 1, trophy: 1, anyTime: true },
    { id: 'lucky', name: 'Lucky Bait', text: 'Brings rarer fish', price: 60, luck: 2.6, size: 1, trophy: 1, anyTime: false },

    { id: 'cricket', name: 'Cricket', price: 15, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'lake', likedBy: ['sardine', 'bluegill', 'sepat', 'trout', 'tilapia', 'kelisa'] },
    { id: 'palm-fruit', name: 'Palm Fruit', price: 15, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'lake', likedBy: ['perch', 'carp', 'jelawat', 'temoleh', 'golden-koi'] },
    { id: 'frog', name: 'Frog', price: 15, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'lake', likedBy: ['largemouth-bass', 'haruan', 'pike', 'belida', 'sturgeon'] },
    { id: 'liver', name: 'Chicken Liver', price: 15, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'lake', likedBy: ['catfish', 'keli', 'baung', 'eel'] },

    { id: 'prawn', name: 'Live Prawn', price: 25, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'reef', likedBy: ['belanak', 'gelama', 'parrotfish', 'senangin', 'kurau'] },
    { id: 'squid', name: 'Squid', price: 25, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'reef', likedBy: ['kerisi', 'bawal', 'duri', 'merah'] },
    { id: 'live-sardine', name: 'Live Sardine', price: 25, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'reef', likedBy: ['tongkol', 'barracuda', 'talang', 'sailfish', 'setuhuk'] },
    { id: 'feathers', name: 'Feather Lure', price: 25, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'reef', likedBy: ['clownfish', 'blue-tang', 'bilis', 'parang', 'mahi-mahi', 'belitong'] },

    { id: 'tiny-shrimp', name: 'Tiny Shrimp', price: 40, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'ice', likedBy: ['kekek', 'delah', 'selangat', 'bawal-hitam', 'sebelah', 'kerapu-tikus'] },
    { id: 'jig', name: 'Metal Jig', price: 40, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'ice', likedBy: ['herring', 'timah', 'ebek', 'haruan-tasik', 'pisang-pisang'] },
    { id: 'crab', name: 'Small Crab', price: 40, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'ice', likedBy: ['buntal', 'kaci', 'wolffish', 'halibut'] },
    { id: 'fish-head', name: 'Fish Head', price: 40, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'ice', likedBy: ['cod', 'arctic-char', 'kertang', 'greenland-shark', 'jerung-tukul'] },

    { id: 'mud-worm', name: 'Mud Worm', price: 50, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'mangrove', likedBy: ['kapas', 'lidah', 'gerut-gerut', 'lundu', 'sembilang'] },
    { id: 'moss', name: 'Green Moss', price: 50, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'mangrove', likedBy: ['kitang', 'jolong-jolong', 'dengkis', 'bandang'] },
    { id: 'fiddler-crab', name: 'Fiddler Crab', price: 50, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'mangrove', likedBy: ['belacak', 'sumpit', 'daun-baru', 'ungah', 'pari-rimau', 'yu-kemejan'] },
    { id: 'live-mullet', name: 'Live Mullet', price: 50, luck: 1, size: 1, trophy: 1, anyTime: false, place: 'mangrove', likedBy: ['kerong-kerong', 'bulan-bulan', 'malong', 'gagok', 'yu-gergaji'] },
  ] satisfies Bait[] as Bait[],
  /** Fish that like the bait in use are this many times likelier than others as rare as them. A whole number. */
  likedBonus: 5,
  /** With an any-time bait, fish that would not bite now are this many times likelier than others as rare as them. */
  awayBonus: 3,

  /**
   * Villagers who each ask for a fish. New ones come once all are done, or on a new day. They ask in different
   * places, so a player who stays in the best place earns little from them, and one who travels earns about 10% more.
   */
  orders: {
    count: 3,
    /** Coins on top of the price of the fish, times the `orderBonus` of the best open place. Other fish are never asked for. */
    rewards: { common: 30, uncommon: 45, rare: 80 } as Partial<Record<Rarity, number>>,
    /** How often a heavy one is asked for, how heavy (0 is the lightest of its kind and 1 the heaviest), and how many times more it pays. */
    heavyChance: 0.5,
    heavyFrom: 0.4,
    heavyReward: 1.5,
  },
  villagers: [
    { id: 'ros', name: 'Mak Cik Ros' },
    { id: 'din', name: 'Pak Din' },
    { id: 'wan', name: 'Tok Wan' },
    { id: 'lim', name: 'Uncle Lim' },
    { id: 'devi', name: 'Auntie Devi' },
    { id: 'lina', name: 'Kak Lina' },
  ] satisfies Villager[] as Villager[],

  /** Daily and weekly challenges pay `challengeBonus` times their reward, for the best place the player has opened. It grows faster than `coinBonus`, because better rods and bait bring more coins too. */
  places: [
    { id: 'lake', name: 'Tasik Rimba', price: 0, coinBonus: 1, challengeBonus: 1, orderBonus: 1 },
    { id: 'reef', name: 'Jeti Kampung', price: 600, coinBonus: 1.5, challengeBonus: 2, orderBonus: 4 },
    { id: 'ice', name: 'Kelong Laut', price: 3500, coinBonus: 2.2, challengeBonus: 5, orderBonus: 12 },
    { id: 'mangrove', name: 'Paya Bakau', price: 25000, coinBonus: 3, challengeBonus: 8, orderBonus: 18 },
  ] satisfies Place[] as Place[],

  /** How many goals are open at once. */
  goalsShown: 3,
  /** Seconds a finished goal stays on screen. */
  noticeTime: 3.2,
  /** From this price on, the game asks before it buys something. */
  askFrom: 1000,
  /** Seconds before the answer counts, so a double press on a price does not buy it. */
  askDelay: 0.35,
  /** Done in this order. An id stays the same when its target changes, so finished goals stay finished. */
  goals: [
    { id: 'catch-3', text: 'Catch 3 fish', measure: 'common', target: 3, reward: 15 },
    { id: 'kinds-3', text: 'Find 3 kinds of fish', measure: 'species', target: 3, reward: 20 },
    { id: 'great-casts-3', text: 'Make 3 great casts', measure: 'great-casts', target: 3, reward: 20 },
    { id: 'row-3', text: 'Catch 3 fish in a row', measure: 'streak', target: 3, reward: 25 },
    { id: 'heavy-5', text: 'Catch a fish of 5 kg or more', measure: 'heaviest', target: 5, reward: 30 },
    { id: 'rod-2', text: 'Buy a better rod', measure: 'rods', target: 2, reward: 40 },
    { id: 'uncommon-5', text: 'Catch 5 uncommon fish or better', measure: 'uncommon', target: 5, reward: 40 },
    { id: 'rare-1', text: 'Catch a rare fish or better', measure: 'rare', target: 1, reward: 50 },
    { id: 'place-2', text: 'Travel to a new place', measure: 'places', target: 2, reward: 60 },
    { id: 'gear-1', text: 'Buy a reel or a line', measure: 'gear', target: 1, reward: 60 },
    { id: 'great-casts-15', text: 'Make 15 great casts', measure: 'great-casts', target: 15, reward: 60 },
    { id: 'kinds-10', text: 'Find 10 kinds of fish', measure: 'species', target: 10, reward: 100 },
    { id: 'trophy-1', text: 'Catch a trophy fish', measure: 'trophies', target: 1, reward: 100 },
    { id: 'row-6', text: 'Catch 6 fish in a row', measure: 'streak', target: 6, reward: 100 },
    { id: 'epic-1', text: 'Catch an epic fish or better', measure: 'epic', target: 1, reward: 120 },
    { id: 'place-3', text: 'Open 3 places', measure: 'places', target: 3, reward: 150 },
    { id: 'heavy-60', text: 'Catch a fish of 60 kg or more', measure: 'heaviest', target: 60, reward: 150 },
    { id: 'catch-75', text: 'Catch 75 fish', measure: 'common', target: 75, reward: 200 },
    { id: 'kinds-25', text: 'Find 25 kinds of fish', measure: 'species', target: 25, reward: 200 },
    { id: 'trip-2000', text: 'Start a trip and score 2,000 points', measure: 'trip', target: 2000, reward: 200 },
    { id: 'legendary-1', text: 'Catch a legendary fish', measure: 'legendary', target: 1, reward: 300 },
    { id: 'trophy-5', text: 'Get trophies of 5 kinds of fish', measure: 'trophies', target: 5, reward: 300 },
    { id: 'shells-50', text: 'Win 50 shells', measure: 'shells', target: 50, reward: 300 },
    { id: 'kinds-40', text: 'Find 40 kinds of fish', measure: 'species', target: 40, reward: 400 },
    { id: 'trip-5000', text: 'Start a trip and score 5,000 points', measure: 'trip', target: 5000, reward: 400 },
    { id: 'place-4', text: 'Open every place', measure: 'places', target: 4, reward: 500 },
    { id: 'trophy-15', text: 'Get trophies of 15 kinds of fish', measure: 'trophies', target: 15, reward: 500 },
    { id: 'shells-150', text: 'Win 150 shells', measure: 'shells', target: 150, reward: 600 },
    { id: 'kinds-60', text: 'Find 60 kinds of fish', measure: 'species', target: 60, reward: 700 },
    { id: 'trophy-40', text: 'Get trophies of 40 kinds of fish', measure: 'trophies', target: 40, reward: 1000 },
    { id: 'shells-300', text: 'Win 300 shells', measure: 'shells', target: 300, reward: 1000 },
    { id: 'kinds-20', text: 'Find all 80 kinds of fish', measure: 'species', target: 80, reward: 1000 },
    { id: 'trophy-20', text: 'Get trophies of all 80 kinds', measure: 'trophies', target: 80, reward: 3000 },
  ] satisfies Goal[] as Goal[],

  /**
   * Records in the journal. Medals pay no coins: they are for players who own everything.
   * They are worked out from the player's catches and coins, so changing a number can add or take away medals.
   */
  records: [
    { name: 'Biggest fish', measure: 'heaviest', medals: [10, 100, 400] },
    { name: 'Rarest fish', measure: 'rarest', medals: [3, 4, 5] },
    { name: 'Fish caught', measure: 'common', medals: [50, 250, 1000] },
    { name: 'Coins earned', measure: 'earned', medals: [2500, 20000, 75000] },
    { name: 'Kinds found', measure: 'species', medals: [15, 35, 80] },
    { name: 'Trophies won', measure: 'trophies', medals: [5, 25, 80] },
    { name: 'Shells won', measure: 'shells', medals: [80, 200, 400] },
    { name: 'Best trip', measure: 'trip', medals: [3000, 6000, 10000] },
  ] satisfies MedalRecord[] as MedalRecord[],

  /**
   * Each fish has five shells to win: catch it, catch it often, catch a heavy one, land a trophy, and win a clean fight.
   * They pay no coins. They are worked out from the player's catches, so changing a number can add or take away shells.
   */
  shells: {
    /** How many to catch. */
    catches: { common: 10, uncommon: 8, rare: 6, epic: 4, legendary: 3 } satisfies Record<Rarity, number>,
    /** How heavy: 0 is the lightest of its kind and 1 the heaviest. */
    heavyFrom: 0.8,
    /** In a clean fight the line never gets further than this on its way to snapping or slipping off (1). Lower than 0.6 is too hard with some fish. */
    cleanDanger: 0.6,
  },

  /**
   * Fishing trips: a few casts for as many points as possible, with the player's own tackle and the free bait.
   * The points are flatter than the coins, so one lucky fish does not decide a trip.
   */
  trips: {
    /** Catches before trips open. */
    from: 10,
    casts: 10,
    /** The player picks a boost after this many casts, out of this many. */
    boostAt: [0, 3, 6],
    offers: 3,
    /** For the lightest fish of each rarity. The heaviest score twice as much. */
    points: { common: 100, uncommon: 150, rare: 250, epic: 400, legendary: 600 } satisfies Record<Rarity, number>,
    /** Times the points for a trophy and for a clean fight, and the part added for each fish in a row before this one. */
    trophyPoints: 2,
    cleanPoints: 1.25,
    rowPoints: 0.05,
    /** The Daily Trip is the same for everyone: one try a day, with borrowed tackle and the free bait. */
    daily: {
      rod: 'pro',
      reel: 'basic',
      line: 'basic',
      rainChance: 0.3,
      /** Coins for finishing it, times the `challengeBonus` of the best open place. */
      reward: 60,
    },
    /** Presses are ignored for this long when boosts or the score come up. */
    inputDelay: 0.5,
    /** Seconds to press "End trip" again. */
    endTime: 3,
    /**
     * Waiting is never the bad side, because it costs nothing when casts are counted. The Daily Trip needs `boostAt` times `offers` of them. Keep `pull` at 1 or less, or letting go
     * would not always loosen the line. Ids are saved until the next Daily Trip, and may go after that.
     */
    boosts: [
      { id: 'eyes', name: 'Sharp Eyes', good: 'More rare fish', bad: 'Snaps sooner', luck: 2, snap: 0.92 },
      { id: 'giants', name: 'Giant Hunter', good: 'More trophies', bad: 'Snaps sooner', trophy: 3, snap: 0.88 },
      { id: 'heavy', name: 'Heavy Water', good: 'Heavier fish', bad: 'Less time to hook', size: 2.5, hook: 0.9 },
      { id: 'small', name: 'Small Fry', good: 'Common fish score x2.5', bad: 'Rare or better scores half', points: { common: 2.5, rare: 0.5 } },
      { id: 'steady', name: 'Steady Hands', good: 'Clean fights score x1.5', bad: 'Other fights score half', points: { clean: 1.5, messy: 0.5 } },
      { id: 'last', name: 'Last Chance', good: 'The last cast scores x3', bad: 'Other casts score 10% less', points: { last: 3, early: 0.9 } },
      { id: 'extra', name: 'Extra Bait', good: '2 more casts', bad: 'All fish score 10% less', casts: 2, points: { all: 0.9 } },
      { id: 'roll', name: 'On a Roll', good: 'Fish in a row score more', bad: 'Less time to hook', row: 0.11, hook: 0.9 },
      { id: 'big', name: 'Big Game', good: 'Rare or better scores x1.6', bad: 'Common fish score half', points: { rare: 1.6, common: 0.5 } },
      { id: 'cup', name: 'Golden Cup', good: 'Trophies score x3', bad: 'Other fish score 10% less', points: { trophy: 3, plain: 0.9 } },
      { id: 'calm', name: 'Calm Water', good: 'Fish pull less hard', bad: 'All fish score 5% less', pull: 0.8, points: { all: 0.95 } },
      { id: 'golden', name: 'Golden Tide', good: 'Golden water comes often', bad: 'Less time to hook', golden: 8, hook: 0.9 },
    ] satisfies Boost[] as Boost[],
  },

  /**
   * Every day has one easy, one medium and one hard challenge, taken in turn from this list.
   * Keep at least one of each level without a `fish`, for players with one place.
   */
  challenges: [
    { id: 'any-5', text: 'Catch 5 fish', level: 'easy', measure: 'catch', target: 5, reward: 30 },
    { id: 'great-4', text: 'Make 4 great casts', level: 'easy', measure: 'great-cast', target: 4, reward: 30 },
    { id: 'evening-3', text: 'Catch 3 fish in the evening', level: 'easy', measure: 'catch', target: 3, reward: 30, during: 'evening' },
    { id: 'small-3', text: 'Catch 3 common fish', level: 'easy', measure: 'catch', target: 3, reward: 30, rarities: ['common'] },
    { id: 'day-3', text: 'Catch 3 fish in the day', level: 'easy', measure: 'catch', target: 3, reward: 30, during: 'day' },

    { id: 'rain-3', text: 'Catch 3 fish in the rain', level: 'medium', measure: 'catch', target: 3, reward: 60, during: 'rain' },
    { id: 'night-4', text: 'Catch 4 fish at night', level: 'medium', measure: 'catch', target: 4, reward: 60, during: 'night' },
    { id: 'row-4', text: 'Catch 4 fish in a row', level: 'medium', measure: 'row', target: 4, reward: 60 },
    { id: 'trout-2', text: 'Catch 2 Tengas', level: 'medium', measure: 'catch', target: 2, reward: 60, fish: 'trout' },
    { id: 'dawn-2', text: 'Catch 2 fish at dawn', level: 'medium', measure: 'catch', target: 2, reward: 60, during: 'dawn' },
    { id: 'catfish-2', text: 'Catch 2 Patin', level: 'medium', measure: 'catch', target: 2, reward: 60, fish: 'catfish' },
    { id: 'parrotfish-2', text: 'Catch 2 Jenahak', level: 'medium', measure: 'catch', target: 2, reward: 60, fish: 'parrotfish' },
    { id: 'char-2', text: 'Catch 2 Siakap', level: 'medium', measure: 'catch', target: 2, reward: 60, fish: 'arctic-char' },

    { id: 'kitang-2', text: 'Catch 2 Kitang', level: 'medium', measure: 'catch', target: 2, reward: 60, fish: 'kitang' },
    { id: 'pike-1', text: 'Catch a Toman', level: 'hard', measure: 'catch', target: 1, reward: 120, fish: 'pike' },
    { id: 'heavy-10', text: 'Catch a fish of 10 kg or more', level: 'hard', measure: 'catch', target: 1, reward: 120, minWeight: 10 },
    { id: 'rare-2', text: 'Catch 2 rare fish or better', level: 'hard', measure: 'catch', target: 2, reward: 120, rarities: ['rare', 'epic', 'legendary'] },
    { id: 'heavy-night', text: 'Catch a fish of 5 kg or more at night', level: 'hard', measure: 'catch', target: 1, reward: 120, minWeight: 5, during: 'night' },
    { id: 'rare-rain', text: 'Catch a rare fish in the rain', level: 'hard', measure: 'catch', target: 1, reward: 120, rarities: ['rare', 'epic', 'legendary'], during: 'rain' },
    { id: 'barracuda-1', text: 'Catch an Alu-alu', level: 'hard', measure: 'catch', target: 1, reward: 120, fish: 'barracuda' },
    { id: 'ungah-1', text: 'Catch an Ungah', level: 'hard', measure: 'catch', target: 1, reward: 120, fish: 'ungah' },
    { id: 'wolffish-1', text: 'Catch a Gerepoh', level: 'hard', measure: 'catch', target: 1, reward: 120, fish: 'wolffish' },
  ] satisfies Challenge[] as Challenge[],

  /**
   * One of each level every week, from Monday. Each takes a normal player about 40 to 65 bites. The levels have
   * 5, 4 and 3 to choose from, so the same three only come back after 60 weeks. No id may also be a daily one.
   */
  weeklyChallenges: [
    { id: 'week-any-40', text: 'Catch 40 fish', level: 'easy', measure: 'catch', target: 40, reward: 200 },
    { id: 'week-great-25', text: 'Make 25 great casts', level: 'easy', measure: 'great-cast', target: 25, reward: 200 },
    { id: 'week-rain-15', text: 'Catch 15 fish in the rain', level: 'easy', measure: 'catch', target: 15, reward: 200, during: 'rain' },
    { id: 'week-common-20', text: 'Catch 20 common fish', level: 'easy', measure: 'catch', target: 20, reward: 200, rarities: ['common'] },
    { id: 'week-evening-10', text: 'Catch 10 fish in the evening', level: 'easy', measure: 'catch', target: 10, reward: 200, during: 'evening' },

    { id: 'week-rare-10', text: 'Catch 10 rare fish or better', level: 'medium', measure: 'catch', target: 10, reward: 400, rarities: ['rare', 'epic', 'legendary'] },
    { id: 'week-night-15', text: 'Catch 15 fish at night', level: 'medium', measure: 'catch', target: 15, reward: 400, during: 'night' },
    { id: 'week-row-10', text: 'Catch 10 fish in a row', level: 'medium', measure: 'row', target: 10, reward: 400 },
    { id: 'week-heavy-8', text: 'Catch 8 fish of 10 kg or more', level: 'medium', measure: 'catch', target: 8, reward: 400, minWeight: 10 },

    { id: 'week-trophy-3', text: 'Catch 3 trophy fish', level: 'hard', measure: 'catch', target: 3, reward: 700, trophy: true },
    { id: 'week-epic-5', text: 'Catch 5 epic fish or better', level: 'hard', measure: 'catch', target: 5, reward: 700, rarities: ['epic', 'legendary'] },
    { id: 'week-heavy-4', text: 'Catch 4 fish of 20 kg or more', level: 'hard', measure: 'catch', target: 4, reward: 700, minWeight: 20 },
  ] satisfies Challenge[] as Challenge[],

  /** How many fish the journal shows at once. More would be too small to read on a phone. */
  journalSheet: 10,

  /** 1 makes all weights equally likely. Higher makes heavy fish less common. */
  weightCurve: { near: 2.4, far: 1.3 },

  /** Rare fish that only bite at certain times come this much more often while they do. */
  timedBonus: 1.6,

  /** Relative chance of each rarity, for the shortest and the longest cast. */
  rarityOdds: {
    near: { common: 78, uncommon: 18, rare: 3, epic: 0.8, legendary: 0.2 },
    far: { common: 40, uncommon: 30, rare: 16, epic: 9, legendary: 5 },
  } satisfies Record<'near' | 'far', Record<Rarity, number>>,

  /**
   * Names are Malaysian. Some ids are from an older theme, and stay because saved games use them.
   * Each place has 20 fish. A new rare, epic or legendary fish should only bite when another of its place and
   * rarity already does. If not, there are more hours with rare fish, and coins come in faster.
   */
  fish: [
    {
      id: 'sardine', name: 'Seluang', place: 'lake', rarity: 'common', weightMin: 0.05, weightMax: 0.2,
      story: 'Small river fish that swim in big, shining groups. Many people love them fried until crispy.',
      // Barely pulls.
      fight: { steadyPull: 0, burstPull: [0.05, 0.15], burstTime: [0.4, 0.8], calmTime: [1, 2], tireTime: 6 },
    },
    {
      id: 'perch', name: 'Lampam', place: 'lake', rarity: 'common', weightMin: 0.2, weightMax: 1.5,
      story: 'It eats leaves and fruit that fall into the river. Young ones are often kept in aquariums.',
      // Small, quick tugs.
      fight: { steadyPull: 0, burstPull: [0.2, 0.35], burstTime: [0.3, 0.6], calmTime: [0.7, 1.4], tireTime: 9 },
    },
    {
      id: 'bluegill', name: 'Puyu', place: 'lake', rarity: 'common', weightMin: 0.05, weightMax: 1,
      story: 'It can breathe air. When its pond dries up, it crawls over wet land to find a new one.',
      // Small, but never stops tugging.
      fight: { steadyPull: 0.03, burstPull: [0.18, 0.32], burstTime: [0.3, 0.5], calmTime: [0.5, 1], tireTime: 9 },
    },
    {
      id: 'carp', name: 'Kalui', place: 'lake', rarity: 'common', weightMin: 1, weightMax: 10,
      story: 'The giant gourami. It breathes air at the surface, builds a nest from plants and guards its eggs.',
      // Slow, steady pull.
      fight: { steadyPull: 0.14, burstPull: [0.04, 0.1], burstTime: [1, 2], calmTime: [1, 2], tireTime: 14 },
    },
    {
      id: 'sepat', name: 'Sepat Siam', place: 'lake', rarity: 'common', weightMin: 0.05, weightMax: 0.5,
      story: 'It breathes air, so it can live in shallow rice fields. It is often salted and dried in the sun.',
      // Shy little pulls.
      fight: { steadyPull: 0.02, burstPull: [0.08, 0.18], burstTime: [0.4, 0.8], calmTime: [0.9, 1.7], tireTime: 7 },
    },
    {
      id: 'tilapia', name: 'Tilapia', place: 'lake', rarity: 'common', weightMin: 0.3, weightMax: 3,
      story: 'It came from Africa, and now lives in rivers and fish farms all over Malaysia. Many mothers keep their eggs safe in their mouth.',
      // Shakes its head all the way in.
      fight: { steadyPull: 0.06, burstPull: [0.16, 0.28], burstTime: [0.4, 0.9], calmTime: [0.8, 1.6], tireTime: 11 },
    },
    {
      id: 'trout', name: 'Tengas', place: 'lake', rarity: 'uncommon', weightMin: 0.5, weightMax: 5,
      story: 'A smaller cousin of the Kelah. It likes cool, clean streams that run fast from the hills.',
      bites: ['dawn', 'day'],
      moves: ['jump'],
      // Frequent short darts.
      fight: { steadyPull: 0.05, burstPull: [0.35, 0.5], burstTime: [0.3, 0.6], calmTime: [0.5, 1], tireTime: 14 },
    },
    {
      id: 'largemouth-bass', name: 'Sebarau', place: 'lake', rarity: 'uncommon', weightMin: 0.5, weightMax: 9,
      story: 'A strong hunter that chases smaller fish. Anglers love it because it hits the hook so hard.',
      bites: ['dawn', 'day', 'evening'],
      moves: ['jump'],
      // Hits hard, rests, then hits again.
      fight: { steadyPull: 0.06, burstPull: [0.34, 0.48], burstTime: [0.5, 1], calmTime: [0.8, 1.6], tireTime: 16 },
    },
    {
      id: 'catfish', name: 'Patin', place: 'lake', rarity: 'uncommon', weightMin: 3, weightMax: 30,
      story: 'Patin cooked in tempoyak, a sauce made from durian, is a famous dish from Pahang.',
      bites: ['evening', 'night'],
      moves: ['dive'],
      // Heavy, long pulls.
      fight: { steadyPull: 0.12, burstPull: [0.2, 0.3], burstTime: [1.5, 2.5], calmTime: [1, 1.8], tireTime: 18 },
    },
    {
      id: 'haruan', name: 'Haruan', place: 'lake', rarity: 'uncommon', weightMin: 0.5, weightMax: 3,
      story: 'It breathes air, and can wait in the mud when its pond dries up. Many people eat haruan soup to help wounds heal.',
      bites: ['day', 'evening', 'rain'],
      moves: ['dash'],
      // Rushes for the weeds.
      fight: { steadyPull: 0.03, burstPull: [0.36, 0.5], burstTime: [0.4, 0.9], calmTime: [0.8, 1.7], tireTime: 15 },
    },
    {
      id: 'keli', name: 'Keli', place: 'lake', rarity: 'uncommon', weightMin: 0.3, weightMax: 2.5,
      story: 'A walking catfish. On wet nights it can wriggle over land from one pond to the next.',
      bites: ['evening', 'night', 'rain'],
      moves: ['roll'],
      // Rolls and wriggles without stopping.
      fight: { steadyPull: 0.1, burstPull: [0.22, 0.34], burstTime: [0.6, 1.2], calmTime: [0.5, 1.1], tireTime: 15 },
    },
    {
      id: 'baung', name: 'Baung', place: 'lake', rarity: 'uncommon', weightMin: 1, weightMax: 12,
      story: 'It finds food in muddy water by touch and taste, with its long whiskers. It is lovely in asam pedas.',
      bites: ['evening', 'night'],
      moves: ['dive'],
      // Keeps close to the bottom.
      fight: { steadyPull: 0.12, burstPull: [0.22, 0.34], burstTime: [1, 1.8], calmTime: [0.9, 1.7], tireTime: 17 },
    },
    {
      id: 'pike', name: 'Toman', place: 'lake', rarity: 'rare', weightMin: 2, weightMax: 15,
      story: 'The giant snakehead. Both parents guard their babies, and will even attack people who come too close.',
      bites: ['day', 'evening', 'rain'],
      moves: ['dash'],
      // Calm, then sudden bursts.
      fight: { steadyPull: 0, burstPull: [0.5, 0.6], burstTime: [0.8, 1.4], calmTime: [1, 2.4], tireTime: 24 },
    },
    {
      id: 'eel', name: 'Tilan', place: 'lake', rarity: 'rare', weightMin: 0.3, weightMax: 6,
      story: 'It looks like an eel, but it is not a true one. A row of small spines runs along its back.',
      bites: ['night'],
      moves: ['roll', 'rally'],
      // Twists and pulls without a break.
      fight: { steadyPull: 0.16, burstPull: [0.26, 0.4], burstTime: [0.6, 1.2], calmTime: [0.4, 1], tireTime: 24 },
    },
    {
      id: 'belida', name: 'Belida', place: 'lake', rarity: 'rare', weightMin: 1, weightMax: 10,
      story: 'It ripples the long fin under its body to swim, and can go backwards as easily as forwards.',
      bites: ['evening', 'night'],
      moves: ['dive', 'dash'],
      // Glides backwards, then twists away.
      fight: { steadyPull: 0.1, burstPull: [0.34, 0.5], burstTime: [0.6, 1.2], calmTime: [0.7, 1.6], tireTime: 24 },
    },
    {
      id: 'jelawat', name: 'Jelawat', place: 'lake', rarity: 'rare', weightMin: 3, weightMax: 20,
      story: 'Also called the sultan fish. It eats seeds and fruit that fall from trees along big rivers.',
      bites: ['day', 'rain'],
      moves: ['rally'],
      // A long, heavy run, again and again.
      fight: { steadyPull: 0.12, burstPull: [0.32, 0.46], burstTime: [1, 2], calmTime: [0.8, 1.6], tireTime: 25 },
    },
    {
      id: 'sturgeon', name: 'Tapah', place: 'lake', rarity: 'epic', weightMin: 15, weightMax: 90,
      story: 'A giant catfish that hunts at night. Its wide mouth is full of small, sharp teeth.',
      bites: ['night', 'rain'],
      moves: ['rally', 'dive'],
      // Very strong, tires slowly.
      fight: { steadyPull: 0.18, burstPull: [0.22, 0.34], burstTime: [1.2, 2.4], calmTime: [0.8, 1.6], tireTime: 40 },
    },
    {
      id: 'temoleh', name: 'Temoleh', place: 'lake', rarity: 'epic', weightMin: 10, weightMax: 60,
      story: 'A river giant that can grow longer than 1 metre. It is now very rare, so real ones should be let go.',
      bites: ['night', 'rain'],
      moves: ['rally', 'dash'],
      // As strong as a buffalo.
      fight: { steadyPull: 0.17, burstPull: [0.26, 0.4], burstTime: [1, 2.2], calmTime: [0.7, 1.5], tireTime: 38 },
    },
    {
      id: 'golden-koi', name: 'Kelah', place: 'lake', rarity: 'legendary', weightMin: 3, weightMax: 12,
      story: 'The king of the river. It needs clean, fast water. In Taman Negara, people come to see and feed wild ones.',
      bites: ['dawn', 'rain'],
      moves: ['dash', 'jump', 'dive'],
      // Unpredictable, keeps changing rhythm.
      fight: { steadyPull: 0.17, burstPull: [0.32, 0.56], burstTime: [0.4, 1.8], calmTime: [0.2, 1.6], tireTime: 36 },
    },
    {
      id: 'kelisa', name: 'Kelisa', place: 'lake', rarity: 'legendary', weightMin: 1, weightMax: 7,
      story: 'The arowana, or dragon fish. The father keeps the babies safe in his mouth. Wild ones are protected.',
      bites: ['dawn', 'rain'],
      moves: ['jump', 'rally'],
      // Leaps like a dragon.
      fight: { steadyPull: 0.14, burstPull: [0.38, 0.56], burstTime: [0.4, 1], calmTime: [0.3, 1.1], tireTime: 36 },
    },
    {
      id: 'clownfish', name: 'Selar Kuning', place: 'reef', rarity: 'common', weightMin: 0.05, weightMax: 0.25,
      story: 'Named after the yellow stripe on its side. It is small, tasty and often fried whole.',
      // Tiny, nervous tugs.
      fight: { steadyPull: 0, burstPull: [0.1, 0.22], burstTime: [0.2, 0.4], calmTime: [0.5, 1.1], tireTime: 7 },
    },
    {
      id: 'blue-tang', name: 'Kembung', place: 'reef', rarity: 'common', weightMin: 0.1, weightMax: 0.6,
      story: 'An everyday fish in Malaysian kitchens. It swims with its mouth wide open to catch tiny food in the water.',
      // Quick darts.
      fight: { steadyPull: 0.02, burstPull: [0.24, 0.38], burstTime: [0.3, 0.6], calmTime: [0.7, 1.3], tireTime: 10 },
    },
    {
      id: 'bilis', name: 'Bilis', place: 'reef', rarity: 'common', weightMin: 0.01, weightMax: 0.03,
      story: 'The little fish that makes nasi lemak so good. It is boiled in salt water, then dried in the sun.',
      // You hardly feel it.
      fight: { steadyPull: 0, burstPull: [0.04, 0.12], burstTime: [0.2, 0.5], calmTime: [0.9, 1.8], tireTime: 5 },
    },
    {
      id: 'belanak', name: 'Belanak', place: 'reef', rarity: 'common', weightMin: 0.2, weightMax: 2,
      story: 'A mullet. It often jumps right out of the water, and nobody is quite sure why.',
      // Skips from side to side.
      fight: { steadyPull: 0.03, burstPull: [0.2, 0.32], burstTime: [0.3, 0.6], calmTime: [0.7, 1.4], tireTime: 10 },
    },
    {
      id: 'gelama', name: 'Gelama', place: 'reef', rarity: 'common', weightMin: 0.1, weightMax: 1.2,
      story: 'A croaker. It makes a croaking sound with a bag of air inside its body.',
      // Croaks and tugs.
      fight: { steadyPull: 0.05, burstPull: [0.14, 0.26], burstTime: [0.4, 0.9], calmTime: [0.8, 1.5], tireTime: 9 },
    },
    {
      id: 'kerisi', name: 'Kerisi', place: 'reef', rarity: 'common', weightMin: 0.1, weightMax: 0.8,
      story: 'A threadfin bream. It lives near the sea bed, and is often made into fish balls.',
      // Short, sharp nods.
      fight: { steadyPull: 0.02, burstPull: [0.18, 0.3], burstTime: [0.3, 0.6], calmTime: [0.7, 1.4], tireTime: 9 },
    },
    {
      id: 'parrotfish', name: 'Jenahak', place: 'reef', rarity: 'uncommon', weightMin: 1, weightMax: 9,
      story: 'The golden snapper. Young ones grow up among mangrove roots, then move out to deeper water.',
      moves: ['hide'],
      // Stubborn, steady pulling.
      fight: { steadyPull: 0.16, burstPull: [0.16, 0.26], burstTime: [0.8, 1.6], calmTime: [0.8, 1.6], tireTime: 17 },
    },
    {
      id: 'bawal', name: 'Bawal', place: 'reef', rarity: 'uncommon', weightMin: 0.3, weightMax: 3,
      story: 'The silver pomfret. Its meat is soft and white, and it is often steamed whole for a big family dinner.',
      bites: ['dawn', 'day'],
      // Turns its wide side to you.
      fight: { steadyPull: 0.17, burstPull: [0.14, 0.24], burstTime: [0.8, 1.5], calmTime: [0.8, 1.6], tireTime: 16 },
    },
    {
      id: 'senangin', name: 'Senangin', place: 'reef', rarity: 'uncommon', weightMin: 0.3, weightMax: 4,
      story: 'The loose threads under its head work like fingers. It uses them to feel for food in cloudy water.',
      bites: ['dawn', 'evening', 'rain'],
      moves: ['dash'],
      // Fast runs in shallow water.
      fight: { steadyPull: 0.05, burstPull: [0.34, 0.48], burstTime: [0.4, 0.9], calmTime: [0.7, 1.5], tireTime: 15 },
    },
    {
      id: 'tongkol', name: 'Tongkol', place: 'reef', rarity: 'uncommon', weightMin: 1, weightMax: 8,
      story: 'A small tuna. It has to keep swimming, day and night, to breathe.',
      bites: ['day', 'evening'],
      moves: ['dash'],
      // Never slows down.
      fight: { steadyPull: 0.14, burstPull: [0.28, 0.42], burstTime: [0.5, 1], calmTime: [0.4, 0.9], tireTime: 17 },
    },
    {
      id: 'duri', name: 'Duri', place: 'reef', rarity: 'uncommon', weightMin: 0.5, weightMax: 6,
      story: 'The father carries the eggs in his mouth until they hatch. Be careful: its sharp spines can sting.',
      bites: ['evening', 'night', 'rain'],
      moves: ['dive'],
      // Heavy and grumpy.
      fight: { steadyPull: 0.12, burstPull: [0.2, 0.32], burstTime: [0.9, 1.7], calmTime: [0.9, 1.7], tireTime: 15 },
    },
    {
      id: 'parang', name: 'Parang', place: 'reef', rarity: 'uncommon', weightMin: 0.4, weightMax: 3,
      story: 'Long and flat, like the parang knife it is named after. It is full of tiny bones.',
      bites: ['dawn', 'day', 'evening'],
      moves: ['jump'],
      // Slashes like a knife.
      fight: { steadyPull: 0.03, burstPull: [0.38, 0.5], burstTime: [0.3, 0.6], calmTime: [0.7, 1.5], tireTime: 15 },
    },
    {
      id: 'barracuda', name: 'Alu-alu', place: 'reef', rarity: 'rare', weightMin: 3, weightMax: 25,
      story: 'A barracuda. It waits without moving, then shoots forward to grab its food.',
      bites: ['dawn', 'evening', 'night'],
      moves: ['dash'],
      // Lightning-fast strikes, close together.
      fight: { steadyPull: 0.02, burstPull: [0.48, 0.6], burstTime: [0.5, 0.9], calmTime: [0.6, 1.4], tireTime: 24 },
    },
    {
      id: 'talang', name: 'Talang', place: 'reef', rarity: 'rare', weightMin: 2, weightMax: 12,
      story: 'The queenfish. It leaps again and again when hooked. Dried and salted, it is a popular ikan masin.',
      bites: ['dawn', 'evening'],
      moves: ['jump', 'dash'],
      // Jumps again and again.
      fight: { steadyPull: 0.06, burstPull: [0.42, 0.56], burstTime: [0.5, 1], calmTime: [0.6, 1.4], tireTime: 24 },
    },
    {
      id: 'kurau', name: 'Kurau', place: 'reef', rarity: 'rare', weightMin: 4, weightMax: 40,
      story: 'A giant threadfin. Salted kurau is one of the most expensive kinds of ikan masin.',
      bites: ['dawn', 'night'],
      moves: ['dash', 'rally'],
      // One huge run after another.
      fight: { steadyPull: 0.1, burstPull: [0.4, 0.54], burstTime: [0.9, 1.8], calmTime: [0.8, 1.7], tireTime: 26 },
    },
    {
      id: 'merah', name: 'Ikan Merah', place: 'reef', rarity: 'rare', weightMin: 2, weightMax: 15,
      story: 'The red snapper. Its big head is the star of a famous dish: fish head curry.',
      bites: ['evening', 'night'],
      moves: ['dive'],
      // Dives for the rocks.
      fight: { steadyPull: 0.15, burstPull: [0.32, 0.46], burstTime: [0.7, 1.4], calmTime: [0.7, 1.5], tireTime: 25 },
    },
    {
      id: 'mahi-mahi', name: 'Tenggiri', place: 'reef', rarity: 'epic', weightMin: 5, weightMax: 35,
      story: 'The Spanish mackerel. Its teeth can cut a fishing line. It is a favourite for otak-otak and fish crackers.',
      bites: ['day', 'rain'],
      moves: ['jump'],
      // Lots of wild bursts.
      fight: { steadyPull: 0.17, burstPull: [0.33, 0.5], burstTime: [0.6, 1.4], calmTime: [0.4, 1], tireTime: 34 },
    },
    {
      id: 'belitong', name: 'Belitong', place: 'reef', rarity: 'epic', weightMin: 4, weightMax: 25,
      story: 'The mahi-mahi. It shines gold, green and blue, but the colours fade soon after it leaves the water.',
      bites: ['day', 'rain'],
      moves: ['jump', 'rally'],
      // Jumps, turns and jumps again.
      fight: { steadyPull: 0.14, burstPull: [0.36, 0.52], burstTime: [0.5, 1.2], calmTime: [0.4, 1], tireTime: 33 },
    },
    {
      id: 'sailfish', name: 'Layaran', place: 'reef', rarity: 'legendary', weightMin: 20, weightMax: 100,
      story: 'One of the fastest fish in the sea. It lifts its sail to herd small fish. Rompin in Pahang is famous for them.',
      bites: ['dawn', 'evening'],
      moves: ['jump', 'dash'],
      // Very long, powerful runs.
      fight: { steadyPull: 0.15, burstPull: [0.36, 0.52], burstTime: [1, 2.4], calmTime: [0.4, 1.2], tireTime: 40 },
    },
    {
      id: 'setuhuk', name: 'Setuhuk', place: 'reef', rarity: 'legendary', weightMin: 60, weightMax: 350,
      story: 'The black marlin. The biggest ones can weigh over 700 kg, and those giants are all females.',
      bites: ['dawn', 'evening'],
      moves: ['jump', 'rally'],
      // Pure strength.
      fight: { steadyPull: 0.2, burstPull: [0.32, 0.48], burstTime: [1.2, 2.6], calmTime: [0.5, 1.3], tireTime: 44 },
    },
    {
      id: 'herring', name: 'Cencaru', place: 'ice', rarity: 'common', weightMin: 0.1, weightMax: 0.6,
      story: 'Hard plates on its tail can scratch your hand. It is best stuffed with sambal and fried.',
      // Light and jumpy.
      fight: { steadyPull: 0, burstPull: [0.14, 0.26], burstTime: [0.3, 0.6], calmTime: [0.6, 1.3], tireTime: 8 },
    },
    {
      id: 'cod', name: 'Kerapu', place: 'ice', rarity: 'common', weightMin: 1, weightMax: 12,
      story: 'A grouper. It opens its huge mouth so fast that small fish are sucked in whole.',
      // Slow and heavy.
      moves: ['hide'],
      fight: { steadyPull: 0.16, burstPull: [0.06, 0.14], burstTime: [1, 2], calmTime: [1, 2], tireTime: 16 },
    },
    {
      id: 'kekek', name: 'Kekek', place: 'ice', rarity: 'common', weightMin: 0.02, weightMax: 0.1,
      story: 'A ponyfish. It can glow in the dark, with help from tiny living things inside its body.',
      // A flutter on the line.
      fight: { steadyPull: 0, burstPull: [0.08, 0.18], burstTime: [0.2, 0.5], calmTime: [0.7, 1.4], tireTime: 6 },
    },
    {
      id: 'delah', name: 'Delah', place: 'ice', rarity: 'common', weightMin: 0.1, weightMax: 0.8,
      story: 'A fusilier. It feeds in big groups by day, and hides in holes in the reef at night.',
      // Quick, light darts.
      fight: { steadyPull: 0.02, burstPull: [0.2, 0.32], burstTime: [0.3, 0.6], calmTime: [0.6, 1.3], tireTime: 10 },
    },
    {
      id: 'selangat', name: 'Selangat', place: 'ice', rarity: 'common', weightMin: 0.1, weightMax: 0.5,
      story: "The gizzard shad. It eats mud and tiny plants, and grinds them in a stomach a bit like a chicken's.",
      // Gives up early.
      fight: { steadyPull: 0.01, burstPull: [0.14, 0.26], burstTime: [0.3, 0.7], calmTime: [0.8, 1.6], tireTime: 8 },
    },
    {
      id: 'buntal', name: 'Buntal', place: 'ice', rarity: 'common', weightMin: 0.3, weightMax: 3,
      story: 'A pufferfish. It gulps water to blow itself up when it is scared. Its poison can kill, so never eat one.',
      // Blows itself up like a ball.
      moves: ['puff'],
      fight: { steadyPull: 0.17, burstPull: [0.04, 0.12], burstTime: [0.8, 1.6], calmTime: [1, 2], tireTime: 13 },
    },
    {
      id: 'arctic-char', name: 'Siakap', place: 'ice', rarity: 'uncommon', weightMin: 1, weightMax: 8,
      story: 'The barramundi. Most are born male, and turn into females when they are older.',
      moves: ['jump'],
      // Keeps darting away.
      fight: { steadyPull: 0.07, burstPull: [0.36, 0.5], burstTime: [0.3, 0.7], calmTime: [0.5, 1], tireTime: 18 },
    },
    {
      id: 'timah', name: 'Timah', place: 'ice', rarity: 'uncommon', weightMin: 0.3, weightMax: 3,
      story: 'A hairtail. It hangs straight up in the water, head at the top, and waits for food to swim by.',
      bites: ['evening', 'night'],
      moves: ['rally'],
      // Wriggles like a ribbon.
      fight: { steadyPull: 0.08, burstPull: [0.26, 0.4], burstTime: [0.5, 1], calmTime: [0.5, 1.1], tireTime: 16 },
    },
    {
      id: 'bawal-hitam', name: 'Bawal Hitam', place: 'ice', rarity: 'uncommon', weightMin: 0.4, weightMax: 3,
      story: 'The black pomfret. It is really a cousin of the Gerepoh, and sometimes swims on its side.',
      bites: ['day', 'evening'],
      // Wide and stubborn.
      fight: { steadyPull: 0.17, burstPull: [0.16, 0.28], burstTime: [0.8, 1.5], calmTime: [0.8, 1.5], tireTime: 17 },
    },
    {
      id: 'kaci', name: 'Kaci', place: 'ice', rarity: 'uncommon', weightMin: 1, weightMax: 7,
      story: 'A sweetlips, named after its thick lips. It can grunt by grinding the teeth in its throat.',
      bites: ['dawn', 'evening', 'night'],
      moves: ['dive'],
      // Strong, slow nods.
      fight: { steadyPull: 0.13, burstPull: [0.22, 0.34], burstTime: [0.8, 1.5], calmTime: [0.8, 1.6], tireTime: 17 },
    },
    {
      id: 'ebek', name: 'Ebek', place: 'ice', rarity: 'uncommon', weightMin: 1, weightMax: 12,
      story: 'A trevally as shiny as a mirror. Young ones trail long threads, a bit like a stinging jellyfish.',
      bites: ['dawn', 'day'],
      moves: ['dash'],
      // Runs in wide circles.
      fight: { steadyPull: 0.12, burstPull: [0.3, 0.44], burstTime: [0.7, 1.4], calmTime: [0.7, 1.4], tireTime: 18 },
    },
    {
      id: 'sebelah', name: 'Sebelah', place: 'ice', rarity: 'uncommon', weightMin: 0.5, weightMax: 6,
      story: 'It starts life with one eye on each side. Then one eye moves across, and it lies flat on the sand.',
      bites: ['day', 'rain'],
      moves: ['dive'],
      // Sticks to the sand.
      fight: { steadyPull: 0.18, burstPull: [0.16, 0.28], burstTime: [0.9, 1.7], calmTime: [0.9, 1.7], tireTime: 17 },
    },
    {
      id: 'wolffish', name: 'Gerepoh', place: 'ice', rarity: 'rare', weightMin: 3, weightMax: 20,
      story: 'The giant trevally. It is so strong that it has been filmed leaping out of the sea to catch birds.',
      bites: ['day', 'rain'],
      moves: ['dive', 'dash'],
      // Digs in, then lunges.
      fight: { steadyPull: 0.14, burstPull: [0.36, 0.5], burstTime: [0.7, 1.5], calmTime: [0.7, 1.6], tireTime: 26 },
    },
    {
      id: 'haruan-tasik', name: 'Haruan Tasik', place: 'ice', rarity: 'rare', weightMin: 5, weightMax: 45,
      story: 'The cobia. It likes to follow sharks, rays and turtles, and eats what they leave behind.',
      bites: ['day', 'rain'],
      moves: ['dash', 'rally'],
      // Swims calmly, then goes mad.
      fight: { steadyPull: 0.08, burstPull: [0.42, 0.56], burstTime: [0.9, 1.8], calmTime: [0.9, 2], tireTime: 27 },
    },
    {
      id: 'pisang-pisang', name: 'Pisang-pisang', place: 'ice', rarity: 'rare', weightMin: 1, weightMax: 9,
      story: 'The rainbow runner. It sometimes rubs itself on the rough skin of sharks to get clean.',
      bites: ['day'],
      moves: ['jump', 'dash'],
      // The fastest of them all.
      fight: { steadyPull: 0.05, burstPull: [0.44, 0.56], burstTime: [0.4, 0.9], calmTime: [0.5, 1.2], tireTime: 25 },
    },
    {
      id: 'kerapu-tikus', name: 'Kerapu Tikus', place: 'ice', rarity: 'rare', weightMin: 1, weightMax: 7,
      story: 'Its name means mouse grouper, for its small, pointed face. It is one of the most expensive reef fish.',
      bites: ['day', 'rain'],
      moves: ['hide'],
      // Hides in every hole.
      fight: { steadyPull: 0.16, burstPull: [0.32, 0.46], burstTime: [0.6, 1.2], calmTime: [0.7, 1.5], tireTime: 25 },
    },
    {
      id: 'halibut', name: 'Pari', place: 'ice', rarity: 'epic', weightMin: 20, weightMax: 150,
      story: 'A stingray. Its mouth is under its body, and its tail can sting. Grilled with sambal, it is ikan bakar at its best.',
      bites: ['evening', 'night'],
      moves: ['dive'],
      // Like lifting a table.
      fight: { steadyPull: 0.24, burstPull: [0.2, 0.34], burstTime: [1.4, 2.6], calmTime: [0.8, 1.6], tireTime: 42 },
    },
    {
      id: 'kertang', name: 'Kertang', place: 'ice', rarity: 'epic', weightMin: 40, weightMax: 250,
      story: 'The giant grouper, one of the biggest fish on the reef. It can grow longer than a tall person.',
      bites: ['evening', 'night'],
      moves: ['hide', 'rally'],
      // Like pulling up the sea bed.
      fight: { steadyPull: 0.25, burstPull: [0.18, 0.32], burstTime: [1.4, 2.6], calmTime: [0.8, 1.7], tireTime: 42 },
    },
    {
      id: 'greenland-shark', name: 'Jerung Harimau', place: 'ice', rarity: 'legendary', weightMin: 100, weightMax: 700,
      story: 'The tiger shark. It eats almost anything. Its stripes fade as it gets older.',
      bites: ['night', 'rain'],
      moves: ['rally', 'roll'],
      // Slow, but terribly strong.
      fight: { steadyPull: 0.26, burstPull: [0.24, 0.4], burstTime: [1.4, 2.8], calmTime: [0.6, 1.4], tireTime: 48 },
    },
    {
      id: 'jerung-tukul', name: 'Jerung Tukul', place: 'ice', rarity: 'legendary', weightMin: 60, weightMax: 400,
      story: 'A hammerhead. Its wide head can sense fish that hide under the sand, and its eyes see almost all the way round.',
      bites: ['night', 'rain'],
      moves: ['dash', 'dive'],
      // Swings its head and runs.
      fight: { steadyPull: 0.2, burstPull: [0.32, 0.48], burstTime: [1, 2.2], calmTime: [0.5, 1.3], tireTime: 46 },
    },
    {
      id: 'belacak', name: 'Belacak', place: 'mangrove', rarity: 'common', weightMin: 0.02, weightMax: 0.15,
      story: 'A mudskipper. It walks over the mud on its front fins, and can breathe through its wet skin.',
      // Skips and stops.
      fight: { steadyPull: 0, burstPull: [0.1, 0.22], burstTime: [0.2, 0.4], calmTime: [0.7, 1.4], tireTime: 7 },
    },
    {
      id: 'kapas', name: 'Kapas', place: 'mangrove', rarity: 'common', weightMin: 0.05, weightMax: 0.4,
      story: 'A silver biddy. Its mouth stretches out like a tube to pick food from the sand.',
      // Light, quick pecks.
      fight: { steadyPull: 0, burstPull: [0.14, 0.26], burstTime: [0.2, 0.5], calmTime: [0.7, 1.4], tireTime: 8 },
    },
    {
      id: 'kitang', name: 'Kitang', place: 'mangrove', rarity: 'common', weightMin: 0.1, weightMax: 1.2,
      story: 'The spotted scat. It eats almost anything, and the spines in its fins can sting.',
      // Turns in small circles.
      fight: { steadyPull: 0.06, burstPull: [0.18, 0.3], burstTime: [0.4, 0.8], calmTime: [0.7, 1.4], tireTime: 11 },
    },
    {
      id: 'jolong-jolong', name: 'Jolong-jolong', place: 'mangrove', rarity: 'common', weightMin: 0.02, weightMax: 0.2,
      story: 'A halfbeak. Its lower jaw is as long as a needle, but the upper one is short.',
      // Skims along the top.
      fight: { steadyPull: 0, burstPull: [0.16, 0.28], burstTime: [0.2, 0.4], calmTime: [0.6, 1.2], tireTime: 7 },
    },
    {
      id: 'lidah', name: 'Lidah', place: 'mangrove', rarity: 'common', weightMin: 0.05, weightMax: 0.5,
      story: 'A tongue sole. It lies flat on the mud, with both eyes on the same side of its body.',
      // Holds on to the mud.
      fight: { steadyPull: 0.12, burstPull: [0.05, 0.14], burstTime: [0.8, 1.5], calmTime: [1, 1.9], tireTime: 10 },
    },
    {
      id: 'kerong-kerong', name: 'Kerong-kerong', place: 'mangrove', rarity: 'common', weightMin: 0.05, weightMax: 0.6,
      story: 'Curved black stripes run along its body. It can grunt when somebody catches it.',
      // Bold for its size.
      fight: { steadyPull: 0.03, burstPull: [0.2, 0.34], burstTime: [0.3, 0.6], calmTime: [0.6, 1.2], tireTime: 10 },
    },
    {
      id: 'sumpit', name: 'Sumpit', place: 'mangrove', rarity: 'uncommon', weightMin: 0.1, weightMax: 0.8,
      story: 'The archerfish. It spits a jet of water to knock insects off the leaves above.',
      bites: ['dawn', 'day'],
      moves: ['jump'],
      // Sharp little leaps.
      fight: { steadyPull: 0.03, burstPull: [0.34, 0.46], burstTime: [0.3, 0.6], calmTime: [0.6, 1.3], tireTime: 14 },
    },
    {
      id: 'bulan-bulan', name: 'Bulan-bulan', place: 'mangrove', rarity: 'uncommon', weightMin: 0.3, weightMax: 3,
      story: 'A small cousin of the giant tarpon. It can gulp air when there is little oxygen in the water.',
      bites: ['dawn', 'evening', 'night'],
      moves: ['jump'],
      // Always in the air.
      fight: { steadyPull: 0.04, burstPull: [0.36, 0.5], burstTime: [0.3, 0.7], calmTime: [0.6, 1.3], tireTime: 16 },
    },
    {
      id: 'dengkis', name: 'Dengkis', place: 'mangrove', rarity: 'uncommon', weightMin: 0.2, weightMax: 1.5,
      story: 'A rabbitfish. It nibbles on sea plants all day, and the spines in its fins can sting.',
      bites: ['day', 'rain'],
      moves: ['dash'],
      // Darts for the weeds.
      fight: { steadyPull: 0.06, burstPull: [0.32, 0.46], burstTime: [0.4, 0.8], calmTime: [0.7, 1.4], tireTime: 15 },
    },
    {
      id: 'gerut-gerut', name: 'Gerut-gerut', place: 'mangrove', rarity: 'uncommon', weightMin: 0.5, weightMax: 5,
      story: 'A grunter. It grinds the teeth in its throat, and that makes the sound it is named after.',
      moves: ['dive'],
      // Deep, grumbling pulls.
      fight: { steadyPull: 0.14, burstPull: [0.2, 0.32], burstTime: [0.8, 1.6], calmTime: [0.8, 1.6], tireTime: 17 },
    },
    {
      id: 'daun-baru', name: 'Daun Baru', place: 'mangrove', rarity: 'uncommon', weightMin: 0.3, weightMax: 3,
      story: 'The sicklefish. Its side fins are long and curved, like the blade of a sickle.',
      bites: ['day', 'evening'],
      // Flat and heavy in the water.
      fight: { steadyPull: 0.17, burstPull: [0.16, 0.28], burstTime: [0.8, 1.5], calmTime: [0.8, 1.5], tireTime: 16 },
    },
    {
      id: 'lundu', name: 'Lundu', place: 'mangrove', rarity: 'uncommon', weightMin: 0.1, weightMax: 1,
      story: 'A small catfish with very long whiskers. It is at home in fresh water and in salty water.',
      bites: ['evening', 'night', 'rain'],
      moves: ['roll'],
      // Twists around the line.
      fight: { steadyPull: 0.09, burstPull: [0.22, 0.34], burstTime: [0.6, 1.2], calmTime: [0.6, 1.2], tireTime: 15 },
    },
    {
      id: 'ungah', name: 'Ungah', place: 'mangrove', rarity: 'rare', weightMin: 1, weightMax: 10,
      story: 'The mangrove jack. Young ones hide among the roots, and move out to the reef when they grow up.',
      bites: ['dawn', 'evening'],
      moves: ['hide', 'dash'],
      // Straight back to the roots.
      fight: { steadyPull: 0.12, burstPull: [0.4, 0.54], burstTime: [0.6, 1.2], calmTime: [0.7, 1.5], tireTime: 25 },
    },
    {
      id: 'sembilang', name: 'Sembilang', place: 'mangrove', rarity: 'rare', weightMin: 0.5, weightMax: 8,
      story: 'A catfish with a tail like an eel. The sharp spines near its head can sting very badly.',
      bites: ['evening', 'night'],
      moves: ['roll', 'dive'],
      // Never stops turning.
      fight: { steadyPull: 0.14, burstPull: [0.3, 0.44], burstTime: [0.7, 1.4], calmTime: [0.6, 1.4], tireTime: 25 },
    },
    {
      id: 'malong', name: 'Malong', place: 'mangrove', rarity: 'rare', weightMin: 1, weightMax: 10,
      story: 'A pike conger. It hunts at night, with a long mouth full of sharp teeth.',
      bites: ['evening', 'night'],
      moves: ['rally', 'roll'],
      // Backs into its hole.
      fight: { steadyPull: 0.16, burstPull: [0.28, 0.42], burstTime: [0.7, 1.4], calmTime: [0.5, 1.2], tireTime: 26 },
    },
    {
      id: 'bandang', name: 'Bandang', place: 'mangrove', rarity: 'rare', weightMin: 1.5, weightMax: 14,
      story: 'The milkfish. It has no teeth and eats tiny plants. People have farmed it for hundreds of years.',
      bites: ['dawn', 'evening'],
      moves: ['dash', 'jump'],
      // A silver rocket.
      fight: { steadyPull: 0.06, burstPull: [0.44, 0.58], burstTime: [0.6, 1.3], calmTime: [0.6, 1.5], tireTime: 25 },
    },
    {
      id: 'gagok', name: 'Gagok', place: 'mangrove', rarity: 'epic', weightMin: 8, weightMax: 45,
      story: 'The giant sea catfish. Like the Duri, the father keeps the eggs in his mouth until they hatch.',
      bites: ['night', 'rain'],
      moves: ['dive', 'rally'],
      // Like a bag of wet sand that swims.
      fight: { steadyPull: 0.2, burstPull: [0.24, 0.38], burstTime: [1.2, 2.4], calmTime: [0.8, 1.6], tireTime: 40 },
    },
    {
      id: 'pari-rimau', name: 'Pari Rimau', place: 'mangrove', rarity: 'epic', weightMin: 15, weightMax: 120,
      story: 'A stingray with a pattern like a big cat. Its thin tail can be twice as long as its body.',
      bites: ['night', 'rain'],
      moves: ['dive', 'hide'],
      // Stuck to the bottom.
      fight: { steadyPull: 0.24, burstPull: [0.2, 0.34], burstTime: [1.4, 2.6], calmTime: [0.8, 1.6], tireTime: 42 },
    },
    {
      id: 'yu-kemejan', name: 'Yu Kemejan', place: 'mangrove', rarity: 'legendary', weightMin: 30, weightMax: 220,
      story: 'A wedgefish. It looks like a shark, but it is a kind of ray. It is in great danger, so real ones should be let go.',
      bites: ['dawn', 'evening'],
      moves: ['rally', 'dash'],
      // One long run after another.
      fight: { steadyPull: 0.2, burstPull: [0.34, 0.5], burstTime: [1.1, 2.4], calmTime: [0.5, 1.3], tireTime: 46 },
    },
    {
      id: 'yu-gergaji', name: 'Yu Gergaji', place: 'mangrove', rarity: 'legendary', weightMin: 60, weightMax: 450,
      story: 'The sawfish, a giant ray. It finds and stuns fish with its saw. It is almost gone from the wild, and protected.',
      bites: ['dawn', 'evening'],
      moves: ['dash', 'roll'],
      // Swings its saw from side to side.
      fight: { steadyPull: 0.22, burstPull: [0.32, 0.48], burstTime: [1.2, 2.6], calmTime: [0.5, 1.3], tireTime: 48 },
    },
  ] satisfies FishSpecies[] as FishSpecies[],
};
