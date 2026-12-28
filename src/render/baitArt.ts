import { starPoints, type Brush } from './brush';
import { COLORS } from './theme';

/** Draws a bait about `size` wide, on the hook or on its card in the shop. */
export function drawBait(brush: Brush, id: string, x: number, y: number, size: number): void {
  const at = (dx: number, dy: number) => ({ x: x + dx * size, y: y + dy * size });
  switch (id) {
    case 'big': {
      // A small silver fish.
      brush.polygon([[x - 0.3 * size, y], [x - 0.58 * size, y - 0.2 * size], [x - 0.58 * size, y + 0.2 * size]], '#8fa6b5');
      brush.ellipse(x + 0.06 * size, y, 0.42 * size, 0.19 * size, '#b9cad4');
      brush.ellipse(x + 0.08 * size, y + 0.07 * size, 0.34 * size, 0.09 * size, '#e4edf1');
      brush.circle(x + 0.32 * size, y - 0.04 * size, 0.045 * size, COLORS.text);
      break;
    }
    case 'glow':
      brush.glow(x, y, 0.75 * size, [120, 240, 170], 0.75);
      brush.circle(x, y, 0.24 * size, '#5fd694');
      brush.circle(x - 0.07 * size, y - 0.08 * size, 0.09 * size, '#d9ffe6');
      break;
    case 'lucky':
      brush.polygon(starPoints(x, y, 0.4 * size), COLORS.coinShade);
      brush.polygon(starPoints(x, y - 0.03 * size, 0.33 * size), COLORS.coin);
      brush.circle(x - 0.07 * size, y - 0.1 * size, 0.06 * size, COLORS.coinLight);
      break;
    case 'cricket':
      for (const dx of [-0.16, 0.02, 0.18]) brush.line(at(dx, 0.05), at(dx - 0.06, 0.32), 0.05 * size, '#5d3d22');
      // The large back leg.
      brush.curve(at(0.02, 0.02), at(-0.22, -0.52), at(-0.46, 0.3), 0.08 * size, '#6e4a29');
      brush.curve(at(0.36, -0.1), at(0.42, -0.4), at(0.16, -0.46), 0.03 * size, '#5d3d22');
      brush.ellipse(x - 0.04 * size, y, 0.36 * size, 0.14 * size, '#8a5e34');
      brush.circle(x + 0.32 * size, y - 0.03 * size, 0.13 * size, '#6e4a29');
      brush.circle(x + 0.36 * size, y - 0.06 * size, 0.035 * size, COLORS.textLight);
      break;
    case 'palm-fruit':
      brush.ellipse(x, y + 0.04 * size, 0.27 * size, 0.36 * size, '#c8421f');
      brush.ellipse(x + 0.04 * size, y + 0.12 * size, 0.18 * size, 0.24 * size, '#ee7a2c');
      brush.ellipse(x, y - 0.27 * size, 0.15 * size, 0.09 * size, '#3b2420');
      brush.ellipse(x - 0.1 * size, y - 0.06 * size, 0.04 * size, 0.09 * size, '#ffc08a');
      break;
    case 'frog':
      for (const side of [-1, 1]) {
        brush.curve(at(side * 0.2, 0.1), at(side * 0.6, -0.05), at(side * 0.42, 0.34), 0.11 * size, '#4f8a36');
        brush.circle(x + side * 0.17 * size, y - 0.25 * size, 0.12 * size, '#69ab48');
      }
      brush.ellipse(x, y + 0.04 * size, 0.32 * size, 0.29 * size, '#69ab48');
      brush.ellipse(x, y + 0.16 * size, 0.21 * size, 0.15 * size, '#d6e6a4');
      for (const side of [-1, 1]) {
        brush.circle(x + side * 0.17 * size, y - 0.27 * size, 0.07 * size, COLORS.textLight);
        brush.circle(x + side * 0.17 * size, y - 0.27 * size, 0.04 * size, COLORS.text);
      }
      brush.curve(at(-0.15, -0.04), at(0, 0.07), at(0.15, -0.04), 0.03 * size, '#3d6d29');
      break;
    case 'liver':
      brush.ellipse(x - 0.13 * size, y - 0.02 * size, 0.29 * size, 0.24 * size, '#7e2a2c');
      brush.ellipse(x + 0.2 * size, y + 0.07 * size, 0.23 * size, 0.18 * size, '#97383a');
      brush.ellipse(x - 0.17 * size, y - 0.1 * size, 0.12 * size, 0.06 * size, '#c46a68');
      break;
    case 'prawn':
      drawPrawn(brush, x, y, size, '#ec8f63', '#f7bd97');
      break;
    case 'tiny-shrimp':
      drawPrawn(brush, x - 0.2 * size, y - 0.16 * size, size * 0.52, '#e79aa6', '#f7ccd2');
      drawPrawn(brush, x + 0.22 * size, y - 0.05 * size, size * 0.52, '#e79aa6', '#f7ccd2');
      drawPrawn(brush, x - 0.05 * size, y + 0.26 * size, size * 0.52, '#e79aa6', '#f7ccd2');
      break;
    case 'squid':
      for (const dy of [-0.12, -0.04, 0.04, 0.12]) brush.curve(at(0.14, dy), at(0.32, dy * 3), at(0.5, dy * 1.6), 0.05 * size, '#d596ad');
      brush.polygon([[x - 0.52 * size, y], [x - 0.26 * size, y - 0.27 * size], [x - 0.12 * size, y], [x - 0.26 * size, y + 0.27 * size]], '#d596ad');
      brush.ellipse(x - 0.14 * size, y, 0.33 * size, 0.15 * size, '#f0c3d0');
      brush.circle(x + 0.12 * size, y - 0.02 * size, 0.055 * size, COLORS.text);
      break;
    case 'live-sardine':
      drawSmallFish(brush, x, y, size, '#3f7fa6', '#cfe3ec');
      for (const dx of [-0.14, 0, 0.14]) brush.circle(x + dx * size, y, 0.028 * size, '#24516d');
      break;
    case 'live-mullet':
      drawSmallFish(brush, x, y, size, '#7d8a63', '#e3e4cd');
      for (const dy of [-0.05, 0.02]) brush.line(at(-0.26, dy), at(0.2, dy), 0.02 * size, '#5f6b48');
      break;
    case 'feathers':
      brush.curve(at(0.24, 0), at(-0.1, -0.42), at(-0.5, -0.24), 0.09 * size, '#e2574c');
      brush.curve(at(0.24, 0), at(-0.1, 0.42), at(-0.5, 0.24), 0.09 * size, '#4fa3c7');
      brush.curve(at(0.24, 0), at(-0.1, 0), at(-0.54, 0.02), 0.13 * size, '#fbf6e8');
      brush.circle(x + 0.28 * size, y, 0.13 * size, COLORS.coinShade);
      brush.circle(x + 0.3 * size, y - 0.03 * size, 0.05 * size, COLORS.text);
      break;
    case 'jig':
      brush.polygon([[x - 0.48 * size, y], [x - 0.08 * size, y - 0.17 * size], [x + 0.46 * size, y], [x - 0.08 * size, y + 0.17 * size]], '#94a5b3');
      brush.polygon([[x - 0.48 * size, y], [x - 0.08 * size, y - 0.17 * size], [x + 0.46 * size, y]], '#dfe8ee');
      for (const dx of [-0.2, -0.04, 0.12]) brush.line(at(dx, -0.07), at(dx + 0.06, 0.07), 0.05 * size, '#e0457b');
      brush.circle(x + 0.31 * size, y - 0.01 * size, 0.04 * size, COLORS.text);
      break;
    case 'crab':
      drawCrab(brush, x, y, size, '#d9603b', '#ef8c62', 1);
      break;
    case 'fiddler-crab':
      // Its one huge claw tells it apart.
      drawCrab(brush, x, y, size, '#3f5f9c', '#6f8fc8', 2.1);
      break;
    case 'fish-head':
      brush.polygon([[x + 0.46 * size, y + 0.04 * size], [x + 0.02 * size, y - 0.32 * size], [x - 0.24 * size, y - 0.3 * size], [x - 0.24 * size, y + 0.3 * size], [x + 0.06 * size, y + 0.29 * size]], '#7f97a6');
      brush.ellipse(x - 0.24 * size, y, 0.1 * size, 0.3 * size, '#c94f4a');
      brush.ellipse(x - 0.24 * size, y, 0.04 * size, 0.09 * size, '#f3e3d2');
      brush.curve(at(-0.04, -0.22), at(-0.14, 0), at(-0.02, 0.22), 0.035 * size, '#566d7b');
      brush.circle(x + 0.14 * size, y - 0.08 * size, 0.08 * size, COLORS.textLight);
      brush.circle(x + 0.15 * size, y - 0.08 * size, 0.045 * size, COLORS.text);
      break;
    case 'mud-worm':
      brush.curve(at(-0.46, 0.16), at(-0.22, -0.44), at(0, 0.04), 0.17 * size, '#8c4a3c');
      brush.curve(at(0, 0.04), at(0.2, 0.46), at(0.44, -0.16), 0.17 * size, '#8c4a3c');
      brush.curve(at(-0.46, 0.16), at(-0.22, -0.44), at(0, 0.04), 0.05 * size, '#d08a6c');
      brush.curve(at(0, 0.04), at(0.2, 0.46), at(0.44, -0.16), 0.05 * size, '#d08a6c');
      break;
    case 'moss':
      for (let i = 0; i < 7; i++) {
        const lean = (i - 3) / 3;
        brush.curve(at(lean * 0.16, 0.32), at(lean * 0.5, 0.05), at(lean * 0.36, -0.3 + Math.abs(lean) * 0.16), 0.09 * size, i % 2 ? '#79b84a' : '#4a8a36');
      }
      brush.ellipse(x, y + 0.3 * size, 0.24 * size, 0.1 * size, '#3c722d');
      break;
    default:
      brush.curve(at(-0.4, 0.1), at(-0.12, -0.5), at(0.04, 0.02), 0.15 * size, '#d98a86');
      brush.curve(at(0.04, 0.02), at(0.18, 0.45), at(0.42, -0.1), 0.15 * size, '#d98a86');
  }
}

function drawPrawn(brush: Brush, x: number, y: number, size: number, dark: string, light: string): void {
  const at = (dx: number, dy: number) => ({ x: x + dx * size, y: y + dy * size });
  brush.curve(at(0.3, -0.16), at(0.62, -0.34), at(0.36, -0.48), 0.03 * size, dark);
  for (const dx of [-0.14, 0, 0.14]) brush.line(at(dx, 0), at(dx + 0.04, 0.26), 0.04 * size, dark);
  brush.polygon([[x - 0.34 * size, y + 0.2 * size], [x - 0.54 * size, y + 0.2 * size], [x - 0.38 * size, y + 0.42 * size]], dark);
  brush.curve(at(0.3, -0.12), at(-0.24, -0.4), at(-0.36, 0.22), 0.24 * size, dark);
  brush.curve(at(0.26, -0.12), at(-0.2, -0.34), at(-0.33, 0.16), 0.1 * size, light);
  brush.circle(x + 0.32 * size, y - 0.17 * size, 0.045 * size, COLORS.text);
}

function drawSmallFish(brush: Brush, x: number, y: number, size: number, back: string, belly: string): void {
  brush.polygon([[x - 0.3 * size, y], [x - 0.56 * size, y - 0.19 * size], [x - 0.47 * size, y], [x - 0.56 * size, y + 0.19 * size]], back);
  brush.ellipse(x + 0.04 * size, y, 0.42 * size, 0.17 * size, back);
  brush.ellipse(x + 0.06 * size, y + 0.06 * size, 0.36 * size, 0.1 * size, belly);
  brush.circle(x + 0.32 * size, y - 0.04 * size, 0.045 * size, COLORS.text);
}

/** `claw` is how many times larger its right claw is than its left one. */
function drawCrab(brush: Brush, x: number, y: number, size: number, dark: string, light: string, claw: number): void {
  const at = (dx: number, dy: number) => ({ x: x + dx * size, y: y + dy * size });
  for (const side of [-1, 1]) {
    for (const dy of [0.06, 0.14, 0.22]) brush.curve(at(side * 0.2, dy), at(side * 0.44, dy - 0.08), at(side * 0.46, dy + 0.16), 0.05 * size, dark);
    const large = side === 1 ? claw : 1;
    brush.curve(at(side * 0.22, 0), at(side * 0.46, -0.02), at(side * 0.36, -0.22), 0.07 * size, dark);
    brush.ellipse(x + side * 0.34 * size, y - 0.27 * size, 0.085 * large * size, 0.1 * large * size, light);
    brush.line(at(side * 0.33, -0.27), at(side * 0.31, -0.27 - 0.1 * large), 0.035 * large * size, dark);
    brush.line(at(side * 0.09, -0.02), at(side * 0.1, -0.19), 0.035 * size, dark);
    brush.circle(x + side * 0.1 * size, y - 0.2 * size, 0.045 * size, COLORS.text);
  }
  brush.ellipse(x, y + 0.08 * size, 0.29 * size, 0.2 * size, dark);
  brush.ellipse(x, y + 0.04 * size, 0.22 * size, 0.11 * size, light);
}
