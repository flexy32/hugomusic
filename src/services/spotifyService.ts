/**
 * Minimal, read-only Spotify Web API helper.
 *
 * The app is a static site, so no Client Secret can be shipped. This module
 * therefore works with a short-lived user access token that the listener pastes
 * into Settings. The token lives only in this browser's `localStorage` and is
 * never sent anywhere except `api.spotify.com`.
 *
 * Supported endpoints:
 *   GET /v1/playlists/{playlist_id}/images
 *   GET /v1/albums/{album_id}
 */

const TOKEN_STORAGE_KEY = 'hugo-spotify-token';
const COVER_STORAGE_KEY = 'hugo-spotify-cover';
const API_BASE = 'https://api.spotify.com/v1';
const SPOTIFY_ID_PATTERN = /^[A-Za-z0-9]{22}$/;

export type SpotifyResourceType = 'playlist' | 'album';

export interface SpotifyResourceRef {
  type: SpotifyResourceType;
  id: string;
}

export interface SpotifyCover {
  id: string;
  type: SpotifyResourceType;
  url: string;
  width?: number;
  height?: number;
  title?: string;
  fetchedAt: number;
}

export class SpotifyApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'SpotifyApiError';
    this.status = status;
  }
}

/* -------------------------------------------------------------------------- */
/* Token storage                                                              */
/* -------------------------------------------------------------------------- */

export function getSpotifyToken(): string | null {
  try {
    const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    return token && token.trim() ? token.trim() : null;
  } catch {
    return null;
  }
}

/** Accepts `Authorization: Bearer <token>`, `Bearer <token>`, or a raw token. */
export function normalizeSpotifyToken(raw: string): string {
  return raw
    .trim()
    .replace(/^authorization:\s*/i, '')
    .replace(/^bearer\s+/i, '')
    .trim();
}

/** Accepts either a raw token or an `Authorization: Bearer <token>` value. */
export function saveSpotifyToken(raw: string): string | null {
  const token = normalizeSpotifyToken(raw);
  try {
    if (!token) {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      return null;
    }
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    return token;
  } catch {
    return token || null;
  }
}

export function clearSpotifyToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Storage unavailable (private mode) — nothing to clear.
  }
}

/* -------------------------------------------------------------------------- */
/* Cover cache                                                                */
/* -------------------------------------------------------------------------- */

function isSpotifyCover(value: unknown): value is SpotifyCover {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<SpotifyCover>;
  return (
    typeof candidate.id === 'string' &&
    (candidate.type === 'playlist' || candidate.type === 'album') &&
    typeof candidate.url === 'string' &&
    candidate.url.startsWith('https://') &&
    typeof candidate.fetchedAt === 'number'
  );
}

export function loadSavedSpotifyCover(): SpotifyCover | null {
  try {
    const raw = window.localStorage.getItem(COVER_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isSpotifyCover(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSpotifyCover(cover: SpotifyCover): void {
  try {
    window.localStorage.setItem(COVER_STORAGE_KEY, JSON.stringify(cover));
  } catch {
    // Non-fatal: the preview still works for this session.
  }
}

export function clearSavedSpotifyCover(): void {
  try {
    window.localStorage.removeItem(COVER_STORAGE_KEY);
  } catch {
    // Ignore.
  }
}

/* -------------------------------------------------------------------------- */
/* Resource parsing                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Accepts any of:
 *   https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=...
 *   https://open.spotify.com/intl-de/album/4aawyAB9vmqN3uQ7FjRGTy
 *   spotify:playlist:37i9dQZF1DXcBWIGoYBM5M
 *   37i9dQZF1DXcBWIGoYBM5M  (falls back to `fallbackType`)
 */
export function parseSpotifyResource(
  input: string,
  fallbackType: SpotifyResourceType = 'playlist'
): SpotifyResourceRef | null {
  const raw = input.trim();
  if (!raw) return null;

  const uriMatch = raw.match(/^spotify:(playlist|album):([A-Za-z0-9]{22})$/i);
  if (uriMatch) {
    return {
      type: uriMatch[1].toLowerCase() as SpotifyResourceType,
      id: uriMatch[2],
    };
  }

  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  if (/^(https?:\/\/|open\.spotify\.com)/i.test(raw)) {
    try {
      const url = new URL(withProtocol);
      if (url.hostname === 'open.spotify.com' || url.hostname === 'play.spotify.com') {
        const segments = url.pathname.split('/').filter(Boolean);
        const typeIndex = segments.findIndex(
          (segment) => segment === 'playlist' || segment === 'album'
        );
        if (typeIndex >= 0) {
          const id = segments[typeIndex + 1];
          if (id && SPOTIFY_ID_PATTERN.test(id)) {
            return { type: segments[typeIndex] as SpotifyResourceType, id };
          }
        }
        return null;
      }
    } catch {
      return null;
    }
  }

  if (SPOTIFY_ID_PATTERN.test(raw)) {
    return { type: fallbackType, id: raw };
  }

  return null;
}

/* -------------------------------------------------------------------------- */
/* API calls                                                                  */
/* -------------------------------------------------------------------------- */

interface SpotifyImage {
  url: string;
  width?: number;
  height?: number;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function toImage(value: unknown): SpotifyImage | null {
  const record = asRecord(value);
  if (!record || typeof record.url !== 'string' || !record.url.startsWith('https://')) {
    return null;
  }
  return {
    url: record.url,
    width: typeof record.width === 'number' ? record.width : undefined,
    height: typeof record.height === 'number' ? record.height : undefined,
  };
}

function pickLargestImage(values: unknown): SpotifyImage | null {
  if (!Array.isArray(values)) return null;
  const images = values
    .map(toImage)
    .filter((image): image is SpotifyImage => image !== null)
    .sort((a, b) => (b.width ?? 0) - (a.width ?? 0));
  return images[0] ?? null;
}

async function spotifyGet(path: string, token: string): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
  } catch {
    throw new SpotifyApiError(
      'Could not reach Spotify. Check your connection, or an ad/tracker blocker may be blocking api.spotify.com.'
    );
  }

  if (response.ok) {
    try {
      return (await response.json()) as unknown;
    } catch {
      throw new SpotifyApiError('Spotify returned a response that could not be read.');
    }
  }

  if (response.status === 401) {
    throw new SpotifyApiError(
      'Spotify rejected the token (401). Access tokens expire after about an hour — paste a fresh one.',
      401
    );
  }
  if (response.status === 403) {
    throw new SpotifyApiError(
      'Spotify denied access (403). The token may be missing the playlist-read scopes, or this playlist is private.',
      403
    );
  }
  if (response.status === 404) {
    throw new SpotifyApiError(
      'Spotify could not find that playlist or album (404). Double-check the link or ID.',
      404
    );
  }
  if (response.status === 429) {
    const retryAfter = response.headers.get('Retry-After');
    const wait = retryAfter ? ` Try again in ${retryAfter} seconds.` : ' Try again shortly.';
    throw new SpotifyApiError(`Spotify rate limit reached (429).${wait}`, 429);
  }

  throw new SpotifyApiError(`Spotify request failed (${response.status}).`, response.status);
}

/**
 * Fetches the largest available cover image for a playlist or album.
 * Throws {@link SpotifyApiError} with a listener-friendly message on failure.
 */
export async function fetchSpotifyCover(
  input: string,
  fallbackType: SpotifyResourceType = 'playlist',
  tokenOverride?: string
): Promise<SpotifyCover> {
  const ref = parseSpotifyResource(input, fallbackType);
  if (!ref) {
    throw new SpotifyApiError(
      'Paste a valid Spotify playlist/album link, a spotify: URI, or a 22-character ID.'
    );
  }

  const token = normalizeSpotifyToken(tokenOverride ?? '') || getSpotifyToken();
  if (!token) {
    throw new SpotifyApiError('Add a Spotify access token first.');
  }

  if (ref.type === 'playlist') {
    // GET /v1/playlists/{playlist_id}/images returns a bare array of images.
    const payload = await spotifyGet(`/playlists/${ref.id}/images`, token);
    const image = pickLargestImage(payload);
    if (!image) {
      throw new SpotifyApiError(
        'That playlist has no cover image yet. Spotify playlists without a custom cover return an empty list.'
      );
    }
    return {
      id: ref.id,
      type: ref.type,
      url: image.url,
      width: image.width,
      height: image.height,
      fetchedAt: Date.now(),
    };
  }

  // GET /v1/albums/{album_id} returns the album object, including `images` and `name`.
  const payload = await spotifyGet(`/albums/${ref.id}`, token);
  const album = asRecord(payload);
  const image = pickLargestImage(album?.images);
  if (!image) {
    throw new SpotifyApiError('That album has no cover image available.');
  }
  return {
    id: ref.id,
    type: ref.type,
    url: image.url,
    width: image.width,
    height: image.height,
    title: typeof album?.name === 'string' ? album.name : undefined,
    fetchedAt: Date.now(),
  };
}

export function getSpotifyEmbedUrl(cover: Pick<SpotifyCover, 'type' | 'id'>): string {
  return `https://open.spotify.com/${cover.type}/${cover.id}`;
}
