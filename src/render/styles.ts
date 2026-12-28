import type { Brush } from './brush';
import { COLORS } from './theme';

/** Colours of a woven hat with a round crown and a flat brim. */
interface BrimColors {
  crown: string;
  shade: string;
  weave: string;
  band: string;
  bandLight: string;
}

const STRAW: BrimColors = {
  crown: COLORS.hat, shade: COLORS.hatShade, weave: COLORS.hatWeave, band: COLORS.hatBand, bandLight: COLORS.hatBandLight,
};
const GOLDEN: BrimColors = {
  crown: '#f6c945', shade: '#d59a1f', weave: 'rgba(160, 100, 10, 0.4)', band: '#8c2f3c', bandLight: '#b9505c',
};

function drawBrimHat(brush: Brush, { crown, shade, weave, band, bandLight }: BrimColors): void {
  const { ctx } = brush;
  brush.rounded(-7.5, -77, 17, 14, 6, crown);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-7.5, -77, 17, 14, 6);
  ctx.clip();
  brush.rounded(-8, -77, 5, 14, 2, shade);
  for (let i = 0; i < 7; i++) {
    const x = -8 + i * 3;
    brush.line({ x, y: -77 }, { x: x + 3, y: -66 }, 0.4, weave);
    brush.line({ x: x + 3, y: -77 }, { x, y: -66 }, 0.4, weave);
  }
  brush.rect(-8, -69, 18, 3.6, band);
  brush.rect(-8, -69, 18, 0.7, bandLight);
  ctx.restore();
  brush.ellipse(1.5, -64.2, 17.6, 3.4, shade);
  brush.ellipse(1.5, -65.3, 17.6, 2.7, crown);
  for (let i = 0; i < 9; i++) {
    const x = -13.5 + i * 3.7;
    brush.line({ x, y: -66.6 }, { x: x + 1.4, y: -64 }, 0.45, weave);
  }
}

/** A four-pointed twinkle. */
function drawSparkle(brush: Brush, x: number, y: number, size: number): void {
  const thin = size * 0.22;
  brush.polygon(
    [[x, y - size], [x + thin, y - thin], [x + size, y], [x + thin, y + thin], [x, y + size], [x - thin, y + thin], [x - size, y], [x - thin, y - thin]],
    '#fffbe6',
  );
}

function drawSongkok(brush: Brush): void {
  const { ctx } = brush;
  // Wide at the bottom, a little narrower at the flat top.
  ctx.fillStyle = '#23252e';
  ctx.beginPath();
  ctx.moveTo(-7.6, -64.4);
  ctx.quadraticCurveTo(-8, -71, -6, -75.4);
  ctx.quadraticCurveTo(2, -78, 9.4, -75);
  ctx.quadraticCurveTo(11.2, -70, 10.8, -63.8);
  ctx.quadraticCurveTo(2, -61.8, -7.6, -64.4);
  ctx.fill();
  brush.ellipse(1.7, -75.2, 7.5, 1.5, '#3c404d');
  // Soft light on the velvet, and the seam along the bottom.
  brush.curve({ x: 7.6, y: -73 }, { x: 9, y: -69.5 }, { x: 8.6, y: -66 }, 1.2, 'rgba(255, 255, 255, 0.16)');
  brush.curve({ x: -7.2, y: -66 }, { x: 2, y: -63.6 }, { x: 10.4, y: -65.4 }, 0.5, '#565b6b');
}

function drawTerendak(brush: Brush): void {
  const { ctx } = brush;
  const cone = () => {
    ctx.beginPath();
    ctx.moveTo(1.5, -82);
    ctx.quadraticCurveTo(10, -73, 20, -64.6);
    ctx.quadraticCurveTo(1.5, -59.6, -17, -64.6);
    ctx.quadraticCurveTo(-7, -73, 1.5, -82);
  };
  ctx.fillStyle = '#dcb974';
  cone();
  ctx.fill();
  ctx.save();
  cone();
  ctx.clip();
  brush.polygon([[1.5, -83], [-18, -66], [-18, -60], [-5, -60]], '#c39d59');
  // Ribs from the top, and rings around it.
  for (let i = 0; i < 9; i++) brush.line({ x: 1.5, y: -82 }, { x: -17 + i * 4.6, y: -61 }, 0.45, 'rgba(110, 75, 30, 0.45)');
  for (const [half, y] of [[5, -76.5], [10, -71.5], [15, -67]] as const) {
    brush.curve({ x: 1.5 - half, y }, { x: 1.5, y: y + half * 0.32 }, { x: 1.5 + half, y }, 0.5, 'rgba(110, 75, 30, 0.45)');
  }
  brush.curve({ x: -17, y: -65 }, { x: 1.5, y: -60 }, { x: 20, y: -65 }, 1.8, '#a9573f');
  ctx.restore();
  brush.circle(1.5, -81.4, 1.2, '#a9573f');
}

function drawCaptainHat(brush: Brush): void {
  const { ctx } = brush;
  // The peak, in front of the eyes.
  ctx.fillStyle = '#1c2836';
  ctx.beginPath();
  ctx.moveTo(1, -65.6);
  ctx.quadraticCurveTo(12, -66.4, 17, -62.4);
  ctx.quadraticCurveTo(10, -62.2, 1, -63.8);
  ctx.fill();
  // The soft white top hangs over the band.
  ctx.fillStyle = '#d5dde2';
  ctx.beginPath();
  ctx.ellipse(1.6, -73, 12.6, 5.4, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafa';
  ctx.beginPath();
  ctx.ellipse(2.2, -74.2, 11.8, 4.6, -0.08, 0, Math.PI * 2);
  ctx.fill();
  brush.rounded(-7.6, -70.6, 18.4, 6.4, 1.4, '#24405f');
  brush.rect(-7.4, -65.8, 18, 1, COLORS.coin);
  brush.circle(6.6, -70.4, 2.7, COLORS.coinShade);
  brush.circle(6.6, -70.6, 2.2, COLORS.coin);
  // A tiny anchor.
  brush.line({ x: 6.6, y: -72 }, { x: 6.6, y: -69.4 }, 0.5, '#24405f');
  brush.curve({ x: 5.3, y: -70.2 }, { x: 6.6, y: -68.6 }, { x: 7.9, y: -70.2 }, 0.5, '#24405f');
}

/** Draws a hat where it sits on the angler's head, in the angler's own size unit. */
export function drawHat(brush: Brush, id: string): void {
  switch (id) {
    case 'songkok':
      return drawSongkok(brush);
    case 'terendak':
      return drawTerendak(brush);
    case 'captain':
      return drawCaptainHat(brush);
    case 'golden':
      drawBrimHat(brush, GOLDEN);
      drawSparkle(brush, 5.6, -73.6, 2.6);
      drawSparkle(brush, -11, -66, 1.8);
      drawSparkle(brush, 14.6, -66.4, 1.5);
      return;
    default:
      // Woven straw with a feather.
      brush.curve({ x: -6, y: -68 }, { x: -13, y: -74 }, { x: -14, y: -81 }, 2.4, COLORS.feather);
      brush.line({ x: -7, y: -69 }, { x: -13.4, y: -79 }, 0.5, COLORS.beard);
      drawBrimHat(brush, STRAW);
  }
}

/** Draws a hat alone, about `width` wide, with its middle at x, y. */
export function drawHatPicture(brush: Brush, id: string, x: number, y: number, width: number): void {
  const { ctx } = brush;
  const scale = width / 38;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-1.5, 70.5);
  drawHat(brush, id);
  ctx.restore();
}

/** Draws a bobber floating at x, y. The normal one is 12 units wide. */
export function drawBobber(brush: Brush, id: string, x: number, y: number, unit: number): void {
  const { ctx } = brush;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(unit, unit);
  switch (id) {
    case 'duck':
      brush.polygon([[-6, -2], [-10.4, -5], [-8.6, 2]], '#e8b62c');
      brush.ellipse(-0.6, 0.8, 8.4, 5.2, '#e8b62c');
      brush.ellipse(-0.4, 0, 8, 4.6, '#fbd54a');
      brush.ellipse(-2.4, 0.2, 4, 2.4, '#e8b62c');
      brush.polygon([[7.6, -7.4], [12.2, -6], [7.6, -4.6]], '#ee8434');
      brush.circle(4.6, -6, 4.4, '#fbd54a');
      brush.circle(6, -7, 0.95, COLORS.text);
      break;
    case 'durian': {
      const spikes: [number, number][] = [];
      for (let i = 0; i < 28; i++) {
        const angle = (i / 28) * Math.PI * 2;
        const reach = i % 2 ? 6.2 : 8.6;
        spikes.push([Math.cos(angle) * reach * 1.06, Math.sin(angle) * reach]);
      }
      brush.line({ x: 0, y: -6 }, { x: 1.4, y: -11 }, 1.9, COLORS.woodDark);
      brush.polygon(spikes, '#6d7d2c');
      brush.circle(0, 0, 6, '#94a63c');
      for (const [dx, dy] of [[-3, -2.6], [0.4, -3.6], [3.4, -1.8], [-3.8, 1.2], [-0.4, 0.2], [3, 2], [-1.4, 3.6]] as const) {
        brush.polygon([[dx - 1.4, dy + 1], [dx, dy - 1.7], [dx + 1.4, dy + 1]], '#c3cf62');
      }
      break;
    }
    case 'firefly':
      brush.circle(0, 0, 6.4, '#3aa583');
      brush.circle(0, 0, 5.4, '#7df0b6');
      brush.circle(-1.2, -1.4, 2.9, '#e2ffee');
      brush.rounded(-2.4, -8.6, 4.8, 3.2, 1, COLORS.metalDark);
      break;
    default:
      brush.circle(0, 0, 6, COLORS.bobber);
      brush.circle(0, -3, 3, COLORS.line);
  }
  ctx.restore();
}
