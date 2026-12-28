/** How long the splash screen stays after the logo comes up, in milliseconds. */
const STAY = 1900;
/** With less movement there is not much to see, so it is shorter. */
const CALM_STAY = 900;
/** Longest wait for the logo on a slow connection. */
const PATIENCE = 3000;
/** How long the water takes to sink away. The same as in index.html. */
const SINK = 900;

/** Plays the splash screen. A press or a key skips it. Returns a function that takes it away at once. */
export function playSplash(): () => void {
  const splash = document.querySelector<HTMLElement>('#splash');
  const logo = document.querySelector<HTMLImageElement>('#logo');
  if (!splash || !logo) return () => {};

  const onKey = (event: KeyboardEvent) => {
    // The same key must not also cast the line.
    event.stopImmediatePropagation();
    leave();
  };
  const leave = () => {
    window.removeEventListener('keydown', onKey, true);
    if (splash.classList.contains('leaving')) return;
    logo.classList.add('arriving');
    splash.classList.add('leaving');
    window.setTimeout(() => splash.remove(), SINK);
  };
  window.addEventListener('keydown', onKey, true);
  splash.addEventListener('pointerdown', (event) => {
    event.stopPropagation();
    leave();
  });

  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tooSlow = new Promise((resolve) => window.setTimeout(resolve, PATIENCE));
  void Promise.race([logo.decode().catch(() => {}), tooSlow]).then(() => {
    logo.classList.add('arriving');
    window.setTimeout(leave, isCalm ? CALM_STAY : STAY);
  });

  return () => {
    leave();
    splash.remove();
  };
}
