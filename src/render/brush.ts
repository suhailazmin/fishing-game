import { css, type Rgb } from './daylight';
import { say } from '../language';
import { isInside, type Box, type Point } from './layout';
import { COLORS, FONT } from './theme';

/** Small drawing helpers shared by every part of the picture. Texts are drawn in the player's language. */
export class Brush {
  /** The mouse and the press now going on, in pixels of the canvas. Null where nothing can be pressed. */
  pointer: { at: Point | null; pressed: Point | null } | null = null;
  /** True once the mouse is over something that was drawn with `button`. */
  isOverButton = false;

  constructor(readonly ctx: CanvasRenderingContext2D) {}

  /** A rounded box that reacts to the mouse and to a press. `hit` is the part that can be pressed, if that is larger. */
  button(box: Box, radius: number, color: string = COLORS.panel, hit: Box = box): void {
    const { x, y, width, height } = box;
    this.rounded(x, y, width, height, radius, color);
    if (!this.pointer) return;
    const { at, pressed } = this.pointer;
    if (!at && !pressed) return;
    const toHere = this.ctx.getTransform().inverse();
    const isOn = (point: Point | null) => point !== null && isInside(toHere.transformPoint(point), hit);
    const isOver = isOn(at);
    const isPressed = isOn(pressed);
    if (isOver) this.isOverButton = true;
    if (!isOver && !isPressed) return;
    // Dark glass gets lighter, and everything else darker.
    const shade = color === COLORS.glass ? '255, 255, 255' : '20, 44, 60';
    this.rounded(x, y, width, height, radius, `rgba(${shade}, ${isPressed ? 0.28 : 0.12})`);
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, w, h);
  }

  rounded(x: number, y: number, w: number, h: number, radius: number, color = COLORS.panel): void {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.roundRect(x, y, w, h, radius);
    this.ctx.fill();
  }

  circle(x: number, y: number, radius: number, color: string): void {
    this.ellipse(x, y, radius, radius, color);
  }

  ellipse(x: number, y: number, rx: number, ry: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    this.ctx.fill();
  }

  polygon(points: [x: number, y: number][], color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    for (const [x, y] of points) this.ctx.lineTo(x, y);
    this.ctx.fill();
  }

  /** Fills a box with colours that fade from top to bottom. */
  fade(x: number, y: number, w: number, h: number, stops: [at: number, color: string][]): void {
    const gradient = this.ctx.createLinearGradient(0, y, 0, y + h);
    for (const [at, color] of stops) gradient.addColorStop(at, color);
    this.rectWith(x, y, w, h, gradient);
  }

  /** A soft round glow that fades to nothing at its edge. */
  glow(x: number, y: number, radius: number, color: Rgb, strength: number): void {
    if (strength <= 0) return;
    const gradient = this.ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, css(color, strength));
    gradient.addColorStop(0.4, css(color, strength * 0.4));
    gradient.addColorStop(1, css(color, 0));
    this.rectWith(x - radius, y - radius, radius * 2, radius * 2, gradient);
  }

  private rectWith(x: number, y: number, w: number, h: number, fill: CanvasGradient): void {
    this.ctx.fillStyle = fill;
    this.ctx.fillRect(x, y, w, h);
  }

  /** A line from one point to another, bent towards `via`. */
  curve(from: Point, via: Point, to: Point, width: number, color: string): void {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(via.x, via.y, to.x, to.y);
    ctx.stroke();
  }

  line(from: Point, to: Point, width: number, color: string): void {
    this.curve(from, from, to, width, color);
  }

  /** One expanding, fading ring. `progress` goes from 0 to 1. */
  ripple(center: Point, progress: number, maxRadius: number, lineWidth: number): void {
    const { ctx } = this;
    const radius = maxRadius * progress;
    ctx.globalAlpha = 1 - progress;
    ctx.strokeStyle = COLORS.foam;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, radius, radius * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** How wide some text would be. */
  measure(value: string, size: number, weight: number): number {
    this.ctx.font = `${weight} ${size}px ${FONT}`;
    return this.ctx.measureText(say(value)).width;
  }

  /** Big, bold text with a white edge, so it stands out on anything. */
  outlinedText(value: string, x: number, y: number, size: number, color: string): void {
    const { ctx } = this;
    const words = say(value);
    ctx.font = `900 ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.28;
    ctx.strokeStyle = COLORS.panel;
    ctx.strokeText(words, x, y);
    ctx.fillStyle = color;
    ctx.fillText(words, x, y);
  }

  /** Splits words over lines that are no wider than `width`. */
  wrap(value: string, width: number, size: number, weight = 500): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of say(value).split(' ')) {
      const longer = line ? `${line} ${word}` : word;
      if (line && this.measure(longer, size, weight) > width) {
        lines.push(line);
        line = word;
      } else {
        line = longer;
      }
    }
    return [...lines, line];
  }

  /** Text around `x`. If it is wider than `room`, it gets smaller to fit. */
  text(value: string, x: number, y: number, size: number, color: string, weight = 500, room = Infinity): void {
    const { ctx } = this;
    const words = say(value);
    ctx.font = `${weight} ${size}px ${FONT}`;
    if (room < Infinity) {
      const wide = ctx.measureText(words).width;
      if (wide > room) ctx.font = `${weight} ${(size * room) / wide}px ${FONT}`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(words, x, y);
  }
}

/** The corners of a star with five points. */
export function starPoints(x: number, y: number, size: number): [number, number][] {
  return Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? size : size * 0.45;
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });
}
