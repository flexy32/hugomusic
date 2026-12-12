/**
 * Minimal, read-only Spotify Web API helper.
 *
 * The app is a static site, so no Client Secret can be shipped. This module
 * therefore works with a short-lived user access token that the listener pastes
 * into Settings. The token lives only in this browser's `localStorage` and is
 * never sent anywhere except `api.spotify.com`.
 *
 * Supported endpoints (Personal tier spec):
 *   GET /v1/albums?ids=…                 (up to 20 album IDs, one request)
 *   GET /v1/albums/{id}
 *   GET /v1/albums/{id}/tracks?limit=50
 *   GET /v1/playlists/{playlist_id}/images
 *   GET /v1/playlists/{id}?fields=…      (optional name/owner/track count)
 *
 * Only covers and read-only metadata are used. Spotify audio is never played.
 */

import {
  getValidSpotifyAccessToken,
  renewSpotifyAccessToken,
} from './spotifyAuth';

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
  /** Artist names for albums, or a short owner hint for playlists. */
  subtitle?: string;
  year?: string;
  totalTracks?: number;
  fetchedAt: number;
}

export interface SpotifyTrack {
  id: string;
  title: string;
  artists: string;
  durationMs?: number;
  trackNumber?: number;
  explicit: boolean;
  spotifyUrl?: string;
}

export interface SpotifyCoverBatch {
  covers: SpotifyCover[];
  /** Human-readable notes for links Spotify could not resolve. */
  skipped: string[];
}

/** Spot's "Get Several Albums" endpoint accepts at most 20 IDs per request. */
export const MAX_SPOTIFY_RESOURCES = 20;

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

export function loadSavedSpotifyCovers(): SpotifyCover[] {
  try {
    const raw = window.localStorage.getItem(COVER_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(isSpotifyCover).slice(0, MAX_SPOTIFY_RESOURCES);
    }
    // Migrate the original single-cover format.
    return isSpotifyCover(parsed) ? [parsed] : [];
  } catch {
    return [];
  }
}

export function saveSpotifyCovers(covers: SpotifyCover[]): void {
  try {
    if (!covers.length) {
      window.localStorage.removeItem(COVER_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(
      COVER_STORAGE_KEY,
      JSON.stringify(covers.slice(0, MAX_SPOTIFY_RESOURCES))
    );
  } catch {
    // Non-fatal: the preview still works for this session.
  }
}

export function clearSavedSpotifyCovers(): void {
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

/**
 * Parses a comma- or newline-separated list of links, spotify: URIs, and bare
 * IDs. Invalid entries are ignored so one bad link cannot block the rest.
 */
export function parseSpotifyResources(
  input: string,
  fallbackType: SpotifyResourceType = 'album'
): SpotifyResourceRef[] {
  const tokens = input.split(/[\s,]+/).filter(Boolean);
  const refs: SpotifyResourceRef[] = [];

  for (const token of tokens) {
    const ref = parseSpotifyResource(token, fallbackType);
    if (!ref) continue;
    if (refs.some((entry) => entry.type === ref.type && entry.id === ref.id)) continue;
    refs.push(ref);
  }

  return refs;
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

interface SpotifyErrorPayload {
  status?: number;
  message?: string;
  reason?: string;
}

/** Reads the documented ErrorObject: `{ error: { status, message, reason? } }`. */
async function readSpotifyError(response: Response): Promise<SpotifyErrorPayload> {
  try {
    const json: unknown = (await response.json()) as unknown;
    const root = asRecord(json);
    const error = asRecord(root?.error) ?? root;
    return {
      status: typeof error?.status === 'number' ? error.status : response.status,
      message: typeof error?.message === 'string' ? error.message : undefined,
      reason: typeof error?.reason === 'string' ? error.reason : undefined,
    };
  } catch {
    return { status: response.status };
  }
}

type SpotifyTokenRenewer = () => Promise<string | null>;

interface SpotifyRequestContext {
  token: string;
  renew?: SpotifyTokenRenewer;
}

function coverKey(ref: Pick<SpotifyResourceRef, 'type' | 'id'>): string {
  return `${ref.type}:${ref.id}`;
}

/** Resolves a pasted token first, then the PKCE session. */
async function resolveSpotifyContext(tokenOverride?: string): Promise<SpotifyRequestContext> {
  const pastedToken = normalizeSpotifyToken(tokenOverride ?? '') || getSpotifyToken();
  const token = pastedToken ?? (await getValidSpotifyAccessToken());
  if (!token) {
    throw new SpotifyApiError('Connect Spotify in Settings, or paste an access token.');
  }
  return { token, renew: pastedToken ? undefined : renewSpotifyAccessToken };
}

function toAlbumCover(
  ref: SpotifyResourceRef,
  album: Record<string, unknown>
): SpotifyCover | null {
  const image = pickLargestImage(album.images);
  if (!image) return null;
  const artists = Array.isArray(album.artists)
    ? album.artists
        .map((artist) => asRecord(artist)?.name)
        .filter((name): name is string => typeof name === 'string')
    : [];
  const releaseDate = typeof album.release_date === 'string' ? album.release_date : undefined;
  return {
    id: ref.id,
    type: 'album',
    url: image.url,
    width: image.width,
    height: image.height,
    title: typeof album.name === 'string' ? album.name : undefined,
    subtitle: artists.length ? artists.join(', ') : undefined,
    year: releaseDate ? releaseDate.slice(0, 4) : undefined,
    totalTracks: typeof album.total_tracks === 'number' ? album.total_tracks : undefined,
    fetchedAt: Date.now(),
  };
}

function toTrack(value: unknown): SpotifyTrack | null {
  const record = asRecord(value);
  if (!record || typeof record.id !== 'string') return null;
  const artists = Array.isArray(record.artists)
    ? record.artists
        .map((artist) => asRecord(artist)?.name)
        .filter((name): name is string => typeof name === 'string')
    : [];
  const external = asRecord(record.external_urls);
  return {
    id: record.id,
    title: typeof record.name === 'string' ? record.name : 'Untitled track',
    artists: artists.join(', '),
    durationMs: typeof record.duration_ms === 'number' ? record.duration_ms : undefined,
    trackNumber: typeof record.track_number === 'number' ? record.track_number : undefined,
    explicit: record.explicit === true,
    spotifyUrl: typeof external?.spotify === 'string' ? external.spotify : undefined,
  };
}

async function requestSpotify(path: string, token: string): Promise<Response> {
  try {
    return await fetch(`${API_BASE}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
  } catch {
    throw new SpotifyApiError(
      'Could not reach Spotify. Check your connection, or an ad/tracker blocker may be blocking api.spotify.com.'
    );
  }
}

async function spotifyGet(
  path: string,
  token: string,
  renew?: SpotifyTokenRenewer
): Promise<unknown> {
  let response = await requestSpotify(path, token);

  // A token can be revoked before its recorded expiry, so renew it and retry once.
  if (response.status === 401 && renew) {
    const renewed = await renew().catch(() => null);
    if (!renewed) {
      throw new SpotifyApiError(
        'Spotify authorization expired. Reconnect Spotify in Settings and try again.',
        401
      );
    }
    response = await requestSpotify(path, renewed);
  }

  if (response.ok) {
    try {
      return (await response.json()) as unknown;
    } catch {
      throw new SpotifyApiError('Spotify returned a response that could not be read.');
    }
  }

  const apiError = await readSpotifyError(response);

  if (response.status === 401) {
    throw new SpotifyApiError(
      'Spotify rejected the token (401). Reconnect Spotify, or paste a fresh access token.',
      401
    );
  }
  if (response.status === 403) {
    throw new SpotifyApiError(
      'Spotify denied access (403). For Personal apps that usually means: this account is not on the app allowlist (owner + 5 users), the app owner has no Spotify Premium, the token lacks playlist-read scopes, or the playlist is private.',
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
    if (apiError.reason === 'QUOTA_EXCEEDED') {
      throw new SpotifyApiError(
        'This Spotify app has used up its daily quota. Requests are paused — wait for the quota to reset instead of retrying.',
        429
      );
    }
    const retryAfter = response.headers.get('Retry-After');
    const wait = retryAfter ? ` Try again in ${retryAfter} seconds.` : ' Try again shortly.';
    throw new SpotifyApiError(`Spotify rate limit reached (429).${wait}`, 429);
  }
  if (response.status === 400) {
    throw new SpotifyApiError(
      apiError.message ?? 'Spotify rejected the request (400). Check the link or ID.',
      400
    );
  }
  if (response.status >= 500) {
    throw new SpotifyApiError(
      `Spotify is having trouble right now (${response.status}). Try again in a moment.`,
      response.status
    );
  }

  throw new SpotifyApiError(
    apiError.message ?? `Spotify request failed (${response.status}).`,
    response.status
  );
}

async function fetchAlbumCover(
  ref: SpotifyResourceRef,
  context: SpotifyRequestContext
): Promise<SpotifyCover> {
  // GET /v1/albums/{id} returns the album object, including `images` and `name`.
  const payload = await spotifyGet(`/albums/${ref.id}`, context.token, context.renew);
  const album = asRecord(payload);
  const cover = album ? toAlbumCover(ref, album) : null;
  if (!cover) {
    throw new SpotifyApiError('That album has no cover image available.');
  }
  return cover;
}

interface SpotifyPlaylistMeta {
  title?: string;
  owner?: string;
  totalTracks?: number;
}

/**
 * Best-effort playlist metadata.
 *
 * `GET /v1/playlists/{id}/images` returns only images, so the display name,
 * owner, and track count are read from the playlist object when the token has
 * access. Failure here never blocks the cover itself.
 */
async function fetchPlaylistMeta(
  playlistId: string,
  context: SpotifyRequestContext
): Promise<SpotifyPlaylistMeta> {
  try {
    const payload = await spotifyGet(
      `/playlists/${playlistId}?fields=name,owner(display_name),tracks(total)`,
      context.token,
      context.renew
    );
    const playlist = asRecord(payload);
    if (!playlist) return {};
    const owner = asRecord(playlist.owner);
    const tracks = asRecord(playlist.tracks);
    return {
      title: typeof playlist.name === 'string' ? playlist.name : undefined,
      owner: typeof owner?.display_name === 'string' ? owner.display_name : undefined,
      totalTracks: typeof tracks?.total === 'number' ? tracks.total : undefined,
    };
  } catch {
    return {};
  }
}

async function fetchPlaylistCover(
  ref: SpotifyResourceRef,
  context: SpotifyRequestContext
): Promise<SpotifyCover> {
  // GET /v1/playlists/{playlist_id}/images returns a bare array of images.
  const payload = await spotifyGet(`/playlists/${ref.id}/images`, context.token, context.renew);
  const image = pickLargestImage(payload);
  if (!image) {
    throw new SpotifyApiError(
      `Playlist ${ref.id} has no cover image yet. Spotify playlists without a custom cover return an empty list.`
    );
  }

  const meta = await fetchPlaylistMeta(ref.id, context);
  return {
    id: ref.id,
    type: 'playlist',
    url: image.url,
    width: image.width,
    height: image.height,
    title: meta.title,
    subtitle: meta.owner ? `By ${meta.owner}` : undefined,
    totalTracks: meta.totalTracks,
    fetchedAt: Date.now(),
  };
}

/**
 * Loads covers for one or more playlist/album links.
 *
 * Albums are grouped into a single `GET /v1/albums?ids=` request (Spotify caps
 * it at 20 IDs); playlists use their individual images endpoint. Unresolvable
 * links are reported in `skipped` instead of aborting the whole batch.
 */
export async function fetchSpotifyCovers(
  input: string,
  fallbackType: SpotifyResourceType = 'album',
  tokenOverride?: string
): Promise<SpotifyCoverBatch> {
  const refs = parseSpotifyResources(input, fallbackType);
  if (!refs.length) {
    throw new SpotifyApiError(
      'Paste at least one valid Spotify playlist/album link, spotify: URI, or 22-character ID.'
    );
  }
  if (refs.length > MAX_SPOTIFY_RESOURCES) {
    throw new SpotifyApiError(
      `Spotify accepts up to ${MAX_SPOTIFY_RESOURCES} album IDs per request. Remove some links and try again.`
    );
  }

  const context = await resolveSpotifyContext(tokenOverride);
  const found = new Map<string, SpotifyCover>();
  const skipped: string[] = [];
  let firstError: SpotifyApiError | null = null;

  const recordFailure = (error: unknown): SpotifyApiError => {
    const apiError =
      error instanceof SpotifyApiError
        ? error
        : new SpotifyApiError('Could not load that Spotify link.');
    firstError ??= apiError;
    return apiError;
  };

  const albumRefs = refs.filter((ref) => ref.type === 'album');
  const playlistRefs = refs.filter((ref) => ref.type === 'playlist');

  if (albumRefs.length === 1) {
    const ref = albumRefs[0];
    try {
      found.set(coverKey(ref), await fetchAlbumCover(ref, context));
    } catch (error) {
      const apiError = recordFailure(error);
      skipped.push(`album ${ref.id}: ${apiError.message}`);
    }
  } else if (albumRefs.length > 1) {
    try {
      const ids = albumRefs.map((ref) => ref.id).join(',');
      const payload = await spotifyGet(`/albums?ids=${ids}`, context.token, context.renew);
      const root = asRecord(payload);
      const items = Array.isArray(root?.albums) ? root.albums : [];

      // Response items keep request order; unavailable albums are `null`.
      albumRefs.forEach((ref, index) => {
        const album = asRecord(items[index]);
        const cover = album ? toAlbumCover(ref, album) : null;
        if (cover) {
          found.set(coverKey(ref), cover);
        } else {
          skipped.push(`album ${ref.id}: unavailable`);
        }
      });
    } catch (error) {
      const apiError = recordFailure(error);
      albumRefs.forEach((ref) => skipped.push(`album ${ref.id}: ${apiError.message}`));
    }
  }

  for (const ref of playlistRefs) {
    try {
      found.set(coverKey(ref), await fetchPlaylistCover(ref, context));
    } catch (error) {
      const apiError = recordFailure(error);
      skipped.push(`playlist ${ref.id}: ${apiError.message}`);
    }
  }

  const covers = refs
    .map((ref) => found.get(coverKey(ref)))
    .filter((cover): cover is SpotifyCover => Boolean(cover));

  if (!covers.length) {
    if (firstError) throw firstError;
    throw new SpotifyApiError('Spotify returned no covers for those links.');
  }

  return { covers, skipped };
}

/**
 * Loads the track list for one album via `GET /v1/albums/{id}/tracks`.
 * Metadata only — no playback URLs are requested.
 */
export async function fetchSpotifyAlbumTracks(
  albumId: string,
  tokenOverride?: string
): Promise<SpotifyTrack[]> {
  if (!SPOTIFY_ID_PATTERN.test(albumId)) {
    throw new SpotifyApiError('That is not a valid 22-character Spotify album ID.');
  }

  const context = await resolveSpotifyContext(tokenOverride);
  const payload = await spotifyGet(
    `/albums/${albumId}/tracks?limit=50`,
    context.token,
    context.renew
  );
  const root = asRecord(payload);
  const items = Array.isArray(root?.items) ? root.items : [];

  return items.map(toTrack).filter((track): track is SpotifyTrack => track !== null);
}

export function getSpotifyEmbedUrl(cover: Pick<SpotifyCover, 'type' | 'id'>): string {
  return `https://open.spotify.com/${cover.type}/${cover.id}`;
}
