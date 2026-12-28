import { setUpAccountScreen, setUpStart } from './account/accountScreen';
import { finishLogin } from './account/online';
import { Sync } from './account/sync';
import { Ambience } from './audio/ambience';
import { Music } from './audio/music';
import { Sounds } from './audio/sounds';
import { Synth } from './audio/synth';
import { canVibrate, Vibration } from './audio/vibration';
import { FrameGuard } from './frameGuard';
import { Game } from './game/game';
import { newProgress } from './game/progress';
import { keepOffline, offerInstall } from './install';
import { setLanguage } from './language';
import { setUpLanguage } from './languageButtons';
import { listenForHold, listenForKeys } from './input/input';
import { Pointer } from './input/pointer';
import type { Phase, PlaceId, Screen, Shelf, SoundMode } from './game/types';
import { isInside, menuTargetAt, tripTargetAt, type Layout, type Point } from './render/layout';
import { Renderer } from './render/renderer';
import { readScreen } from './render/screen';
import type { SavedGame } from './saveCode';
import { shareCatch, shareDaily } from './share';
import { playSplash } from './splash';
import { setUpVolumeSliders } from './volumeSliders';
import { setUpSaveScreen, summary } from './saveScreen';
import {
  askToKeepSaves,
  loadCollection,
  loadLanguage,
  loadProgress,
  loadRelaxed,
  loadSoundMode,
  loadVolumes,
  PROGRESS_KEY,
  saveCollection,
  saveProgress,
  saveRelaxed,
  saveSoundMode,
  saveVolumes,
  STORAGE_KEY,
} from './storage';

/** Longest step in seconds, so returning to a paused tab does not skip ahead. */
const MAX_STEP = 0.1;

setLanguage(loadLanguage());
setUpLanguage(() => account.reset());

const endSplash = playSplash();

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Missing #game canvas');

/** False while the browser does not let the game save, for example because its storage is full. */
let isSaved = true;
const game = new Game(loadCollection(), loadProgress(), () => {
  const hasCollection = saveCollection(game.collection);
  const hasProgress = saveProgress(game.progress);
  isSaved = hasCollection && hasProgress;
  sync.changed();
});
game.isRelaxed = loadRelaxed();
const relaxedSwitch = document.querySelector('#relaxed');
const showRelaxed = () => relaxedSwitch?.setAttribute('aria-checked', String(game.isRelaxed));
relaxedSwitch?.addEventListener('click', () => {
  game.isRelaxed = !game.isRelaxed;
  saveRelaxed(game.isRelaxed);
  showRelaxed();
});
showRelaxed();
const renderer = new Renderer(canvas);
// Where nothing can buzz, "vibrate only" would just be silent.
const soundModes: SoundMode[] = canVibrate() ? ['sound', 'vibrate', 'silent'] : ['sound', 'silent'];
let soundMode = loadSoundMode();
if (!soundModes.includes(soundMode)) soundMode = 'silent';
const synth = new Synth(soundMode !== 'sound', loadVolumes());
const sounds = new Sounds(synth);
const ambience = new Ambience(synth);
const music = new Music(synth);
const vibration = new Vibration(canVibrate() && soundMode !== 'silent');

function setSoundMode(mode: SoundMode): void {
  soundMode = mode;
  synth.setMuted(soundMode !== 'sound');
  vibration.isOn = canVibrate() && soundMode !== 'silent';
  if (soundMode === 'vibrate') vibration.test();
  saveSoundMode(soundMode);
}

/** Goes to the next choice, like the ringer on a phone. */
const changeSoundMode = () => setSoundMode(soundModes[(soundModes.indexOf(soundMode) + 1) % soundModes.length] ?? 'sound');

setUpVolumeSliders(
  loadVolumes(),
  (volumes) => {
    // Someone who moves a slider wants to hear something, so it also switches the sound on.
    if (soundMode !== 'sound') setSoundMode('sound');
    synth.unlock();
    synth.setVolumes(volumes);
    saveVolumes(volumes);
  },
  (channel) => {
    synth.unlock();
    // An example of how loud it is now. Nature can be heard all the time already.
    if (channel === 'effects') sounds.coins();
    if (channel === 'music') music.sample();
  },
);

/** Runs a choice in the shop or on the map with the right sound: coins for buying, a click otherwise. */
function choose(action: () => boolean): void {
  const { coins } = game.progress;
  const works = action();
  if (game.progress.coins < coins) sounds.coins();
  else sounds.click(works);
}

const currentGame = (): SavedGame => ({ collection: game.collection, progress: { ...game.progress, clock: game.clock } });
const isFree = () => game.canOpenMenu || game.phase.kind === 'menu';

// Keeps the game in the player's account, if they log in. Guests are not affected.
const sync: Sync = new Sync({
  current: currentGame,
  load: ({ collection, progress }) => game.replaceWith(collection, progress),
  newGame: () => ({ collection: new Map(), progress: newProgress() }),
  isFree,
  onStatus: (status) => {
    account.refresh();
    if (status === 'choose') openSaveScreen();
  },
});
const openSaveScreen: () => void = setUpSaveScreen(
  currentGame,
  ({ collection, progress }) => {
    game.replaceWith(collection, progress);
    sounds.coins();
  },
  () => account.reset(),
);
const account = setUpAccountScreen(sync, openSaveScreen, currentGame, summary, () => isSaved);
void finishLogin().then(async (result) => {
  // Shows how the login went. Otherwise the title screen stays as it is.
  if (result !== 'none') {
    endSplash();
    hideTitle();
    openSaveScreen();
    account.showLogin(result);
  }
  await sync.check();
});

/** Sends a picture of the catch on screen. */
async function share({ caught, coins }: Extract<Phase, { kind: 'caught' }>): Promise<void> {
  const result = await shareCatch(caught, coins);
  if (result === 'saved') renderer.say('Picture saved!');
  if (result === 'failed') renderer.say('Could not share it');
}

/** Sends the score of the Daily Trip on screen. */
async function shareScore(): Promise<void> {
  if (!game.trip) return;
  const result = await shareDaily(game.trip);
  if (result === 'copied') renderer.say('Score copied!');
  if (result === 'failed') renderer.say('Could not share it');
}

/** What the button under the press now going on does. */
let onLift: (() => void) | null = null;
// Runs once the finger lifts. Any sooner, and the same tap could press something in the window that
// opens. Browsers also only open their share menu then.
canvas.addEventListener('click', () => {
  onLift?.();
  onLift = null;
});

/** What pressing a card does on each page of the shop, on the map and in the aquarium. */
const buyOrUse: Record<Shelf, (id: string) => boolean> = {
  rods: (id) => game.chooseRod(id),
  reels: (id) => game.chooseReel(id),
  lines: (id) => game.chooseLine(id),
  bait: (id) => game.chooseBait(id),
  style: (id) => game.chooseHat(id) || game.chooseBobber(id),
  decor: (id) => game.chooseDecor(id),
  places: (id) => game.choosePlace(id as PlaceId),
  tanks: (id) => game.chooseTank(id),
  things: (id) => game.chooseTankDecor(id),
};

/** A press on something to buy or use. Expensive things only bring up a question. */
function pressGoods(shelf: Shelf, id: string): void {
  const answer = game.checkPrice(shelf, id);
  if (answer === 'go') choose(() => buyOrUse[shelf](id));
  else sounds.click(answer === 'ask');
}

function pressMenu(point: Point, menu: Extract<Phase, { kind: 'menu' }>, layout: Layout): void {
  const target = menuTargetAt(point, layout, menu, game.collection, game.progress.place);
  switch (target?.kind) {
    case 'close':
      game.goBack();
      break;
    case 'cancel':
      game.goBack();
      sounds.click(true);
      break;
    case 'buy': {
      const asked = game.confirm();
      if (asked) choose(() => buyOrUse[asked.shelf](asked.id));
      break;
    }
    case 'journal-page':
      game.showJournalPage(target.page);
      sounds.click(true);
      break;
    case 'fish':
      game.showFish(target.id);
      sounds.click(true);
      break;
    case 'next-sheet':
      sounds.click(game.nextInJournal());
      break;
    case 'page':
      game.showShopPage(target.page);
      sounds.click(true);
      break;
    case 'goals-page':
      game.showGoalsPage(target.page);
      sounds.click(true);
      break;
    case 'goods':
      pressGoods(target.page, target.id);
      break;
    case 'place':
      if (target.id === game.progress.place) choose(() => game.startTrip());
      else pressGoods('places', target.id);
      break;
    case 'daily':
      sounds.click(game.openDaily());
      break;
    case 'tank-page':
      game.showTankPage(target.page);
      sounds.click(true);
      break;
    case 'next-tank-sheet':
      sounds.click(game.nextTankSheet());
      break;
    case 'tank-fish':
      sounds.click(game.chooseTankFish(target.slot));
      break;
    case 'tank':
      pressGoods('tanks', target.id);
      break;
    case 'tank-decor':
      pressGoods('things', target.id);
      break;
  }
}

/** A press on a card or button of a fishing trip. Returns false for a press on the water. */
function pressTrip(point: Point, layout: Layout): boolean {
  const target = tripTargetAt(point, layout, game.phase);
  switch (target?.kind) {
    case 'boost':
      sounds.click(game.chooseBoost(target.index));
      return true;
    case 'end':
      sounds.click(true);
      game.endTrip();
      return true;
    case 'done':
    case 'again':
      if (game.phase.kind === 'daily') {
        if (target.kind === 'again') sounds.click(game.startDaily());
        else {
          sounds.click(true);
          game.finishTrip();
        }
        return true;
      }
      if (!game.isTripDone) return true;
      sounds.click(true);
      if (target.kind === 'done') game.finishTrip();
      else if (game.trip?.daily) onLift = () => void shareScore();
      else game.startTrip();
      return true;
  }
  // Nothing else can be pressed while a card is up.
  return game.phase.kind === 'boost' || game.phase.kind === 'daily' || game.phase.kind === 'trip-end';
}

/** Names what is on screen, so that a press only shows on the screen where it was made. */
const viewNow = (): string => {
  const { phase } = game;
  return phase.kind === 'menu' ? `${phase.screen} ${phase.journalFish !== null} ${phase.asking !== null}` : phase.kind;
};
// Before the next listener, because that one can already open another screen.
const pointer = new Pointer(canvas, viewNow);

listenForHold(canvas, {
  onPress: (touch) => {
    synth.unlock();
    onLift = null;
    if (!touch) return game.press();
    const { ui: layout, scene, origin } = readScreen(canvas);
    const point = { x: touch.x - origin.x, y: touch.y - origin.y };
    const { phase } = game;
    if (phase.kind === 'menu') return pressMenu(point, phase, layout);
    if (isInside(point, layout.soundButton)) return changeSoundMode();
    if (game.canOpenMenu && isInside(point, layout.profileButton)) {
      onLift = openSaveScreen;
      return sounds.click(true);
    }
    if (game.trip && pressTrip(point, layout)) return;
    if (phase.kind === 'caught' && game.isResting && isInside(touch, scene.shareButton)) {
      onLift = () => void share(phase);
      return sounds.click(true);
    }
    const screens = Object.keys(layout.menuButtons) as Screen[];
    const screen = screens.find((name) => isInside(point, layout.menuButtons[name]));
    if (screen && game.canOpenMenu) game.openMenu(screen);
    else game.press();
  },
  onRelease: () => {
    // Some phones only allow sound when the finger lifts.
    synth.unlock();
    game.release();
  },
  onCancel: () => game.cancel(),
  onLeave: () => game.leave(),
});

/** The same key opens a screen and closes it again. */
const toggleMenu = (screen: Screen) => () => {
  const { phase } = game;
  if (phase.kind === 'menu' && phase.screen === screen) return game.closeMenu();
  game.closeMenu();
  game.openMenu(screen);
};

const pickBoost = (index: number) => () => {
  if (game.phase.kind === 'boost') sounds.click(game.chooseBoost(index));
};

listenForKeys({
  Digit1: pickBoost(0),
  Digit2: pickBoost(1),
  Digit3: pickBoost(2),
  KeyC: toggleMenu('fish'),
  KeyS: toggleMenu('shop'),
  KeyP: toggleMenu('map'),
  KeyG: toggleMenu('goals'),
  KeyA: toggleMenu('tank'),
  // Not while a fish is on the line.
  KeyK: () => {
    if (isFree()) openSaveScreen();
  },
  Escape: () => {
    if (game.phase.kind === 'daily') game.finishTrip();
    else game.goBack();
  },
  KeyM: changeSoundMode,
});

document.addEventListener('visibilitychange', () => synth.setPaused(document.hidden));

// Another tab saved a catch: pick it up, so the two tabs do not overwrite each other.
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY || event.key === null) game.collection = loadCollection();
  if (event.key === PROGRESS_KEY || event.key === null) game.progress = loadProgress();
});

const installButton = document.querySelector<HTMLButtonElement>('#install');
if (installButton) offerInstall(installButton);
keepOffline();

// The logo is a title screen: the first press starts the game and hides it.
function hideTitle(): void {
  renderer.isTitle = false;
  document.querySelector('#tap')?.remove();
  document.querySelector('#start')?.remove();
  document.querySelector('#extras')?.remove();
  const logo = document.querySelector('#logo');
  // It fades out over the water, but must not cover a screen that just opened.
  if (game.phase.kind === 'menu') logo?.remove();
  else logo?.classList.add('gone');
}
setUpStart(hideTitle);
// This button covers the whole screen, so the press that starts the game does not also cast the line.
document.querySelector('#tap')?.addEventListener('click', () => {
  synth.unlock();
  hideTitle();
});
window.addEventListener(
  'keydown',
  (event) => {
    if (!renderer.isTitle) return;
    // Tab moves between the buttons, and the other buttons have their own use for a key.
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (event.code === 'Tab' || (button && button.id !== 'tap')) return;
    // Nor does the key do anything else.
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;
    synth.unlock();
    hideTitle();
  },
  true,
);

const trouble = document.querySelector<HTMLElement>('#trouble');
const reloadButton = document.querySelector('#reload');
// Presses on the button must not also cast the line, and Space must still press it.
for (const name of ['pointerdown', 'keydown', 'keyup']) reloadButton?.addEventListener(name, (event) => event.stopPropagation());
reloadButton?.addEventListener('click', () => location.reload());
const guard = new FrameGuard({
  onError: (error) => {
    console.error('A frame failed.', error);
  },
  // An error halfway leaves the canvas moved or see-through. Setting its size makes it like new.
  cleanUp: () => void (canvas.width = canvas.width),
  onStuck: (isStuck) => {
    if (trouble) trouble.hidden = !isStuck;
  },
});

let hasAskedToKeep = false;
let last = performance.now();
/** Seconds spent paused. Taken off the time, so the picture stands still during a pause. */
let pausedTime = 0;
function frame(now: number): void {
  // Asked for first, so the game goes on whatever happens in this frame.
  requestAnimationFrame(frame);
  guard.run(() => step(now));
}
function step(now: number): void {
  const dt = Math.min(MAX_STEP, Math.max(0, (now - last) / 1000));
  if (game.isPaused) pausedTime += Math.max(0, (now - last) / 1000);
  last = now;
  game.update(dt);
  // Asked once there is a catch to keep, and after its big moment, because Firefox shows a question.
  if (!hasAskedToKeep && game.phase.kind === 'caught' && game.isResting) {
    hasAskedToKeep = true;
    void askToKeepSaves();
  }
  const time = now / 1000 - pausedTime;
  const { world, place } = game;
  sounds.update(game.phase, game.notice, game.spot, time);
  ambience.update({ place, part: world.part, rain: world.rain }, game.phase.kind, now / 1000);
  music.update(place, game.phase.kind);
  vibration.update(game.phase);
  renderer.draw(game, time, soundMode, sync.status === 'ended', isSaved, pointer);
}
requestAnimationFrame(frame);
