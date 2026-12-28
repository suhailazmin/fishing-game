import type { CaughtFish } from '../game/types';
import { drawCatchCard } from './hud';
import { makeCanvas } from './layer';
import { computeLayout } from './layout';
import { drawPreview } from './scene';
import { COLORS } from './theme';

/** Taller than wide, which fills the most of a phone in chats and feeds. */
const WIDTH = 1080;
const HEIGHT = 1350;
const CARD_UNIT = 3.3;
/** Long after the landing, when everything is on the card. */
const SETTLED = 60;

/** Paints a picture of a catch to send to friends: the place, the catch card, the logo and the link. */
export function paintSharePicture(caught: CaughtFish, coins: number, logo: HTMLImageElement, link: string): HTMLCanvasElement {
  const brush = makeCanvas(WIDTH, HEIGHT);
  const { ctx } = brush;
  // The place is painted at half size. That is a little soft, so the card stands out, and it needs less memory.
  const place = makeCanvas(WIDTH / 2, HEIGHT / 2);
  drawPreview(place, caught.species.place, { x: 0, y: 0, width: WIDTH / 2, height: HEIGHT / 2 }, 0);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(place.ctx.canvas, 0, 0, WIDTH, HEIGHT);
  brush.rect(0, 0, WIDTH, HEIGHT, 'rgba(10, 24, 38, 0.22)');

  const layout = { ...computeLayout(WIDTH, HEIGHT), unit: CARD_UNIT };
  drawCatchCard(brush, caught, coins, 0, SETTLED, SETTLED, layout, true);

  // The logo above the card, if it has loaded.
  if (logo.complete && logo.naturalWidth > 0) {
    const scale = Math.min(620 / logo.naturalWidth, 270 / logo.naturalHeight);
    const width = logo.naturalWidth * scale;
    const height = logo.naturalHeight * scale;
    ctx.drawImage(logo, (WIDTH - width) / 2, 165 - height / 2, width, height);
  }
  const words = link.replace(/^https:\/\/|\/$/g, '');
  const size = 40;
  const pill = brush.measure(words, size, 700) + 80;
  brush.rounded((WIDTH - pill) / 2, 1180, pill, 84, 42, COLORS.panel);
  brush.text(words, WIDTH / 2, 1223, size, COLORS.text, 700);
  return ctx.canvas;
}
