import { packGame, sameGameMark, unpackGame, type SavedGame } from '../saveCode';
import {
  deleteAccount,
  endLogin,
  forgetAccount,
  getSave,
  hasAccounts,
  LoggedOutError,
  OfflineError,
  putSave,
  readAccount,
  updateAccount,
  type Account,
  type OnlineSave,
} from './online';

/** Seconds after a change before it is saved online, so a few changes go together. */
const SAVE_DELAY = 4;
/** Seconds before trying again without internet. */
const RETRY_DELAY = 30;
/** Seconds away from the game after which another device may have played. */
const AWAY_TIME = 20;

/** 'choose' means the account and this device have different games, and the player must pick one. */
export type SyncStatus = 'guest' | 'working' | 'saved' | 'offline' | 'problem' | 'ended' | 'choose';

export interface SyncOptions {
  current(): SavedGame;
  load(game: SavedGame): void;
  newGame(): SavedGame;
  /** False while a fish is on the line, when the game must not be swapped. */
  isFree(): boolean;
  onStatus(status: SyncStatus): void;
}

/** Keeps the game on this device and the one in the player's account the same. */
export class Sync {
  status: SyncStatus = 'guest';
  /** The game in the account, while the player has to choose. */
  other: SavedGame | null = null;
  private otherVersion = 0;
  private isBusy = false;
  private timer: number | undefined;
  private hiddenAt = 0;

  constructor(private readonly options: SyncOptions) {
    if (!hasAccounts) return;
    window.addEventListener('online', () => void this.check());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.hiddenAt = Date.now();
        // The page may be closing, so save now.
        void this.save();
      } else if (Date.now() - this.hiddenAt > AWAY_TIME * 1000) void this.check();
    });
  }

  /** Call after every change to the game. */
  changed(): void {
    if (hasAccounts && readAccount()) this.later(() => this.save(), SAVE_DELAY);
  }

  private later(action: () => Promise<void>, seconds: number): void {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void action(), seconds * 1000);
  }

  private show(status: SyncStatus): void {
    this.status = status;
    this.options.onStatus(status);
  }

  /** Runs one thing at a time, and turns a problem into a status. */
  private async run(action: (account: Account) => Promise<void>): Promise<void> {
    if (this.isBusy) {
      this.changed();
      return;
    }
    const account = readAccount();
    if (!account) return this.show('guest');
    if (account.isEnded) return this.show('ended');
    this.isBusy = true;
    try {
      await action(account);
    } catch (problem) {
      if (problem instanceof LoggedOutError) this.show(readAccount() ? 'ended' : 'guest');
      else {
        this.show(problem instanceof OfflineError ? 'offline' : 'problem');
        if (!(problem instanceof OfflineError)) console.warn('Online saving stopped.', problem);
        this.later(() => this.check(), RETRY_DELAY);
      }
    } finally {
      this.isBusy = false;
    }
  }

  private async whenFree(): Promise<void> {
    while (!this.options.isFree()) await new Promise((resolve) => setTimeout(resolve, 400));
  }

  /** Looks at the online save, and works out which game is newer. */
  async check(): Promise<void> {
    await this.run(async ({ id }) => {
      if (this.status !== 'saved') this.show('working');
      const online = await getSave(id);
      await this.whenFree();
      await this.compare(id, online);
    });
  }

  private async compare(id: string, online: OnlineSave | null): Promise<void> {
    const account = readAccount();
    if (account?.id !== id) return;
    const here = this.options.current();
    const hereMark = sameGameMark(here);
    const newMark = sameGameMark(this.options.newGame());
    if (!online && account.isForeign && hereMark !== newMark) {
      // The game here is someone else's, so it must not move into this account by itself.
      this.other = this.options.newGame();
      this.otherVersion = 0;
      return this.show('choose');
    }
    if (!online) {
      // The first login: the guest's game becomes the account's game.
      updateAccount(id, { version: 0, mark: '', sent: '' });
      return this.upload(id);
    }
    const there = unpackGame(online.data);
    // Never write over a save this version of the game cannot read.
    if (!there) throw new Error('The online save is damaged');
    const thereMark = sameGameMark(there);
    // This device's own save, whose answer never came.
    const isOwn = account.sent !== '' && thereMark === account.sent;
    const isSeen = online.version === account.version || isOwn;
    if (thereMark === hereMark || isSeen) {
      updateAccount(id, { version: online.version, mark: thereMark, sent: '' });
      return thereMark === hereMark ? this.show('saved') : this.upload(id);
    }
    // Another device has played on. If nothing happened here, its game is simply the newer one.
    const isUntouched = hereMark === newMark || (account.version > 0 && hereMark === account.mark);
    if (isUntouched) return this.take(id, there, online.version);
    this.other = there;
    this.otherVersion = online.version;
    this.show('choose');
  }

  private take(id: string, game: SavedGame, version: number): void {
    updateAccount(id, { version, mark: sameGameMark(game), sent: '', isForeign: false });
    this.options.load(game);
    this.show('saved');
  }

  /** Saves online if anything changed since the last time. */
  async save(): Promise<void> {
    if (this.status === 'choose') return;
    const account = readAccount();
    if (!account || account.isEnded) return;
    // A device that has not seen the online save yet must look at it first.
    if (account.version === 0) return this.check();
    if (sameGameMark(this.options.current()) === account.mark) return;
    await this.run(({ id }) => this.upload(id));
  }

  private async upload(id: string): Promise<void> {
    const account = readAccount();
    if (account?.id !== id) return;
    const game = this.options.current();
    const mark = sameGameMark(game);
    const data = packGame(game);
    updateAccount(id, { sent: mark });
    const version = await putSave(id, account.version, data);
    if (version === null) {
      // Another device saved in between.
      const online = await getSave(id);
      // No save, although this device had one: start again from nothing.
      if (!online && account.version === 0) throw new Error('The online save cannot be written');
      await this.whenFree();
      return this.compare(id, online);
    }
    updateAccount(id, { version, mark, sent: '' });
    this.show('saved');
    // Something may have been caught while the request was on its way.
    if (sameGameMark(this.options.current()) !== mark) this.changed();
  }

  /** The player's answer when the two games are different. */
  async choose(keep: 'account' | 'device'): Promise<void> {
    const { other } = this;
    const account = readAccount();
    if (!other || !account) return;
    this.other = null;
    if (keep === 'account') return this.take(account.id, other, this.otherVersion);
    updateAccount(account.id, { version: this.otherVersion, mark: '', sent: '', isForeign: false });
    this.show('working');
    await this.run(({ id }) => this.upload(id));
  }

  /**
   * Logs out and starts a new guest game here, so the next person on this device does not get this one.
   * Returns false if the game could not be saved online first.
   */
  async logOut(): Promise<boolean> {
    if (this.isBusy) return false;
    await this.check();
    const account = readAccount();
    if (!account || this.status !== 'saved' || sameGameMark(this.options.current()) !== account.mark) return false;
    await endLogin();
    this.leave();
    this.options.load(this.options.newGame());
    return true;
  }

  /** Goes on as a guest with the game on this device, for example when the login has ended. */
  leave(): void {
    clearTimeout(this.timer);
    this.other = null;
    forgetAccount();
    this.show('guest');
  }

  /** Deletes the account and the online save. The game on this device stays. */
  async deleteAccount(): Promise<boolean> {
    if (this.isBusy) return false;
    this.isBusy = true;
    try {
      await deleteAccount();
      this.leave();
      return true;
    } catch (problem) {
      console.warn('Could not delete the account.', problem);
      return false;
    } finally {
      this.isBusy = false;
    }
  }
}
