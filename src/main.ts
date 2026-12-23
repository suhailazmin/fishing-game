import { Sounds } from './audio/sounds';
import { Synth } from './audio/synth';
import { Game } from './game/game';
import { keepOffline, offerInstall } from './install';
import { listenForHold, listenForKeys } from './input/input';
import { getDaylight } from './render/daylight';
import type { Screen, ShopPage } from './game/types';
import { computeLayout, isInside, menuTargetAt, type Layout, type Point } from './render/layout';
import { Renderer } from './render/renderer';
import {
  loadCollection,
  loadMuted,
  loadProgress,
  PROGRESS_KEY,
  saveCollection,
  saveMuted,
  saveProgress,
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
const synth = new Synth(loadMuted());
const sounds = new Sounds(synth);

function toggleSound(): void {
  synth.setMuted(!synth.isMuted);
  saveMuted(synth.isMuted);
}

/** Runs a choice in the shop or on the map with the right sound: coins for buying, a click otherwise. */
function choose(action: () => boolean): void {
  const { coins } = game.progress;
  const works = action();
  if (game.progress.coins < coins) sounds.coins();
  else sounds.click(works);
}

function pressMenu(point: Point, screen: Screen, shopPage: ShopPage, layout: Layout): void {
  const target = menuTargetAt(point, layout, screen, shopPage);
  switch (target?.kind) {
    case 'close':
      game.closeMenu();
      break;
    case 'tab':
      game.showFishFrom(target.place);
      sounds.click(true);
      break;
    case 'page':
      game.showShopPage(target.page);
      sounds.click(true);
      break;
    case 'bait':
      choose(() => game.chooseBait(target.id));
      break;
    case 'rod':
      choose(() => game.chooseRod(target.id));
      break;
    case 'place':
      choose(() => game.choosePlace(target.id));
      break;
  }
}

listenForHold(canvas, {
  onPress: (point) => {
    synth.unlock();
    if (!point) return game.press();
    const layout = computeLayout(canvas.clientWidth, canvas.clientHeight);
    const { phase } = game;
    if (phase.kind === 'menu') return pressMenu(point, phase.screen, phase.shopPage, layout);
    if (isInside(point, layout.soundButton)) return toggleSound();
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
  Escape: () => game.closeMenu(),
  KeyM: toggleSound,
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
  sounds.update(game.phase, game.notices[0], time, getDaylight(world.clock, progress.place).night);
  // Falling snow makes no sound.
  synth.setRain(progress.place === 'ice' ? 0 : world.rain);
  renderer.draw(game, time, synth.isMuted);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
