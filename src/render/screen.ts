import { computeScreen, type ScreenLayout } from './layout';

/** The layout for the canvas as it is now. Drawing and presses both use it, so they always match. */
export function readScreen(canvas: HTMLCanvasElement): ScreenLayout {
  // index.html fills these in from the phone.
  const style = getComputedStyle(canvas);
  const inset = (side: string) => parseFloat(style.getPropertyValue(`--safe-${side}`)) || 0;
  return computeScreen(canvas.clientWidth, canvas.clientHeight, {
    top: inset('top'),
    right: inset('right'),
    bottom: inset('bottom'),
    left: inset('left'),
  });
}
