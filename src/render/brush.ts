import { css, type Rgb } from './daylight';
import type { Point } from './layout';
import { COLORS, FONT } from './theme';

/** Small drawing helpers shared by every part of the picture. */
export class Brush {
  constructor(readonly ctx: CanvasRenderingContext2D) {}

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
    return this.ctx.measureText(value).width;
  }

  /** Big, bold text with a white edge, so it stands out on anything. */
  outlinedText(value: string, x: number, y: number, size: number, color: string): void {
    const { ctx } = this;
    ctx.font = `900 ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.28;
    ctx.strokeStyle = COLORS.panel;
    ctx.strokeText(value, x, y);
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  /** Splits words over lines that are no wider than `width`. */
  wrap(value: string, width: number, size: number, weight = 500): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of value.split(' ')) {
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

  text(value: string, x: number, y: number, size: number, color: string, weight = 500): void {
    const { ctx } = this;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }
}
