// Checks that everything in the config has a drawing. Without one, a fish is not drawn, and other things look like the free one.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const vite = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
  logLevel: 'error',
});
after(() => vite.close());
const { CONFIG } = await vite.ssrLoadModule('/src/config.ts');
const { Game } = await vite.ssrLoadModule('/src/game/game.ts');
/** A canvas that only writes down in `steps` what is asked of it. */
function fakeContext(steps) {
  const state = { globalAlpha: 1 };
  const answers = {
    measureText: () => ({ width: 10 }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    createLinearGradient: () => ({ addColorStop: (...stop) => steps.push(['stop', ...stop]) }),
    createRadialGradient: () => ({ addColorStop: (...stop) => steps.push(['stop', ...stop]) }),
  };
  return new Proxy(state, {
    get: (_, name) => name in state ? state[name] : (...values) => {
      steps.push([name, ...values]);
      return answers[name]?.();
    },
    set: (_, name, value) => {
      state[name] = value;
      steps.push([name, value]);
      return true;
    },
  });
}

/** Runs a drawing, and gives back all that it asked for. */
function record(draw) {
  const steps = [];
  draw(new Brush(fakeContext(steps)));
  return JSON.stringify(steps);
}

// Stand-ins for what only browsers have.
globalThis.Path2D ??= class {
  constructor() {
    return new Proxy(this, { get: () => () => {} });
  }
};
globalThis.document ??= {
  createElement: () => {
    const canvas = { width: 1, height: 1 };
    const context = fakeContext([]);
    context.canvas = canvas;
    return Object.assign(canvas, { getContext: () => context });
  },
};

const load = (name) => vite.ssrLoadModule(`/src/render/${name}.ts`);
const { Brush } = await load('brush');
const { drawFish } = await load('fishArt');
const { drawBait } = await load('baitArt');
const { drawHat, drawBobber } = await load('styles');
const { drawDecorPicture, drawDockDecor, drawFarDecor } = await load('decor');
const { drawTankPicture, drawThingPicture } = await load('aquarium');
const { getDaylight } = await load('daylight');
const { computeLayout } = await load('layout');
const { LINE_LOOKS, REEL_COLORS, ROD_LOOKS } = await load('theme');

const NOTHING = '[]';
/** An id that nothing has, to see what is drawn when a drawing is missing. */
const UNKNOWN = 'not-in-the-game';
const idsOf = (goods) => goods.map(({ id }) => id);
const lacking = (goods, isDrawn) => idsOf(goods).filter((id) => !isDrawn(id));

test('every fish has a look', () => {
  // As a shadow, which is drawn straight onto the canvas. The full picture uses the same look.
  const picture = (id) => record((brush) => drawFish(brush, id, { x: 0, y: 0, length: 100, silhouette: '#123456' }));
  assert.equal(picture(UNKNOWN), NOTHING);
  assert.deepEqual(lacking(CONFIG.fish, (id) => picture(id) !== NOTHING), [], 'Add these to the looks file of their place');
});

for (const [kind, goods, draw, file] of [
  ['bait', CONFIG.baits, (brush, id) => drawBait(brush, id, 0, 0, 100), 'baitArt.ts'],
  ['hat', CONFIG.hats, (brush, id) => drawHat(brush, id), 'styles.ts'],
  ['bobber', CONFIG.bobbers, (brush, id) => drawBobber(brush, id, 0, 0, 1), 'styles.ts'],
]) {
  test(`every ${kind} has its own drawing`, () => {
    const picture = (id) => record((brush) => draw(brush, id));
    const [free, ...others] = goods;
    assert.notEqual(picture(free.id), NOTHING);
    assert.deepEqual(lacking(others, (id) => picture(id) !== picture(UNKNOWN)), [], `Draw these in render/${file}`);
  });
}

test('every decoration has its own drawing in the shop, and one in the scene', () => {
  const inShop = CONFIG.decor.map(({ id }) => record((brush) => drawDecorPicture(brush, id, 0, 0, 100, 1)));
  assert.equal(new Set(inShop).size, CONFIG.decor.length, 'Two look the same: draw the new one in drawDecorPicture');
  const layout = computeLayout(1280, 720);
  const light = getDaylight(0, 'lake');
  const scene = (shown) => record((brush) => {
    drawFarDecor(brush, shown, layout, light, 1);
    drawDockDecor(brush, shown, layout, light, 1, false);
  });
  assert.equal(scene([UNKNOWN]), NOTHING);
  const inScene = CONFIG.decor.map(({ id }) => scene([id]));
  assert.deepEqual(lacking(CONFIG.decor, (id) => scene([id]) !== NOTHING), [], 'Draw these in a scene function of render/decor.ts');
  assert.equal(new Set(inScene).size, CONFIG.decor.length, 'Two look the same in the scene');
});

test('every tank has its own frame, and every thing for it a drawing', () => {
  // The first colour is that of the frame. Without its own, a tank gets the one of the small tank.
  const frame = (id) => JSON.parse(record((brush) => drawTankPicture(brush, id, 0, 0, 100, 1))).find(([name]) => name === 'fillStyle')[1];
  const [, ...others] = CONFIG.tanks;
  assert.deepEqual(lacking(others, (id) => frame(id) !== frame(UNKNOWN)), [], 'Add these to FRAMES in render/aquarium.ts');

  const thing = (id) => record((brush) => drawThingPicture(brush, id, 0, 0, 100, 1));
  assert.equal(thing(UNKNOWN), NOTHING);
  assert.deepEqual(lacking(CONFIG.tankDecor, (id) => thing(id) !== NOTHING), [], 'Add these to THINGS in render/aquarium.ts');
});

test('every rod, reel and line has its colours', () => {
  assert.deepEqual(lacking(CONFIG.rods, (id) => id in ROD_LOOKS), [], 'Add these to ROD_LOOKS in render/theme.ts');
  // The basic reel has the colour of the rod.
  assert.deepEqual(lacking(CONFIG.reels.slice(1), (id) => id in REEL_COLORS), [], 'Add these to REEL_COLORS in render/theme.ts');
  assert.deepEqual(lacking(CONFIG.lines, (id) => id in LINE_LOOKS), [], 'Add these to LINE_LOOKS in render/theme.ts');
});
