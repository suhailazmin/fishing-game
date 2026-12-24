import { CONFIG } from './config';
import { Brush } from './render/brush';
import { drawFace } from './render/hud';
import { fromSaveCode, toSaveCode, type SavedGame } from './saveCode';

function find<T extends HTMLElement>(id: string): T {
  const element = document.querySelector<T>(`#${id}`);
  if (!element) throw new Error(`Missing #${id}`);
  return element;
}

export const summary = ({ collection, progress }: SavedGame): string =>
  `${collection.size} of ${CONFIG.fish.length} fish, ${progress.coins.toLocaleString('en')} coins, ` +
  `${progress.goalsDone.length} of ${CONFIG.goals.length} goals`;

/**
 * The profile window, with the save code for moving a game to another device. It is made of normal page parts and not drawn
 * on the canvas, because phones only offer copy and paste in real text boxes.
 * Returns a function that opens it.
 */
export function setUpSaveScreen(current: () => SavedGame, load: (game: SavedGame) => void, onOpen: () => void): () => void {
  const dialog = find<HTMLDialogElement>('save');
  const code = find<HTMLTextAreaElement>('save-code');
  const copied = find('save-copied');
  const input = find<HTMLTextAreaElement>('save-input');
  const message = find('save-message');
  const check = find<HTMLButtonElement>('save-check');
  const confirm = find('save-confirm');
  let waiting: SavedGame | null = null;

  const face = find<HTMLCanvasElement>('profile-face');
  const picture = face.getContext('2d');
  if (picture) drawFace(new Brush(picture), face.width / 2, face.height / 2, face.width / 2);

  /** Forgets a code that was checked but not loaded yet. */
  const reset = (text = '') => {
    waiting = null;
    message.textContent = text;
    confirm.hidden = true;
    check.hidden = false;
  };

  find('save-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.value);
      copied.textContent = 'Copied! Now send it to yourself or keep it somewhere safe.';
    } catch {
      // Copying can be blocked, so leave it selected for the player to copy.
      code.focus();
      code.select();
      copied.textContent = 'Could not copy it for you. The code is selected, so copy it yourself.';
    }
  });

  input.addEventListener('input', () => reset());

  check.addEventListener('click', () => {
    if (!input.value.trim()) return reset('Paste a code first.');
    const game = fromSaveCode(input.value);
    if (!game) return reset('This code does not work. Check that you copied all of it.');
    waiting = game;
    find('save-theirs').textContent = summary(game);
    find('save-ours').textContent = summary(current());
    message.textContent = '';
    check.hidden = true;
    confirm.hidden = false;
    find('save-cancel').focus();
  });

  find('save-cancel').addEventListener('click', () => {
    reset();
    check.focus();
  });

  find('save-replace').addEventListener('click', () => {
    if (!waiting) return;
    load(waiting);
    code.value = toSaveCode(current());
    copied.textContent = '';
    input.value = '';
    onOpen();
    reset('Your game is loaded. Have fun!');
    check.focus();
  });

  find('save-close').addEventListener('click', () => dialog.close());
  // A press beside the window closes it too. The window has no edge of its own, so only the backdrop counts.
  dialog.addEventListener('click', ({ target }) => {
    if (target === dialog) dialog.close();
  });

  // While it is open, keys are for typing and must not reach the game. This runs before the game's own listeners.
  window.addEventListener(
    'keydown',
    (event) => {
      if (dialog.open) event.stopImmediatePropagation();
    },
    { capture: true },
  );

  return () => {
    if (dialog.open) return;
    code.value = toSaveCode(current());
    copied.textContent = '';
    input.value = '';
    reset();
    onOpen();
    find<HTMLDetailsElement>('save-codes').open = false;
    dialog.showModal();
    // Otherwise it opens with a ring around the Close button.
    dialog.focus();
    dialog.scrollTop = 0;
  };
}
