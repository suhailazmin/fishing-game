import { CONFIG } from '../config';
import { challengeOf } from '../game/daily';
import { activeGoals, goalProgress } from '../game/goals';
import { baitLeft } from '../game/progress';
import type { Bait, Collection, CollectionEntry, FishSpecies, Goal, Phase, Place, Progress, RodSpec, Screen, ShopPage } from '../game/types';
import type { World } from '../game/world';
import type { Brush } from './brush';
import { getDaylight } from './daylight';
import { drawFish } from './fishArt';
import { drawBait, drawCoins, drawRod, drawStars, drawTrophy, drawWallet } from './hud';
import { computeGoals, computeMenu, SHOP_PAGES, type Box, type Layout, type Point } from './layout';
import { drawPreview } from './scene';
import { COLORS, RARITY_COLORS } from './theme';
import { drawUnderwater } from './underwater';
import { timeName } from './weather';

type Menu = Extract<Phase, { kind: 'menu' }>;

/** Draws one of the four screens: fish, shop, map or goals. */
export function drawMenu(
  brush: Brush,
  menu: Readonly<Menu>,
  collection: Collection,
  progress: Progress,
  world: World,
  scene: Layout,
  layout: Layout,
  origin: Point,
  time: number,
): void {
  const { ctx } = brush;
  const { width, height, unit } = layout;
  const { screen } = menu;
  // The water fills the whole screen, as if looking under the surface.
  const place = screen === 'fish' ? menu.place : progress.place;
  drawUnderwater(brush, { ...scene, waterY: 0 }, getDaylight(world.clock, place, world.rain), time);
  brush.rect(0, 0, scene.width, scene.height, 'rgba(18, 48, 66, 0.45)');
  ctx.save();
  ctx.translate(origin.x, origin.y);

  const isWide = width > height;
  const titles: Record<Screen, string> = {
    fish: `Fish ${collection.size}/${CONFIG.fish.length}`,
    shop: 'Shop',
    map: 'Places',
    goals: `Goals ${progress.goalsDone.length}/${CONFIG.goals.length}`,
  };
  // On wide screens the tabs are on the title's row, so the title moves out of their way.
  const [firstTab] = computeMenu(layout, screen, 1).tabs;
  const titleX = !firstTab || !isWide ? width / 2 : screen === 'fish' ? 80 * unit : (110 * unit + firstTab.x) / 2;
  brush.text(titles[screen], titleX, 30 * unit, 24 * unit, COLORS.textLight, 800);
  if (screen !== 'fish') drawWallet(brush, progress.coins, 30 * unit, layout);

  switch (screen) {
    case 'fish':
      drawFishScreen(brush, menu, collection, world, layout, time);
      break;
    case 'shop':
      drawShopScreen(brush, menu, progress, layout, time);
      break;
    case 'map': {
      const { cards } = computeMenu(layout, screen, CONFIG.places.length);
      CONFIG.places.forEach((option, i) => drawPlaceCard(brush, option, collection, progress, cards[i]!));
      break;
    }
    case 'goals':
      drawGoalsScreen(brush, collection, progress, layout);
      break;
  }

  const { close, saveCode } = computeMenu(layout, screen, 1);
  brush.rounded(close.x, close.y, close.width, close.height, close.height / 2);
  brush.text('Close', close.x + close.width / 2, close.y + close.height / 2, 16 * unit, COLORS.text, 700);
  if (saveCode) {
    brush.rounded(saveCode.x, saveCode.y, saveCode.width, saveCode.height, saveCode.height / 2, COLORS.button);
    brush.text('Save code', saveCode.x + saveCode.width / 2, saveCode.y + saveCode.height / 2, 15 * unit, COLORS.textLight, 700);
  }
  ctx.restore();
}

function drawFishScreen(
  brush: Brush,
  menu: Readonly<Menu>,
  collection: Collection,
  world: World,
  layout: Layout,
  time: number,
): void {
  const { unit } = layout;
  const species = CONFIG.fish.filter((fish) => fish.place === menu.place);
  const { cards, tabs } = computeMenu(layout, 'fish', species.length);
  CONFIG.places.forEach(({ id, name }, i) => drawTab(brush, name, id === menu.place, tabs[i]!, unit));
  species.forEach((fish, i) => drawSlot(brush, fish, collection.get(fish.id), world.isBiting(fish), cards[i]!, time + i));
}

function drawTab(brush: Brush, name: string, isOpen: boolean, box: Box, unit: number): void {
  brush.rounded(box.x, box.y + 3 * unit, box.width, box.height - 6 * unit, 12 * unit, isOpen ? COLORS.panel : COLORS.glass);
  const color = isOpen ? COLORS.text : COLORS.textLight;
  brush.text(name, box.x + box.width / 2, box.y + box.height / 2, 14 * unit, color, 700);
}

const SHOP_TITLES: Record<ShopPage, string> = { rods: 'Rods', bait: 'Bait' };

function drawShopScreen(brush: Brush, { shopPage }: Readonly<Menu>, progress: Progress, layout: Layout, time: number): void {
  const isRods = shopPage === 'rods';
  const { cards, tabs } = computeMenu(layout, 'shop', isRods ? CONFIG.rods.length : CONFIG.baits.length);
  SHOP_PAGES.forEach((page, i) => drawTab(brush, SHOP_TITLES[page], page === shopPage, tabs[i]!, layout.unit));
  if (isRods) CONFIG.rods.forEach((rod, i) => drawRodCard(brush, rod, progress, cards[i]!));
  else CONFIG.baits.forEach((bait, i) => drawBaitCard(brush, bait, progress, cards[i]!, time + i));
}

/** Designed at 150 x 170 and scaled to fit. Spare height goes to the picture. */
function drawBaitCard(brush: Brush, bait: Bait, progress: Progress, box: Box, time: number): void {
  const scale = Math.min(box.width / 150, box.height / 170);
  const x = box.x + box.width / 2;
  const inUse = progress.bait === bait.id;
  const left = baitLeft(progress, bait.id);
  const pad = 5 * scale;
  const textTop = box.y + box.height - 104 * scale;
  drawCard(brush, box, scale, inUse);
  brush.rounded(box.x + pad, box.y + pad, box.width - pad * 2, textTop - box.y - pad, 8 * scale, COLORS.slotWater);
  drawBait(brush, bait.id, x, (box.y + pad + textTop) / 2 + Math.sin(time * 2) * scale, 40 * scale);
  brush.text(bait.name, x, textTop + 14 * scale, 16 * scale, COLORS.text, 800);
  brush.text(bait.text, x, textTop + 33 * scale, 12.5 * scale, COLORS.text, 600);
  const stock = bait.price === 0 ? 'Never runs out' : left > 0 ? `${left} left` : `Pack of ${CONFIG.baitPack}`;
  brush.text(stock, x, textTop + 50 * scale, 12.5 * scale, left > 0 ? COLORS.praise : COLORS.timeOff, 700);
  const button = { x: x - 58 * scale, y: textTop + 66 * scale, width: 116 * scale, height: 29 * scale };
  // A bait in use can be topped up, so its button shows the price again.
  const state = inUse && bait.price === 0 ? 'in-use' : left > 0 && !inUse ? 'owned' : bait.price;
  drawChoice(brush, button, state, { inUse: 'In use', owned: 'Use' }, progress.coins);
}

/** The button on a rod, bait or place card. */
function drawChoice(
  brush: Brush,
  { x, y, width, height }: Box,
  state: 'in-use' | 'owned' | number,
  words: { inUse: string; owned: string },
  coins: number,
): void {
  const middle = { x: x + width / 2, y: y + height / 2 };
  const size = height * 0.5;
  if (state === 'in-use') {
    brush.text(words.inUse, middle.x, middle.y, size, COLORS.praise, 800);
    return;
  }
  const canAfford = state === 'owned' || coins >= state;
  brush.rounded(x, y, width, height, height * 0.36, canAfford ? COLORS.button : COLORS.buttonOff);
  const color = canAfford ? COLORS.textLight : COLORS.buttonOffText;
  if (state === 'owned') brush.text(words.owned, middle.x, middle.y, size, color, 700);
  else drawCoins(brush, state.toLocaleString('en'), middle.x, middle.y, size, color);
}

function drawCard(brush: Brush, { x, y, width, height }: Box, scale: number, inUse: boolean): void {
  const border = 3 * scale;
  if (inUse) brush.rounded(x - border, y - border, width + border * 2, height + border * 2, 14 * scale, COLORS.praise);
  brush.rounded(x, y, width, height, 11 * scale);
}

/** Designed at 150 x 190 and scaled to fit. Spare height goes to the picture. */
function drawRodCard(brush: Brush, rod: RodSpec, progress: Progress, box: Box): void {
  const scale = Math.min(box.width / 150, box.height / 190);
  const x = box.x + box.width / 2;
  const inUse = progress.rod === rod.id;
  const pad = 5 * scale;
  const textTop = box.y + box.height - 124 * scale;
  drawCard(brush, box, scale, inUse);
  brush.rounded(box.x + pad, box.y + pad, box.width - pad * 2, textTop - box.y - pad, 8 * scale, COLORS.slotWater);
  drawRod(brush, rod.id, x, (box.y + pad + textTop) / 2, 92 * scale);
  brush.text(rod.name, x, textTop + 14 * scale, 16 * scale, COLORS.text, 800);

  const stats: [string, number][] = [
    ['Strength', (1 - rod.pull) / 0.08],
    ['Speed', (rod.speed - 1) / 0.06],
    ['Luck', [1, 1.2, 1.5, 2].findIndex((luck) => rod.luck <= luck)],
  ];
  stats.forEach(([label, level], row) => {
    const y = textTop + (34 + row * 16) * scale;
    brush.text(label, x - 34 * scale, y, 12 * scale, COLORS.text, 600);
    for (let i = 0; i < 4; i++) {
      const color = i <= Math.round(level) ? COLORS.star : COLORS.starEmpty;
      brush.rounded(x + (4 + i * 15) * scale, y - 4 * scale, 12 * scale, 8 * scale, 3 * scale, color);
    }
  });
  const button = { x: x - 58 * scale, y: textTop + 86 * scale, width: 116 * scale, height: 29 * scale };
  const state = inUse ? 'in-use' : progress.rods.includes(rod.id) ? 'owned' : rod.price;
  drawChoice(brush, button, state, { inUse: 'In use', owned: 'Use' }, progress.coins);
}

/** Designed at 250 x 170 and scaled to fit. Spare height goes to the picture. */
function drawPlaceCard(brush: Brush, place: Place, collection: Collection, progress: Progress, box: Box): void {
  const scale = Math.min(box.width / 250, box.height / 170);
  const isHere = progress.place === place.id;
  const isOpen = progress.places.includes(place.id);
  const pad = 5 * scale;
  const textTop = box.y + box.height - 62 * scale;
  drawCard(brush, box, scale, isHere);
  const picture = { x: box.x + pad, y: box.y + pad, width: box.width - pad * 2, height: textTop - box.y - pad };
  drawPreview(brush, place.id, picture, 8 * scale);
  if (!isOpen) brush.rounded(picture.x, picture.y, picture.width, picture.height, 8 * scale, 'rgba(24, 44, 58, 0.35)');

  const fish = CONFIG.fish.filter((species) => species.place === place.id);
  const found = fish.filter(({ id }) => collection.has(id)).length;
  const x = box.x + 64 * scale;
  brush.text(place.name, x, textTop + 20 * scale, 17 * scale, COLORS.text, 800);
  brush.text(`Fish ${found}/${fish.length}`, x, textTop + 38 * scale, 12 * scale, COLORS.text, 600);
  if (place.coinBonus > 1) brush.text(`Coins x${place.coinBonus}`, x, textTop + 52 * scale, 12 * scale, COLORS.praise, 700);
  const buttonWidth = 104 * scale;
  const button = { x: box.x + box.width - buttonWidth - 12 * scale, y: textTop + 16 * scale, width: buttonWidth, height: 32 * scale };
  const state = isHere ? 'in-use' : isOpen ? 'owned' : place.price;
  drawChoice(brush, button, state, { inUse: "You're here", owned: 'Travel' }, progress.coins);
}

function drawGoalsScreen(brush: Brush, collection: Collection, progress: Progress, layout: Layout): void {
  const { unit } = layout;
  const { daily, goals } = computeGoals(layout);
  const heading = (text: string, { x, y }: Point) => brush.text(text, x, y, 16 * unit, COLORS.textLight, 700);

  heading('Today only', daily.heading);
  progress.daily.tasks.forEach((task, i) => {
    const challenge = challengeOf(task);
    const box = daily.cards[i];
    if (challenge && box) drawGoalCard(brush, challenge, task.count, box);
  });

  const open = activeGoals(progress);
  heading(open.length > 0 ? 'Next goals' : 'All goals done!', goals.heading);
  open.forEach((goal, i) => drawGoalCard(brush, goal, goalProgress(goal, collection, progress), goals.cards[i]!));
  const [first] = goals.cards;
  if (open.length === 0 && first) {
    const middle = first.y + first.height / 2;
    brush.text('You are a true master of fishing.', goals.heading.x, middle, 16 * unit, COLORS.textLight, 600);
  }
}

/** Designed at 340 x 78 and scaled to fit. */
function drawGoalCard(brush: Brush, goal: Pick<Goal, 'text' | 'target' | 'reward'>, value: number, box: Box): void {
  const scale = Math.min(box.width / 340, box.height / 78);
  const x = box.x + box.width / 2;
  const middle = box.y + box.height / 2;
  const part = value / goal.target;
  const isDone = part >= 1;
  drawCard(brush, box, scale, isDone);
  brush.text(goal.text, x, middle - 19 * scale, 16 * scale, COLORS.text, 700);
  const bar = { x: x - 150 * scale, y: middle + 6 * scale, width: 216 * scale, height: 18 * scale };
  brush.rounded(bar.x, bar.y, bar.width, bar.height, bar.height / 2, COLORS.starEmpty);
  const fill = isDone ? COLORS.tensionSafe : COLORS.barFull;
  if (part > 0) brush.rounded(bar.x, bar.y, Math.max(bar.height, bar.width * part), bar.height, bar.height / 2, fill);
  const shown = Number.isInteger(value) ? value : value.toFixed(1);
  const rowY = bar.y + bar.height / 2;
  brush.text(`${shown} / ${goal.target}`, bar.x + bar.width / 2, rowY, 12 * scale, COLORS.text, 700);
  if (isDone) brush.text('Done!', x + 112 * scale, rowY, 16 * scale, COLORS.praise, 800);
  else drawCoins(brush, `+${goal.reward}`, x + 112 * scale, rowY, 16 * scale, COLORS.text);
}

/** A caught fish in colour with its numbers, or a dark silhouette if not caught yet. */
function drawSlot(
  brush: Brush,
  species: FishSpecies,
  entry: CollectionEntry | undefined,
  isBiting: boolean,
  box: Box,
  time: number,
): void {
  // The slot is designed at 150 x 146 and scaled to fit. Spare height goes to the water window.
  const scale = Math.min(box.width / 150, box.height / 146);
  const x = box.x + box.width / 2;
  const color = RARITY_COLORS[species.rarity];
  const textTop = box.y + box.height - 86 * scale;
  const line = (value: string, y: number, size: number, textColor = COLORS.text, weight = 500) =>
    brush.text(value, x, textTop + y * scale, size * scale, textColor, weight);

  const border = 2 * scale;
  if (entry) {
    const { x: bx, y: by, width: w, height: h } = box;
    const edge = entry.trophies > 0 ? COLORS.trophy : color;
    brush.rounded(bx - border, by - border, w + border * 2, h + border * 2, 13 * scale, edge);
  }
  brush.rounded(box.x, box.y, box.width, box.height, 11 * scale, entry ? COLORS.panel : COLORS.slotEmpty);
  const pad = 5 * scale;
  const windowHeight = box.height - 86 * scale - pad;
  const water = entry ? COLORS.slotWater : COLORS.slotWaterEmpty;
  brush.rounded(box.x + pad, box.y + pad, box.width - pad * 2, windowHeight, 8 * scale, water);
  drawFish(brush, species.id, {
    x: x + 3 * scale,
    y: box.y + pad + windowHeight / 2 + (entry ? Math.sin(time * 2) * scale : 0),
    // Tall fish shrink a little to stay inside a low window.
    length: Math.min(100 * scale, windowHeight * 1.3),
    silhouette: entry ? undefined : COLORS.silhouette,
    swish: entry ? Math.sin(time * 4) : 0,
  });
  if (entry) {
    drawTrophy(brush, box.x + box.width - pad - 12 * scale, box.y + pad + 12 * scale, 16 * scale, entry.trophies > 0);
  }

  line(entry ? species.name : '???', 13, 16, COLORS.text, 800);
  drawStars(brush, species.rarity, x, textTop + 29 * scale, 4.2 * scale);
  if (entry) {
    line(`Best ${entry.heaviest.toFixed(2)} kg`, 45, 12.5, COLORS.text, 600);
    line(`Caught ${entry.count}`, 60, 12.5);
  } else {
    line(species.rarity.toUpperCase(), 45, 10, color, 800);
    line('Not caught yet', 60, 12);
  }
  // When it bites. Green means now.
  const times = species.bites?.map((when) => timeName(when, species.place)).join(', ') ?? 'Any time';
  line(times, 75, 11.5, isBiting ? COLORS.praise : COLORS.timeOff, 700);
}
