import type { CaughtFish, Trip, TripMark } from './game/types';
import { say } from './language';
import { paintSharePicture } from './render/sharePicture';
import { shortDate } from './render/trip';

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

const MARKS: Record<TripMark, string> = { lost: '❌', common: '🐟', uncommon: '🐠', rare: '🐡', epic: '🦈', legendary: '🐋', trophy: '🏆' };

/** The score of a Daily Trip in words, with a picture of each cast. It does not give away how to play it. */
export const dailyText = ({ daily, points, marks }: Trip): string => {
  const title = say('Fishing Life Daily Trip, {date}: {points} points', { date: shortDate(daily ?? ''), points: points.toLocaleString('en') });
  return [title, marks.map((mark) => MARKS[mark]).join(''), say('Can you beat it? {link}', { link: LINK })].join('\n');
};

/** Opens the device's share menu with the score, or copies it where there is none. */
export async function shareDaily(trip: Trip): Promise<'shared' | 'copied' | 'nothing' | 'failed'> {
  if (isBusy) return 'nothing';
  isBusy = true;
  const text = dailyText(trip);
  try {
    if (navigator.canShare?.({ text })) {
      try {
        await navigator.share({ text });
        return 'shared';
      } catch (problem) {
        // The player closed the menu.
        if (problem instanceof DOMException && problem.name === 'AbortError') return 'nothing';
        console.warn('Could not open the share menu, so the score is copied instead.', problem);
      }
    }
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch (problem) {
    console.warn('Could not copy the score.', problem);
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
