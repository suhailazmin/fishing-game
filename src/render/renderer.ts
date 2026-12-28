import { CONFIG } from '../config';
import type { CaughtFish, Collection, MissReason, Notice, Phase, PlaceId, Progress, Screen, SoundMode, Spot, Trip, Weather } from '../game/types';
import type { World } from '../game/world';
import { activeMove, moveProgress } from '../game/fight';
import { landingMoment, landingOf } from '../game/landing';
import { baitLeft, freeBait } from '../game/progress';
import { isEvent } from '../game/waters';
import { drawAngler, getRod, poseAngler } from './angler';
import { Brush } from './brush';
import { css, getDaylight, mix, type Daylight, type Rgb } from './daylight';
import { drawDecorLights, drawDockDecor, drawFarDecor, hasOwnBoat } from './decor';
import { drawDock, drawNightLights } from './dock';
import { Effects } from './effects';
import { drawBoxCard, drawEvent, drawPulledBox, EVENT_WORDS, eventTip } from './events';
import { drawFish } from './fishArt';
import { drawBait } from './baitArt';
import {
  drawBaitSign,
  drawBiteAlert,
  drawCatchCard,
  drawDanger,
  drawHint,
  drawMenuButtons,
  drawNotice,
  drawMoveTip,
  drawStreakSign,
  drawPaused,
  drawPowerBar,
  drawProfileButton,
  drawPrompt,
  drawShareButton,
  drawSoundButton,
  drawTensionBar,
  drawWallet,
  isTooTight,
} from './hud';
import { Grain, startFrame } from './layer';
import { showsEndTrip, type Layout, type Point, type ScreenLayout, computeNoticeRoom } from './layout';
import type { Pointer } from '../input/pointer';
import { drawMenu } from './menus';
import { drawBackground } from './scene';
import { readScreen } from './screen';
import { Splashes } from './splashes';
import { StatusBar } from './statusBar';
import { drawBobber } from './styles';
import { COLORS, LINE_LOOKS, RARITY_COLORS } from './theme';
import { drawBoosts, drawDailyStart, drawEndTrip, drawTripEnd, drawTripPoints, drawTripSign } from './trip';
import { drawHideout, drawSurface, drawUnderwater } from './underwater';
import { aimTip, currentTip, drawCurrent, drawMonsoon, drawWaters, hookDepth, landingX } from './waters';
import { drawRain, drawWorldSign } from './weather';

/** Drawing sharper than this costs a lot on phones and is hard to notice. */
const MAX_PIXEL_RATIO = 2;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Moves `value` closer to `goal`, by `step` at most. */
const towards = (value: number, goal: number, step: number) => value + Math.max(-step, Math.min(step, goal - value));

type CaughtPhase = Extract<Phase, { kind: 'caught' }>;

/** Colours of a landing: the darkened scene, the glow around a hidden fish, and the flash that shows it. */
const DIM_COLOR: Rgb = [10, 24, 38];
const HIDDEN_GLOW: Rgb = [255, 205, 96];
const FLASH_COLOR: Rgb = [255, 242, 200];
const FLASH_TIME = 0.4;
/** How dark the scene behind the logo on the title screen is. */
const TITLE_DARKNESS = 0.62;
/** Seconds for a rare event to come in. */
const ARRIVAL = 1.4;

/** How far along its path a leaping fish is, from 0 to 1. With `slow`, it hangs in the air halfway. */
const leapPosition = (t: number, slow: number) => lerp(t, 0.5 + 4 * (t - 0.5) ** 3, slow);
/** How fast time seems to pass at that point, so the water slows down with the fish. */
const leapSpeed = (t: number, slow: number) => Math.min(1, lerp(1, 12 * (t - 0.5) ** 2, slow));

/** Trophy fish look this many times longer in the water, with a golden shadow. */
const TROPHY_LENGTH = 1.35;
const TROPHY_GLOW: Rgb = [214, 158, 44];
const BOBBER_GLOW: Rgb = [125, 240, 182];

const MISS_WORDS: Partial<Record<MissReason, string>> = { snapped: 'SNAP!', slipped: 'Slipped off!' };

/** The parts of the game that the renderer needs. */
export interface GameView {
  readonly phase: Readonly<Phase>;
  readonly collection: Collection;
  readonly progress: Progress;
  /** The progress as it looks in the scene. */
  readonly shown: Progress;
  readonly isDailyWaiting: boolean;
  readonly dailyReward: number;
  readonly notice: Notice | undefined;
  readonly world: World;
  readonly spot: Spot | null;
  readonly canOpenMenu: boolean;
  readonly isResting: boolean;
  readonly trip: Trip | null;
}

/** Reads the game and draws it. Never changes the game. */
export class Renderer {
  private readonly brush: Brush;
  private readonly splashes = new Splashes();
  private readonly effects = new Effects();
  private readonly grain = new Grain();
  private readonly statusBar: StatusBar;
  /** On the title screen the scene is dark, without signs and buttons. */
  isTitle = true;
  /** How dark the title screen is now, from 0 to 1. */
  private titleShade = 1;
  private wasInAir = false;
  private lastBait = '';
  /** Where the spot is drawn. It drifts to its new place after each cast. */
  private spotAt = 0.5;
  /** How far a rare event has come in, from 0 to 1, and the casts it had left in the last frame. */
  private arrived = 0;
  private lastCasts = 0;
  /** How far a hiding fish's rock is up, and how far a fish is puffed up, from 0 to 1. */
  private hideout = 0;
  private puff = 0;
  private bobber = '';
  /** False while it is out of sight, because a fish jumps or took it along. */
  private showsBobber = false;
  /** The colour of the line in use. */
  private lineColor: string = COLORS.line;
  private lastProgress: Progress | null = null;
  /** How far the landing was in the last frame. */
  private lastElapsed = 0;
  private lastWeather: Weather = 'clear';
  private lastKind: Phase['kind'] = 'idle';
  private lastBobber: Point = { x: 0, y: 0 };
  private lastTime = 0;
  private waterY = 0;
  private unit = 1;
  private nextFightSplash = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser does not support canvas');
    this.brush = new Brush(ctx);
    this.statusBar = new StatusBar(canvas);
  }

  /** `time` is seconds since the page opened, used for movement. */
  draw(game: GameView, time: number, soundMode: SoundMode, needsLogin: boolean, isSaved: boolean, { at, pressed }: Pick<Pointer, 'at' | 'pressed'>): void {
    const { brush, canvas } = this;
    const ratio = this.pixelRatio();
    const scaled = (point: Point | null) => point && { x: point.x * ratio, y: point.y * ratio };
    brush.pointer = { at: scaled(at), pressed: scaled(pressed) };
    brush.isOverButton = false;
    this.paint(game, time, soundMode, needsLogin, isSaved);
    const cursor = brush.isOverButton ? 'pointer' : '';
    if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
  }

  private pixelRatio(): number {
    return Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1);
  }

  private paint(game: GameView, time: number, soundMode: SoundMode, needsLogin: boolean, isSaved: boolean): void {
    const { brush, effects } = this;
    const { ctx } = brush;
    // A hidden or minimised page can have no size. There is nothing to draw on until it is back.
    if (!this.canvas.clientWidth || !this.canvas.clientHeight) return;
    const { phase, collection, shown: progress, world } = game;
    const { notice } = game;
    const dt = Math.min(0.1, Math.max(0, time - this.lastTime));
    this.lastTime = time;
    const { scene: layout, ui, origin } = this.resize();
    startFrame();
    const plainTop = this.statusBar.plainHeight(origin.y, layout);
    const blendTop = () => this.statusBar.blend(brush, layout.width, plainTop, layout.unit);
    this.titleShade = towards(this.titleShade, this.isTitle ? 1 : 0, dt * 3);

    if (phase.kind === 'menu') {
      this.splashes.clear();
      effects.clear();
      this.lastKind = phase.kind;
      drawMenu(brush, phase, collection, progress, world, layout, ui, origin, time, game.isDailyWaiting, blendTop);
      if (notice) {
        ctx.save();
        ctx.translate(origin.x, origin.y);
        drawNotice(brush, notice, ui, computeNoticeRoom(ui, phase.screen));
        ctx.restore();
      }
      return;
    }

    const light = getDaylight(world.clock, progress.place, world.rain);
    ctx.save();
    effects.applyShake(brush, layout, time, dt);
    const { decorShown } = progress;
    drawBackground(brush, layout, light, time, hasOwnBoat(decorShown));
    drawFarDecor(brush, decorShown, layout, light, time);
    drawUnderwater(brush, layout, light, time);
    const pose = poseAngler(phase, layout);
    const rod = getRod(phase, pose.layout);
    drawDock(brush, layout, light);
    drawDockDecor(brush, decorShown, layout, light, time, phase.kind === 'bite' || phase.kind === 'reeling');
    drawAngler(brush, pose.layout, rod, time, pose, progress.rod, progress.reel, progress.hat);
    drawSurface(brush, layout, light, time);
    // The rock comes up during the warning, so the fish has somewhere to go.
    const moveKind = phase.kind === 'reeling' ? phase.fight.move?.kind : undefined;
    const isPuffed = phase.kind === 'reeling' && activeMove(phase.fight) === 'puff';
    this.hideout = phase.kind === 'reeling' ? towards(this.hideout, moveKind === 'hide' ? 1 : 0, dt * 2.2) : 0;
    this.puff = phase.kind === 'reeling' ? towards(this.puff, isPuffed ? 1 : 0, dt * 4) : 0;
    if (game.spot) this.spotAt += (game.spot.at - this.spotAt) * Math.min(1, dt * 7);
    drawWaters(brush, progress.place, game.spot, this.spotAt, layout, light, time);
    this.drawSpotEvent(game, layout, light, time, dt);
    if (phase.kind === 'reeling') drawCurrent(brush, phase.fight, layout, time);
    this.updateLeap(phase);
    this.lineColor = LINE_LOOKS[progress.line]?.color ?? COLORS.line;
    this.bobber = progress.bobber;
    this.showsBobber = false;
    const bobber = this.drawTackle(phase, progress.place, layout, light, rod.tip, game.trip ? freeBait.id : progress.bait, time);
    this.react(phase, progress.place, layout, bobber, time);
    this.splashes.draw(brush, dt * this.waterSpeed(phase), layout.waterY, layout.unit);
    this.tint(layout, light);
    drawRain(brush, layout, light, time);
    if (progress.place === 'ice') drawMonsoon(brush, layout, world.rain, time);
    drawNightLights(brush, layout, light, time);
    drawDecorLights(brush, decorShown, layout, light, time);
    if (this.showsBobber && this.bobber === 'firefly') {
      brush.glow(bobber.x, bobber.y, (46 + Math.sin(time * 2) * 4) * layout.unit, BOBBER_GLOW, 0.15 + light.night * 0.75);
    }
    ctx.restore();
    if (phase.kind === 'reeling') drawDanger(brush, phase.fight, layout);

    const tip = phase.kind === 'reeling' ? phase.tip : null;
    const isPaused = tip !== null || (phase.kind === 'reeling' && phase.paused);
    if (isPaused) brush.rect(0, 0, layout.width, layout.height, css(DIM_COLOR, 0.5));

    const hasCard = phase.kind === 'boost' || phase.kind === 'daily' || phase.kind === 'trip-end';
    if (hasCard) brush.rect(0, 0, layout.width, layout.height, css(DIM_COLOR, 0.5));

    if (phase.kind === 'bite') {
      const remaining = Math.max(0, phase.timeLeft / phase.hookWindow);
      drawBiteAlert(brush, bobber.x, layout.waterY - 52 * layout.unit, remaining, layout.unit);
    }
    if (phase.kind === 'caught') {
      this.drawCatch(phase, progress.place, layout, time);
      if (game.isResting) drawShareButton(brush, layout);
      drawTripPoints(brush, phase, layout);
    }
    if (phase.kind === 'box' && phase.elapsed >= CONFIG.events.boxPull) {
      if (this.lastElapsed < CONFIG.events.boxPull) {
        effects.burst({ x: layout.width / 2, y: layout.height / 2 }, 46, layout.unit, [COLORS.coin, COLORS.coinLight, COLORS.star]);
      }
      drawBoxCard(brush, phase.coins, phase.elapsed, layout);
    }
    this.lastElapsed = phase.kind === 'caught' || phase.kind === 'box' ? phase.elapsed : 0;

    if (this.titleShade > 0) brush.rect(0, 0, layout.width, layout.height, `rgba(0, 0, 0, ${TITLE_DARKNESS * this.titleShade})`);
    blendTop();
    if (this.isTitle) return;
    // From here on, everything keeps clear of the notch and the home bar.
    ctx.save();
    ctx.translate(origin.x, origin.y);
    if (phase.kind === 'charging') drawPowerBar(brush, phase.power, progress.place, game.spot, world.tide, ui);
    // The monsoon comes in gusts that hide the colours of the bar.
    const downpour = progress.place === 'ice' && !tip ? world.rain * Math.max(0, Math.sin(time * 1.1)) * 0.85 : 0;
    if (phase.kind === 'reeling') drawTensionBar(brush, phase.fight, downpour, ui, time);
    if (game.canOpenMenu) drawMenuButtons(brush, this.menuDots(progress, collection.size > 0, game.isDailyWaiting), progress.rod, ui);
    drawPrompt(brush, phase, progress.place, game.canOpenMenu, ui, effects.isCalm ? 0 : time, plainTop === 0);
    drawSoundButton(brush, soundMode, ui);
    if (game.canOpenMenu) drawProfileButton(brush, needsLogin || !isSaved, progress.hat, ui);
    drawWallet(brush, progress.coins, 82 * ui.unit, ui);
    drawWorldSign(brush, world, ui);
    const left = baitLeft(progress, progress.bait);
    // The cards of a trip show the same, and would cover its sign.
    if (game.trip && !hasCard) drawTripSign(brush, game.trip, ui);
    if (!game.trip) drawBaitSign(brush, progress.bait, left, ui);
    // The card of a catch shows its own bonus, which is not that of the next fish.
    if (phase.kind !== 'caught' && !game.trip) drawStreakSign(brush, progress.streak, Number.isFinite(left), ui);
    // Said between casts, so it does not get in the way of a fight.
    // Another saved game was loaded, so its bait did not run out.
    if (game.progress !== this.lastProgress) this.lastBait = '';
    this.lastProgress = game.progress;
    const isResting = phase.kind === 'idle' || phase.kind === 'charging';
    if (isResting && progress.bait !== this.lastBait) {
      const ranOut = this.lastBait !== '' && baitLeft(progress, this.lastBait) === 0;
      if (ranOut) effects.popup('Out of bait!', { x: layout.width / 2, y: layout.waterY - 160 * layout.unit }, COLORS.alert);
      this.lastBait = progress.bait;
    }
    const catches = [...collection.values()].reduce((sum, { count }) => sum + count, 0);
    const flow = currentTip(phase);
    if (tip) drawMoveTip(brush, tip, ui);
    else if (isPaused) drawPaused(brush, ui);
    // More important than any tip, also for beginners.
    else if (!isSaved && phase.kind === 'idle') drawHint(brush, phase, Infinity, 'Not saved! Press Profile', ui, COLORS.alert);
    else if (flow) drawHint(brush, phase, catches, flow.text, ui, flow.helps ? COLORS.tensionSafe : COLORS.alert);
    else drawHint(brush, phase, catches, eventTip(phase, game.spot) ?? aimTip(phase, progress.place, game.spot, world.tide), ui);
    if (game.trip) {
      if (phase.kind === 'boost') drawBoosts(brush, game.trip, phase, ui);
      if (phase.kind === 'trip-end') drawTripEnd(brush, game.trip, game.dailyReward, ui, time);
      if (phase.kind === 'daily') drawDailyStart(brush, game.trip, world, progress.places.includes(game.trip.place), ui);
      if (showsEndTrip(phase)) drawEndTrip(brush, game.trip, ui);
    }
    if (notice) drawNotice(brush, notice, ui);
    ctx.restore();
    if (world.weather !== this.lastWeather) {
      this.lastWeather = world.weather;
      const words = progress.place === 'ice' ? 'Monsoon rain!' : "It's raining!";
      const at = { x: layout.width / 2, y: layout.waterY - 130 * layout.unit };
      if (world.weather === 'rain') effects.popup(words, at, RARITY_COLORS.rare);
    }
    // Floating words would cover the pause sign. They go on after it.
    if (!isPaused) effects.draw(brush, layout, dt);
  }

  /** Shows a few words that float up and fade. */
  say(words: string): void {
    const { clientWidth, clientHeight } = this.canvas;
    this.effects.popup(words, { x: clientWidth / 2, y: clientHeight / 2 - 120 * this.unit }, COLORS.praise);
  }

  /** Marks the shop or map when there is something new to buy, the map also for the Daily Trip, goals when there are new challenges or orders, and the aquarium when it is new. */
  private menuDots({ coins, rods, reels, lines, places, daily, weekly, orders, tankFish }: Progress, hasPlayed: boolean, isDailyWaiting: boolean): Record<Screen, boolean> {
    const canBuy = (goods: { id: string; price: number }[], owned: string[]) =>
      goods.some(({ id, price }) => price <= coins && !owned.includes(id));
    return {
      fish: false,
      shop: canBuy(CONFIG.rods, rods) || canBuy(CONFIG.reels, reels) || canBuy(CONFIG.lines, lines),
      map: isDailyWaiting || canBuy(CONFIG.places, places),
      goals: hasPlayed && (!daily.seen || !weekly.seen || !orders.seen),
      // Until the player has looked at it once.
      tank: hasPlayed && tankFish.length === 0,
    };
  }

  /** The fish flies out of the water, then its card opens with confetti. Rarer fish get a bigger show. */
  private drawCatch(phase: CaughtPhase, place: PlaceId, layout: Layout, time: number): void {
    const { brush, effects } = this;
    const { width, height, unit } = layout;
    const { caught, elapsed, coins, bonus } = phase;
    const { species } = caught;
    const landing = landingOf(caught);
    const middle = { x: width / 2, y: height / 2 };
    // Stays a little dark behind the card.
    const dark = Math.min(1, elapsed / 0.25) * (1 - 0.4 * Math.min(1, Math.max(0, elapsed - landing.card) / 0.4));
    if (landing.dim > 0) brush.rect(0, 0, width, height, css(DIM_COLOR, landing.dim * dark));

    if (elapsed < landing.card) {
      const t = leapPosition(elapsed / landing.card, effects.isCalm ? 0 : landing.slowMotion);
      const from = { x: place === 'ice' ? landingX(layout, place, 0) : layout.dockEnd + 15 * unit, y: layout.waterY };
      const at = { x: lerp(from.x, middle.x, t), y: lerp(from.y, middle.y, t) - Math.sin(t * Math.PI) * 90 * unit };
      const length = lerp(70, 158, t) * unit;
      if (landing.isHidden) brush.glow(at.x, at.y, length * (1 + Math.sin(time * 9) * 0.06), HIDDEN_GLOW, 0.95);
      drawFish(brush, species.id, {
        ...at,
        length,
        heading: (t - 1) * Math.PI * 2,
        swish: Math.sin(time * 30),
        silhouette: landing.isHidden ? css(DIM_COLOR) : undefined,
      });
      return;
    }

    const colors = [caught.isTrophy ? COLORS.trophy : RARITY_COLORS[species.rarity], COLORS.star, COLORS.bobber, COLORS.foam];
    const { cardOpened, beat, isLastBeat } = landingMoment(caught, this.lastElapsed, elapsed);
    if (cardOpened) {
      const stars = CONFIG.rarityStars[caught.isTrophy ? 'legendary' : species.rarity];
      effects.burst(middle, 14 + stars * 16, unit, colors);
      effects.shake(landing.shake);
    }
    if (beat && isLastBeat && landing.slams) effects.shake(landing.shake * 0.6);

    brush.ctx.save();
    // The scene has moved on already this frame, so no time passes here.
    if (landing.slams) effects.applyShake(brush, layout, time, 0);
    drawCatchCard(brush, caught, coins, bonus, elapsed, time, layout, effects.isCalm);
    brush.ctx.restore();

    const flash = 1 - (elapsed - landing.card) / FLASH_TIME;
    if (landing.isHidden && flash > 0 && !effects.isCalm) {
      brush.rect(0, 0, width, height, css(FLASH_COLOR, 0.9 * flash ** 2));
    }
  }

  /** A rare event in the water. Its name pops up once the last catch is out of the way. */
  private drawSpotEvent({ phase, shown: progress, spot }: GameView, layout: Layout, light: Daylight, time: number, dt: number): void {
    if (!isEvent(spot)) {
      this.arrived = 0;
      this.lastCasts = 0;
      return;
    }
    const isBusy = phase.kind === 'caught' || phase.kind === 'box';
    // More casts left than before means that this is a new one.
    if (spot.casts > this.lastCasts) this.arrived = 0;
    this.lastCasts = spot.casts;
    if (isBusy && this.arrived === 0) return;
    if (this.arrived === 0) {
      this.spotAt = spot.at;
      this.effects.popup(EVENT_WORDS[spot.kind].start, { x: layout.width / 2, y: layout.waterY - 130 * layout.unit }, COLORS.trophy);
    }
    this.arrived = Math.min(1, this.arrived + Math.max(dt, 0.001) / ARRIVAL);
    drawEvent(this.brush, progress.place, spot, this.spotAt, this.arrived, layout, light, time);
  }

  private waterSpeed(phase: Readonly<Phase>): number {
    if (phase.kind !== 'caught' || this.effects.isCalm) return 1;
    const { card, slowMotion } = landingOf(phase.caught);
    return phase.elapsed < card ? leapSpeed(phase.elapsed / card, slowMotion) : 1;
  }

  /** Splashes when a jumping fish leaves the water and when it lands. */
  private updateLeap(phase: Readonly<Phase>): void {
    const isInAir = phase.kind === 'reeling' && activeMove(phase.fight) === 'jump';
    if (isInAir === this.wasInAir) return;
    this.wasInAir = isInAir;
    const x = this.lastBobber.x + (isInAir ? 0 : 28 * this.unit);
    this.splashes.add({ x, y: this.waterY }, 1.1, this.unit);
    this.effects.shake(0.45);
  }

  /** Colours the whole scene with the time of day, so everything belongs together. */
  private tint({ width, height }: Layout, light: Daylight): void {
    const { ctx } = this.brush;
    ctx.globalCompositeOperation = 'multiply';
    this.brush.rect(0, 0, width, height, css(light.tint));
    ctx.globalCompositeOperation = 'source-over';
    this.grain.draw(this.brush, width, height);
  }

  /** Matches the canvas to its size on screen, keeping it sharp on dense displays. */
  private resize(): ScreenLayout {
    const { canvas } = this;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = this.pixelRatio();
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    this.brush.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const screen = readScreen(canvas);
    this.waterY = screen.scene.waterY;
    this.unit = screen.scene.unit;
    return screen;
  }

  /** Draws the line, the bobber and a hooked fish. Returns where the bobber is. */
  private drawTackle(
    phase: Readonly<Phase>,
    place: PlaceId,
    layout: Layout,
    light: Daylight,
    rodTip: Point,
    bait: string,
    time: number,
  ): Point {
    const { brush } = this;
    const { unit, waterY } = layout;
    const landingAt = (distance: number) => ({ x: landingX(layout, place, distance), y: waterY });
    const deep = 'distance' in phase ? hookDepth(layout, place, phase.distance) : 0;
    // Ripples stay inside the opening in the floor.
    const widest = (place === 'ice' ? 28 : 45) * unit;
    let bobber: Point = { x: rodTip.x + Math.sin(time * 1.5) * 2 * unit, y: rodTip.y + 30 * unit };
    let sag = 0;
    let lineColor = this.lineColor;

    switch (phase.kind) {
      case 'casting': {
        const landing = landingAt(phase.distance);
        const t = Math.min(1, phase.elapsed / phase.duration);
        const arc = Math.sin(t * Math.PI) * 50 * unit;
        bobber = { x: lerp(rodTip.x, landing.x, t), y: lerp(rodTip.y, landing.y, t) - arc };
        break;
      }
      case 'waiting': {
        const landing = landingAt(phase.distance);
        bobber = { x: landing.x, y: landing.y + Math.sin(time * 2) * 2 * unit };
        sag = 25 * unit;
        const sway = Math.sin(time * 0.9) * 5 * unit;
        this.drawHook(bobber, { x: bobber.x + sway, y: waterY + deep }, bait, unit);
        brush.ripple(landing, (time * 0.4) % 1, 22 * unit, unit);
        break;
      }
      case 'bite': {
        const landing = landingAt(phase.distance);
        const tug = Math.sin(time * 40) * 3 * unit;
        this.drawHook(landing, { x: landing.x + tug, y: waterY + deep * 1.1 }, bait, unit);
        bobber = { x: landing.x, y: landing.y + (9 + Math.sin(time * 40) * 3) * unit };
        brush.ripple(landing, (time * 2) % 1, widest, 2.5 * unit);
        brush.ripple(landing, (time * 2 + 0.5) % 1, widest, 2.5 * unit);
        break;
      }
      case 'reeling': {
        const { fight, fish } = phase;
        const landing = landingAt(phase.distance);
        const shake = Math.sin(time * 35) * fight.pull * 6 * unit;
        bobber = {
          // Through the kelong's floor, the fish comes straight up.
          x: (place === 'ice' ? landing.x : lerp(layout.dockEnd + 15 * unit, landing.x, fight.line / fight.startLine)) + shake,
          y: waterY + 4 * unit,
        };
        sag = (1 - fight.tension) * 35 * unit;
        if (isTooTight(fight)) lineColor = COLORS.alert;
        // Heavier fish cast a bigger shadow: a small hint about what is on the hook.
        const normal = (52 + 14 * Math.log10(fish.weight / 0.05)) * unit;
        const length = fish.isTrophy ? normal * TROPHY_LENGTH : normal;
        const move = activeMove(fight);
        if (move === 'jump' && fight.move) {
          const inAir = 1 - fight.move.timeLeft / CONFIG.moves.jump.time;
          return this.drawLeap(phase.fish, rodTip, bobber, length, inAir, time);
        }
        // The green zone shrinks during a dive, so it also shows how deep the fish went.
        const { tightLimit } = CONFIG.reel;
        const dive = (tightLimit - fight.tightLimit) / (tightLimit - CONFIG.moves.diveLimit);
        const pull = Math.max(0, fight.pull);
        // The fish rises as the line gets shorter, and dives when it pulls.
        const near = 1 - fight.line / fight.startLine;
        const mouth = {
          x: bobber.x + 6 * unit,
          y: waterY + (place === 'ice'
            ? 14 * unit + deep * (1 - near) + (pull * 14 + dive * 22) * unit
            : deep * (0.85 - near * 0.5 + pull * 0.5 + dive * 0.7)),
        };
        // A puffed up fish floats towards the surface, flat like a ball.
        mouth.y = lerp(mouth.y, waterY + 34 * unit, this.puff * 0.75);
        const heading = (-122 + Math.sin(time * 4) * 7 - pull * 25 + dive * 45 - this.puff * 45) * (Math.PI / 180);
        const roll = move === 'roll' ? moveProgress(fight) * Math.PI * 6 : 0;
        if (move === 'roll') this.drawTwist(bobber, mouth, roll, lineColor);
        else brush.line(bobber, mouth, Math.max(1, unit * 0.8), lineColor);
        drawFish(brush, fish.species.id, {
          x: mouth.x - (Math.cos(heading) * length) / 2,
          y: mouth.y - (Math.sin(heading) * length) / 2,
          length,
          silhouette: css(mix(light.waterDeep, fish.isTrophy ? TROPHY_GLOW : [10, 30, 45], 0.45)),
          reveal: 0.25,
          swish: Math.sin(time * (6 + pull * 30)),
          heading,
          roll,
          puff: this.puff,
        });
        if (this.hideout > 0) {
          // In front of the fish, so only its head looks out.
          const rise = 1 - (1 - this.hideout) ** 2;
          const top = mouth.y + length * 0.34;
          drawHideout(brush, mouth.x + length * 0.42, lerp(layout.height, top, rise), layout.height, length * 0.8, light);
        }
        break;
      }
      case 'box': {
        const { boxPull } = CONFIG.events;
        const t = Math.min(1, phase.elapsed / boxPull);
        const landing = landingAt(phase.distance);
        if (t < 1) {
          const isUnder = place === 'ice';
          bobber = { x: isUnder ? landing.x : lerp(landing.x, layout.dockEnd + 20 * unit, t * t), y: waterY + 2 * unit };
          const box = { x: bobber.x + 4 * unit, y: isUnder ? waterY + deep * (1 - t * t) + 12 * unit : waterY + 6 * unit };
          brush.line(bobber, box, Math.max(1, unit * 0.8), lineColor);
          drawPulledBox(brush, box, unit, time);
          sag = 4 * unit;
          brush.ripple(landing, (time * 1.6) % 1, widest, 2 * unit);
        }
        break;
      }
      case 'missed':
        if (phase.reason === 'snapped') {
          // The bobber went with the fish, leaving a loose end.
          const end = { x: rodTip.x + 10 * unit, y: rodTip.y + 26 * unit };
          const via = { x: rodTip.x - 8 * unit, y: rodTip.y + 14 * unit };
          brush.curve(rodTip, via, end, Math.max(1, unit), this.lineColor);
          return bobber;
        }
        break;
    }

    const via = { x: (rodTip.x + bobber.x) / 2, y: (rodTip.y + bobber.y) / 2 + sag };
    brush.curve(rodTip, via, bobber, Math.max(1, unit), lineColor);
    drawBobber(brush, this.bobber, bobber.x, bobber.y, unit);
    this.showsBobber = true;
    return bobber;
  }

  /** The fish in the air, in full colour, with the line running to its mouth. */
  private drawLeap(
    { species }: CaughtFish,
    rodTip: Point,
    from: Point,
    length: number,
    t: number,
    time: number,
  ): Point {
    const { brush, unit, waterY } = this;
    const heading = lerp(-65, 65, t) * (Math.PI / 180);
    const center = {
      x: from.x + (t - 0.4) * 46 * unit,
      y: waterY + 16 * unit - Math.sin(t * Math.PI) * 88 * unit,
    };
    const mouth = {
      x: center.x + (Math.cos(heading) * length) / 2,
      y: center.y + (Math.sin(heading) * length) / 2,
    };
    drawFish(brush, species.id, { ...center, length, heading, swish: Math.sin(time * 32) });
    const via = { x: (rodTip.x + mouth.x) / 2, y: (rodTip.y + mouth.y) / 2 + 12 * unit };
    brush.curve(rodTip, via, mouth, Math.max(1, unit), this.lineColor);
    return from;
  }

  /** The line to a rolling fish, twisted like a rope. */
  private drawTwist(from: Point, to: Point, turn: number, color: string): void {
    const { ctx } = this.brush;
    const { unit } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, unit * 0.8);
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const wave = Math.sin(t * 22 + turn) * Math.sin(t * Math.PI) * 4 * unit;
      ctx.lineTo(lerp(from.x, to.x, t) + wave, lerp(from.y, to.y, t));
    }
    ctx.stroke();
  }

  /** The line below the bobber, with a hook and the bait. */
  private drawHook(from: Point, to: Point, bait: string, unit: number): void {
    const { brush } = this;
    const { ctx } = brush;
    ctx.globalAlpha = 0.6;
    brush.line(from, to, Math.max(1, unit * 0.8), this.lineColor);
    ctx.globalAlpha = 1;
    const bend = { x: to.x + 6 * unit, y: to.y + 11 * unit };
    brush.curve(to, { x: to.x - 2 * unit, y: to.y + 12 * unit }, bend, 1.6 * unit, COLORS.metalDark);
    drawBait(brush, bait, to.x + 2 * unit, to.y + 9 * unit, 17 * unit);
  }

  /** Watches for changes in the game and adds splashes, shaking and words to match. */
  private react(phase: Readonly<Phase>, place: PlaceId, layout: Layout, bobber: Point, time: number): void {
    const { unit, waterY } = layout;
    const surface = (point: Point) => ({ x: point.x, y: waterY });

    const { effects } = this;
    const above = (point: Point) => ({ x: point.x, y: waterY - 95 * unit });

    if (phase.kind !== this.lastKind) {
      if (phase.kind === 'casting' && phase.isGreat) {
        effects.popup(place === 'ice' ? 'Deep drop!' : 'Great cast!', { x: layout.width / 2, y: waterY - 130 * unit }, COLORS.praise);
      }
      if (phase.kind === 'bite') effects.shake(0.3);
      if (phase.kind === 'reeling') {
        if (phase.fish.isTrophy) effects.popup('Trophy fish!', above(bobber), COLORS.trophy);
        else effects.popup('Hooked!', above(bobber), COLORS.alert);
        effects.shake(0.6);
      }
      if (phase.kind === 'missed') {
        const word = MISS_WORDS[phase.reason];
        if (word) effects.popup(word, above(this.lastBobber), COLORS.alert);
        if (phase.reason === 'snapped') effects.shake(0.85);
      }
      if (phase.kind === 'waiting' && phase.spot) {
        const { spot } = phase;
        const words = isEvent(spot) ? EVENT_WORDS[spot.kind].hit : spot.kind === 'golden' ? 'Golden water!' : 'Lily pads!';
        effects.popup(words, above(bobber), spot.kind === 'lily' ? COLORS.praise : COLORS.trophy);
      }
      if (phase.kind === 'box') {
        effects.popup(EVENT_WORDS.box.hit, above(bobber), COLORS.trophy);
        this.splashes.add(surface(bobber), 0.7, unit);
      }
      if (phase.kind === 'waiting') this.splashes.add(surface(bobber), 0.35, unit);
      if (phase.kind === 'bite') this.splashes.add(surface(bobber), 0.6, unit);
      if (phase.kind === 'reeling') this.splashes.add(surface(bobber), 0.8, unit);
      if (phase.kind === 'caught') {
        const { splash, column } = landingOf(phase.caught);
        this.splashes.add(surface(this.lastBobber), splash, unit);
        if (column > 0) this.splashes.addColumn(surface(this.lastBobber), column * unit);
      } else if (this.lastKind === 'reeling') this.splashes.add(surface(this.lastBobber), 1, unit);
    }
    if (phase.kind === 'reeling' && phase.fight.pull > 0.25 && time > this.nextFightSplash) {
      this.splashes.add(surface(bobber), phase.fight.pull, unit);
      this.nextFightSplash = time + 0.35;
    }
    this.lastKind = phase.kind;
    this.lastBobber = bobber;
  }
}
