import { CONFIG } from '../config';
import { fillTank, fishInTank, fishOnTankSheet, currentTank, tankSheetCount, toggleTankFish } from './aquarium';
import { addCatch } from './collection';
import { breakRow, challengeReward, countCatch, countGreatCast, localDate, refreshChallenges } from './daily';
import { startFight, startReeling, updateFight } from './fight';
import { rollFish, type Random } from './fish';
import { activeGoals, goalProgress } from './goals';
import { fillOrder, orderReward, refreshOrders } from './orders';
import { baitLeft, baitsAt, checkBait, coinsFor, currentBait, currentPlace, currentTackle, newProgress, streakBonus, useBait, withBonus } from './progress';
import { fullTime, readyTime } from './landing';
import { isCleanFight, SHELLS, shellsOf } from './mastery';
import { MEDALS, medalsWon } from './records';
import { fishOf, sheetCount } from './journal';
import type { CaughtFish, Challenge, Collection, Goal, GoalsPage, JournalPage, MissReason, Notice, Phase, PlaceId, Progress, Screen, ShopPage, Spot, Tackle, TankPage } from './types';
import { castQuality, isGreatCast, isOnSpot, moveSpot, newEvent, newSpot, waterEffect } from './waters';
import { say } from '../language';
import { World } from './world';

/** Rules and state only. This file knows nothing about drawing or the browser. */
export class Game {
  private current: Phase = { kind: 'idle' };

  /** Finished goals waiting to be shown. */
  readonly notices: Notice[] = [];
  readonly world: World;
  /** Gives the player more time and gentler fish. Counts from the next bite or fight. */
  isRelaxed = false;
  /** What is worth aiming for now, if there is anything. */
  spot: Spot | null;

  /** `onChange` runs when the collection or the progress changes, so the caller can save. */
  constructor(
    public collection: Collection = new Map(),
    public progress: Progress = newProgress(),
    private readonly onChange: () => void = () => {},
    private readonly random: Random = Math.random,
    private readonly today: () => string = localDate,
  ) {
    this.refresh();
    this.world = new World(progress.clock, random);
    this.spot = newSpot(progress.place, random);
  }

  get tackle(): Tackle {
    return currentTackle(this.progress);
  }

  get phase(): Readonly<Phase> {
    return this.current;
  }

  /** Only when nothing is at stake: not while casting, waiting or fighting a fish. */
  get canOpenMenu(): boolean {
    const phase = this.current;
    if (phase.kind === 'caught') return phase.elapsed >= phase.ready;
    if (phase.kind === 'missed') return phase.elapsed >= CONFIG.result.inputDelay;
    if (phase.kind === 'box') return this.isBoxDone(phase);
    return phase.kind === 'idle';
  }

  /** The message on screen. It waits for a landing to finish, or it could give away the fish. */
  get notice(): Notice | undefined {
    const phase = this.current;
    if (phase.kind === 'caught' && phase.elapsed < phase.ready) return undefined;
    if (phase.kind === 'box' && !this.isBoxDone(phase)) return undefined;
    return this.notices[0];
  }

  openMenu(screen: Screen): void {
    if (!this.canOpenMenu) return;
    this.current = { kind: 'menu', screen, journalPage: this.progress.place, journalSheet: 0, journalFish: null, shopPage: 'rods', goalsPage: 'today', tankPage: 'view', tankSheet: 0 };
    this.refresh();
    if (screen === 'goals') this.progress.daily.seen = true;
    if (screen === 'tank' && fishInTank(this.progress, this.collection).length === 0) fillTank(this.progress, this.collection);
    // Fish caught before goals existed may have finished some already.
    this.finishChange();
  }

  /** Swaps in another saved game, for example from a save code, and saves it here. */
  replaceWith(collection: Collection, progress: Progress): void {
    this.collection = collection;
    this.progress = progress;
    this.world.clock = progress.clock;
    this.notices.length = 0;
    this.spot = newSpot(progress.place, this.random);
    this.refresh();
    this.save();
  }

  closeMenu(): void {
    if (this.current.kind === 'menu') this.current = { kind: 'idle' };
  }

  /** Goes from a fish's story back to all the fish, and from there back to the game. */
  goBack(): void {
    if (this.current.kind === 'menu' && this.current.journalFish) this.current.journalFish = null;
    else this.closeMenu();
  }

  /** Shows one fish large, with its story. */
  showFish(id: string): void {
    if (this.current.kind === 'menu') this.current.journalFish = id;
  }

  showJournalPage(page: JournalPage): void {
    if (this.current.kind !== 'menu') return;
    this.current.journalPage = page;
    this.current.journalSheet = 0;
    this.current.journalFish = null;
  }

  /**
   * Turns to the next fish if one is shown large, and otherwise to the next sheet.
   * Goes from the last one back to the first. Returns false if there is only one.
   */
  nextInJournal(): boolean {
    if (this.current.kind !== 'menu') return false;
    const { journalFish } = this.current;
    if (journalFish) {
      const fish = fishOf(this.current.journalPage);
      const next = (fish.findIndex(({ id }) => id === journalFish) + 1) % fish.length;
      this.current.journalFish = fish[next]?.id ?? null;
      // Going back then shows the sheet that this fish is on.
      this.current.journalSheet = Math.floor(next / CONFIG.journalSheet);
      return true;
    }
    const sheets = sheetCount(this.current.journalPage);
    this.current.journalSheet = (this.current.journalSheet + 1) % sheets;
    return sheets > 1;
  }

  showShopPage(page: ShopPage): void {
    if (this.current.kind === 'menu') this.current.shopPage = page;
  }

  showGoalsPage(page: GoalsPage): void {
    if (this.current.kind !== 'menu') return;
    this.current.goalsPage = page;
    if (page === 'today') return;
    const shown = page === 'week' ? this.progress.weekly : this.progress.orders;
    if (shown.seen) return;
    shown.seen = true;
    this.save();
  }

  /** Uses a bait. Buys a pack if there is none left, or if it is in use already. Returns false if nothing changed. */
  chooseBait(id: string): boolean {
    const { progress } = this;
    const bait = baitsAt(progress.place).find((option) => option.id === id);
    if (!bait) return false;
    const inUse = progress.bait === id;
    if (inUse || baitLeft(progress, id) === 0) {
      if (bait.price === 0 || progress.coins < bait.price) return false;
      progress.coins -= bait.price;
      progress.baits[id] = (progress.baits[id] ?? 0) + CONFIG.baitPack;
    }
    progress.bait = id;
    this.finishChange();
    return true;
  }

  /** Uses a rod, buying it first if needed. Returns false if there are not enough coins. */
  chooseRod(id: string): boolean {
    const rod = CONFIG.rods.find((option) => option.id === id);
    if (!rod || !this.unlock(this.progress.rods, rod)) return false;
    this.progress.rod = rod.id;
    this.finishChange();
    return true;
  }

  /** The same for a reel. */
  chooseReel(id: string): boolean {
    const reel = CONFIG.reels.find((option) => option.id === id);
    if (!reel || !this.unlock(this.progress.reels, reel)) return false;
    this.progress.reel = reel.id;
    this.finishChange();
    return true;
  }

  /** And for a line. */
  chooseLine(id: string): boolean {
    const line = CONFIG.lines.find((option) => option.id === id);
    if (!line || !this.unlock(this.progress.lines, line)) return false;
    this.progress.line = line.id;
    this.finishChange();
    return true;
  }

  /** And for a hat. */
  chooseHat(id: string): boolean {
    const hat = CONFIG.hats.find((option) => option.id === id);
    if (!hat || !this.unlock(this.progress.hats, hat)) return false;
    this.progress.hat = hat.id;
    this.finishChange();
    return true;
  }

  /** And for a bobber. */
  chooseBobber(id: string): boolean {
    const bobber = CONFIG.bobbers.find((option) => option.id === id);
    if (!bobber || !this.unlock(this.progress.bobbers, bobber)) return false;
    this.progress.bobber = bobber.id;
    this.finishChange();
    return true;
  }

  /** Buys a decoration or a boat and shows it. One that is owned already is shown or hidden. */
  chooseDecor(id: string): boolean {
    const { progress } = this;
    const item = CONFIG.decor.find((option) => option.id === id);
    if (!item) return false;
    if (progress.decorShown.includes(id)) progress.decorShown = progress.decorShown.filter((other) => other !== id);
    else {
      if (!this.unlock(progress.decor, item)) return false;
      // A boat takes the place of the other one.
      const isInTheWay = (other: string) => item.isBoat && CONFIG.decor.some((option) => option.id === other && option.isBoat);
      progress.decorShown = [...progress.decorShown.filter((other) => !isInTheWay(other)), id];
    }
    this.finishChange();
    return true;
  }

  showTankPage(page: TankPage): void {
    if (this.current.kind !== 'menu') return;
    this.current.tankPage = page;
    this.current.tankSheet = 0;
  }

  /** Turns to the next sheet of fish for the tank. Returns false if there is only one. */
  nextTankSheet(): boolean {
    if (this.current.kind !== 'menu' || this.current.tankPage !== 'fish') return false;
    const sheets = tankSheetCount(this.collection);
    this.current.tankSheet = (this.current.tankSheet + 1) % sheets;
    return sheets > 1;
  }

  /** Puts a fish of the open sheet in the tank, or takes it out. Returns false if the tank is full. */
  chooseTankFish(slot: number): boolean {
    if (this.current.kind !== 'menu') return false;
    const fish = fishOnTankSheet(this.collection, this.current.tankSheet)[slot];
    if (!fish || !toggleTankFish(this.progress, this.collection, fish.id)) return false;
    this.save();
    return true;
  }

  /** Moves the fish to a tank, buying it first if needed. */
  chooseTank(id: string): boolean {
    const tank = CONFIG.tanks.find((option) => option.id === id);
    if (!tank || !this.unlock(this.progress.tanks, tank)) return false;
    this.progress.tank = tank.id;
    this.finishChange();
    return true;
  }

  /** Buys a thing for the tank and shows it. One that is owned already is shown or hidden. */
  chooseTankDecor(id: string): boolean {
    const { progress } = this;
    const item = CONFIG.tankDecor.find((option) => option.id === id);
    if (!item) return false;
    if (progress.tankDecorShown.includes(id)) progress.tankDecorShown = progress.tankDecorShown.filter((other) => other !== id);
    else {
      if (!this.unlock(progress.tankDecor, item)) return false;
      progress.tankDecorShown = [...progress.tankDecorShown, id];
    }
    this.finishChange();
    return true;
  }

  /** A new kind of fish goes into the tank by itself if there is room. An empty tank waits until the player looks at it. */
  private welcome(id: string): void {
    const inside = fishInTank(this.progress, this.collection);
    if (inside.length > 0 && inside.length < currentTank(this.progress).room) toggleTankFish(this.progress, this.collection, id);
  }

  /** Travels to a place, opening it first if needed. Returns false if there are not enough coins. */
  choosePlace(id: PlaceId): boolean {
    const place = CONFIG.places.find((option) => option.id === id);
    if (!place || !this.unlock(this.progress.places, place)) return false;
    // Travelling to where you are already must not bring a new spot.
    if (this.progress.place !== place.id) this.spot = newSpot(place.id, this.random);
    this.progress.place = place.id;
    checkBait(this.progress);
    this.finishChange();
    return true;
  }

  private unlock<Id extends string>(owned: Id[], { id, price }: { id: Id; price: number }): boolean {
    if (owned.includes(id)) return true;
    if (this.progress.coins < price) return false;
    this.progress.coins -= price;
    owned.push(id);
    return true;
  }

  /** Pays out any goals that are now done, then saves. */
  private finishChange(): void {
    const { collection, progress } = this;
    const isDone = (goal: Goal) => goalProgress(goal, collection, progress) >= goal.target;
    // Finishing a goal opens the next one, which may be done already.
    for (let goal = activeGoals(progress).find(isDone); goal; goal = activeGoals(progress).find(isDone)) {
      progress.goalsDone.push(goal.id);
      this.pay(say('Goal done: {goal}', { goal: say(goal.text) }), goal.reward);
    }
    this.save();
  }

  private pay(text: string, reward: number): void {
    this.notices.push({ text, reward, age: 0 });
    this.earn(reward);
  }

  private earn(coins: number): void {
    this.withMedals(() => {
      this.progress.coins += coins;
      this.progress.earned += coins;
    });
  }

  /** Makes a change, and tells the player about any medals it won. */
  private withMedals<Result>(change: () => Result): Result {
    const count = () => CONFIG.records.map((record) => medalsWon(record, this.collection, this.progress));
    const before = count();
    const result = change();
    count().forEach((won, i) => {
      const medal = MEDALS[won - 1];
      if (medal && won > before[i]!) this.notices.push({ text: say('New {medal} medal: {record}', { medal: say(medal), record: say(CONFIG.records[i]!.name) }), reward: 0, age: 0 });
    });
    return result;
  }

  /** Counts a catch, and tells the player about new shells. The first catch only does so for more than the shell of a new fish. */
  private withShells<Result>({ species }: CaughtFish, change: () => Result): Result {
    const count = () => shellsOf(species, this.collection.get(species.id)).length;
    const before = Math.max(1, count());
    const result = change();
    const won = count();
    const text = won === SHELLS.length ? 'All {all} shells: {fish}!' : 'New shell: {fish} {won}/{all}';
    if (won > before) this.notices.push({ text: say(text, { fish: species.name, won, all: SHELLS.length }), reward: 0, age: 0 });
    return result;
  }

  private payChallenges(done: Challenge[]): void {
    for (const challenge of done) this.pay(say('Challenge done: {challenge}', { challenge: say(challenge.text) }), challengeReward(challenge, this.progress));
  }

  /** Brings new challenges and orders when it is time for them. */
  private refresh(): void {
    refreshChallenges(this.progress, this.today());
    refreshOrders(this.progress, this.today(), this.random);
  }

  /** Pays the villager's order that this fish was for, if there is one. */
  private payOrder(caught: CaughtFish): void {
    const order = fillOrder(this.progress, caught);
    if (!order) return;
    const name = CONFIG.villagers.find(({ id }) => id === order.villager)?.name ?? '';
    this.pay(say('Order done: {fish} for {name}', { fish: caught.species.name, name }), orderReward(order, this.progress));
    this.refresh();
  }

  private save(): void {
    this.progress.clock = this.world.clock;
    this.onChange();
  }

  /** What was in the water can stay for another cast. If not, something new may turn up. */
  private changeSpot(hasCaught: boolean): void {
    const { collection, progress, random, world } = this;
    this.spot =
      moveSpot(this.spot, random) ??
      (hasCaught ? newEvent(progress.place, collection, world, random) : null) ??
      newSpot(progress.place, random);
  }

  private isBoxDone({ elapsed }: Extract<Phase, { kind: 'box' }>): boolean {
    return elapsed >= CONFIG.events.boxPull + CONFIG.events.boxRest;
  }

  /** The hook landed on a box of coins. */
  private hookBox(distance: number): void {
    const [min, max] = CONFIG.events.boxCoins;
    const coins = Math.round((min + (max - min) * this.random()) * currentPlace(this.progress).coinBonus);
    this.current = { kind: 'box', elapsed: 0, distance, coins };
    this.spot = null;
    this.changeSpot(false);
    this.earn(coins);
    this.finishChange();
  }

  private miss(reason: MissReason): void {
    this.current = { kind: 'missed', elapsed: 0, reason };
    this.progress.streak = 0;
    breakRow(this.progress);
    this.changeSpot(false);
    this.save();
  }

  press(): void {
    const phase = this.current;
    switch (phase.kind) {
      case 'idle':
        this.startCharging();
        break;
      case 'waiting':
        // Pulling before the bite loses the cast, so tapping non-stop does not work.
        this.miss('early');
        break;
      case 'bite':
        this.current = {
          kind: 'reeling',
          reeling: true,
          paused: false,
          tip: null,
          distance: phase.distance,
          fish: phase.fish,
          times: phase.times,
          fight: startFight(phase.fish, this.tackle, phase.distance, this.progress.place, this.world.weather === 'rain', this.random, this.isRelaxed),
        };
        break;
      case 'reeling':
        if (phase.tip && phase.tip.age < CONFIG.tipDelay) break;
        if (phase.tip) {
          this.progress.movesSeen.push(phase.tip.move);
          this.save();
        }
        if (this.isPaused) {
          // Coming back is not fast tapping, and gives the full time again to save a tight or loose line.
          Object.assign(phase.fight, { sincePress: Infinity, tightTime: 0, looseTime: 0 });
        } else if (!phase.reeling) startReeling(phase.fight);
        phase.paused = false;
        phase.tip = null;
        phase.reeling = true;
        break;
      case 'caught':
        if (phase.elapsed >= phase.ready) this.current = { kind: 'idle' };
        else if (phase.elapsed >= CONFIG.result.inputDelay) this.skipLanding(phase);
        break;
      case 'missed':
        if (phase.elapsed >= CONFIG.result.inputDelay) this.startCharging();
        break;
      case 'box':
        if (this.isBoxDone(phase)) this.current = { kind: 'idle' };
        break;
      case 'menu':
        this.goBack();
        break;
      case 'charging':
      case 'casting':
        break;
    }
  }

  /** Jumps to the full card, unless that would not save any time. */
  private skipLanding(phase: Extract<Phase, { kind: 'caught' }>): void {
    const full = fullTime(phase.caught);
    const { skipRest } = CONFIG.result;
    if (phase.elapsed >= full || phase.ready - phase.elapsed <= skipRest) return;
    phase.elapsed = full;
    phase.ready = full + skipRest;
  }

  release(): void {
    if (this.current.kind === 'reeling') this.current.reeling = false;
    if (this.current.kind !== 'charging') return;
    const distance = this.current.power;
    const { flightTimeMin, flightTimeMax } = CONFIG.cast;
    const duration = flightTimeMin + (flightTimeMax - flightTimeMin) * distance;
    // Judged now, because the tide may turn before a fish bites.
    const { place } = this.progress;
    const { tide } = this.world;
    const quality = castQuality(place, distance, this.spot, tide);
    this.current = { kind: 'casting', elapsed: 0, duration, distance, quality, isGreat: isGreatCast(place, distance, tide) };
  }

  /** The hold was interrupted (for example the window lost focus), so do not throw. */
  cancel(): void {
    if (this.current.kind === 'reeling') this.current.reeling = false;
    if (this.current.kind === 'charging') this.current = { kind: 'idle' };
  }

  /** The player went to another app or window. A fight waits for them, and goes on with the next press. */
  leave(): void {
    this.cancel();
    // A tip waits for a press already.
    if (this.current.kind === 'reeling' && !this.current.tip) this.current.paused = true;
  }

  /** The fight stands still, because the player left or is reading a tip. */
  get isPaused(): boolean {
    return this.current.kind === 'reeling' && (this.current.paused || this.current.tip !== null);
  }

  update(dt: number): void {
    if (this.current.kind === 'reeling' && this.current.tip) this.current.tip.age += dt;
    if (this.isPaused) return;
    this.world.update(dt);
    const { notice } = this;
    if (notice && (notice.age += dt) > CONFIG.noticeTime) this.notices.shift();
    const phase = this.current;
    switch (phase.kind) {
      case 'idle':
      case 'menu':
        break;
      case 'charging': {
        phase.elapsed += dt;
        // Goes 0 → 1 → 0 → 1, so a strong cast needs good timing.
        const cycle = (phase.elapsed / CONFIG.cast.chargeTime) % 2;
        phase.power = cycle <= 1 ? cycle : 2 - cycle;
        break;
      }
      case 'casting':
        phase.elapsed += dt;
        if (phase.elapsed >= phase.duration) {
          const { waitMin, waitMax } = CONFIG.bite;
          const { distance, quality } = phase;
          const spot = isOnSpot(this.spot, distance) ? this.spot : null;
          const { wait } = waterEffect(this.progress.place, distance, spot, this.world);
          const timeLeft = (waitMin + (waitMax - waitMin) * this.random()) * wait * this.tackle.line.wait;
          if (spot?.kind === 'box') this.hookBox(distance);
          else this.current = { kind: 'waiting', timeLeft, distance, quality, spot };
          if (phase.isGreat) {
            this.progress.greatCasts += 1;
            this.payChallenges(countGreatCast(this.progress));
            this.finishChange();
          }
        }
        break;
      case 'waiting':
        phase.timeLeft -= dt;
        if (phase.timeLeft <= 0) {
          // The fish is chosen now, because its rarity sets how long it stays on the hook.
          const { collection, progress, tackle, world, random } = this;
          const place = currentPlace(progress).id;
          const water = waterEffect(place, phase.distance, phase.spot, world);
          const fish = rollFish(phase.quality, place, tackle, currentBait(progress), water, world, collection, random, phase.spot);
          // These come whatever the bait is, so it is not used up.
          if (!phase.spot?.fish) useBait(progress);
          // The giant is on the hook now.
          if (phase.spot?.kind === 'giant') this.spot = null;
          this.save();
          const hookWindow = CONFIG.bite.hookWindow[fish.species.rarity] * (this.isRelaxed ? CONFIG.relaxed.hookTime : 1);
          this.current = {
            kind: 'bite',
            timeLeft: hookWindow,
            hookWindow,
            distance: phase.distance,
            fish,
            times: this.world.times,
          };
        }
        break;
      case 'bite':
        phase.timeLeft -= dt;
        if (phase.timeLeft <= 0) this.miss('late');
        break;
      case 'reeling': {
        const result = updateFight(phase.fight, phase.fish, this.tackle, phase.reeling, dt, this.random);
        if (result === 'landed') {
          const record = this.withMedals(() => this.withShells(phase.fish, () => addCatch(this.collection, phase.fish, isCleanFight(phase.fight))));
          if (record === 'new-species') this.welcome(phase.fish.species.id);
          const { progress } = this;
          const bonus = streakBonus(progress.streak);
          const coins = withBonus(coinsFor(phase.fish), bonus);
          this.earn(coins);
          progress.streak += 1;
          progress.bestStreak = Math.max(progress.bestStreak, progress.streak);
          this.changeSpot(true);
          this.current = { kind: 'caught', elapsed: 0, caught: phase.fish, coins, bonus, record, ready: readyTime(phase.fish) };
          // The time can change during a fight, so both the bite and the landing count.
          this.payChallenges(countCatch(progress, phase.fish, [...phase.times, ...this.world.times]));
          this.payOrder(phase.fish);
          this.finishChange();
        } else if (result !== 'ongoing') {
          this.miss(result);
        } else if (phase.fight.move && !this.progress.movesSeen.includes(phase.fight.move.kind)) {
          // The first time, the fight waits while the player reads what to do. The warning comes after it.
          phase.tip = { move: phase.fight.move.kind, age: 0 };
          phase.reeling = false;
        }
        break;
      }
      case 'caught':
      case 'box':
        phase.elapsed += dt;
        break;
      case 'missed':
        phase.elapsed += dt;
        if (phase.elapsed >= CONFIG.result.missedMessageTime) this.current = { kind: 'idle' };
        break;
    }
  }

  private startCharging(): void {
    this.refresh();
    this.current = { kind: 'charging', elapsed: 0, power: 0 };
  }
}
