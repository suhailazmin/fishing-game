import { CONFIG } from '../config';
import { currentTank, fishInTank, fishOnTankSheet, tankSheetCount } from '../game/aquarium';
import { challengeOf, challengeReward } from '../game/daily';
import { activeGoals, goalProgress, measureOf } from '../game/goals';
import { orderedFish, orderReward } from '../game/orders';
import { baitLeft, baitsAt } from '../game/progress';
import { catchesToTrips } from '../game/trip';
import { fishOnSheet, sheetCount } from '../game/journal';
import { shellsOf } from '../game/mastery';
import { heaviestSpecies, MEDALS, medalsWon, rarestSpecies } from '../game/records';
import type { Asking, Bait, Collection, CollectionEntry, DailyTask, FishSpecies, Goal, GoalsPage, LineSpec, MedalRecord, Order, Phase, Place, Progress, Rarity, ReelSpec, RodSpec, Screen, ShopPage, StyleSpec, TankPage } from '../game/types';
import type { World } from '../game/world';
import { say } from '../language';
import { drawAquarium, drawRoom, drawTankPicture, drawThingPicture } from './aquarium';
import type { Brush } from './brush';
import { getDaylight } from './daylight';
import { drawFish, fishReach } from './fishArt';
import { drawDecorPicture } from './decor';
import { drawBait } from './baitArt';
import { drawCoin, drawCoins, drawDot, drawMedal, drawReel, drawRod, drawShell, drawShells, drawSpool, drawStars, drawTrophy, drawWallet } from './hud';
import { buttonPart, computeAsk, computeGoals, computeMenu, GOALS_PAGES, JOURNAL_PAGES, SHOP_PAGES, TANK_PAGES, type Box, type Layout, type Point, goodsOn } from './layout';
import { drawStory } from './story';
import { drawPreview } from './scene';
import { drawBobber, drawHatPicture } from './styles';
import { COLORS, RARITY_COLORS, RARITY_NAMES } from './theme';
import { drawButton } from './trip';
import { drawUnderwater } from './underwater';
import { TIME_NAMES } from './weather';

type Menu = Extract<Phase, { kind: 'menu' }>;

/** Draws one of the five screens: the fishing journal, shop, map, goals or aquarium. */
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
  isDailyWaiting: boolean,
  /** Called between the background and everything on it. */
  blendTop: () => void,
): void {
  const { ctx } = brush;
  const { width, unit } = layout;
  const { screen } = menu;
  // The water fills the whole screen, as if looking under the surface.
  const { journalPage } = menu;
  const place = screen === 'fish' && journalPage !== 'records' ? journalPage : progress.place;
  if (screen === 'tank') drawRoom(brush, scene);
  else {
    drawUnderwater(brush, { ...scene, waterY: 0 }, getDaylight(world.clock, place, world.rain), time);
    brush.rect(0, 0, scene.width, scene.height, 'rgba(18, 48, 66, 0.45)');
  }
  blendTop();
  ctx.save();
  ctx.translate(origin.x, origin.y);
  // Behind a question, nothing can be pressed.
  const { pointer } = brush;
  if (menu.asking) brush.pointer = null;

  const titles: Record<Screen, string> = {
    fish:
      journalPage === 'records'
        ? say('Medals {won}/{all}', { won: totalMedals(collection, progress), all: CONFIG.records.length * MEDALS.length })
        : say('Journal {found}/{all}', { found: collection.size, all: CONFIG.fish.length }),
    shop: 'Shop',
    map: 'Places',
    goals: say('Goals {done}/{all}', { done: progress.goalsDone.length, all: CONFIG.goals.length }),
    tank: say('Aquarium {inside}/{room}', { inside: fishInTank(progress, collection).length, room: currentTank(progress).room }),
  };
  // When the tabs are on the title's row, the title moves out of their way.
  const { tabs: [firstTab], tabsBeside } = computeMenu(layout, screen, 1);
  // The coins are to the left of the title, except in the journal. The aquarium has a long title, so it needs room for millions.
  const titleLeft = (screen === 'fish' ? 5 : screen === 'tank' ? 124 : 110) * unit;
  const titleRight = firstTab && tabsBeside ? firstTab.x - (screen === 'tank' ? 8 * unit : 0) : width;
  const titleX = screen === 'tank' ? Math.max(titleLeft + titleRight, width * Number(!tabsBeside)) / 2 : !firstTab || !tabsBeside ? width / 2 : screen === 'fish' ? 95 * unit : (titleLeft + titleRight) / 2;
  brush.text(titles[screen], titleX, 30 * unit, 24 * unit, COLORS.textLight, 800, (titleX - titleLeft) * 2);
  if (screen !== 'fish') drawWallet(brush, progress.coins, 30 * unit, layout);

  switch (screen) {
    case 'fish':
      drawJournal(brush, menu, collection, progress, world, layout, time);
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
      drawGoalsScreen(brush, menu, collection, progress, world, layout, time);
      break;
    case 'tank':
      drawTankScreen(brush, menu, collection, progress, layout, time);
      break;
  }

  const { close, nextSheet, daily } = computeMenu(layout, screen, 1);
  brush.button(close, close.height / 2);
  const isStory = screen === 'fish' && menu.journalFish !== null;
  brush.text(isStory ? 'Back' : 'Close', close.x + close.width / 2, close.y + close.height / 2, 16 * unit, COLORS.text, 700);
  const sheets = screen === 'fish' ? sheetCount(journalPage) : menu.tankPage === 'fish' ? tankSheetCount(collection) : 1;
  const sheet = screen === 'fish' ? menu.journalSheet : menu.tankSheet;
  if (nextSheet && sheets > 1) {
    const { x, y, width: w, height: h } = nextSheet;
    brush.button(nextSheet, h / 2, COLORS.button);
    brush.text(isStory ? 'Next fish' : say('Page {page}/{pages}', { page: sheet + 1, pages: sheets }), x + w / 2 - 7 * unit, y + h / 2, 15 * unit, COLORS.textLight, 700, w - 34 * unit);
    const tip = { x: x + w - 14 * unit, y: y + h / 2 };
    brush.polygon([[tip.x - 7 * unit, tip.y - 6 * unit], [tip.x, tip.y], [tip.x - 7 * unit, tip.y + 6 * unit]], COLORS.textLight);
  }
  if (daily && catchesToTrips(collection) === 0) {
    brush.button(daily, daily.height / 2, COLORS.button);
    brush.text('Daily Trip', daily.x + daily.width / 2, daily.y + daily.height / 2, 15 * unit, COLORS.textLight, 700, daily.width - 20 * unit);
    if (isDailyWaiting) drawDot(brush, daily.x + daily.width - 7 * unit, daily.y + 5 * unit, unit);
  }
  brush.pointer = pointer;
  if (menu.asking) {
    // Also behind the notch and the home bar.
    brush.rect(-origin.x, -origin.y, scene.width, scene.height, 'rgba(10, 24, 38, 0.6)');
    drawAsk(brush, menu.asking, progress.coins, layout);
  }
  ctx.restore();
}

/** Asks before something expensive is bought. */
function drawAsk(brush: Brush, { shelf, name, price }: Asking, coins: number, layout: Layout): void {
  const { unit } = layout;
  const { card, cancel, buy } = computeAsk(layout);
  const x = card.x + card.width / 2;
  const room = card.width - 28 * unit;
  brush.rounded(card.x - 4 * unit, card.y - 4 * unit, card.width + 8 * unit, card.height + 8 * unit, 20 * unit, COLORS.star);
  brush.rounded(card.x, card.y, card.width, card.height, 16 * unit);
  brush.text(say(shelf === 'places' ? 'Open {name}?' : 'Buy {name}?', { name: say(name) }), x, card.y + 28 * unit, 21 * unit, COLORS.text, 800, room);
  drawCoins(brush, price.toLocaleString('en'), x, card.y + 61 * unit, 21 * unit, COLORS.text);
  brush.text(say('You will have {count} coins left', { count: (coins - price).toLocaleString('en') }), x, card.y + 92 * unit, 14 * unit, COLORS.timeOff, 600, room);
  drawButton(brush, cancel, 'Cancel', COLORS.buttonOff, COLORS.text, unit);
  drawButton(brush, buy, shelf === 'places' ? 'Open' : 'Buy', COLORS.button, COLORS.textLight, unit);
}

const totalMedals = (collection: Collection, progress: Progress): number =>
  CONFIG.records.reduce((sum, record) => sum + medalsWon(record, collection, progress), 0);

function drawJournal(
  brush: Brush,
  { journalPage: page, journalSheet, journalFish }: Readonly<Menu>,
  collection: Collection,
  progress: Progress,
  world: World,
  layout: Layout,
  time: number,
): void {
  const species = fishOnSheet(page, journalSheet);
  const { cards, tabs } = computeMenu(layout, 'fish', page === 'records' ? CONFIG.records.length : species.length);
  JOURNAL_PAGES.forEach((id, i) => {
    const name = CONFIG.places.find((place) => place.id === id)?.name ?? 'Records';
    drawTab(brush, name, id === page, tabs[i]!, layout.unit);
  });
  if (page === 'records') {
    CONFIG.records.forEach((record, i) => drawRecordCard(brush, record, collection, progress, cards[i]!, time + i));
    return;
  }
  const shown = CONFIG.fish.find(({ id }) => id === journalFish);
  if (shown) return drawStory(brush, shown, collection.get(shown.id), world.isBiting(shown), layout, time);
  species.forEach((fish, i) => drawSlot(brush, fish, collection.get(fish.id), world.isBiting(fish), cards[i]!, time + i));
}

function drawTab(brush: Brush, name: string, isOpen: boolean, box: Box, unit: number): void {
  brush.button({ ...box, y: box.y + 3 * unit, height: box.height - 6 * unit }, 12 * unit, isOpen ? COLORS.panel : COLORS.glass, box);
  const color = isOpen ? COLORS.text : COLORS.textLight;
  // Long names get smaller, so there is always room at the sides.
  const size = Math.min(14 * unit, box.width * 0.24);
  const fit = Math.min(1, (box.width * 0.86) / brush.measure(name, size, 700));
  brush.text(name, box.x + box.width / 2, box.y + box.height / 2, size * fit, color, 700);
}

/** A record's number in words, such as 12.50 kg, 1,250 or Epic. */
function recordText(measure: MedalRecord['measure'], value: number): string {
  if (measure === 'rarest') {
    const rarity = (Object.keys(CONFIG.rarityStars) as Rarity[]).find((name) => CONFIG.rarityStars[name] === value);
    return rarity ? RARITY_NAMES[rarity] : '';
  }
  if (measure === 'heaviest') return `${Number.isInteger(value) ? value : value.toFixed(2)} kg`;
  return value.toLocaleString('en');
}

/** Designed at 150 x 146, like a fish slot, and scaled to fit. Spare height goes to the picture. */
function drawRecordCard(
  brush: Brush,
  record: MedalRecord,
  collection: Collection,
  progress: Progress,
  box: Box,
  time: number,
): void {
  const { name, measure, medals } = record;
  const scale = Math.min(box.width / 150, box.height / 146);
  const x = box.x + box.width / 2;
  const textTop = box.y + box.height - 94 * scale;
  const pad = 5 * scale;
  const value = measureOf(measure, collection, progress);
  const won = medalsWon(record, collection, progress);
  const line = (text: string, y: number, size: number, color = COLORS.text, weight = 600) =>
    brush.text(text, x, textTop + y * scale, size * scale, color, weight, 142 * scale);

  const isComplete = won === medals.length;
  if (isComplete) brush.rounded(box.x - 2 * scale, box.y - 2 * scale, box.width + 4 * scale, box.height + 4 * scale, 13 * scale, COLORS.gold);
  brush.rounded(box.x, box.y, box.width, box.height, 11 * scale);
  const windowHeight = textTop - box.y - pad;
  brush.rounded(box.x + pad, box.y + pad, box.width - pad * 2, windowHeight, 8 * scale, COLORS.slotWater);
  const best = measure === 'heaviest' ? heaviestSpecies(collection) : measure === 'rarest' ? rarestSpecies(collection) : undefined;
  drawRecordPicture(brush, measure, best, { x, y: box.y + pad + windowHeight / 2 }, windowHeight, 100 * scale, time);

  line(name, 12, 12.5, COLORS.timeOff, 700);
  const isRarest = measure === 'rarest';
  line(value === 0 ? 'None yet' : isRarest && best ? best.name : recordText(measure, value), 29, 16, COLORS.text, 800);
  const next = medals[won];
  if (measure === 'heaviest' && best) line(best.name, 45, 12);
  else if (isRarest && best) drawStars(brush, best.rarity, x, textTop + 45 * scale, 4.2 * scale);
  else if (next === undefined) line('All medals won!', 45, 12, COLORS.praise, 700);
  else if (measure !== 'heaviest' && !isRarest) line(say('{count} to next medal', { count: (next - value).toLocaleString('en') }), 45, 12);

  medals.forEach((target, i) => {
    const medalX = x + (i - 1) * 46 * scale;
    drawMedal(brush, MEDALS[i]!, medalX, textTop + 66 * scale, 22 * scale, i < won);
    brush.text(recordText(measure, target), medalX, textTop + 84 * scale, 10 * scale, COLORS.text, 600, 50 * scale);
  });
}

function drawRecordPicture(
  brush: Brush,
  measure: MedalRecord['measure'],
  best: FishSpecies | undefined,
  { x, y }: Point,
  height: number,
  width: number,
  time: number,
): void {
  const size = Math.min(width, height * 1.3);
  const fish = (id: string, dx: number, dy: number, part: number, silhouette?: string) =>
    drawFish(brush, id, { x: x + dx * size, y: y + dy * size, length: part * size, silhouette, swish: Math.sin(time * 4 + dx * 9) });
  switch (measure) {
    case 'earned':
      for (const dx of [-0.24, 0.24, 0]) drawCoin(brush, x + dx * size, y + (dx ? 0.05 : -0.03) * size, size * 0.2);
      break;
    case 'trophies':
      drawTrophy(brush, x, y, height * 0.7);
      break;
    case 'trip':
      drawRod(brush, 'master', x, y, size);
      break;
    case 'shells':
      for (const dx of [-0.3, 0.3, 0]) drawShell(brush, x + dx * size, y + (dx ? 0.06 : -0.03) * size, height * (dx ? 0.42 : 0.55));
      break;
    case 'common':
      fish('perch', -0.38, 0.1, 0.48);
      fish('perch', 0.38, 0.12, 0.48);
      fish('perch', 0, -0.12, 0.48);
      break;
    case 'species':
      fish('clownfish', -0.38, 0.1, 0.42);
      fish('trout', 0.38, 0.12, 0.48);
      fish('blue-tang', 0, -0.12, 0.42);
      break;
    default:
      if (best) fish(best.id, 0.03, 0, 1);
      else fish('perch', 0.03, 0, 1, COLORS.silhouette);
  }
}

const SHOP_TITLES: Record<ShopPage, string> = { rods: 'Rods', reels: 'Reels', lines: 'Lines', bait: 'Bait', style: 'Style', decor: 'Decor' };

function drawShopScreen(brush: Brush, { shopPage }: Readonly<Menu>, progress: Progress, layout: Layout, time: number): void {
  const { rods, reels, lines, hats, bobbers, decor } = CONFIG;
  const { cards, tabs } = computeMenu(layout, 'shop', goodsOn(shopPage, progress.place).length);
  SHOP_PAGES.forEach((page, i) => drawTab(brush, SHOP_TITLES[page], page === shopPage, tabs[i]!, layout.unit));
  switch (shopPage) {
    case 'rods':
      rods.forEach((rod, i) => drawRodCard(brush, rod, progress, cards[i]!));
      break;
    case 'reels':
      reels.forEach((reel, i) => drawGearCard(brush, reel, progress.reels, progress.reel, progress.coins, cards[i]!, drawReel));
      break;
    case 'lines':
      lines.forEach((line, i) => drawGearCard(brush, line, progress.lines, progress.line, progress.coins, cards[i]!, drawSpool));
      break;
    case 'bait':
      baitsAt(progress.place).forEach((bait, i) => drawBaitCard(brush, bait, progress, cards[i]!, time + i));
      break;
    case 'style':
      hats.forEach((hat, i) =>
        drawStyleCard(brush, hat, progress.hats, progress.hat, progress.coins, cards[i]!, (x, y, size) => drawHatPicture(brush, hat.id, x, y, size)),
      );
      bobbers.forEach((bobber, i) =>
        drawStyleCard(brush, bobber, progress.bobbers, progress.bobber, progress.coins, cards[hats.length + i]!, (x, y, size) =>
          drawBobber(brush, bobber.id, x, y + Math.sin(time * 2 + i) * size * 0.03, size / 30),
        ),
      );
      break;
    case 'decor':
      decor.forEach((item, i) => {
        const shown = progress.decorShown.includes(item.id) ? item.id : '';
        const picture = (x: number, y: number, size: number) => drawDecorPicture(brush, item.id, x, y, size, time);
        drawStyleCard(brush, item, progress.decor, shown, progress.coins, cards[i]!, picture, true);
      });
      break;
  }
}

/** A reel or a line, with its good side in green and its bad side in red. Designed at 150 x 170 and scaled to fit. */
function drawGearCard(
  brush: Brush,
  gear: ReelSpec | LineSpec,
  owned: string[],
  current: string,
  coins: number,
  box: Box,
  drawPicture: (brush: Brush, id: string, x: number, y: number, size: number) => void,
): void {
  const scale = Math.min(box.width / 150, box.height / 170);
  const x = box.x + box.width / 2;
  const inUse = current === gear.id;
  const pad = 5 * scale;
  const textTop = box.y + box.height - 104 * scale;
  const windowHeight = textTop - box.y - pad;
  drawCard(brush, box, scale, inUse);
  brush.rounded(box.x + pad, box.y + pad, box.width - pad * 2, windowHeight, 8 * scale, COLORS.slotWater);
  drawPicture(brush, gear.id, x, box.y + pad + windowHeight / 2, Math.min(74 * scale, windowHeight * 0.86));
  brush.text(gear.name, x, textTop + 14 * scale, 16 * scale, COLORS.text, 800, 142 * scale);
  // The free ones have no bad side, so their words go in the middle.
  if (!gear.bad) brush.text(gear.good, x, textTop + 41 * scale, 12.5 * scale, COLORS.text, 600, 142 * scale);
  else {
    brush.text(`+ ${say(gear.good)}`, x, textTop + 33 * scale, 12.5 * scale, COLORS.praise, 700, 142 * scale);
    brush.text(`− ${say(gear.bad)}`, x, textTop + 50 * scale, 12.5 * scale, COLORS.alert, 700, 142 * scale);
  }
  const button = { x: x - 58 * scale, y: textTop + 66 * scale, width: 116 * scale, height: 29 * scale };
  const state = inUse ? 'in-use' : owned.includes(gear.id) ? 'owned' : gear.price;
  drawChoice(brush, button, state, { inUse: 'In use', owned: 'Use' }, coins, buttonPart(box));
}

/** A hat, a bobber or a decoration, which can also be hidden (`canHide`). Designed at 120 x 112 and scaled to fit. Spare height goes to the picture. */
function drawStyleCard(
  brush: Brush,
  { id, name, price }: StyleSpec,
  owned: string[],
  current: string,
  coins: number,
  box: Box,
  drawPicture: (x: number, y: number, size: number) => void,
  canHide = false,
): void {
  const scale = Math.min(box.width / 120, box.height / 112);
  const x = box.x + box.width / 2;
  const inUse = current === id;
  const pad = 5 * scale;
  const textTop = box.y + box.height - 56 * scale;
  const windowHeight = textTop - box.y - pad;
  drawCard(brush, box, scale, inUse);
  brush.rounded(box.x + pad, box.y + pad, box.width - pad * 2, windowHeight, 8 * scale, COLORS.slotWater);
  drawPicture(x, box.y + pad + windowHeight / 2, Math.min(84 * scale, windowHeight * 1.5));
  brush.text(name, x, textTop + 13 * scale, 14.5 * scale, COLORS.text, 800, 112 * scale);
  const button = { x: x - 50 * scale, y: textTop + 25 * scale, width: 100 * scale, height: 26 * scale };
  const state = inUse && !canHide ? 'in-use' : owned.includes(id) ? 'owned' : price;
  drawChoice(brush, button, state, { inUse: 'In use', owned: !canHide ? 'Use' : inUse ? 'Hide' : 'Show' }, coins, buttonPart(box));
}

/** What a bait does: its own words, or the two rarest fish that like it and how many more there are. */
function baitWords({ text = '', likedBy }: Bait): string {
  if (!likedBy) return text;
  const { rarityStars } = CONFIG;
  const fans = CONFIG.fish.filter(({ id }) => likedBy.includes(id)).sort((a, b) => rarityStars[b.rarity] - rarityStars[a.rarity]);
  const names = fans.slice(0, 2).map(({ name }) => name).join(', ');
  return say('For {fish}', { fish: fans.length > 2 ? `${names} +${fans.length - 2}` : names });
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
  brush.text(bait.name, x, textTop + 14 * scale, 16 * scale, COLORS.text, 800, 142 * scale);
  brush.text(baitWords(bait), x, textTop + 33 * scale, 12.5 * scale, COLORS.text, 600, box.width - pad * 2);
  const stock = bait.price === 0 ? 'Never runs out' : left > 0 ? say('{count} left', { count: left }) : say('Pack of {count}', { count: CONFIG.baitPack });
  brush.text(stock, x, textTop + 50 * scale, 12.5 * scale, left > 0 ? COLORS.praise : COLORS.timeOff, 700);
  const button = { x: x - 58 * scale, y: textTop + 66 * scale, width: 116 * scale, height: 29 * scale };
  // A bait in use can be topped up, so its button shows the price again.
  const state = inUse && bait.price === 0 ? 'in-use' : left > 0 && !inUse ? 'owned' : bait.price;
  drawChoice(brush, button, state, { inUse: 'In use', owned: 'Use' }, progress.coins, buttonPart(box));
}

/** The button on a rod, bait or place card. */
function drawChoice(
  brush: Brush,
  button: Box,
  state: 'in-use' | 'owned' | number,
  words: { inUse: string; owned: string },
  coins: number,
  /** The part of the card that can be pressed. */
  hit: Box,
): void {
  const { x, y, width, height } = button;
  const middle = { x: x + width / 2, y: y + height / 2 };
  const size = height * 0.5;
  if (state === 'in-use') {
    brush.text(words.inUse, middle.x, middle.y, size, COLORS.praise, 800, width);
    return;
  }
  const canAfford = state === 'owned' || coins >= state;
  brush.button(button, height * 0.36, canAfford ? COLORS.button : COLORS.buttonOff, hit);
  const color = canAfford ? COLORS.textLight : COLORS.buttonOffText;
  if (state === 'owned') brush.text(words.owned, middle.x, middle.y, size, color, 700, width * 0.92);
  else drawCoins(brush, state.toLocaleString('en'), middle.x, middle.y, size, color);
}

function drawCard(brush: Brush, { x, y, width, height }: Box, scale: number, inUse: boolean, isButton = false): void {
  const border = 3 * scale;
  if (inUse) brush.rounded(x - border, y - border, width + border * 2, height + border * 2, 14 * scale, COLORS.praise);
  if (isButton) brush.button({ x, y, width, height }, 11 * scale);
  else brush.rounded(x, y, width, height, 11 * scale);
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
  brush.text(rod.name, x, textTop + 14 * scale, 16 * scale, COLORS.text, 800, 142 * scale);

  const stats: [string, number][] = [
    ['Strength', (1 - rod.pull) / 0.08],
    ['Speed', (rod.speed - 1) / 0.06],
    ['Luck', [1, 1.2, 1.5, 2].findIndex((luck) => rod.luck <= luck)],
  ];
  stats.forEach(([label, level], row) => {
    const y = textTop + (34 + row * 16) * scale;
    brush.text(label, x - 34 * scale, y, 12 * scale, COLORS.text, 600, 70 * scale);
    for (let i = 0; i < 4; i++) {
      const color = i <= Math.round(level) ? COLORS.star : COLORS.starEmpty;
      brush.rounded(x + (4 + i * 15) * scale, y - 4 * scale, 12 * scale, 8 * scale, 3 * scale, color);
    }
  });
  const button = { x: x - 58 * scale, y: textTop + 86 * scale, width: 116 * scale, height: 29 * scale };
  const state = inUse ? 'in-use' : progress.rods.includes(rod.id) ? 'owned' : rod.price;
  drawChoice(brush, button, state, { inUse: 'In use', owned: 'Use' }, progress.coins, buttonPart(box));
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
  brush.text(say('Fish {found}/{all}', { found, all: fish.length }), x, textTop + 38 * scale, 12 * scale, COLORS.text, 600);
  if (place.coinBonus > 1) brush.text(say('Coins x{times}', { times: place.coinBonus }), x, textTop + 52 * scale, 12 * scale, COLORS.praise, 700);
  const buttonWidth = 104 * scale;
  const button = { x: box.x + box.width - buttonWidth - 12 * scale, y: textTop + 16 * scale, width: buttonWidth, height: 32 * scale };
  // Where the player is, the button starts a fishing trip.
  const missing = catchesToTrips(collection);
  const state = isHere && missing > 0 ? 'in-use' : isOpen ? 'owned' : place.price;
  const words = { inUse: say('Trips: {count} more fish', { count: missing }), owned: isHere ? 'Start a trip' : 'Travel' };
  drawChoice(brush, button, state, words, progress.coins, buttonPart(box));
  const best = progress.tripBest[place.id];
  if (!best) return;
  const label = say('Best trip: {points}', { points: best.toLocaleString('en') });
  const width = brush.measure(label, 12.5 * scale, 700) + 18 * scale;
  brush.rounded(picture.x + 6 * scale, picture.y + 6 * scale, width, 23 * scale, 11.5 * scale, COLORS.glass);
  brush.text(label, picture.x + 6 * scale + width / 2, picture.y + 17.5 * scale, 12.5 * scale, COLORS.textLight, 700);
}

const GOALS_TITLES: Record<GoalsPage, string> = { today: 'Today', week: 'This week', orders: 'Orders' };

function drawGoalsScreen(brush: Brush, { goalsPage }: Readonly<Menu>, collection: Collection, progress: Progress, world: World, layout: Layout, time: number): void {
  const { unit } = layout;
  const { daily, goals, weekly } = computeGoals(layout);
  const { tabs } = computeMenu(layout, 'goals', 1);
  GOALS_PAGES.forEach((page, i) => {
    const tab = tabs[i]!;
    drawTab(brush, GOALS_TITLES[page], page === goalsPage, tab, unit);
    if ((page === 'week' && !progress.weekly.seen) || (page === 'orders' && !progress.orders.seen)) drawDot(brush, tab.x + tab.width - 5 * unit, tab.y + 7 * unit, unit);
  });
  const heading = (text: string, { x, y }: Point) => brush.text(text, x, y, 16 * unit, COLORS.textLight, 700);

  const drawTasks = (tasks: DailyTask[], cards: Box[]) =>
    tasks.forEach((task, i) => {
      const challenge = challengeOf(task);
      const box = cards[i];
      if (challenge && box) drawGoalCard(brush, { ...challenge, reward: challengeReward(challenge, progress) }, task.count, box);
    });
  if (goalsPage === 'week') {
    heading('New ones every Monday', weekly.heading);
    drawTasks(progress.weekly.tasks, weekly.cards);
    return;
  }
  if (goalsPage === 'orders') {
    heading('Finish all 3 for new ones', weekly.heading);
    progress.orders.list.forEach((order, i) => {
      const species = orderedFish(order);
      const box = weekly.cards[i];
      if (species && box) drawOrderCard(brush, order, species, orderReward(order, progress), collection.has(species.id), world.isBiting(species), box, time + i);
    });
    return;
  }
  heading('Today only', daily.heading);
  drawTasks(progress.daily.tasks, daily.cards);

  const open = activeGoals(progress);
  heading(open.length > 0 ? 'Next goals' : 'All goals done!', goals.heading);
  open.forEach((goal, i) => drawGoalCard(brush, goal, goalProgress(goal, collection, progress), goals.cards[i]!));
  const [first] = goals.cards;
  if (open.length === 0 && first) {
    const middle = first.y + first.height / 2;
    brush.text('Now win every medal in the Journal.', goals.heading.x, middle, 16 * unit, COLORS.textLight, 600);
  }
}

const TANK_TITLES: Record<TankPage, string> = { view: 'View', fish: 'Fish', tanks: 'Tanks', things: 'Things' };

function drawTankScreen(brush: Brush, { tankPage, tankSheet }: Readonly<Menu>, collection: Collection, progress: Progress, layout: Layout, time: number): void {
  const { tanks, tankDecor } = CONFIG;
  const { unit, width, height } = layout;
  if (tankPage === 'view') drawAquarium(brush, progress, collection, layout, time);
  const fish = fishOnTankSheet(collection, tankSheet);
  const items = { view: [], fish, tanks, things: tankDecor }[tankPage];
  const { cards, tabs } = computeMenu(layout, 'tank', Math.max(1, items.length));
  TANK_PAGES.forEach((page, i) => drawTab(brush, TANK_TITLES[page], page === tankPage, tabs[i]!, unit));
  switch (tankPage) {
    case 'fish': {
      const inside = fishInTank(progress, collection);
      const isFull = inside.length >= currentTank(progress).room;
      fish.forEach((species, i) => drawTankFishCard(brush, species, collection.get(species.id), inside.includes(species.id), isFull, cards[i]!, time + i));
      if (fish.length === 0) brush.text('Catch a fish to put it here.', width / 2, height / 2, 17 * unit, COLORS.textLight, 700, width * 0.9);
      break;
    }
    case 'tanks':
      tanks.forEach((tank, i) =>
        drawStyleCard(brush, tank, progress.tanks, progress.tank, progress.coins, cards[i]!, (x, y, size) => {
          drawTankPicture(brush, tank.id, x, y - size * 0.07, size, time);
          brush.text(say('Room for {count} fish', { count: tank.room }), x, y + size * 0.26, size * 0.125, COLORS.text, 700, size * 1.2);
        }),
      );
      break;
    case 'things':
      tankDecor.forEach((item, i) => {
        const shown = progress.tankDecorShown.includes(item.id) ? item.id : '';
        const picture = (x: number, y: number, size: number) => drawThingPicture(brush, item.id, x, y, size, time);
        drawStyleCard(brush, item, progress.tankDecor, shown, progress.coins, cards[i]!, picture, true);
      });
      break;
  }
}

/** A caught fish to put in the tank or take out. Designed at 110 x 104 and scaled to fit. Spare height goes to the picture. */
function drawTankFishCard(brush: Brush, { id, name }: FishSpecies, entry: CollectionEntry | undefined, isInside: boolean, isFull: boolean, box: Box, time: number): void {
  const scale = Math.min(box.width / 110, box.height / 104);
  const x = box.x + box.width / 2;
  const pad = 4 * scale;
  const textTop = box.y + box.height - 46 * scale;
  const windowHeight = textTop - box.y - pad;
  // A full tank takes no more fish.
  drawCard(brush, box, scale, isInside, isInside || !isFull);
  brush.rounded(box.x + pad, box.y + pad, box.width - pad * 2, windowHeight, 8 * scale, COLORS.slotWater);
  drawFish(brush, id, { x, y: box.y + pad + windowHeight / 2, length: Math.min(76 * scale, windowHeight * 1.3), swish: isInside ? Math.sin(time * 4) : 0 });
  if (entry?.trophies) drawTrophy(brush, box.x + box.width - pad - 9 * scale, box.y + pad + 9 * scale, 13 * scale);
  brush.text(name, x, textTop + 10 * scale, 13 * scale, COLORS.text, 800, 102 * scale);
  const button = { x: x - 45 * scale, y: textTop + 20 * scale, width: 90 * scale, height: 22 * scale };
  const middle = button.y + button.height / 2;
  if (isInside || isFull) brush.text(isInside ? 'In the tank' : 'Tank full', x, middle, 11.5 * scale, isInside ? COLORS.praise : COLORS.timeOff, 800, 100 * scale);
  else drawChoice(brush, button, 'owned', { inUse: '', owned: 'Put in' }, 0, box);
}

/** Designed at 340 x 78 and scaled to fit. */
function drawGoalCard(brush: Brush, goal: Pick<Goal, 'text' | 'target' | 'reward'>, value: number, box: Box): void {
  const scale = Math.min(box.width / 340, box.height / 78);
  const x = box.x + box.width / 2;
  const middle = box.y + box.height / 2;
  const part = value / goal.target;
  const isDone = part >= 1;
  drawCard(brush, box, scale, isDone);
  brush.text(goal.text, x, middle - 19 * scale, 16 * scale, COLORS.text, 700, 320 * scale);
  const bar = { x: x - 150 * scale, y: middle + 6 * scale, width: 216 * scale, height: 18 * scale };
  brush.rounded(bar.x, bar.y, bar.width, bar.height, bar.height / 2, COLORS.starEmpty);
  const fill = isDone ? COLORS.tensionSafe : COLORS.barFull;
  if (part > 0) brush.rounded(bar.x, bar.y, Math.max(bar.height, bar.width * part), bar.height, bar.height / 2, fill);
  const shown = Number.isInteger(value) ? value : value.toFixed(1);
  const rowY = bar.y + bar.height / 2;
  brush.text(`${shown} / ${goal.target}`, bar.x + bar.width / 2, rowY, 12 * scale, COLORS.text, 700);
  if (isDone) brush.text('Done!', x + 112 * scale, rowY, 16 * scale, COLORS.praise, 800, 90 * scale);
  else drawCoins(brush, `+${goal.reward}`, x + 112 * scale, rowY, 16 * scale, COLORS.text);
}

/** A villager's order: the fish, how heavy, where and when it bites, and the coins. Designed at 340 x 78 and scaled to fit. */
function drawOrderCard(brush: Brush, order: Order, species: FishSpecies, reward: number, isKnown: boolean, isBiting: boolean, box: Box, time: number): void {
  const scale = Math.min(box.width / 340, box.height / 78);
  const at = (x: number, y: number): Point => ({ x: box.x + box.width / 2 + x * scale, y: box.y + box.height / 2 + y * scale });
  const line = (text: string, x: number, y: number, size: number, room: number, color = COLORS.text, weight = 600) =>
    brush.text(text, at(x, y).x, at(x, y).y, size * scale, color, weight, room * scale);
  drawCard(brush, box, scale, order.isDone);
  const water = at(-164, -33);
  brush.rounded(water.x, water.y, 84 * scale, 66 * scale, 8 * scale, isKnown ? COLORS.slotWater : COLORS.slotWaterEmpty);
  drawFish(brush, species.id, { ...at(-120, 0), length: 62 * scale, swish: isKnown ? Math.sin(time * 4) : 0, silhouette: isKnown ? undefined : COLORS.silhouette });

  const place = CONFIG.places.find(({ id }) => id === species.place)?.name ?? '';
  const times = species.bites?.map((when) => say(TIME_NAMES[when])).join(', ') ?? 'Any time';
  line(species.name, -5, -24, 16, 136, COLORS.text, 800);
  line(order.minWeight > 0 ? say('{weight} kg or more', { weight: order.minWeight }) : 'Any size', -5, -6, 12.5, 136, COLORS.text, 700);
  line(place, -5, 11, 12, 136);
  // Green means that it bites now, like in the Journal.
  line(times, -5, 27, 11.5, 136, isBiting ? COLORS.praise : COLORS.timeOff, 700);

  const name = CONFIG.villagers.find(({ id }) => id === order.villager)?.name ?? '';
  line(name, 116, -14, 13, 92, COLORS.text, 700);
  const coins = at(116, 11);
  if (order.isDone) line('Done!', 116, 11, 16, 90, COLORS.praise, 800);
  else drawCoins(brush, `+${reward}`, coins.x, coins.y, 16 * scale, COLORS.text);
}

/** A small "i": press the card to read more. */
function drawInfo(brush: Brush, x: number, y: number, radius: number): void {
  brush.circle(x, y, radius, COLORS.button);
  brush.circle(x, y - radius * 0.46, radius * 0.17, COLORS.textLight);
  brush.rounded(x - radius * 0.15, y - radius * 0.12, radius * 0.3, radius * 0.72, radius * 0.15, COLORS.textLight);
}

/** A caught fish in colour with its numbers, or a dark silhouette with its name if not caught yet. */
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
    brush.text(value, x, textTop + y * scale, size * scale, textColor, weight, 142 * scale);

  const border = 2 * scale;
  if (entry) {
    const { x: bx, y: by, width: w, height: h } = box;
    const edge = entry.trophies > 0 ? COLORS.trophy : color;
    brush.rounded(bx - border, by - border, w + border * 2, h + border * 2, 13 * scale, edge);
  }
  brush.button(box, 11 * scale, entry ? COLORS.panel : COLORS.slotEmpty);
  const pad = 5 * scale;
  const windowHeight = box.height - 86 * scale - pad;
  const water = entry ? COLORS.slotWater : COLORS.slotWaterEmpty;
  brush.rounded(box.x + pad, box.y + pad, box.width - pad * 2, windowHeight, 8 * scale, water);
  drawFish(brush, species.id, {
    x: x + 3 * scale,
    // A caught fish leaves room for its shells below it.
    y: box.y + pad + windowHeight / 2 + (entry ? (Math.sin(time * 2) - 5) * scale : 0),
    // Tall fish shrink a little to stay inside a low window.
    length: Math.min(100 * scale, windowHeight * 1.3, entry ? (windowHeight / 2 - 6 * scale) / fishReach(species.id) : Infinity),
    silhouette: entry ? undefined : COLORS.silhouette,
    swish: entry ? Math.sin(time * 4) : 0,
  });
  if (entry) {
    drawTrophy(brush, box.x + box.width - pad - 12 * scale, box.y + pad + 12 * scale, 16 * scale, entry.trophies > 0);
    drawShells(brush, shellsOf(species, entry).length, x, box.y + pad + windowHeight - 8 * scale, 10 * scale);
  }

  if (entry) drawInfo(brush, box.x + pad + 12 * scale, box.y + pad + 12 * scale, 7 * scale);

  line(species.name, 13, 16, COLORS.text, 800);
  drawStars(brush, species.rarity, x, textTop + 29 * scale, 4.2 * scale);
  if (entry) {
    line(say('Best {weight} kg', { weight: entry.heaviest.toFixed(2) }), 45, 12.5, COLORS.text, 600);
    line(say('Caught {count}', { count: entry.count }), 60, 12.5);
  } else {
    line(say(RARITY_NAMES[species.rarity]).toUpperCase(), 45, 10, color, 800);
    line('Not caught yet', 60, 12);
  }
  // When it bites. Green means now.
  const times = species.bites?.map((when) => say(TIME_NAMES[when])).join(', ') ?? 'Any time';
  line(times, 75, 11.5, isBiting ? COLORS.praise : COLORS.timeOff, 700);
}
