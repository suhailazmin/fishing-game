import type { Brush } from './brush';

/** How the look of a fish is written down, and helpers for its markings. `fishArt.ts` draws them. */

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
  tail: { shape: 'forked' | 'round' | 'straight' | 'crescent' | 'shark' | 'point'; long: number; tall: number; color?: string; tip?: string };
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
  /** The spike is a flat saw with teeth on both sides. */
  isSaw?: boolean;
  isShark?: boolean;
  /** A wide head with an eye at each end. Only the near one shows. */
  hammer?: boolean;
  /** Flatfish have both eyes on one side. */
  secondEye?: { x: number; y: number };
  /** Loose threads that trail behind some fins, each from one point to another. */
  threads?: [fromX: number, fromY: number, toX: number, toY: number][];
  markings?: (brush: Brush, body: Body) => void;
}

export const dot = (brush: Brush, x: number, y: number, size: number, color: string) => brush.circle(x, y, size, color);

/** A line along the side that follows the body. `at` goes from 0 on the back to 1 on the belly. */
export function sideLine(brush: Brush, { top, bottom }: Body, from: number, to: number, at: number, thick: number, color: string, thin = thick): void {
  const steps = 24;
  const edge = (side: number) =>
    Array.from({ length: steps + 1 }, (_, i): [number, number] => {
      const x = from + ((to - from) * i) / steps;
      return [x, top(x) + (bottom(x) - top(x)) * at + (side * (thick + ((thin - thick) * i) / steps)) / 2];
    });
  brush.polygon([...edge(-1), ...edge(1).reverse()], color);
}

/** An upright bar that gets thinner at both ends. `start` and `end` go from 0 on the back to 1 on the belly. */
export function bar(brush: Brush, { top, bottom }: Body, x: number, start: number, end: number, wide: number, color: string, lean = 0): void {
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
export const spread = (i: number) => {
  const value = Math.sin(i * 91.7 + 4.1) * 9871.3;
  return value - Math.floor(value);
};

/** Spots scattered over the side. `low` is how far down they go: 1 reaches the belly. */
export function spots(brush: Brush, { top, bottom }: Body, count: number, low: number, size: number, color: string, from = 0.42, to = -0.32): void {
  for (let i = 0; i < count; i++) {
    const x = from + (to - from) * spread(i + 7);
    dot(brush, x, top(x) + (bottom(x) - top(x)) * (0.05 + spread(i + 211) * (low - 0.05)), size * (0.75 + spread(i + 409) * 0.5), color);
  }
}
