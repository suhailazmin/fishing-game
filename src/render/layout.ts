import { CONFIG } from '../config';
import { fishOnTankSheet, tankSheetCount } from '../game/aquarium';
import { fishOnSheet } from '../game/journal';
import { baitsAt } from '../game/progress';
import type { Collection, GoalsPage, JournalPage, Phase, PlaceId, Screen, ShopPage, TankPage } from '../game/types';

export interface Point {
  x: number;
  y: number;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const isInside = (point: Point, box: Box): boolean =>
  point.x >= box.x &&
  point.x <= box.x + box.width &&
  point.y >= box.y &&
  point.y <= box.y + box.height;

export interface Layout {
  width: number;
  height: number;
  /** Size unit: about 1 on a phone, larger on big screens. */
  unit: number;
  waterY: number;
  dockEnd: number;
  /** Size unit for the angler, who is drawn a little larger than the scenery. */
  anglerUnit: number;
  /** Where the angler holds the rod. */
  hand: Point;
  rodLength: number;
  /** Nearest and farthest places the bobber can land. */
  castNearX: number;
  castFarX: number;
  /** The row of buttons at the bottom that open each screen. */
  menuButtons: Record<Screen, Box>;
  soundButton: Box;
  /** Opens the profile window. Only there between casts, like the menu buttons. */
  profileButton: Box;
  /** Beside the card of a catch. Used from the scene, because the card is in the middle of the whole screen. */
  shareButton: Box;
}

/** Space at each edge that the phone uses itself, such as the camera notch and the home bar. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ScreenLayout {
  /** The world, which fills the whole screen. */
  scene: Layout;
  /** Buttons, messages and menus. Measured from `origin`, so they stay clear of the phone's own parts. */
  ui: Layout;
  origin: Point;
}

/** Works out the scene and the buttons for a whole screen. */
export function computeScreen(width: number, height: number, { top, right, bottom, left }: Insets): ScreenLayout {
  const scene = computeLayout(width, height);
  return {
    // The bobber must not land behind the notch.
    scene: { ...scene, castFarX: scene.castFarX - right },
    ui: computeLayout(width - left - right, height - top - bottom),
    origin: { x: left, y: top },
  };
}

/** Works out where everything goes for any window shape. */
export function computeLayout(width: number, height: number): Layout {
  const unit = Math.min(1.7, Math.max(0.75, Math.min(width, height) / 400));
  const waterY = height * 0.58;
  const dockEnd = Math.min(width * 0.3, 300 * unit);
  const anglerUnit = unit * 1.3;
  const hand = { x: dockEnd - 8 * unit, y: waterY - 14 * unit - 37 * anglerUnit };
  const menuButton = (index: number): Box => {
    const buttonWidth = 72 * unit;
    const gap = 6 * unit;
    // At least 44 pixels tall, so it is easy to tap.
    const buttonHeight = Math.max(44, 54 * unit);
    const left = (width - buttonWidth * 5 - gap * 4) / 2;
    return {
      x: left + index * (buttonWidth + gap),
      y: height - buttonHeight - 12 * unit,
      width: buttonWidth,
      height: buttonHeight,
    };
  };
  // Never smaller than on a phone, so it is easy to tap.
  const large = Math.max(1, unit);
  return {
    width,
    height,
    unit,
    waterY,
    dockEnd,
    anglerUnit,
    hand,
    rodLength: 98 * unit,
    castNearX: dockEnd + 88 * unit,
    castFarX: width - 30 * unit,
    menuButtons: { fish: menuButton(0), shop: menuButton(1), map: menuButton(2), goals: menuButton(3), tank: menuButton(4) },
    // Below the message at the top, so the two never overlap on narrow screens.
    soundButton: { x: width - 52, y: 60 * unit, width: 44, height: 44 },
    profileButton: { x: width - 8 - 54 * large, y: 60 * unit + 50, width: 54 * large, height: 58 * large },
    // The card is 258 units wide, and a screen at least 400, so this always fits.
    shareButton: { x: width / 2 + 134 * unit, y: height / 2 - 30 * unit, width: 60 * unit, height: 60 * unit },
  };
}

/** How many cards go side by side, and the largest a card can be, in size units. */
function gridShape(screen: Screen, count: number, isWide: boolean): { columns: number; width: number; height: number } {
  switch (screen) {
    case 'fish':
      return { columns: isWide ? Math.ceil(count / 2) : count > 8 ? 3 : 2, width: 210, height: 190 };
    case 'shop':
      // Hats and bobbers are many small cards.
      if (count > 8) return { columns: isWide ? 5 : 3, width: 170, height: 190 };
      if (count > 6) return { columns: isWide ? 4 : 2, width: 200, height: 200 };
      return { columns: isWide ? Math.max(4, count) : 2, width: 200, height: 235 };
    case 'map':
      return { columns: isWide ? 4 : 1, width: 280, height: 215 };
    case 'tank':
      // The fish are many small cards, the tanks and things are larger.
      if (count > 8) return { columns: isWide ? 6 : 3, width: 160, height: 150 };
      return { columns: isWide ? 4 : 2, width: 200, height: 200 };
    case 'goals':
      return { columns: 1, width: 380, height: 88 };
  }
}

export const JOURNAL_PAGES: JournalPage[] = [...CONFIG.places.map(({ id }) => id), 'records'];
export const SHOP_PAGES: ShopPage[] = ['rods', 'reels', 'lines', 'bait', 'style', 'decor'];

export const GOALS_PAGES: GoalsPage[] = ['today', 'week', 'orders'];

export const TANK_PAGES: TankPage[] = ['view', 'fish', 'tanks', 'things'];

/** What each page of the shop sells in a place. */
export const goodsOn = (page: ShopPage, place: PlaceId): { id: string }[] => ({
  rods: CONFIG.rods,
  reels: CONFIG.reels,
  lines: CONFIG.lines,
  bait: baitsAt(place),
  style: [...CONFIG.hats, ...CONFIG.bobbers],
  decor: CONFIG.decor,
})[page];

export interface MenuLayout {
  cards: Box[];
  /** One per page of the journal, the shop, the goals or the aquarium. */
  tabs: Box[];
  /** True when the tabs share the title's row, false when they are below it. */
  tabsBeside: boolean;
  close: Box;
  /** Turns to the next sheet of fish, or the next story. Only in the journal and the aquarium. */
  nextSheet: Box | null;
  /** Opens the Daily Trip. Only on the map. */
  daily: Box | null;
}

/** Works out where everything goes on one of the five screens, holding `count` cards. */
export function computeMenu({ width, height, unit }: Layout, screen: Screen, count: number): MenuLayout {
  const isWide = width > height;
  const tabHeight = 40 * unit;
  const pages: Record<Screen, unknown[]> = { fish: JOURNAL_PAGES, shop: SHOP_PAGES, map: [], goals: GOALS_PAGES, tank: TANK_PAGES };
  const tabCount = pages[screen].length;
  const hasTabs = tabCount > 0;
  const tabGap = 6 * unit;
  // On wide screens the tabs share the title's row, to leave more room for the cards.
  // The titles of the goals and the aquarium are longer, so in an almost square window their tabs go below.
  const roomNeeded = screen === 'goals' ? 680 : screen === 'tank' ? 720 : 0;
  const tabsBeside = isWide && width >= roomNeeded * unit;
  const titleRoom = (tabsBeside ? 206 : 20) * unit;
  const tabWidth = Math.min((screen === 'tank' ? 104 : 116) * unit, (width - titleRoom - tabGap * (tabCount - 1)) / tabCount);
  const tabsWidth = tabWidth * tabCount + tabGap * (tabCount - 1);
  const tabLeft = tabsBeside ? width - tabsWidth - 12 * unit : (width - tabsWidth) / 2;
  const tabs = Array.from({ length: tabCount }, (_, i) => ({
    x: tabLeft + i * (tabWidth + tabGap),
    y: tabsBeside ? 9 * unit : 54 * unit,
    width: tabWidth,
    height: tabHeight,
  }));

  const shape = gridShape(screen, count, isWide);
  // Four places in a row would be too narrow to read in an almost square window.
  if (screen === 'map' && isWide && width < height * 1.4) shape.columns = 2;
  const rows = Math.ceil(count / shape.columns);
  const gap = 10 * unit;
  const top = hasTabs && !tabsBeside ? 104 * unit : 58 * unit;
  const closeHeight = Math.max(40, 38 * unit);
  const bottom = closeHeight + 20 * unit;
  const gridWidth = Math.min(width - gap * 2, shape.columns * shape.width * unit);
  const gridHeight = Math.min(height - top - bottom, rows * shape.height * unit);
  const cardWidth = (gridWidth - gap * (shape.columns - 1)) / shape.columns;
  const cardHeight = (gridHeight - gap * (rows - 1)) / rows;
  const left = (width - gridWidth) / 2;
  const start = top + (height - top - bottom - gridHeight) / 2;
  /** The place for one more button, next to Close. */
  const beside = (buttonWidth: number): Box => ({ ...close, x: close.x + close.width + 8 * unit, width: buttonWidth * unit });
  const close = { x: width / 2 - 65 * unit, y: height - closeHeight - 10 * unit, width: 130 * unit, height: closeHeight };
  return {
    cards: Array.from({ length: count }, (_, i) => ({
      x: left + (i % shape.columns) * (cardWidth + gap),
      y: start + Math.floor(i / shape.columns) * (cardHeight + gap),
      width: cardWidth,
      height: cardHeight,
    })),
    tabs,
    tabsBeside,
    close,
    nextSheet: screen === 'fish' || screen === 'tank' ? beside(106) : null,
    daily: screen === 'map' ? beside(106) : null,
  };
}

/** Where a message goes on one of the five screens, so that it covers no card or button: beside Close, or over the title if there is no room. */
export function computeNoticeRoom(layout: Layout, screen: Screen): Box {
  const { width, height, unit } = layout;
  const { tabs: [firstTab], tabsBeside, close } = computeMenu(layout, screen, 1);
  const margin = 8 * unit;
  const besideClose = close.x - margin * 2;
  if (width > height && besideClose >= 200 * unit) return { x: margin, y: close.y, width: besideClose, height: close.height };
  return { x: margin, y: 3 * unit, width: (firstTab && tabsBeside ? firstTab.x : width) - margin * 2, height: 50 * unit };
}

export interface AskLayout {
  card: Box;
  cancel: Box;
  buy: Box;
}

/** Works out the question before something expensive is bought. */
export function computeAsk({ width, height, unit }: Layout): AskLayout {
  const buttonHeight = Math.max(44, 42 * unit);
  const card = { x: width / 2 - 150 * unit, y: 0, width: 300 * unit, height: 134 * unit + buttonHeight };
  card.y = (height - card.height) / 2;
  const button = (x: number): Box => ({ x, y: card.y + 120 * unit, width: 131 * unit, height: buttonHeight });
  return { card, cancel: button(card.x + 14 * unit), buy: button(card.x + 155 * unit) };
}

/** Where the aquarium stands. `size` goes from 0 for the smallest tank to 1 for the largest. */
export function computeTank(layout: Layout, size: number): Box {
  const { width, unit } = layout;
  const { tabs, close } = computeMenu(layout, 'tank', 1);
  const top = tabs[0]!.y + tabs[0]!.height + 10 * unit;
  const room = close.y - 22 * unit - top;
  const fullHeight = Math.min(room, (width - 24 * unit) * 1.25);
  const fullWidth = Math.min(width - 24 * unit, fullHeight * 2.3);
  const part = 0.62 + 0.38 * size;
  const box = { width: fullWidth * part, height: fullHeight * part };
  return { ...box, x: (width - box.width) / 2, y: top + (room + fullHeight) / 2 - box.height };
}

export interface StoryLayout {
  card: Box;
  picture: Box;
  /** Where the words go: under the picture on tall screens, beside it on wide ones. */
  words: Box;
}

/** Works out the large card with one fish and its story. */
export function computeStory(layout: Layout): StoryLayout {
  const { width, height, unit } = layout;
  const isWide = width > height;
  const { tabs, close } = computeMenu(layout, 'fish', 1);
  const gap = 12 * unit;
  const top = tabs[0]!.y + tabs[0]!.height + gap;
  const room = close.y - gap - top;
  const cardWidth = Math.min(width - gap * 2, (isWide ? 640 : 370) * unit);
  const cardHeight = Math.min(room, (isWide ? 290 : 480) * unit);
  const card = { x: (width - cardWidth) / 2, y: top + (room - cardHeight) / 2, width: cardWidth, height: cardHeight };
  const inside = { x: card.x + gap, y: card.y + gap, width: cardWidth - gap * 2, height: cardHeight - gap * 2 };
  if (isWide) {
    const half = (inside.width - gap) / 2;
    return { card, picture: { ...inside, width: half }, words: { ...inside, x: inside.x + half + gap, width: half } };
  }
  const pictureHeight = inside.height * 0.46;
  return {
    card,
    picture: { ...inside, height: pictureHeight },
    words: { ...inside, y: inside.y + pictureHeight + gap / 2, height: inside.height - pictureHeight - gap / 2 },
  };
}

export interface GoalSection {
  /** Middle of the heading. */
  heading: Point;
  cards: Box[];
}

/** Today's challenges and the goals: side by side on wide screens, one above the other on tall ones. The week has a page of its own, and so do the orders, which use the same cards. */
export function computeGoals(layout: Layout): { daily: GoalSection; goals: GoalSection; weekly: GoalSection } {
  const { width, height, unit } = layout;
  const isWide = width > height;
  const gap = 10 * unit;
  const headingHeight = 30 * unit;
  const { tabsBeside, close } = computeMenu(layout, 'goals', 1);
  const top = (tabsBeside ? 50 : 98) * unit;
  const spaceHeight = close.y - gap - top;
  const columns = isWide ? 2 : 1;
  const count = CONFIG.goalsShown;
  const cardWidth = Math.min(380 * unit, (width - gap * (columns + 1)) / columns);
  const room = (isWide ? spaceHeight : (spaceHeight - gap) / 2) - headingHeight;
  const cardHeight = Math.min(84 * unit, (room - gap * (count - 1)) / count);
  const sectionHeight = headingHeight + cardHeight * count + gap * (count - 1);
  const totalHeight = isWide ? sectionHeight : sectionHeight * 2 + gap;
  const left = (width - cardWidth * columns - gap * (columns - 1)) / 2;
  const start = top + (spaceHeight - totalHeight) / 2;
  const section = (x: number, y: number): GoalSection => ({
    heading: { x: x + cardWidth / 2, y: y + headingHeight / 2 },
    cards: Array.from({ length: count }, (_, i) => ({
      x,
      y: y + headingHeight + i * (cardHeight + gap),
      width: cardWidth,
      height: cardHeight,
    })),
  });
  return {
    daily: section(left, start),
    goals: isWide ? section(left + cardWidth + gap, start) : section(left, start + sectionHeight + gap),
    weekly: section((width - cardWidth) / 2, top + (spaceHeight - sectionHeight) / 2),
  };
}

export interface TripLayout {
  /** Middle of the heading above the boosts. */
  title: number;
  /** Side by side on wide screens, and one above the other on tall ones. */
  boosts: Box[];
  end: Box;
  /** The score, or what the Daily Trip is like. Both have two buttons: `done` goes back, and `again` starts a trip or shares the score. */
  card: Box;
  done: Box;
  again: Box;
}

/** Works out the cards and buttons of a fishing trip. */
export function computeTrip({ width, height, unit }: Layout): TripLayout {
  const isWide = width > height;
  const count = CONFIG.trips.offers;
  const gap = 14 * unit;
  const buttonHeight = Math.max(44, 42 * unit);
  const end = { x: width / 2 - 85 * unit, y: height - buttonHeight - 14 * unit, width: 170 * unit, height: buttonHeight };
  const boostWidth = Math.min((isWide ? 230 : 330) * unit, isWide ? (width - gap * (count + 1)) / count : width - gap * 2);
  const boostHeight = (isWide ? 118 : 96) * unit;
  const boostsWidth = isWide ? boostWidth * count + gap * (count - 1) : boostWidth;
  const boostsHeight = isWide ? boostHeight : boostHeight * count + gap * (count - 1);
  const top = Math.max(118 * unit, (height - boostsHeight) / 2);
  const card = { x: width / 2 - 150 * unit, y: 0, width: 300 * unit, height: 212 * unit + buttonHeight };
  card.y = Math.max(56 * unit, (height - card.height) / 2);
  const button = (x: number): Box => ({ x, y: card.y + 200 * unit, width: 131 * unit, height: buttonHeight });
  return {
    title: top - 74 * unit,
    boosts: Array.from({ length: count }, (_, i) => ({
      x: (width - boostsWidth) / 2 + (isWide ? i * (boostWidth + gap) : 0),
      y: top + (isWide ? 0 : i * (boostHeight + gap)),
      width: boostWidth,
      height: boostHeight,
    })),
    end,
    card,
    done: button(card.x + 14 * unit),
    again: button(card.x + 155 * unit),
  };
}

export type TripTarget = { kind: 'boost'; index: number } | { kind: 'end' | 'done' | 'again' };

/** Finds what is under a press on a fishing trip, or null for the water. */
export function tripTargetAt(point: Point, layout: Layout, phase: Readonly<Phase>): TripTarget | null {
  const { boosts, end, done, again } = computeTrip(layout);
  if (phase.kind === 'trip-end' || phase.kind === 'daily') return isInside(point, done) ? { kind: 'done' } : isInside(point, again) ? { kind: 'again' } : null;
  if (phase.kind === 'boost') {
    const index = boosts.findIndex((box) => isInside(point, box));
    if (index >= 0) return { kind: 'boost', index };
  }
  return showsEndTrip(phase) && isInside(point, end) ? { kind: 'end' } : null;
}

/** Between casts, but not over the card of a catch. */
export const showsEndTrip = ({ kind }: Readonly<Phase>): boolean => kind === 'idle' || kind === 'missed' || kind === 'boost';

/** What the player can press on a screen. */
export type MenuTarget =
  | { kind: 'close' }
  /** The answer to the question before something is bought. */
  | { kind: 'cancel' | 'buy' }
  | { kind: 'journal-page'; page: JournalPage }
  | { kind: 'next-sheet' }
  | { kind: 'fish'; id: string }
  | { kind: 'page'; page: ShopPage }
  | { kind: 'goals-page'; page: GoalsPage }
  /** Something to buy or use, from this page of the shop. */
  | { kind: 'goods'; page: ShopPage; id: string }
  | { kind: 'place'; id: PlaceId }
  | { kind: 'daily' }
  | { kind: 'tank-page'; page: TankPage }
  | { kind: 'next-tank-sheet' }
  /** A fish to put in the tank or take out, by its place on the sheet. */
  | { kind: 'tank-fish'; slot: number }
  | { kind: 'tank'; id: string }
  | { kind: 'tank-decor'; id: string };

/** Finds what is under a press. Buying needs the lower part of a card, where its button is. */
export function menuTargetAt(point: Point, layout: Layout, menu: Readonly<Extract<Phase, { kind: 'menu' }>>, collection: Collection, here: PlaceId): MenuTarget | null {
  if (menu.asking) {
    const { cancel, buy } = computeAsk(layout);
    return isInside(point, cancel) ? { kind: 'cancel' } : isInside(point, buy) ? { kind: 'buy' } : null;
  }
  if (menu.screen === 'tank') return tankTargetAt(point, layout, menu, collection);
  const { screen, shopPage } = menu;
  const goods = goodsOn(shopPage, here);
  const fish = screen === 'fish' ? fishOnSheet(menu.journalPage, menu.journalSheet) : [];
  const items = screen === 'shop' ? goods : screen === 'map' ? CONFIG.places : fish;
  const { cards, tabs, close, nextSheet, daily } = computeMenu(layout, screen, Math.max(1, items.length));
  if (isInside(point, close)) return { kind: 'close' };
  if (daily && isInside(point, daily)) return { kind: 'daily' };
  if (nextSheet && isInside(point, nextSheet)) return { kind: 'next-sheet' };
  const tab = tabs.findIndex((box) => isInside(point, box));
  const journalPage = JOURNAL_PAGES[tab];
  if (screen === 'fish' && journalPage) return { kind: 'journal-page', page: journalPage };
  if (screen === 'fish') {
    const pressed = menu.journalFish ? undefined : fish[cards.findIndex((box) => isInside(point, box))];
    return pressed ? { kind: 'fish', id: pressed.id } : null;
  }
  const goalsPage = GOALS_PAGES[tab];
  if (screen === 'goals') return goalsPage ? { kind: 'goals-page', page: goalsPage } : null;
  const page = SHOP_PAGES[tab];
  if (screen === 'shop' && page) return { kind: 'page', page };
  const index = cards.findIndex((box) =>
    isInside(point, buttonPart(box)),
  );
  const item = goods[index];
  if (screen === 'shop' && item) return { kind: 'goods', page: shopPage, id: item.id };
  const place = CONFIG.places[index];
  if (screen === 'map' && place) return { kind: 'place', id: place.id };
  return null;
}

/** The part of a card with its button. */
export const buttonPart = (box: Box): Box => ({ ...box, y: box.y + box.height * 0.65, height: box.height * 0.35 });

function tankTargetAt(point: Point, layout: Layout, { tankPage, tankSheet }: Readonly<Extract<Phase, { kind: 'menu' }>>, collection: Collection): MenuTarget | null {
  const items = { view: [], fish: fishOnTankSheet(collection, tankSheet), tanks: CONFIG.tanks, things: CONFIG.tankDecor }[tankPage];
  const { cards, tabs, close, nextSheet } = computeMenu(layout, 'tank', Math.max(1, items.length));
  if (isInside(point, close)) return { kind: 'close' };
  const page = TANK_PAGES[tabs.findIndex((box) => isInside(point, box))];
  if (page) return { kind: 'tank-page', page };
  if (tankPage === 'fish') {
    if (nextSheet && tankSheetCount(collection) > 1 && isInside(point, nextSheet)) return { kind: 'next-tank-sheet' };
    const slot = cards.findIndex((box) => isInside(point, box));
    return items[slot] ? { kind: 'tank-fish', slot } : null;
  }
  const item = items[cards.findIndex((box) => isInside(point, buttonPart(box)))];
  if (!item) return null;
  return { kind: tankPage === 'tanks' ? 'tank' : 'tank-decor', id: item.id };
}
