/// <reference types="vite/client" />

/**
 * Talks to the online service: logging in with Google, and reading and writing the player's saved game.
 * It uses plain web requests, so the game needs no extra package.
 */
const SERVER = (import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, '');
const KEY = import.meta.env.VITE_SUPABASE_KEY ?? '';
const GOOGLE_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '';

/** Without a server there are no accounts, and everyone plays as a guest. */
export const hasAccounts = SERVER !== '' && KEY !== '' && GOOGLE_ID !== '';

/** Seconds to wait for an answer. */
const PATIENCE = 12;
/** A key this close to its end, in seconds, is renewed first. */
const RENEW_EARLY = 60;

const ACCOUNT_KEY = 'fishing-game.account';
const LOGIN_KEY = 'fishing-game.login';

/** The player who is logged in on this device, and which online save this device has. */
export interface Account {
  id: string;
  email: string;
  /** Their name from Google. Empty for a login from before it was kept, until that is renewed. */
  name: string;
  access: string;
  refresh: string;
  /** When `access` stops working, in milliseconds. */
  expires: number;
  /** The login has ended, so the player must log in again. */
  isEnded: boolean;
  /** Number of the online save this device last had. 0 for none. */
  version: number;
  /** Marks of the game in that save, and of one sent without hearing back. */
  mark: string;
  sent: string;
  /** The game on this device is from another player, whose login had ended. */
  isForeign: boolean;
}

export interface OnlineSave {
  version: number;
  data: unknown;
}

/** No answer: no internet, or the server has a problem. Worth trying again later. */
export class OfflineError extends Error {}
/** The login has ended. */
export class LoggedOutError extends Error {}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Always read fresh, because another tab may have changed it. */
export function readAccount(): Account | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(ACCOUNT_KEY) ?? 'null');
    if (!hasAccounts || !isObject(saved) || typeof saved.id !== 'string' || typeof saved.refresh !== 'string') return null;
    return {
      id: saved.id,
      email: String(saved.email ?? ''),
      name: String(saved.name ?? ''),
      access: String(saved.access ?? ''),
      refresh: saved.refresh,
      expires: Number(saved.expires) || 0,
      isEnded: saved.isEnded === true,
      version: Number.isSafeInteger(saved.version) ? (saved.version as number) : 0,
      mark: String(saved.mark ?? ''),
      sent: String(saved.sent ?? ''),
      isForeign: saved.isForeign === true,
    };
  } catch {
    return null;
  }
}

/** Changes part of the account on this device. Does nothing if the player logged out in the meantime. */
export function updateAccount(id: string, change: Partial<Account>): void {
  const account = readAccount();
  if (account?.id === id) localStorage.setItem(ACCOUNT_KEY, JSON.stringify({ ...account, ...change }));
}

export function forgetAccount(): void {
  localStorage.removeItem(ACCOUNT_KEY);
}

async function request(path: string, options: RequestInit): Promise<Response> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), PATIENCE * 1000);
  let response: Response;
  try {
    const headers = { apikey: KEY, 'Content-Type': 'application/json', ...options.headers };
    response = await fetch(SERVER + path, { ...options, headers, signal: stop.signal });
  } catch {
    throw new OfflineError('No answer');
  } finally {
    clearTimeout(timer);
  }
  if (response.status >= 500 || response.status === 429) throw new OfflineError(`The server answered ${response.status}`);
  return response;
}

const toHex = (bytes: Uint8Array): string => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

/** Leaves the game for Google's login page. Google sends the player straight back to the game. */
export async function startLogin(): Promise<void> {
  // Google puts the proof in its answer. The server only accepts that answer together with the secret,
  // which never leaves this browser until then, so a stolen or planted link is useless.
  const secret = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const proof = toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))));
  localStorage.setItem(LOGIN_KEY, secret);
  const query = new URLSearchParams({
    client_id: GOOGLE_ID,
    // Must be exactly one of the addresses listed in Google, so without any "index.html".
    redirect_uri: new URL('.', location.href).href,
    response_type: 'id_token',
    scope: 'openid email profile',
    nonce: proof,
    // Lets people who share a device pick their own account.
    prompt: 'select_account',
  });
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${query}`);
}

function sessionFrom(answer: unknown): Pick<Account, 'id' | 'email' | 'name' | 'access' | 'refresh' | 'expires'> | null {
  if (!isObject(answer) || !isObject(answer.user) || typeof answer.user.id !== 'string') return null;
  const { access_token: access, refresh_token: refresh, expires_in: seconds, user } = answer;
  if (typeof access !== 'string' || typeof refresh !== 'string') return null;
  const expires = Date.now() + (Number(seconds) || 3600) * 1000;
  const about = isObject(user.user_metadata) ? user.user_metadata : {};
  const name = String(about.full_name ?? about.name ?? '');
  return { id: user.id as string, email: String(user.email ?? ''), name, access, refresh, expires };
}

/** What happened to a login. 'none' means the page was opened normally. */
export type LoginResult = 'none' | 'done' | 'cancelled' | 'failed' | 'offline';

/** Finishes a login when Google has just sent the player back. */
export async function finishLogin(): Promise<LoginResult> {
  const answer = new URLSearchParams(location.hash.slice(1));
  const token = answer.get('id_token');
  const error = answer.get('error') ?? new URLSearchParams(location.search).get('error');
  if (!hasAccounts || (!token && !error)) return 'none';
  // The answer says who the player is, so it must not stay in the address.
  history.replaceState(null, '', location.pathname);
  const secret = localStorage.getItem(LOGIN_KEY);
  localStorage.removeItem(LOGIN_KEY);
  if (error || !token) return error === 'access_denied' ? 'cancelled' : 'failed';
  if (!secret) return 'failed';
  try {
    const body = JSON.stringify({ provider: 'google', id_token: token, nonce: secret });
    const response = await request('/auth/v1/token?grant_type=id_token', { method: 'POST', body });
    const session = response.ok ? sessionFrom(await response.json()) : null;
    if (!session) return 'failed';
    // Logging in again as the same player goes on from the save this device had.
    const before = readAccount();
    const isSame = before?.id === session.id;
    const account: Account = {
      ...session,
      isEnded: false,
      version: isSame ? before.version : 0,
      mark: isSame ? before.mark : '',
      sent: isSame ? before.sent : '',
      isForeign: before !== null && (!isSame || before.isForeign),
    };
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
    return 'done';
  } catch (problem) {
    return problem instanceof OfflineError ? 'offline' : 'failed';
  }
}

let renewing: Promise<string> | null = null;

async function renew(account: Account): Promise<string> {
  const body = JSON.stringify({ refresh_token: account.refresh });
  const response = await request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body });
  const session = response.ok ? sessionFrom(await response.json()) : null;
  if (session) {
    updateAccount(account.id, session);
    return session.access;
  }
  // Another tab may have renewed it a moment earlier.
  const now = readAccount();
  if (now && now.refresh !== account.refresh) return now.access;
  updateAccount(account.id, { isEnded: true });
  throw new LoggedOutError('The login has ended');
}

/** The key that proves who the player is. Renews it when needed. */
async function accessKey(mustRenew = false): Promise<string> {
  const account = readAccount();
  if (!account || account.isEnded) throw new LoggedOutError('Not logged in');
  if (!mustRenew && account.expires - Date.now() > RENEW_EARLY * 1000) return account.access;
  renewing ??= renew(account).finally(() => (renewing = null));
  return renewing;
}

/** A request as the player who is logged in. */
async function asPlayer(path: string, options: RequestInit): Promise<Response> {
  const send = async (key: string) =>
    request(path, { ...options, headers: { ...options.headers, Authorization: `Bearer ${key}` } });
  const response = await send(await accessKey());
  return response.status === 401 ? send(await accessKey(true)) : response;
}

const savePath = (id: string) => `/rest/v1/saves?user_id=eq.${encodeURIComponent(id)}`;

/** The player's online save, or null if there is none yet. */
export async function getSave(id: string): Promise<OnlineSave | null> {
  const response = await asPlayer(`${savePath(id)}&select=version,data`, { method: 'GET' });
  if (!response.ok) throw new Error(`Could not read the online save: ${response.status}`);
  const rows: unknown = await response.json();
  const [row] = Array.isArray(rows) ? (rows as unknown[]) : [];
  if (row === undefined) return null;
  if (!isObject(row) || !Number.isSafeInteger(row.version)) throw new Error('The online save is damaged');
  return { version: row.version as number, data: row.data };
}

/**
 * Writes the online save, but only over `version`. Returns the new version, or null if another
 * device saved in between, so nobody's fish are lost.
 */
export async function putSave(id: string, version: number, data: unknown): Promise<number | null> {
  const next = version + 1;
  // A small request like this still goes out while the page is closing.
  const options = { keepalive: true, headers: { Prefer: 'return=representation' } };
  const response =
    version === 0
      ? await asPlayer('/rest/v1/saves?select=version', {
          ...options,
          method: 'POST',
          body: JSON.stringify({ user_id: id, version: next, data }),
        })
      : await asPlayer(`${savePath(id)}&version=eq.${version}&select=version`, {
          ...options,
          method: 'PATCH',
          body: JSON.stringify({ version: next, data }),
        });
  if (response.status === 409) return null;
  if (!response.ok) throw new Error(`Could not save online: ${response.status}`);
  const rows: unknown = await response.json();
  return Array.isArray(rows) && rows.length > 0 ? next : null;
}

/** Ends the login on the server. If that fails, forgetting it on this device is enough. */
export async function endLogin(): Promise<void> {
  try {
    await asPlayer('/auth/v1/logout?scope=local', { method: 'POST' });
  } catch {
    // Nothing more to do.
  }
}

/** Deletes the account and its online save for good. */
export async function deleteAccount(): Promise<void> {
  const response = await asPlayer('/rest/v1/rpc/delete_account', { method: 'POST', body: '{}' });
  if (!response.ok) throw new Error(`Could not delete the account: ${response.status}`);
}
