import type { CaughtFish } from './game/types';
import { say } from './language';
import { paintSharePicture } from './render/sharePicture';

const logo = new Image();
logo.src = './logo.webp';

/** The address of the live game, also when this is a copy on another address. */
const LINK = document.querySelector<HTMLMetaElement>('meta[property="og:url"]')?.content ?? location.origin + location.pathname;

let isBusy = false;

/**
 * Opens the device's own share menu with a picture of a catch. Nothing is sent by the game itself.
 * Where there is no such menu, it saves the picture. Returns what happened.
 */
export async function shareCatch(caught: CaughtFish, coins: number): Promise<'shared' | 'saved' | 'nothing' | 'failed'> {
  if (isBusy) return 'nothing';
  isBusy = true;
  try {
    const canvas = paintSharePicture(caught, coins, logo, LINK);
    const picture = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!picture) return 'failed';
    const file = new File([picture], `fishing-life-${caught.species.id}.png`, { type: 'image/png' });
    // The link is part of the text, because some apps drop a separate link when there is a picture.
    const text = say(
      caught.isTrophy
        ? 'I caught this trophy {fish} in Fishing Life: {weight} kg! Can you beat it? {link}'
        : 'I caught this {fish} in Fishing Life: {weight} kg! Can you beat it? {link}',
      { fish: caught.species.name, weight: caught.weight.toFixed(2), link: LINK },
    );
    const message = { files: [file], text };
    if (navigator.canShare?.(message)) {
      try {
        await navigator.share(message);
        return 'shared';
      } catch (problem) {
        // The player closed the menu.
        if (problem instanceof DOMException && problem.name === 'AbortError') return 'nothing';
        console.warn('Could not open the share menu, so the picture is saved instead.', problem);
      }
    }
    save(file);
    return 'saved';
  } catch (problem) {
    console.warn('Could not make the picture.', problem);
    return 'failed';
  } finally {
    isBusy = false;
  }
}

function save(file: File): void {
  const address = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = address;
  link.download = file.name;
  link.click();
  // Not at once, or some browsers lose the picture before they have saved it.
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
}
