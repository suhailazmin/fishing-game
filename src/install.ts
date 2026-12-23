/// <reference types="vite/client" />

/** Not in TypeScript's own list, because only some browsers have it. */
interface InstallEvent extends Event {
  prompt(): Promise<unknown>;
}

/** Saves the game on the device for offline play. Off while developing, where it would hide changes. */
export function keepOffline(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./sw.js').catch((error: unknown) => {
    // The game works without it, but needs internet.
    console.warn('Could not prepare offline play.', error);
  });
}

/** Shows the button when the browser says the game can be installed. */
export function offerInstall(button: HTMLButtonElement): void {
  let offer: InstallEvent | null = null;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    offer = event as InstallEvent;
    button.hidden = false;
  });
  window.addEventListener('appinstalled', () => button.remove());

  // Presses on the button must not also cast the line or hide the title.
  for (const name of ['pointerdown', 'keydown', 'keyup'] as const) {
    button.addEventListener(name, (event) => event.stopPropagation());
  }
  button.addEventListener('click', () => {
    button.hidden = true;
    // The browser shows its own question. Closing it is fine.
    offer?.prompt().catch(() => {});
    offer = null;
  });
}
