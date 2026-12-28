import { CONFIG } from '../config';
import { measureOf } from '../game/goals';
import { say } from '../language';
import { Brush } from '../render/brush';
import { drawFace } from '../render/hud';
import type { SavedGame } from '../saveCode';
import { hasAccounts, readAccount, startLogin, type LoginResult } from './online';
import type { Sync, SyncStatus } from './sync';

function find<T extends HTMLElement>(id: string): T {
  const element = document.querySelector<T>(`#${id}`);
  if (!element) throw new Error(`Missing #${id}`);
  return element;
}

const STATUS_WORDS: Record<SyncStatus, string> = {
  guest: '',
  working: 'Saving online...',
  saved: 'Your game is saved online.',
  offline: 'No internet. Your game is safe on this device, and will be saved online later.',
  problem: 'Could not save online. Your game is safe on this device. Trying again soon.',
  ended: 'Your login has ended. Log in again to go on saving online.',
  choose: '',
};

/** Used instead when this device cannot save either, so the game is not safe here. */
const UNSAFE_WORDS: Partial<Record<SyncStatus, string>> = {
  offline: 'No internet, so your game is not saved online yet.',
  problem: 'Could not save online. Trying again soon.',
};

const LOGIN_WORDS: Record<Exclude<LoginResult, 'none' | 'done'>, string> = {
  cancelled: 'You did not log in. You are playing as a guest.',
  failed: 'The login did not work. Please try again.',
  offline: 'No internet, so the login did not finish. Please try again.',
};

/** The dot in front of the words: green, red, or yellow for the rest. */
const STATUS_LOOKS: Partial<Record<SyncStatus, string>> = { saved: 'good', ended: 'bad' };

/** The player's name, results and account in the profile window. Returns what to call when things change. */
export function setUpAccountScreen(
  sync: Sync,
  open: () => void,
  current: () => SavedGame,
  summary: (game: SavedGame) => string,
  isSavedHere: () => boolean,
) {
  const area = find('account');
  const message = find('account-message');
  const confirm = find('account-confirm');
  const question = find('account-question');
  const yes = find<HTMLButtonElement>('account-yes');
  const face = find<HTMLCanvasElement>('profile-face');
  const picture = face.getContext('2d');
  let agreed: (() => Promise<string>) | null = null;
  area.hidden = !hasAccounts;

  const refresh = () => {
    const account = readAccount();
    const { status, other } = sync;
    const isChoosing = status === 'choose' && other !== null;
    const isSaved = isSavedHere();
    find('save-warning').hidden = isSaved;
    find('account-guest').hidden = account !== null;
    find('account-player').hidden = account === null || isChoosing;
    find('account-choose').hidden = !isChoosing;
    // One question at a time.
    find('save-codes').hidden = isChoosing;
    find('profile-name').textContent = account ? account.name || say('My profile') : say('Guest');
    find('account-email').textContent = account?.email ?? '';
    find('account-status').textContent = say((!isSaved && UNSAFE_WORDS[status]) || STATUS_WORDS[status]);
    find('account-status').className = STATUS_LOOKS[status] ?? '';
    const { collection, progress } = current();
    if (picture) {
      picture.clearRect(0, 0, face.width, face.height);
      drawFace(new Brush(picture), face.width / 2, face.height / 2, face.width / 2, progress.hat);
    }
    find('stat-fish').textContent = `${collection.size} / ${CONFIG.fish.length}`;
    find('stat-trophies').textContent = `${measureOf('trophies', collection, progress)} / ${CONFIG.fish.length}`;
    find('stat-coins').textContent = progress.coins.toLocaleString('en');
    find('stat-goals').textContent = `${progress.goalsDone.length} / ${CONFIG.goals.length}`;
    find('account-again').hidden = status !== 'ended';
    find('account-stay').hidden = status !== 'ended';
    find('account-leave').hidden = account === null || isChoosing || status === 'ended' || agreed !== null;
    if (isChoosing) {
      find('account-theirs').textContent = summary(other);
      find('account-ours').textContent = summary(current());
    }
  };

  const ask = (text: string, button: string, action: () => Promise<string>) => {
    question.textContent = say(text);
    yes.textContent = say(button);
    message.textContent = '';
    agreed = action;
    confirm.hidden = false;
    // The question takes the place of the buttons.
    refresh();
    confirm.scrollIntoView({ block: 'nearest' });
    find('account-no').focus();
  };
  const closeQuestion = () => {
    agreed = null;
    confirm.hidden = true;
  };

  const login = async () => {
    try {
      await startLogin();
    } catch (error) {
      console.warn('Could not start the login.', error);
      message.textContent = say(LOGIN_WORDS.failed);
      if (!find<HTMLDialogElement>('save').open) open();
    }
  };
  for (const id of ['account-login', 'account-again', 'start-login']) find(id).addEventListener('click', () => void login());

  find('account-out').addEventListener('click', () =>
    ask('Log out? Your game stays in your account, and this device starts a new guest game.', 'Log out', async () =>
      (await sync.logOut())
        ? 'You are logged out. This is a new guest game.'
        : sync.status === 'choose'
          ? ''
          : 'Could not save your game online first, so you are still logged in. Check your internet and try again.',
    ),
  );
  find('account-delete').addEventListener('click', () =>
    ask('Delete your account and the game saved online? You cannot undo this. The game on this device stays.', 'Delete account', async () =>
      (await sync.deleteAccount())
        ? 'Your account is deleted. You are playing as a guest.'
        : 'Could not delete your account. Check your internet and try again.',
    ),
  );
  find('account-stay').addEventListener('click', () => {
    sync.leave();
    message.textContent = say('You are playing as a guest, with the game on this device.');
  });
  find('account-no').addEventListener('click', () => {
    closeQuestion();
    refresh();
  });
  yes.addEventListener('click', async () => {
    const action = agreed;
    if (!action) return;
    closeQuestion();
    message.textContent = say('One moment...');
    find('save').scrollTop = 0;
    message.textContent = say(await action());
    refresh();
  });
  find('account-keep-theirs').addEventListener('click', () => void sync.choose('account'));
  find('account-keep-ours').addEventListener('click', () => void sync.choose('device'));

  return {
    refresh,
    /** Clears old messages, for when the window opens. */
    reset(): void {
      closeQuestion();
      message.textContent = '';
      refresh();
    },
    showLogin(result: LoginResult): void {
      // After a good login, the player's name says enough.
      if (result !== 'none' && result !== 'done') message.textContent = say(LOGIN_WORDS[result]);
    },
  };
}

/** The two buttons on the title screen. `start` begins the game. */
export function setUpStart(start: () => void): void {
  const box = find('start');
  if (!hasAccounts || readAccount()) return box.remove();
  box.hidden = false;
  // Presses on the buttons must not also cast the line.
  for (const name of ['pointerdown', 'keydown', 'keyup'] as const) box.addEventListener(name, (event) => event.stopPropagation());
  find('start-guest').addEventListener('click', start);
}
