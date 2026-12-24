import { Ambience } from './audio/ambience';
import { Sounds } from './audio/sounds';
import { Synth } from './audio/synth';
import { canVibrate, Vibration } from './audio/vibration';
import { Game } from './game/game';
import { keepOffline, offerInstall } from './install';
import { listenForHold, listenForKeys } from './input/input';
import type { Phase, Screen, ShopPage, SoundMode } from './game/types';
import { isInside, menuTargetAt, type Layout, type Point } from './render/layout';
import { Renderer } from './render/renderer';
import { readScreen } from './render/screen';
import { setUpSaveScreen } from './saveScreen';
import {
  loadCollection,
  loadProgress,
  loadSoundMode,
  PROGRESS_KEY,
  saveCollection,
  saveProgress,
  saveSoundMode,
  STORAGE_KEY,
} from './storage';

/** Longest step in seconds, so returning to a paused tab does not skip ahead. */
const MAX_STEP = 0.1;

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Missing #game canvas');

const game = new Game(loadCollection(), loadProgress(), () => {
  saveCollection(game.collection);
  saveProgress(game.progress);
});
const renderer = new Renderer(canvas);
// Where nothing can buzz, "vibrate only" would just be silent.
const soundModes: SoundMode[] = canVibrate() ? ['sound', 'vibrate', 'silent'] : ['sound', 'silent'];
let soundMode = loadSoundMode();
if (!soundModes.includes(soundMode)) soundMode = 'silent';
const synth = new Synth(soundMode !== 'sound');
const sounds = new Sounds(synth);
const ambience = new Ambience(synth);
const vibration = new Vibration(canVibrate() && soundMode !== 'silent');

/** Goes to the next choice, like the ringer on a phone. */
function changeSoundMode(): void {
  soundMode = soundModes[(soundModes.indexOf(soundMode) + 1) % soundModes.length] ?? 'sound';
  synth.setMuted(soundMode !== 'sound');
  vibration.isOn = canVibrate() && soundMode !== 'silent';
  if (soundMode === 'vibrate') vibration.test();
  saveSoundMode(soundMode);
}

/** Runs a choice in the shop or on the map with the right sound: coins for buying, a click otherwise. */
function choose(action: () => boolean): void {
  const { coins } = game.progress;
  const works = action();
  if (game.progress.coins < coins) sounds.coins();
  else sounds.click(works);
}

const openSaveScreen = setUpSaveScreen(
  () => ({ collection: game.collection, progress: { ...game.progress, clock: game.world.clock } }),
  ({ collection, progress }) => {
    game.replaceWith(collection, progress);
    sounds.coins();
  },
);
/** The press now going on began on the save code button. */
let pressedSaveCode = false;
// Opens once the finger lifts. Any sooner, and the same tap could press something in the window.
canvas.addEventListener('click', () => {
  if (pressedSaveCode) openSaveScreen();
  pressedSaveCode = false;
});

/** What pressing a card does on each page of the shop. */
const buyOrUse: Record<ShopPage, (id: string) => boolean> = {
  rods: (id) => game.chooseRod(id),
  reels: (id) => game.chooseReel(id),
  lines: (id) => game.chooseLine(id),
  bait: (id) => game.chooseBait(id),
};

function pressMenu(point: Point, menu: Extract<Phase, { kind: 'menu' }>, layout: Layout): void {
  const target = menuTargetAt(point, layout, menu);
  switch (target?.kind) {
    case 'close':
      game.goBack();
      break;
    case 'save-code':
      pressedSaveCode = true;
      sounds.click(true);
      break;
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
    case 'goods':
      choose(() => buyOrUse[target.page](target.id));
      break;
    case 'place':
      choose(() => game.choosePlace(target.id));
      break;
  }
}

listenForHold(canvas, {
  onPress: (touch) => {
    synth.unlock();
    pressedSaveCode = false;
    if (!touch) return game.press();
    const { ui: layout, origin } = readScreen(canvas);
    const point = { x: touch.x - origin.x, y: touch.y - origin.y };
    const { phase } = game;
    if (phase.kind === 'menu') return pressMenu(point, phase, layout);
    if (isInside(point, layout.soundButton)) return changeSoundMode();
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
});

/** The same key opens a screen and closes it again. */
const toggleMenu = (screen: Screen) => () => {
  const { phase } = game;
  if (phase.kind === 'menu' && phase.screen === screen) return game.closeMenu();
  game.closeMenu();
  game.openMenu(screen);
};

listenForKeys({
  KeyC: toggleMenu('fish'),
  KeyS: toggleMenu('shop'),
  KeyP: toggleMenu('map'),
  KeyG: toggleMenu('goals'),
  // Not while a fish is on the line.
  KeyK: () => {
    if (game.canOpenMenu || game.phase.kind === 'menu') openSaveScreen();
  },
  Escape: () => game.goBack(),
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
  installButton?.remove();
  const logo = document.querySelector('#logo');
  // It fades out over the water, but must not cover a screen that just opened.
  if (game.phase.kind === 'menu') logo?.remove();
  else logo?.classList.add('gone');
}
window.addEventListener('pointerdown', hideTitle, { once: true });
window.addEventListener('keydown', ({ code }) => {
  // Tab moves to the install button, so it does not count.
  if (code !== 'Tab') hideTitle();
});

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(MAX_STEP, Math.max(0, (now - last) / 1000));
  last = now;
  game.update(dt);
  const time = now / 1000;
  const { world, progress } = game;
  sounds.update(game.phase, game.notice, time);
  ambience.update({ place: progress.place, part: world.part, rain: world.rain }, game.phase.kind, time);
  vibration.update(game.phase);
  renderer.draw(game, time, soundMode);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
