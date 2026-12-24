import type { Brush } from './brush';

/** What each fish looks like, after the real species. `fishArt.ts` draws them. */

/** A point along the fish and its distance from the middle line, both as parts of the fish's length. */
export type Outline = [x: number, reach: number][];

export interface Fin {
  on: 'back' | 'belly';
  /** Where the fin joins the body, from front to rear. The nose is at 0.5 and the tail starts at -0.33. */
  from: number;
  to: number;
  /** The edge, from front to rear: how far along the fin (can be more than 1, to trail behind) and how tall. */
  edge: [along: number, tall: number][];
  /** Hard spines with skin between them, as on a perch. */
  spines?: number;
  color?: string;
  /** Colour of the outer edge. */
  tip?: string;
}

/** What the markings can use to follow the body. */
export interface Body {
  /** Height of the back and the belly at one point. The back is negative, because up is. */
  top: (x: number) => number;
  bottom: (x: number) => number;
}

export interface FishLook {
  back: string;
  side: string;
  belly: string;
  fin: string;
  /** The body from just behind the nose to the start of the tail. */
  top: Outline;
  bottom: Outline;
  /** How high the tip of the nose is. Down is positive. */
  nose?: number;
  eye: { x: number; y: number; size: number; color?: string };
  /** The mouth line runs back from the nose to this point. */
  mouth: { x: number; y: number; lips?: boolean; teeth?: boolean };
  /** Where the gill cover ends. */
  gill: number;
  tail: { shape: 'forked' | 'round' | 'straight' | 'crescent' | 'shark'; long: number; tall: number; color?: string; tip?: string };
  fins: Fin[];
  /** The fin on the side. `turn` is its angle: 0 points at the tail, more points down. */
  sideFin: { x: number; y: number; long: number; wide: number; turn: number; color?: string };
  /** The pair of small fins under the belly. */
  bellyFin?: { x: number; long: number; wide: number; turn?: number; color?: string };
  /** Size of the scales. Without it the skin is smooth. */
  scales?: { size: number; color: string };
  whiskers?: { x: number; y: number; long: number; droop: number }[];
  /** Tiny fins in front of the tail, as mackerels have. */
  finlets?: number;
  /** A long spike on the nose. */
  bill?: number;
  isShark?: boolean;
  markings?: (brush: Brush, body: Body) => void;
}

const dot = (brush: Brush, x: number, y: number, size: number, color: string) => brush.circle(x, y, size, color);

/** A line along the side that follows the body. `at` goes from 0 on the back to 1 on the belly. */
function sideLine(brush: Brush, { top, bottom }: Body, from: number, to: number, at: number, thick: number, color: string, thin = thick): void {
  const steps = 24;
  const edge = (side: number) =>
    Array.from({ length: steps + 1 }, (_, i): [number, number] => {
      const x = from + ((to - from) * i) / steps;
      return [x, top(x) + (bottom(x) - top(x)) * at + (side * (thick + ((thin - thick) * i) / steps)) / 2];
    });
  brush.polygon([...edge(-1), ...edge(1).reverse()], color);
}

/** An upright bar that gets thinner at both ends. `start` and `end` go from 0 on the back to 1 on the belly. */
function bar(brush: Brush, { top, bottom }: Body, x: number, start: number, end: number, wide: number, color: string, lean = 0): void {
  const high = bottom(x) - top(x);
  const from = top(x) + high * start;
  const to = top(x) + high * end;
  const middle = (from + to) / 2;
  brush.ctx.fillStyle = color;
  brush.ctx.beginPath();
  brush.ctx.moveTo(x + lean, from);
  brush.ctx.quadraticCurveTo(x + wide, middle, x - lean, to);
  brush.ctx.quadraticCurveTo(x - wide, middle, x + lean, from);
  brush.ctx.fill();
}

/** A fixed scatter from 0 to 1, so the spots stay in place. */
const spread = (i: number) => {
  const value = Math.sin(i * 91.7 + 4.1) * 9871.3;
  return value - Math.floor(value);
};

export const LOOKS: Record<string, FishLook> = {
  // Seluang: a small, slim rasbora with a dark line from gill to tail.
  sardine: {
    back: '#7d8a58', side: '#c9d0b6', belly: '#f6f6ec', fin: '#dcb878',
    top: [[0.45, 0.034], [0.36, 0.066], [0.22, 0.09], [0.06, 0.094], [-0.12, 0.074], [-0.25, 0.046], [-0.33, 0.036]],
    bottom: [[0.45, 0.032], [0.36, 0.062], [0.22, 0.092], [0.06, 0.098], [-0.12, 0.076], [-0.25, 0.042], [-0.33, 0.034]],
    eye: { x: 0.408, y: -0.008, size: 0.03 }, mouth: { x: 0.462, y: 0.006 }, gill: 0.31,
    tail: { shape: 'forked', long: 0.19, tall: 0.13, tip: '#8a6a45' },
    fins: [
      { on: 'back', from: 0.05, to: -0.05, edge: [[0.48, 0.115], [0.82, 0.075], [1.23, 0.03]] },
      { on: 'belly', from: -0.1, to: -0.2, edge: [[0.53, 0.075], [0.82, 0.045], [1.18, 0.02]] },
    ],
    sideFin: { x: 0.29, y: 0.045, long: 0.13, wide: 0.04, turn: 0.25 },
    bellyFin: { x: 0.08, long: 0.09, wide: 0.036 },
    scales: { size: 0.034, color: '#7f8a6a' },
    markings: (brush, body) => {
      sideLine(brush, body, 0.3, -0.36, 0.42, 0.012, '#e9d08a', 0.014);
      sideLine(brush, body, 0.3, -0.36, 0.5, 0.013, '#2f3b38', 0.026);
    },
  },

  // Lampam: a deep, silver barb with red fins.
  perch: {
    back: '#7f8f86', side: '#d3dad0', belly: '#fbf9f0', fin: '#e0563c',
    top: [[0.46, 0.036], [0.4, 0.075], [0.32, 0.125], [0.2, 0.19], [0.08, 0.215], [-0.06, 0.18], [-0.2, 0.1], [-0.33, 0.052]],
    bottom: [[0.46, 0.038], [0.38, 0.08], [0.26, 0.135], [0.1, 0.172], [-0.06, 0.16], [-0.2, 0.092], [-0.33, 0.05]],
    eye: { x: 0.4, y: -0.022, size: 0.031 }, mouth: { x: 0.455, y: 0.018 }, gill: 0.29,
    tail: { shape: 'forked', long: 0.21, tall: 0.175, tip: '#3a2a2a' },
    fins: [
      { on: 'back', from: 0.1, to: -0.06, edge: [[0.51, 0.15], [0.72, 0.085], [1.18, 0.035]], tip: '#3a2a2a' },
      { on: 'belly', from: -0.12, to: -0.22, edge: [[0.58, 0.115], [0.82, 0.06], [1.18, 0.025]] },
    ],
    sideFin: { x: 0.27, y: 0.07, long: 0.14, wide: 0.045, turn: 0.35, color: '#eda086' },
    bellyFin: { x: 0.1, long: 0.12, wide: 0.05 },
    scales: { size: 0.05, color: '#8a9a92' },
    whiskers: [{ x: 0.462, y: 0.03, long: 0.03, droop: 0.02 }],
  },

  // Puyu: a climbing perch, thick and olive, with fins of short spines.
  bluegill: {
    back: '#4f5532', side: '#8a8a52', belly: '#d9c98c', fin: '#6b6a3e',
    top: [[0.47, 0.05], [0.4, 0.092], [0.3, 0.126], [0.16, 0.148], [0, 0.146], [-0.16, 0.122], [-0.27, 0.088], [-0.33, 0.068]],
    bottom: [[0.47, 0.044], [0.4, 0.084], [0.3, 0.122], [0.16, 0.148], [0, 0.146], [-0.16, 0.12], [-0.27, 0.082], [-0.33, 0.066]],
    eye: { x: 0.41, y: -0.03, size: 0.031, color: '#e59a4a' }, mouth: { x: 0.43, y: 0.03 }, gill: 0.27,
    tail: { shape: 'round', long: 0.16, tall: 0.095 },
    fins: [
      { on: 'back', from: 0.22, to: -0.12, spines: 11, edge: [[0.05, 0.03], [0.3, 0.062], [0.9, 0.055], [1, 0.05]] },
      { on: 'back', from: -0.12, to: -0.29, edge: [[0.05, 0.06], [0.5, 0.088], [1.12, 0.05]] },
      { on: 'belly', from: -0.02, to: -0.16, spines: 6, edge: [[0.05, 0.03], [0.5, 0.05], [1, 0.045]] },
      { on: 'belly', from: -0.16, to: -0.29, edge: [[0.05, 0.05], [0.5, 0.078], [1.12, 0.045]] },
    ],
    sideFin: { x: 0.25, y: 0.045, long: 0.13, wide: 0.06, turn: 0.2 },
    bellyFin: { x: 0.18, long: 0.1, wide: 0.036 },
    scales: { size: 0.044, color: '#474a28' },
    markings: (brush, body) => {
      for (let i = 0; i < 7; i++) bar(brush, body, 0.18 - i * 0.075, 0.05, 0.8, 0.018, 'rgba(48, 52, 26, 0.4)');
      dot(brush, -0.3, 0, 0.026, '#2b2d1a');
      dot(brush, 0.262, -0.02, 0.016, '#2b2d1a');
    },
  },

  // Kalui: a giant gourami, tall as a plate, with a small mouth and a long thread under its chest.
  carp: {
    back: '#6d625c', side: '#b7a08d', belly: '#ecd6b8', fin: '#97806f',
    top: [[0.46, 0.046], [0.4, 0.1], [0.32, 0.17], [0.2, 0.236], [0.05, 0.262], [-0.1, 0.24], [-0.23, 0.168], [-0.33, 0.082]],
    bottom: [[0.46, 0.042], [0.4, 0.09], [0.3, 0.158], [0.16, 0.216], [0, 0.236], [-0.14, 0.21], [-0.25, 0.146], [-0.33, 0.078]],
    nose: -0.01, eye: { x: 0.395, y: -0.045, size: 0.029, color: '#e8b264' }, mouth: { x: 0.45, y: 0.012, lips: true }, gill: 0.25,
    tail: { shape: 'round', long: 0.16, tall: 0.12 },
    fins: [
      { on: 'back', from: 0.06, to: -0.12, spines: 9, edge: [[0.05, 0.025], [0.5, 0.055], [1, 0.075]] },
      { on: 'back', from: -0.12, to: -0.3, edge: [[0, 0.075], [0.6, 0.115], [1.2, 0.055]] },
      { on: 'belly', from: 0.1, to: -0.31, edge: [[0.05, 0.03], [0.4, 0.06], [0.8, 0.115], [1.08, 0.06]] },
    ],
    sideFin: { x: 0.22, y: 0.05, long: 0.17, wide: 0.07, turn: 0.15 },
    bellyFin: { x: 0.2, long: 0.33, wide: 0.012, turn: 0.6 },
    scales: { size: 0.056, color: '#5b4f49' },
    markings: (brush, body) => {
      for (let i = 0; i < 6; i++) bar(brush, body, 0.18 - i * 0.085, 0, 0.75, 0.016, 'rgba(70, 58, 52, 0.28)');
    },
  },

  // Tengas: a bronze mahseer, slimmer than the Kelah.
  trout: {
    back: '#5d6138', side: '#b0a266', belly: '#f1e6bd', fin: '#8f7a4c',
    top: [[0.46, 0.036], [0.38, 0.078], [0.26, 0.116], [0.1, 0.134], [-0.08, 0.112], [-0.22, 0.07], [-0.33, 0.046]],
    bottom: [[0.46, 0.036], [0.38, 0.07], [0.26, 0.102], [0.1, 0.122], [-0.08, 0.108], [-0.22, 0.066], [-0.33, 0.044]],
    nose: 0.008, eye: { x: 0.392, y: -0.022, size: 0.025 }, mouth: { x: 0.44, y: 0.035, lips: true }, gill: 0.27,
    tail: { shape: 'forked', long: 0.2, tall: 0.145 },
    fins: [
      { on: 'back', from: 0.1, to: -0.04, edge: [[0.48, 0.13], [0.72, 0.08], [1.18, 0.035]] },
      { on: 'belly', from: -0.14, to: -0.22, edge: [[0.68, 0.1], [0.97, 0.065], [1.23, 0.025]] },
    ],
    sideFin: { x: 0.25, y: 0.062, long: 0.13, wide: 0.05, turn: 0.3 },
    bellyFin: { x: 0.06, long: 0.1, wide: 0.046 },
    scales: { size: 0.056, color: '#6b6536' },
    whiskers: [{ x: 0.47, y: 0.03, long: 0.045, droop: 0.035 }, { x: 0.44, y: 0.042, long: 0.045, droop: 0.04 }],
  },

  // Sebarau: a hampala barb. A strong hunter with a big mouth and one black bar.
  'largemouth-bass': {
    back: '#6d8068', side: '#cdd5bd', belly: '#f7f6ea', fin: '#dd6a3c',
    top: [[0.46, 0.034], [0.38, 0.07], [0.26, 0.112], [0.1, 0.138], [-0.06, 0.122], [-0.2, 0.078], [-0.33, 0.048]],
    bottom: [[0.46, 0.048], [0.38, 0.082], [0.26, 0.112], [0.1, 0.13], [-0.06, 0.116], [-0.2, 0.074], [-0.33, 0.046]],
    eye: { x: 0.4, y: -0.022, size: 0.026 }, mouth: { x: 0.405, y: 0.036 }, gill: 0.265,
    tail: { shape: 'forked', long: 0.21, tall: 0.155, tip: '#2a2626' },
    fins: [
      { on: 'back', from: 0.08, to: -0.05, edge: [[0.48, 0.135], [0.72, 0.08], [1.18, 0.035]], tip: '#2a2626' },
      { on: 'belly', from: -0.13, to: -0.22, edge: [[0.58, 0.095], [0.92, 0.05], [1.18, 0.022]] },
    ],
    sideFin: { x: 0.245, y: 0.06, long: 0.13, wide: 0.045, turn: 0.3, color: '#eea583' },
    bellyFin: { x: 0.07, long: 0.11, wide: 0.046 },
    scales: { size: 0.05, color: '#84937c' },
    markings: (brush, body) => {
      bar(brush, body, 0.015, 0, 0.78, 0.034, '#232d2a', 0.01);
      dot(brush, 0.375, 0.055, 0.009, 'rgba(35, 45, 42, 0.7)');
    },
  },

  // Patin: a smooth river catfish with a flat head and a high fin like a shark's.
  catfish: {
    back: '#4b5c6c', side: '#93a2ac', belly: '#f7f6f1', fin: '#5f6d78',
    top: [[0.47, 0.026], [0.4, 0.05], [0.3, 0.088], [0.16, 0.122], [0, 0.118], [-0.16, 0.078], [-0.27, 0.046], [-0.33, 0.038]],
    bottom: [[0.47, 0.036], [0.4, 0.066], [0.3, 0.1], [0.16, 0.134], [0.02, 0.134], [-0.14, 0.09], [-0.26, 0.046], [-0.33, 0.036]],
    nose: 0.016, eye: { x: 0.405, y: 0.014, size: 0.024 }, mouth: { x: 0.435, y: 0.04 }, gill: 0.29,
    tail: { shape: 'forked', long: 0.22, tall: 0.16 },
    fins: [
      { on: 'back', from: 0.2, to: 0.11, edge: [[0.68, 0.15], [0.97, 0.085], [1.38, 0.03]] },
      { on: 'back', from: -0.2, to: -0.24, edge: [[0.5, 0.032], [1.5, 0.026]] },
      { on: 'belly', from: -0.04, to: -0.28, edge: [[0.08, 0.075], [0.4, 0.062], [1.04, 0.022]] },
    ],
    sideFin: { x: 0.27, y: 0.07, long: 0.15, wide: 0.045, turn: 0.3 },
    bellyFin: { x: 0.03, long: 0.08, wide: 0.034 },
    whiskers: [{ x: 0.46, y: 0.022, long: 0.08, droop: 0.03 }, { x: 0.44, y: 0.046, long: 0.055, droop: 0.045 }],
    markings: (brush, body) => sideLine(brush, body, 0.26, -0.33, 0.36, 0.01, 'rgba(240, 246, 248, 0.45)', 0.014),
  },

  // Toman: a giant snakehead. Long as a log, with a flat head and a wide, toothy mouth.
  pike: {
    back: '#27363f', side: '#4c6470', belly: '#ece8d8', fin: '#2f424c',
    top: [[0.48, 0.028], [0.42, 0.046], [0.32, 0.066], [0.18, 0.084], [0, 0.088], [-0.18, 0.076], [-0.33, 0.052]],
    bottom: [[0.48, 0.034], [0.42, 0.056], [0.32, 0.076], [0.18, 0.088], [0, 0.09], [-0.18, 0.074], [-0.33, 0.05]],
    eye: { x: 0.42, y: -0.018, size: 0.02, color: '#d98f4a' }, mouth: { x: 0.375, y: 0.028, teeth: true }, gill: 0.235,
    tail: { shape: 'round', long: 0.17, tall: 0.082 },
    fins: [
      { on: 'back', from: 0.18, to: -0.3, edge: [[0.03, 0.04], [0.2, 0.058], [0.85, 0.068], [1.06, 0.036]] },
      { on: 'belly', from: -0.02, to: -0.3, edge: [[0.04, 0.038], [0.3, 0.05], [0.85, 0.058], [1.08, 0.03]] },
    ],
    sideFin: { x: 0.215, y: 0.025, long: 0.12, wide: 0.062, turn: 0.2 },
    bellyFin: { x: 0.14, long: 0.075, wide: 0.032 },
    scales: { size: 0.032, color: '#1c2930' },
    markings: (brush, body) => {
      for (let i = 0; i < 9; i++) {
        const x = 0.2 - i * 0.063;
        const y = (body.top(x) + body.bottom(x)) / 2;
        brush.ellipse(x, y + 0.004, 0.03, 0.021 + 0.007 * (i % 2), '#141d22');
        brush.ellipse(x - 0.03, y + 0.036, 0.018, 0.013, 'rgba(20, 29, 34, 0.75)');
      }
      for (let i = 0; i < 24; i++) dot(brush, 0.22 - i * 0.024, body.top(0.22 - i * 0.024) * (0.35 + spread(i) * 0.45), 0.004, 'rgba(206, 224, 220, 0.6)');
      sideLine(brush, body, 0.42, 0.22, 0.42, 0.01, '#141d22', 0.018);
    },
  },

  // Tapah: a huge flat-headed catfish with a long mouth, long whiskers and a fin along its whole belly.
  sturgeon: {
    back: '#4b5247', side: '#8b9184', belly: '#e6e3d2', fin: '#5d6459',
    top: [[0.48, 0.026], [0.42, 0.046], [0.32, 0.066], [0.2, 0.09], [0.06, 0.098], [-0.1, 0.08], [-0.24, 0.05], [-0.33, 0.03]],
    bottom: [[0.48, 0.038], [0.42, 0.074], [0.32, 0.116], [0.2, 0.142], [0.08, 0.134], [-0.08, 0.09], [-0.22, 0.05], [-0.33, 0.028]],
    nose: -0.012, eye: { x: 0.385, y: -0.012, size: 0.016 }, mouth: { x: 0.345, y: 0.026, teeth: true }, gill: 0.235,
    tail: { shape: 'forked', long: 0.17, tall: 0.1 },
    fins: [
      { on: 'back', from: 0.13, to: 0.085, edge: [[0.4, 0.082], [1, 0.05], [1.5, 0.015]] },
      { on: 'belly', from: 0.07, to: -0.32, edge: [[0.03, 0.055], [0.25, 0.075], [0.8, 0.066], [1.02, 0.03]] },
    ],
    sideFin: { x: 0.225, y: 0.06, long: 0.12, wide: 0.052, turn: 0.35 },
    bellyFin: { x: 0.11, long: 0.05, wide: 0.028 },
    whiskers: [{ x: 0.455, y: 0, long: 0.3, droop: 0.13 }, { x: 0.42, y: 0.062, long: 0.07, droop: 0.05 }],
    markings: (brush, body) => {
      for (let i = 0; i < 16; i++) {
        const x = 0.2 - i * 0.034;
        brush.ellipse(x, body.top(x) * (0.15 + spread(i + 30) * 0.7), 0.017 + spread(i) * 0.014, 0.01, 'rgba(50, 56, 46, 0.35)');
      }
    },
  },

  // Kelah: the king of the river. Golden, with scales as big as coins, thick lips and red fins.
  'golden-koi': {
    back: '#8f6a24', side: '#dba63c', belly: '#fbe9b4', fin: '#d9512f',
    top: [[0.465, 0.038], [0.39, 0.082], [0.28, 0.13], [0.12, 0.16], [-0.04, 0.142], [-0.18, 0.092], [-0.33, 0.054]],
    bottom: [[0.465, 0.04], [0.39, 0.08], [0.28, 0.116], [0.12, 0.142], [-0.04, 0.132], [-0.18, 0.086], [-0.33, 0.052]],
    nose: 0.01, eye: { x: 0.392, y: -0.026, size: 0.026 }, mouth: { x: 0.435, y: 0.042, lips: true }, gill: 0.265,
    tail: { shape: 'forked', long: 0.22, tall: 0.17 },
    fins: [
      { on: 'back', from: 0.12, to: -0.03, edge: [[0.48, 0.15], [0.72, 0.09], [1.18, 0.04]] },
      { on: 'belly', from: -0.14, to: -0.23, edge: [[0.68, 0.12], [0.97, 0.075], [1.23, 0.025]] },
    ],
    sideFin: { x: 0.245, y: 0.072, long: 0.14, wide: 0.055, turn: 0.3 },
    bellyFin: { x: 0.06, long: 0.115, wide: 0.052 },
    scales: { size: 0.066, color: '#96631c' },
    whiskers: [{ x: 0.475, y: 0.034, long: 0.05, droop: 0.045 }, { x: 0.44, y: 0.05, long: 0.05, droop: 0.05 }],
  },

  // Selar kuning: a small scad with a bright yellow stripe and tail.
  clownfish: {
    back: '#4f8798', side: '#c4dade', belly: '#fbfbf5', fin: '#e9c95c',
    top: [[0.46, 0.036], [0.38, 0.076], [0.26, 0.114], [0.1, 0.13], [-0.06, 0.106], [-0.2, 0.054], [-0.33, 0.024]],
    bottom: [[0.46, 0.038], [0.38, 0.078], [0.26, 0.118], [0.1, 0.136], [-0.06, 0.108], [-0.2, 0.054], [-0.33, 0.024]],
    eye: { x: 0.4, y: -0.014, size: 0.034 }, mouth: { x: 0.45, y: 0.016 }, gill: 0.28,
    tail: { shape: 'forked', long: 0.2, tall: 0.15, color: '#f0bd2a' },
    fins: [
      { on: 'back', from: 0.18, to: 0.07, spines: 6, edge: [[0.1, 0.06], [0.45, 0.085], [1, 0.02]] },
      { on: 'back', from: 0.06, to: -0.28, edge: [[0.08, 0.085], [0.25, 0.045], [1.02, 0.02]] },
      { on: 'belly', from: 0, to: -0.28, edge: [[0.08, 0.075], [0.28, 0.04], [1.02, 0.02]] },
    ],
    sideFin: { x: 0.27, y: 0.03, long: 0.2, wide: 0.036, turn: 0.22 },
    bellyFin: { x: 0.18, long: 0.08, wide: 0.034, color: '#f6f3e4' },
    markings: (brush, body) => {
      sideLine(brush, body, 0.37, -0.36, 0.37, 0.028, '#f2be22', 0.022);
      dot(brush, 0.275, -0.035, 0.015, '#22343c');
      for (let i = 0; i < 9; i++) brush.polygon([[-0.13 - i * 0.022, -0.008], [-0.155 - i * 0.022, 0], [-0.13 - i * 0.022, 0.008]], 'rgba(70, 110, 120, 0.55)');
    },
  },

  // Kembung: a short, round mackerel with dark spots and two fins on its back.
  'blue-tang': {
    back: '#2f7f8c', side: '#b9d5d2', belly: '#fbfaf3', fin: '#8f9a78',
    top: [[0.46, 0.032], [0.38, 0.07], [0.26, 0.112], [0.1, 0.132], [-0.06, 0.112], [-0.2, 0.058], [-0.33, 0.02]],
    bottom: [[0.46, 0.036], [0.38, 0.078], [0.26, 0.122], [0.1, 0.142], [-0.06, 0.116], [-0.2, 0.058], [-0.33, 0.02]],
    eye: { x: 0.392, y: -0.014, size: 0.029 }, mouth: { x: 0.405, y: 0.028 }, gill: 0.255,
    tail: { shape: 'forked', long: 0.19, tall: 0.155, color: '#b9a94e', tip: '#5b5a34' },
    fins: [
      { on: 'back', from: 0.17, to: 0.04, spines: 8, edge: [[0.08, 0.075], [0.4, 0.07], [1, 0.012]] },
      { on: 'back', from: -0.02, to: -0.12, edge: [[0.53, 0.055], [0.82, 0.032], [1.18, 0.015]] },
      { on: 'belly', from: -0.02, to: -0.12, edge: [[0.53, 0.05], [0.82, 0.03], [1.18, 0.015]], color: '#d9d8c2' },
    ],
    finlets: 5,
    sideFin: { x: 0.24, y: 0.015, long: 0.12, wide: 0.036, turn: 0.15 },
    bellyFin: { x: 0.16, long: 0.075, wide: 0.032, color: '#e9e6d2' },
    markings: (brush, body) => {
      sideLine(brush, body, 0.25, -0.33, 0.33, 0.009, '#d2b956', 0.012);
      sideLine(brush, body, 0.25, -0.3, 0.46, 0.006, 'rgba(210, 185, 86, 0.6)', 0.008);
      for (let i = 0; i < 9; i++) {
        const x = 0.2 - i * 0.048;
        dot(brush, x, body.top(x) * 0.72, 0.0095, '#123f4c');
        if (i % 2 === 0) dot(brush, x - 0.02, body.top(x) * 0.44, 0.008, '#123f4c');
      }
      dot(brush, 0.225, 0.035, 0.013, '#1d3c44');
    },
  },

  // Jenahak: a golden snapper with a dark mark below the rear of its back fin.
  parrotfish: {
    back: '#8c5138', side: '#d69c70', belly: '#fae6d0', fin: '#c4623f',
    top: [[0.46, 0.05], [0.39, 0.11], [0.3, 0.17], [0.18, 0.2], [0.02, 0.192], [-0.14, 0.146], [-0.25, 0.088], [-0.33, 0.062]],
    bottom: [[0.46, 0.05], [0.38, 0.09], [0.26, 0.128], [0.1, 0.14], [-0.06, 0.128], [-0.2, 0.086], [-0.33, 0.058]],
    nose: 0.02, eye: { x: 0.375, y: -0.05, size: 0.029, color: '#e0893e' }, mouth: { x: 0.4, y: 0.05, teeth: true }, gill: 0.235,
    tail: { shape: 'straight', long: 0.18, tall: 0.135 },
    fins: [
      { on: 'back', from: 0.24, to: -0.08, spines: 10, edge: [[0.05, 0.04], [0.3, 0.09], [0.6, 0.075], [1, 0.05]] },
      { on: 'back', from: -0.08, to: -0.25, edge: [[0.03, 0.055], [0.55, 0.085], [1.12, 0.035]] },
      { on: 'belly', from: -0.1, to: -0.22, edge: [[0.2, 0.085], [0.65, 0.082], [1.15, 0.03]] },
    ],
    sideFin: { x: 0.22, y: 0.045, long: 0.2, wide: 0.055, turn: 0.25 },
    bellyFin: { x: 0.18, long: 0.13, wide: 0.05 },
    scales: { size: 0.042, color: '#9a5c3c' },
    markings: (brush) => brush.ellipse(-0.115, -0.07, 0.042, 0.03, 'rgba(48, 30, 28, 0.82)'),
  },

  // Alu-alu: a barracuda. A long arrow with a jutting jaw and teeth.
  barracuda: {
    back: '#4a6a76', side: '#a9bfc3', belly: '#f5f6f1', fin: '#4f646c',
    top: [[0.48, 0.012], [0.4, 0.03], [0.28, 0.052], [0.12, 0.068], [-0.06, 0.066], [-0.2, 0.05], [-0.33, 0.034]],
    bottom: [[0.49, 0.022], [0.4, 0.042], [0.28, 0.056], [0.12, 0.068], [-0.06, 0.066], [-0.2, 0.048], [-0.33, 0.032]],
    nose: 0.012, eye: { x: 0.355, y: -0.012, size: 0.021 }, mouth: { x: 0.38, y: 0.014, teeth: true }, gill: 0.235,
    tail: { shape: 'forked', long: 0.19, tall: 0.13, tip: '#28383e' },
    fins: [
      { on: 'back', from: 0.1, to: 0.02, spines: 5, edge: [[0.1, 0.055], [0.4, 0.06], [1, 0.012]] },
      { on: 'back', from: -0.14, to: -0.23, edge: [[0.53, 0.085], [0.82, 0.045], [1.23, 0.02]] },
      { on: 'belly', from: -0.14, to: -0.23, edge: [[0.53, 0.08], [0.82, 0.042], [1.23, 0.02]] },
    ],
    sideFin: { x: 0.22, y: 0.02, long: 0.09, wide: 0.032, turn: 0.2 },
    bellyFin: { x: 0.12, long: 0.065, wide: 0.028 },
    scales: { size: 0.024, color: '#7b959c' },
    markings: (brush, body) => {
      for (let i = 0; i < 15; i++) bar(brush, body, 0.19 - i * 0.034, 0, 0.52, 0.008, 'rgba(38, 60, 70, 0.6)', 0.006);
      for (const [x, y] of [[-0.12, 0.034], [-0.17, 0.028], [-0.2, 0.034], [-0.24, 0.02], [-0.04, 0.042]] as const) brush.ellipse(x, y, 0.011, 0.007, '#26343a');
    },
  },

  // Tenggiri: a Spanish mackerel. Fast and slim, with thin wavy bars and a crescent tail.
  'mahi-mahi': {
    back: '#3a6480', side: '#b4c6ce', belly: '#f8f8f4', fin: '#40586a',
    top: [[0.47, 0.022], [0.4, 0.048], [0.28, 0.08], [0.12, 0.098], [-0.04, 0.09], [-0.18, 0.054], [-0.28, 0.024], [-0.33, 0.016]],
    bottom: [[0.47, 0.026], [0.4, 0.054], [0.28, 0.084], [0.12, 0.1], [-0.04, 0.092], [-0.18, 0.054], [-0.28, 0.024], [-0.33, 0.016]],
    eye: { x: 0.385, y: -0.014, size: 0.022 }, mouth: { x: 0.385, y: 0.024, teeth: true }, gill: 0.255,
    tail: { shape: 'crescent', long: 0.2, tall: 0.18 },
    fins: [
      { on: 'back', from: 0.2, to: -0.02, spines: 13, edge: [[0.05, 0.05], [0.3, 0.052], [1, 0.02]] },
      { on: 'back', from: -0.03, to: -0.12, edge: [[0.68, 0.09], [0.92, 0.04], [1.23, 0.018]] },
      { on: 'belly', from: -0.04, to: -0.13, edge: [[0.68, 0.085], [0.92, 0.038], [1.23, 0.018]] },
    ],
    finlets: 7,
    sideFin: { x: 0.24, y: 0.01, long: 0.12, wide: 0.036, turn: 0.15 },
    bellyFin: { x: 0.18, long: 0.05, wide: 0.022 },
    markings: (brush, body) => {
      for (let i = 0; i < 19; i++) {
        const x = 0.22 - i * 0.027;
        const high = body.bottom(x) - body.top(x);
        const start = body.top(x) + high * 0.24;
        const end = body.top(x) + high * (0.74 + 0.08 * (i % 2));
        const middle = (start + end) / 2;
        brush.curve({ x, y: start }, { x: x + 0.012, y: (start + middle) / 2 }, { x: x - 0.002, y: middle }, 0.0075, 'rgba(48, 78, 98, 0.75)');
        brush.curve({ x: x - 0.002, y: middle }, { x: x - 0.014, y: (end + middle) / 2 }, { x, y: end }, 0.0075, 'rgba(48, 78, 98, 0.75)');
      }
    },
  },

  // Layaran: a sailfish, with a tall spotted sail and a sword for a nose.
  sailfish: {
    back: '#1f3f78', side: '#7f9fc0', belly: '#f1f5f5', fin: '#2f4f9a',
    top: [[0.44, 0.022], [0.38, 0.044], [0.28, 0.074], [0.14, 0.086], [-0.02, 0.076], [-0.18, 0.044], [-0.28, 0.022], [-0.33, 0.017]],
    bottom: [[0.44, 0.022], [0.38, 0.044], [0.28, 0.072], [0.14, 0.084], [-0.02, 0.074], [-0.18, 0.042], [-0.28, 0.022], [-0.33, 0.017]],
    eye: { x: 0.365, y: -0.01, size: 0.022 }, mouth: { x: 0.36, y: 0.018 }, gill: 0.24,
    tail: { shape: 'crescent', long: 0.2, tall: 0.2 },
    fins: [
      { on: 'back', from: 0.27, to: -0.16, edge: [[0.02, 0.1], [0.12, 0.15], [0.4, 0.22], [0.66, 0.245], [0.86, 0.19], [1.02, 0.06]] },
      { on: 'back', from: -0.21, to: -0.26, edge: [[0.4, 0.034], [1.4, 0.022]] },
      { on: 'belly', from: -0.06, to: -0.15, edge: [[0.68, 0.075], [0.92, 0.035], [1.18, 0.015]] },
      { on: 'belly', from: -0.21, to: -0.26, edge: [[0.4, 0.032], [1.4, 0.02]] },
    ],
    sideFin: { x: 0.22, y: 0.035, long: 0.15, wide: 0.034, turn: 0.2 },
    bellyFin: { x: 0.2, long: 0.22, wide: 0.012, turn: 0.45 },
    bill: 0.15,
    markings: (brush, body) => {
      for (let i = 0; i < 11; i++) {
        const x = 0.2 - i * 0.042;
        for (let d = 0; d < 4; d++) dot(brush, x, body.top(x) + (body.bottom(x) - body.top(x)) * (0.14 + d * 0.14), 0.005, 'rgba(178, 214, 244, 0.85)');
      }
    },
  },

  // Cencaru: a torpedo scad. Round and hard, with armour plates along its tail.
  herring: {
    back: '#3f727c', side: '#abc2bd', belly: '#f8f7ee', fin: '#a39a5c',
    top: [[0.465, 0.032], [0.38, 0.066], [0.26, 0.096], [0.1, 0.11], [-0.06, 0.096], [-0.2, 0.05], [-0.33, 0.02]],
    bottom: [[0.465, 0.034], [0.38, 0.068], [0.26, 0.098], [0.1, 0.112], [-0.06, 0.096], [-0.2, 0.05], [-0.33, 0.02]],
    eye: { x: 0.395, y: -0.012, size: 0.031 }, mouth: { x: 0.435, y: 0.022 }, gill: 0.26,
    tail: { shape: 'forked', long: 0.2, tall: 0.155, tip: '#4a4a32' },
    fins: [
      { on: 'back', from: 0.18, to: 0.07, spines: 7, edge: [[0.1, 0.055], [0.45, 0.07], [1, 0.015]] },
      { on: 'back', from: 0.05, to: -0.14, edge: [[0.1, 0.075], [0.35, 0.036], [1.02, 0.018]] },
      { on: 'belly', from: -0.01, to: -0.14, edge: [[0.45, 0.065], [0.67, 0.032], [1.1, 0.018]] },
    ],
    finlets: 7,
    sideFin: { x: 0.25, y: 0.02, long: 0.22, wide: 0.036, turn: 0.18 },
    bellyFin: { x: 0.18, long: 0.08, wide: 0.032, color: '#ece8d2' },
    markings: (brush) => {
      dot(brush, 0.255, -0.036, 0.016, '#15292e');
      for (let i = 0; i < 13; i++) {
        const x = 0.03 - i * 0.028;
        const size = 0.011 + Math.sin((i / 12) * Math.PI) * 0.011;
        brush.polygon([[x + 0.02, -size], [x - 0.012, 0], [x + 0.02, size]], i % 2 ? '#8ea9a6' : '#cbd8d2');
        brush.line({ x: x + 0.02, y: -size }, { x: x - 0.012, y: 0 }, 0.0035, 'rgba(40, 70, 76, 0.6)');
      }
    },
  },

  // Kerapu: a grouper. Thick, with a huge mouth, a round tail and orange spots all over.
  cod: {
    back: '#5d4836', side: '#a08362', belly: '#ddcaa8', fin: '#7a5f47',
    top: [[0.47, 0.042], [0.4, 0.082], [0.3, 0.126], [0.16, 0.158], [0, 0.158], [-0.16, 0.122], [-0.26, 0.086], [-0.33, 0.07]],
    bottom: [[0.48, 0.05], [0.41, 0.098], [0.3, 0.14], [0.16, 0.162], [0, 0.152], [-0.16, 0.112], [-0.26, 0.078], [-0.33, 0.066]],
    nose: 0.012, eye: { x: 0.385, y: -0.044, size: 0.025, color: '#d99a4c' }, mouth: { x: 0.35, y: 0.058, lips: true }, gill: 0.21,
    tail: { shape: 'round', long: 0.18, tall: 0.115 },
    fins: [
      { on: 'back', from: 0.23, to: -0.08, spines: 11, edge: [[0.05, 0.035], [0.25, 0.072], [0.7, 0.062], [1, 0.05]] },
      { on: 'back', from: -0.08, to: -0.27, edge: [[0.02, 0.055], [0.55, 0.095], [1.14, 0.05]] },
      { on: 'belly', from: -0.1, to: -0.24, edge: [[0.12, 0.06], [0.6, 0.092], [1.2, 0.045]] },
    ],
    sideFin: { x: 0.2, y: 0.05, long: 0.16, wide: 0.1, turn: 0.25 },
    bellyFin: { x: 0.17, long: 0.11, wide: 0.05 },
    scales: { size: 0.026, color: '#6b543f' },
    markings: (brush, body) => {
      for (const [i, x] of [0.16, 0.05, -0.07, -0.18, -0.29].entries()) bar(brush, body, x, 0, 0.92, 0.045, 'rgba(62, 44, 32, 0.4)', i % 2 ? 0.02 : 0.03);
      for (let i = 0; i < 85; i++) {
        const x = 0.45 - spread(i) * 0.79;
        const y = body.top(x) + (body.bottom(x) - body.top(x)) * (0.06 + spread(i + 200) * 0.84);
        dot(brush, x, y, 0.0055 + spread(i + 400) * 0.0035, '#c8622e');
      }
    },
  },

  // Siakap: a barramundi. The head dips before a high back, and the tail is round.
  'arctic-char': {
    back: '#5f6d5c', side: '#c0c6b2', belly: '#faf7ea', fin: '#5a5a4e',
    top: [[0.46, 0.028], [0.39, 0.048], [0.31, 0.078], [0.21, 0.138], [0.09, 0.166], [-0.06, 0.15], [-0.2, 0.094], [-0.33, 0.062]],
    bottom: [[0.47, 0.046], [0.39, 0.08], [0.28, 0.112], [0.12, 0.13], [-0.04, 0.122], [-0.2, 0.08], [-0.33, 0.058]],
    nose: 0.01, eye: { x: 0.39, y: -0.016, size: 0.024, color: '#e6b454' }, mouth: { x: 0.36, y: 0.046 }, gill: 0.235,
    tail: { shape: 'round', long: 0.18, tall: 0.115 },
    fins: [
      { on: 'back', from: 0.17, to: 0, spines: 7, edge: [[0.08, 0.045], [0.35, 0.112], [0.65, 0.08], [1, 0.02]] },
      { on: 'back', from: -0.02, to: -0.2, edge: [[0.08, 0.07], [0.45, 0.092], [1.12, 0.04]] },
      { on: 'belly', from: -0.11, to: -0.21, edge: [[0.2, 0.07], [0.6, 0.082], [1.2, 0.035]] },
    ],
    sideFin: { x: 0.22, y: 0.045, long: 0.12, wide: 0.055, turn: 0.25 },
    bellyFin: { x: 0.14, long: 0.11, wide: 0.048 },
    scales: { size: 0.046, color: '#85907c' },
  },

  // Gerepoh: a giant trevally. Silver and tall, with a steep forehead and fins like blades.
  wolffish: {
    back: '#4d5f6a', side: '#b3c1c5', belly: '#f7f8f4', fin: '#3b474e',
    top: [[0.475, 0.07], [0.43, 0.136], [0.34, 0.194], [0.2, 0.224], [0.04, 0.206], [-0.12, 0.138], [-0.25, 0.054], [-0.33, 0.026]],
    bottom: [[0.47, 0.05], [0.4, 0.096], [0.28, 0.144], [0.12, 0.172], [-0.02, 0.164], [-0.15, 0.108], [-0.26, 0.046], [-0.33, 0.024]],
    nose: 0.016, eye: { x: 0.4, y: -0.052, size: 0.029 }, mouth: { x: 0.405, y: 0.052, lips: true }, gill: 0.25,
    tail: { shape: 'crescent', long: 0.21, tall: 0.2 },
    fins: [
      { on: 'back', from: 0.2, to: 0.09, spines: 6, edge: [[0.1, 0.035], [0.5, 0.055], [1, 0.012]] },
      { on: 'back', from: 0.06, to: -0.27, edge: [[0.12, 0.145], [0.24, 0.055], [0.5, 0.03], [1.02, 0.018]] },
      { on: 'belly', from: -0.02, to: -0.27, edge: [[0.18, 0.13], [0.32, 0.05], [0.6, 0.028], [1.02, 0.018]] },
    ],
    sideFin: { x: 0.245, y: 0.04, long: 0.29, wide: 0.044, turn: 0.28 },
    bellyFin: { x: 0.18, long: 0.09, wide: 0.036 },
    markings: (brush, body) => {
      for (let i = 0; i < 40; i++) {
        const x = 0.22 - spread(i + 50) * 0.42;
        dot(brush, x, body.top(x) * (0.05 + spread(i + 90) * 0.85), 0.0028, 'rgba(30, 40, 46, 0.6)');
      }
      for (let i = 0; i < 9; i++) brush.polygon([[-0.1 - i * 0.026, -0.011], [-0.13 - i * 0.026, 0], [-0.1 - i * 0.026, 0.011]], i % 2 ? '#5b6b74' : '#46555d');
    },
  },

  // Jerung harimau: a tiger shark. A blunt, square head and stripes that fade towards the belly.
  'greenland-shark': {
    back: '#4f6266', side: '#8d9c9b', belly: '#f3f2ea', fin: '#566a6e',
    top: [[0.47, 0.034], [0.4, 0.058], [0.28, 0.082], [0.12, 0.098], [-0.04, 0.084], [-0.2, 0.046], [-0.33, 0.026]],
    bottom: [[0.48, 0.03], [0.41, 0.05], [0.28, 0.072], [0.12, 0.084], [-0.04, 0.07], [-0.2, 0.036], [-0.33, 0.022]],
    nose: -0.002, eye: { x: 0.42, y: -0.012, size: 0.015, color: '#cfd6cf' }, mouth: { x: 0.375, y: 0.05, teeth: true }, gill: 0.27,
    tail: { shape: 'shark', long: 0.24, tall: 0.24 },
    fins: [
      { on: 'back', from: 0.16, to: 0, edge: [[0.3, 0.06], [0.72, 0.135], [0.84, 0.13], [0.86, 0.07], [1.1, 0.018]] },
      { on: 'back', from: -0.2, to: -0.25, edge: [[0.5, 0.026], [1, 0.045], [1.3, 0.015]] },
      { on: 'belly', from: -0.19, to: -0.24, edge: [[0.5, 0.024], [1, 0.044], [1.3, 0.014]] },
    ],
    sideFin: { x: 0.2, y: 0.046, long: 0.21, wide: 0.075, turn: 0.72 },
    bellyFin: { x: -0.07, long: 0.07, wide: 0.036 },
    isShark: true,
    markings: (brush, body) => {
      for (let i = 0; i < 13; i++) bar(brush, body, 0.18 - i * 0.041, 0, 0.62 - 0.1 * (i % 3), 0.0125, 'rgba(34, 48, 52, 0.62)', 0.004);
    },
  },
};
