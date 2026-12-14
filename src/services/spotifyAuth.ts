/**
 * Spotify Authorization Code flow with PKCE (RFC 7636).
 *
 * A public browser client cannot keep a Client Secret, so the token exchange
 * proves possession of a one-time `code_verifier` instead. Tokens and the PKCE
 * verifier are stored in this browser only (localStorage / sessionStorage).
 */

import {
  SPOTIFY_CLIENT_ID,
  SPOTIFY_SCOPES,
  getSpotifyRedirectUri,
} from '../config/spotify';

const AUTHORIZE_ENDPOINT = 'https://accounts.spotify.com/authorize';
const TOKEN_ENDPOINT = 'https://accounts.spotify.com/api/token';

const SESSION_KEY = 'hugo-spotify-auth';
const VERIFIER_KEY = 'hugo-spotify-pkce-verifier';
const STATE_KEY = 'hugo-spotify-pkce-state';
const RETURN_HASH_KEY = 'hugo-spotify-return-hash';
const RETURN_VIEW_KEY = 'hugo-spotify-return-view';
const REOPEN_DIALOG_KEY = 'hugo-spotify-reopen-dialog';
const ERROR_KEY = 'hugo-spotify-auth-error';

export const SPOTIFY_AUTH_EVENT = 'hugo-spotify-auth-changed';

export interface SpotifyAuthSession {
  accessToken: string;
  refreshToken?: string;
  /** Unix epoch milliseconds. */
  expiresAt: number;
  scope?: string;
}

export interface SpotifyRedirectParams {
  code?: string;
  state?: string;
  error?: string;
  errorDescription?: string;
}

interface SpotifyTokenResponse {
  access_token?: string;
  token_type?: string;
  scope?: string;
  expires_in?: number;
  refresh_token?: string;
  error?: string;
  error_description?: string;
}

/* -------------------------------------------------------------------------- */
/* Storage                                                                    */
/* -------------------------------------------------------------------------- */

function safeGet(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(storage: Storage, key: string, value: string): void {
  try {
    storage.setItem(key, value);
  } catch {
    // Private mode / quota — the flow still works for this page load.
  }
}

function safeRemove(storage: Storage, key: string): void {
  try {
    storage.removeItem(key);
  } catch {
    // Ignore.
  }
}

function isSpotifyAuthSession(value: unknown): value is SpotifyAuthSession {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<SpotifyAuthSession>;
  return (
    typeof candidate.accessToken === 'string' &&
    candidate.accessToken.length > 0 &&
    typeof candidate.expiresAt === 'number'
  );
}

export function loadSpotifyAuthSession(): SpotifyAuthSession | null {
  const raw = safeGet(window.localStorage, SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isSpotifyAuthSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function saveSpotifyAuthSession(session: SpotifyAuthSession): void {
  safeSet(window.localStorage, SESSION_KEY, JSON.stringify(session));
  notifyAuthChange();
}

export function clearSpotifyAuthSession(): void {
  safeRemove(window.localStorage, SESSION_KEY);
  safeRemove(window.localStorage, ERROR_KEY);
  notifyAuthChange();
}

/** True when a session exists and can still be used or refreshed. */
export function hasSpotifyAuthSession(): boolean {
  const session = loadSpotifyAuthSession();
  if (!session) return false;
  return Boolean(session.refreshToken) || session.expiresAt > Date.now();
}

function notifyAuthChange(): void {
  window.dispatchEvent(new Event(SPOTIFY_AUTH_EVENT));
}

/* -------------------------------------------------------------------------- */
/* PKCE helpers                                                               */
/* -------------------------------------------------------------------------- */

function randomString(length: number): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

async function sha256Base64Url(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  const bytes = new Uint8Array(digest);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function cleanupPkce(): void {
  safeRemove(window.sessionStorage, VERIFIER_KEY);
  safeRemove(window.sessionStorage, STATE_KEY);
  safeRemove(window.sessionStorage, RETURN_HASH_KEY);
}

/**
 * Redirects the browser to Spotify's consent screen.
 * Throws a listener-friendly error when the browser cannot run PKCE.
 */
export async function startSpotifyLogin(): Promise<void> {
  if (window.location.hostname === 'localhost') {
    // Spotify rejects "localhost" redirect URIs but accepts the loopback IP.
    // Windows dev servers usually open on localhost, so move to 127.0.0.1
    // (same port and path) and let the listener press Connect again there.
    const loopback = new URL(window.location.href);
    loopback.hostname = '127.0.0.1';
    window.location.replace(loopback.toString());
    throw new Error(
      `Spotify does not accept "localhost". Moving to ${loopback.origin}. Press Connect Spotify again, and register ${getSpotifyRedirectUri().replace('localhost', '127.0.0.1')} in the Spotify dashboard.`
    );
  }
  if (!window.isSecureContext || !window.crypto?.subtle) {
    throw new Error(
      'Spotify login needs HTTPS (or a 127.0.0.1 loopback address) with Web Crypto support. Open the app on https://flexy32.github.io/hugomusic/ or the local dev server on 127.0.0.1.'
    );
  }

  const verifier = randomString(64);
  const challenge = await sha256Base64Url(verifier);
  const state = randomString(24);

  safeSet(window.sessionStorage, VERIFIER_KEY, verifier);
  safeSet(window.sessionStorage, STATE_KEY, state);
  safeSet(window.sessionStorage, RETURN_HASH_KEY, window.location.hash || '#/player');
  safeRemove(window.localStorage, ERROR_KEY);

  const params = new URLSearchParams({
    client_id: SPOTIFY_CLIENT_ID,
    response_type: 'code',
    redirect_uri: getSpotifyRedirectUri(),
    scope: SPOTIFY_SCOPES.join(' '),
    state,
    code_challenge_method: 'S256',
    code_challenge: challenge,
  });

  window.location.assign(`${AUTHORIZE_ENDPOINT}?${params.toString()}`);
}

/**
 * Reads `?code`/`?state`/`?error` from the callback URL, then removes them so a
 * refresh cannot replay the authorization code. Restores the hash route the
 * listener was on before leaving for Spotify.
 */
export function captureSpotifyRedirect(): SpotifyRedirectParams | null {
  const url = new URL(window.location.href);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error');
  const errorDescription = url.searchParams.get('error_description');
  if (!code && !error) return null;

  const returnHash = safeGet(window.sessionStorage, RETURN_HASH_KEY) ?? '#/player';
  // Let the app reopen the Feed and the Add Playlist dialog so the result (or
  // the reason it failed) is visible right where the listener started.
  safeSet(window.sessionStorage, RETURN_VIEW_KEY, '1');
  safeSet(window.sessionStorage, REOPEN_DIALOG_KEY, '1');
  url.search = '';
  window.history.replaceState({}, '', `${url.pathname}${returnHash}`);

  return {
    code: code ?? undefined,
    state: state ?? undefined,
    error: error ?? undefined,
    errorDescription: errorDescription ?? undefined,
  };
}

/** True once, right after Spotify redirects back, so App can open the Feed. */
export function consumeSpotifyReturnView(): boolean {
  const flag = safeGet(window.sessionStorage, RETURN_VIEW_KEY);
  if (!flag) return false;
  safeRemove(window.sessionStorage, RETURN_VIEW_KEY);
  return true;
}

/**
 * True once, right after Spotify redirects back, so the Feed can reopen the
 * Add Playlist dialog that started the sign-in.
 */
export function consumeSpotifyReopenDialog(): boolean {
  const flag = safeGet(window.sessionStorage, REOPEN_DIALOG_KEY);
  if (!flag) return false;
  safeRemove(window.sessionStorage, REOPEN_DIALOG_KEY);
  return true;
}

async function requestToken(body: URLSearchParams): Promise<SpotifyTokenResponse | null> {
  let response: Response;
  try {
    response = await fetch(TOKEN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
  } catch {
    throw new Error('Could not reach accounts.spotify.com. Check your connection and try again.');
  }

  let json: unknown;
  try {
    json = (await response.json()) as unknown;
  } catch {
    throw new Error('Spotify returned an unreadable token response.');
  }

  const payload = json && typeof json === 'object' ? (json as SpotifyTokenResponse) : {};

  if (!response.ok) {
    const code = payload.error ?? `http_${response.status}`;
    throw new Error(describeAuthError(code, payload.error_description));
  }
  return payload;
}

/** Turns OAuth/API error codes into a message that names the fix. */
function describeAuthError(code: string, description?: string): string {
  const base =
    code === 'access_denied'
      ? 'Spotify access was denied. In the Spotify dashboard, open User Management and add this account (owner plus up to 5 users), then try again.'
      : code === 'invalid_client' || code === 'unauthorized_client'
        ? 'Spotify rejected this app. Check that the Client ID in src/config/spotify.ts matches the dashboard and that the app is active.'
        : code === 'redirect_uri_mismatch' || code === 'invalid_redirect_uri'
          ? 'The Redirect URI does not match the Spotify dashboard. Add the exact URI shown in the Add Playlist panel, including the trailing slash.'
          : code === 'invalid_grant'
            ? 'Spotify rejected the authorization code. It may have expired or already been used — try connecting again.'
            : code === 'server_error' || code === 'temporarily_unavailable'
              ? 'Spotify is having a temporary problem. Try connecting again in a moment.'
              : `Spotify authorization failed (${code}).`;
  return description ? `${base} Spotify said: ${description}` : base;
}

function toSession(payload: SpotifyTokenResponse, previousRefreshToken?: string): SpotifyAuthSession {
  if (!payload.access_token) {
    throw new Error('Spotify did not return an access token.');
  }
  const expiresIn = typeof payload.expires_in === 'number' ? payload.expires_in : 3600;
  return {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token ?? previousRefreshToken,
    expiresAt: Date.now() + expiresIn * 1000,
    scope: payload.scope,
  };
}

/** Completes the PKCE exchange after Spotify redirects back to the app. */
export async function completeSpotifyLogin(params: SpotifyRedirectParams): Promise<void> {
  if (params.error) {
    safeSet(
      window.localStorage,
      ERROR_KEY,
      describeAuthError(params.error, params.errorDescription)
    );
    cleanupPkce();
    notifyAuthChange();
    return;
  }
  if (!params.code) {
    cleanupPkce();
    return;
  }

  const expectedState = safeGet(window.sessionStorage, STATE_KEY);
  const verifier = safeGet(window.sessionStorage, VERIFIER_KEY);
  if (!expectedState || !verifier || params.state !== expectedState) {
    safeSet(
      window.localStorage,
      ERROR_KEY,
      'Spotify authorization could not be verified (state mismatch). Please try connecting again.'
    );
    cleanupPkce();
    notifyAuthChange();
    return;
  }

  try {
    const payload = await requestToken(
      new URLSearchParams({
        client_id: SPOTIFY_CLIENT_ID,
        grant_type: 'authorization_code',
        code: params.code,
        redirect_uri: getSpotifyRedirectUri(),
        code_verifier: verifier,
      })
    );
    if (!payload) throw new Error('Spotify did not return a token response.');
    saveSpotifyAuthSession(toSession(payload));
  } catch (err) {
    safeSet(
      window.localStorage,
      ERROR_KEY,
      err instanceof Error ? err.message : 'Spotify login failed. Please try again.'
    );
    notifyAuthChange();
  } finally {
    cleanupPkce();
  }
}

/** Returns and clears the last redirect error, for display in the Feed. */
export function takeSpotifyAuthError(): string | null {
  const message = safeGet(window.localStorage, ERROR_KEY);
  if (message) safeRemove(window.localStorage, ERROR_KEY);
  return message;
}

/* -------------------------------------------------------------------------- */
/* Tokens                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Forces a refresh-token exchange, ignoring the cached expiry. Use this after a
 * 401 when the stored access token is rejected before its recorded expiry.
 * Returns null when there is no refresh token or Spotify refuses it.
 */
export async function renewSpotifyAccessToken(): Promise<string | null> {
  const session = loadSpotifyAuthSession();
  if (!session?.refreshToken) return null;

  try {
    const payload = await requestToken(
      new URLSearchParams({
        client_id: SPOTIFY_CLIENT_ID,
        grant_type: 'refresh_token',
        refresh_token: session.refreshToken,
      })
    );
    if (!payload) return null;
    const refreshed = toSession(payload, session.refreshToken);
    saveSpotifyAuthSession(refreshed);
    return refreshed.accessToken;
  } catch {
    return null;
  }
}

/**
 * Returns a usable access token, refreshing it when it expires within a minute.
 * Returns null when there is no session or the refresh token was revoked.
 */
export async function getValidSpotifyAccessToken(): Promise<string | null> {
  const session = loadSpotifyAuthSession();
  if (!session) return null;

  if (session.expiresAt - 60_000 > Date.now()) {
    return session.accessToken;
  }

  const renewed = await renewSpotifyAccessToken();
  if (!renewed) clearSpotifyAuthSession();
  return renewed;
}
