import {
  fetchSpotifyResourceMeta,
  fetchSpotifyResourceTracks,
  parseSpotifyResource,
  SpotifyApiError,
} from './spotifyService';

export type PlaylistProvider = 'spotify' | 'apple' | 'youtube' | 'amazon';

export interface ImportedTrack {
  id: string;
  title: string;
  artists: string;
  album?: string;
  durationMs?: number;
  artworkUrl?: string;
  sourceUrl?: string;
}

export interface ImportedPlaylist {
  id: string;
  provider: PlaylistProvider;
  providerLabel: string;
  title: string;
  owner?: string;
  sourceUrl: string;
  coverUrl?: string;
  tracks: ImportedTrack[];
  importedAt: number;
  warnings: string[];
}

interface ParsedPlaylist {
  tracks: ImportedTrack[];
  title?: string;
  owner?: string;
}

interface ImportOptions {
  onProgress?: (message: string) => void;
}

export const PROVIDER_LABELS: Record<PlaylistProvider, string> = {
  spotify: 'Spotify',
  apple: 'Apple Music',
  youtube: 'YouTube Music',
  amazon: 'Amazon Music',
};

const STORAGE_KEY = 'hugo-imported-playlists-v1';
const MAX_SAVED_PLAYLISTS = 8;
const READER_TIMEOUT_MS = 90_000;

const env = (
  import.meta as ImportMeta & {
    env?: { VITE_PLAYLIST_READER?: string; VITE_JINA_API_KEY?: string };
  }
).env;

const READER_BASE = env?.VITE_PLAYLIST_READER?.trim() || 'https://r.jina.ai/';
const READER_KEY = env?.VITE_JINA_API_KEY?.trim();

/* -------------------------------------------------------------------------- */
/* URL detection                                                              */
/* -------------------------------------------------------------------------- */

function asUrl(input: string): URL | null {
  const raw = input.trim();
  if (!raw) return null;
  try {
    return new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
}

export function detectPlaylistProvider(input: string): PlaylistProvider | null {
  const raw = input.trim();
  if (!raw) return null;
  if (/^spotify:/i.test(raw)) return 'spotify';
  // A bare 22-character ID is the Spotify shorthand used by the old loader.
  if (/^[A-Za-z0-9]{22}$/.test(raw)) return 'spotify';

  const url = asUrl(raw);
  if (!url) return null;
  const host = url.hostname.toLowerCase();

  if (host.endsWith('spotify.com')) return 'spotify';
  if (host.endsWith('music.apple.com') || host === 'itunes.apple.com') return 'apple';
  if (
    host.endsWith('youtube.com') ||
    host.endsWith('youtu.be') ||
    host.endsWith('youtube-nocookie.com')
  ) {
    return 'youtube';
  }
  if (host.endsWith('music.amazon.com')) return 'amazon';
  if (host.endsWith('amazon.com') && url.pathname.includes('/music/')) return 'amazon';
  return null;
}

export function isPlaylistUrl(input: string): boolean {
  const provider = detectPlaylistProvider(input);
  if (!provider) return false;
  if (provider === 'spotify') return parseSpotifyResource(input, 'playlist') !== null;

  const url = asUrl(input);
  if (!url) return false;
  if (provider === 'youtube') {
    return url.searchParams.has('list') || /[?&]list=/.test(url.search);
  }
  if (provider === 'apple') {
    return /\/(playlist|album)\//i.test(url.pathname);
  }
  return /(\/playlists\/|\/user-playlists\/|\/my\/playlists\/)/i.test(url.pathname);
}

/* -------------------------------------------------------------------------- */
/* Public entry point                                                         */
/* -------------------------------------------------------------------------- */

export async function importPlaylist(
  input: string,
  options: ImportOptions = {}
): Promise<ImportedPlaylist> {
  const provider = detectPlaylistProvider(input);
  if (!provider) {
    throw new Error(
      'Paste a playlist link from Spotify, Apple Music, YouTube Music, or Amazon Music.'
    );
  }
  if (!isPlaylistUrl(input)) {
    throw new Error(
      `That ${PROVIDER_LABELS[provider]} link does not look like a playlist. Open the playlist and copy its share link.`
    );
  }

  options.onProgress?.('Opening the playlist…');

  const result =
    provider === 'spotify'
      ? await importSpotify(input)
      : await importFromReader(provider, input, options);

  if (result.tracks.length === 0) {
    throw new Error(
      `No tracks were found. The ${PROVIDER_LABELS[provider]} playlist may be private, empty, or temporarily unavailable.`
    );
  }

  return {
    id: `${provider}:${playlistIdFromUrl(provider, result.sourceUrl)}`,
    provider,
    providerLabel: PROVIDER_LABELS[provider],
    title: result.title || `${PROVIDER_LABELS[provider]} playlist`,
    owner: result.owner,
    sourceUrl: result.sourceUrl,
    coverUrl: result.tracks.find((track) => track.artworkUrl)?.artworkUrl,
    tracks: result.tracks,
    importedAt: Date.now(),
    warnings: [],
  };
}

/* -------------------------------------------------------------------------- */
/* Spotify                                                                    */
/* -------------------------------------------------------------------------- */

interface SpotifyImportResult {
  sourceUrl: string;
  title?: string;
  owner?: string;
  tracks: ImportedTrack[];
}

async function importSpotify(input: string): Promise<SpotifyImportResult> {
  const ref = parseSpotifyResource(input, 'playlist');
  if (!ref) {
    throw new Error('Paste a valid Spotify playlist or album link.');
  }

  const [meta, tracks] = await Promise.all([
    fetchSpotifyResourceMeta(ref.type, ref.id).catch(() => null),
    fetchSpotifyResourceTracks(ref.type, ref.id),
  ]);

  return {
    title: meta?.title,
    owner: meta?.subtitle,
    sourceUrl: `https://open.spotify.com/${ref.type}/${ref.id}`,
    tracks: tracks.map((track) => ({
      id: track.id,
      title: track.title,
      artists: track.artists || 'Unknown artist',
      album: track.album,
      durationMs: track.durationMs,
      artworkUrl: track.artworkUrl,
      sourceUrl: track.spotifyUrl,
    })),
  };
}

/* -------------------------------------------------------------------------- */
/* Apple Music / YouTube Music / Amazon Music (via the Reader proxy)          */
/* -------------------------------------------------------------------------- */

interface ReaderPage {
  html: string;
  doc: Document;
}

async function readWithReader(target: string): Promise<ReaderPage> {
  const endpoint = READER_BASE.endsWith('/') ? READER_BASE : `${READER_BASE}/`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), READER_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${endpoint}${target}`, {
      headers: {
        Accept: 'text/html',
        'X-Return-Format': 'html',
        ...(READER_KEY ? { 'x-api-key': READER_KEY } : {}),
      },
      cache: 'no-store',
      signal: controller.signal,
    });
  } catch (err) {
    throw new Error(
      err instanceof DOMException && err.name === 'AbortError'
        ? 'The playlist reader timed out. Check your connection and try again.'
        : 'Could not reach the playlist reader. Check your connection and try again.'
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new Error(
      `The playlist reader could not open that link (${response.status}). Make sure the playlist is public and try again.`
    );
  }

  const html = await response.text();
  if (!html || html.length < 500 || !/<html[\s>]/i.test(html)) {
    throw new Error(
      'The playlist reader returned an empty page. Make sure the playlist is public and try again.'
    );
  }

  return { html, doc: new DOMParser().parseFromString(html, 'text/html') };
}

async function importFromReader(
  provider: Exclude<PlaylistProvider, 'spotify'>,
  url: string,
  options: ImportOptions
): Promise<SpotifyImportResult> {
  const normalized = normalizeReaderUrl(provider, url);
  options.onProgress?.(`Loading ${PROVIDER_LABELS[provider]} playlist…`);

  const page = await readWithReader(normalized);
  options.onProgress?.(`Reading ${PROVIDER_LABELS[provider]} tracks…`);

  const parsed =
    provider === 'apple'
      ? parseAppleMusic(page.doc, normalized)
      : provider === 'amazon'
        ? parseAmazonMusic(page.doc, normalized)
        : parseYouTubeMusic(page.html, page.doc, normalized);

  return {
    title: parsed.title,
    owner: parsed.owner,
    sourceUrl: normalized,
    tracks: parsed.tracks,
  };
}

function normalizeReaderUrl(
  provider: Exclude<PlaylistProvider, 'spotify'>,
  url: string
): string {
  const parsed = asUrl(url);
  if (!parsed) return url;
  parsed.protocol = 'https:';

  if (provider === 'youtube') {
    const list = parsed.searchParams.get('list');
    if (!list) return url;
    // The watch page exposes server-rendered track data; the Music home page
    // only ships a client-side shell to the reader.
    return `https://www.youtube.com/playlist?list=${encodeURIComponent(list)}&hl=en`;
  }

  parsed.hash = '';
  return parsed.toString();
}

function playlistIdFromUrl(
  provider: PlaylistProvider,
  url: string
): string {
  try {
    const parsed = new URL(url);
    if (provider === 'youtube') return parsed.searchParams.get('list') ?? url;
    if (provider === 'spotify') {
      const ref = parseSpotifyResource(url, 'playlist');
      return ref ? `${ref.type}:${ref.id}` : url;
    }
    const segments = parsed.pathname.split('/').filter(Boolean);
    return segments.at(-1) ?? url;
  } catch {
    return url;
  }
}

/* -------------------------------------------------------------------------- */
/* Shared helpers                                                             */
/* -------------------------------------------------------------------------- */

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

function cleanText(value: string | null | undefined): string | undefined {
  const text = value?.replace(/\s+/g, ' ').trim();
  return text || undefined;
}

function parseClock(value: string | null | undefined): number | undefined {
  const match = cleanText(value)?.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return undefined;
  const first = Number(match[1]);
  const second = Number(match[2]);
  if (match[3] !== undefined) {
    return (first * 3600 + second * 60 + Number(match[3])) * 1000;
  }
  return (first * 60 + second) * 1000;
}

function parseIsoDuration(value: string | null | undefined): number | undefined {
  const match = value?.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
  if (!match) return undefined;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  const total = (hours * 3600 + minutes * 60 + seconds) * 1000;
  return total > 0 ? total : undefined;
}

function absoluteUrl(href: string | null | undefined, base: string): string | undefined {
  if (!href) return undefined;
  try {
    return new URL(href, base).toString();
  } catch {
    return undefined;
  }
}

function dedupeTracks(tracks: ImportedTrack[]): ImportedTrack[] {
  const seen = new Set<string>();
  const result: ImportedTrack[] = [];
  for (const track of tracks) {
    const key = (track.sourceUrl ?? `${track.title}|${track.artists}`).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(track);
  }
  return result;
}

function titleFromDocument(doc: Document): string | undefined {
  const title = cleanText(doc.title);
  if (!title) return undefined;
  return (
    cleanText(
      title
        .replace(/\s*\|\s*.*$/i, '')
        .replace(/\s+[-–]\s+.*$/i, '')
        .replace(/\s+on Apple Music$/i, '')
    ) ?? title
  );
}

/* ------------------------------- Apple ------------------------------------ */

function parseAppleMusic(doc: Document, sourceUrl: string): ParsedPlaylist {
  const scope = doc.querySelector('[data-testid="tracklist"]') ?? doc;
  const rows = Array.from(scope.querySelectorAll('[data-testid="track-list-item"]'));

  const tracks = rows
    .map((row, index): ImportedTrack | null => {
      const title = cleanText(row.querySelector('[data-testid="track-title"]')?.textContent);
      if (!title) return null;

      const link = row.querySelector('a[href*="/song/"]');
      const href = link?.getAttribute('href') ?? undefined;
      const artist =
        cleanText(row.querySelector('[data-testid="track-column-secondary"]')?.textContent) ??
        cleanText(row.querySelector('[data-testid="track-title-by-line"] a')?.textContent);
      const album = cleanText(
        row.querySelector('[data-testid="track-column-tertiary"]')?.textContent
      );
      const time = row.querySelector('time[data-testid="track-duration"]');
      const artworkSource = row.querySelector('[data-testid="artwork"] source');
      const artwork =
        appleArtworkUrl(artworkSource?.getAttribute('srcset')) ??
        absoluteUrl(
          row.querySelector('[data-testid="artwork"] img')?.getAttribute('src'),
          'https://music.apple.com'
        );

      const id = href?.match(/\/(\d+)(?:[?#]|$)/)?.[1] ?? `apple-${index + 1}`;
      return {
        id,
        title,
        artists: artist ?? 'Unknown artist',
        album,
        durationMs: parseIsoDuration(time?.getAttribute('datetime')) ?? parseClock(time?.textContent),
        artworkUrl: artwork,
        sourceUrl: absoluteUrl(href, sourceUrl) ?? sourceUrl,
      };
    })
    .filter((track): track is ImportedTrack => track !== null);

  const heading = cleanText(doc.querySelector('h1')?.textContent);
  return {
    tracks: dedupeTracks(tracks),
    title: heading ?? titleFromDocument(doc),
  };
}

function appleArtworkUrl(srcset: string | null | undefined): string | undefined {
  const first = srcset?.split(',')[0]?.trim().split(/\s+/)[0];
  if (!first) return undefined;
  return first.replace(/\/(\d+)x(\d+)bb(?:-\d+)?\.(jpe?g|webp|png)$/i, '/600x600bb.$3');
}

/* ------------------------------- Amazon ----------------------------------- */

function parseAmazonMusic(doc: Document, sourceUrl: string): ParsedPlaylist {
  const rows = Array.from(doc.querySelectorAll('music-image-row[primary-text]'));

  const tracks = rows
    .map((row, index): ImportedTrack | null => {
      const title = cleanText(row.getAttribute('primary-text'));
      const href = row.getAttribute('primary-href') ?? undefined;
      if (!title || !href?.includes('trackAsin=')) return null;

      const durationText = row.querySelector('.col4 span')?.textContent;
      const id =
        new URL(href, 'https://music.amazon.com').searchParams.get('trackAsin') ??
        `amazon-${index + 1}`;
      return {
        id,
        title,
        artists: cleanText(row.getAttribute('secondary-text-1')) ?? 'Unknown artist',
        album: cleanText(row.getAttribute('secondary-text-2')),
        durationMs: parseClock(durationText),
        artworkUrl: absoluteUrl(row.getAttribute('image-src'), 'https://music.amazon.com'),
        sourceUrl: absoluteUrl(href, sourceUrl) ?? sourceUrl,
      };
    })
    .filter((track): track is ImportedTrack => track !== null);

  const pageTitle = doc.title.replace(/\s*\|\s*Community Playlist.*$/i, '');
  const title = cleanText(pageTitle) ?? titleFromDocument(doc);

  return { tracks: dedupeTracks(tracks), title };
}

/* ------------------------------- YouTube ---------------------------------- */

interface YouTubeLockup {
  contentId?: string;
  metadata?: {
    lockupMetadataViewModel?: {
      title?: { content?: string };
      image?: {
        decoratedAvatarViewModel?: {
          a11yLabel?: string;
        };
      };
      metadata?: {
        contentMetadataViewModel?: {
          metadataRows?: Array<{
            metadataParts?: Array<{ text?: { content?: string } }>;
          }>;
        };
      };
    };
  };
  contentImage?: {
    thumbnailViewModel?: {
      image?: { sources?: Array<{ url?: string }> };
      overlays?: Array<{
        thumbnailBottomOverlayViewModel?: {
          badges?: Array<{ thumbnailBadgeViewModel?: { text?: string } }>;
        };
      }>;
    };
  };
}

function parseYouTubeMusic(
  html: string,
  doc: Document,
  sourceUrl: string
): ParsedPlaylist {
  const data = extractYtInitialData(html);
  if (!data) {
    return { tracks: [], title: cleanText(doc.title) };
  }

  const microformat = asRecord(asRecord(data.microformat)?.microformatDataRenderer);
  const pageTitle = cleanText(typeof microformat?.title === 'string' ? microformat.title : doc.title);

  const lockups: YouTubeLockup[] = [];
  collectLockups(data, lockups);

  let owner: string | undefined;
  const tracks: ImportedTrack[] = [];

  for (const lockup of lockups) {
    const id = lockup.contentId;
    const meta = lockup.metadata?.lockupMetadataViewModel;
    const rawTitle = cleanText(meta?.title?.content);
    // Real video IDs are 11 characters; this skips channel and playlist lockups.
    if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id) || !rawTitle) continue;

    const ownerLabel = cleanText(meta?.image?.decoratedAvatarViewModel?.a11yLabel);
    if (!owner && ownerLabel) {
      owner = ownerLabel.replace(/^Go to channel\s+/i, '');
    }

    const rows = (meta?.metadata?.contentMetadataViewModel?.metadataRows ?? []).map((row) =>
      (row.metadataParts ?? [])
        .map((part) => cleanText(part.text?.content))
        .filter((part): part is string => Boolean(part))
    );

    // Music playlists put the artist on its own row; video playlists show
    // views/age instead, so leave the artist blank and fall back to the owner.
    const artistRow = rows.find((row) => row.length === 1 && !/^\d/.test(row[0]));
    const artist = artistRow?.[0] ? normalizeChannelName(artistRow[0]) : undefined;

    const durationText =
      lockup.contentImage?.thumbnailViewModel?.overlays
        ?.flatMap((overlay) => overlay.thumbnailBottomOverlayViewModel?.badges ?? [])
        ?.map((badge) => badge.thumbnailBadgeViewModel?.text)
        ?.find(Boolean) ??
      rows.flat().find((part) => /^\d{1,2}:\d{2}(?::\d{2})?$/.test(part));

    const cleaned = cleanYouTubeTitle(rawTitle, artist);
    tracks.push({
      id,
      title: cleaned.title,
      artists: cleaned.artist ?? artist ?? owner ?? 'Unknown artist',
      durationMs: parseClock(durationText),
      artworkUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      sourceUrl: `https://www.youtube.com/watch?v=${id}&list=${
        new URL(sourceUrl).searchParams.get('list') ?? ''
      }`,
    });
  }

  return {
    tracks: dedupeTracks(tracks),
    title: pageTitle,
    owner,
  };
}

function collectLockups(value: unknown, out: YouTubeLockup[]): void {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (const entry of value) collectLockups(entry, out);
    return;
  }
  const record = value as Record<string, unknown>;
  const lockup = record.lockupViewModel;
  if (lockup && typeof lockup === 'object') out.push(lockup as YouTubeLockup);
  for (const entry of Object.values(record)) collectLockups(entry, out);
}

function extractYtInitialData(html: string): Record<string, unknown> | null {
  const markers = ['var ytInitialData = ', 'window["ytInitialData"] = ', 'ytInitialData = '];
  for (const marker of markers) {
    const start = html.indexOf(marker);
    if (start === -1) continue;
    const json = extractJsonObject(html, start + marker.length);
    if (!json) continue;
    try {
      const parsed: unknown = JSON.parse(json);
      const record = asRecord(parsed);
      if (record) return record;
    } catch {
      // Try the next marker.
    }
  }
  return null;
}

/** Reads one balanced JSON object, respecting strings and escape sequences. */
function extractJsonObject(text: string, startIndex: number): string | null {
  const start = text.indexOf('{', startIndex);
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < text.length; i += 1) {
    const char = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
    } else if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}

function normalizeChannelName(value: string): string {
  return value.replace(/\s*-\s*Topic$/i, '').trim();
}

/** Lowercase, accent-free, punctuation-free text for loose comparisons. */
function foldText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function cleanYouTubeTitle(
  rawTitle: string,
  knownArtist?: string
): { title: string; artist?: string } {
  let artist = knownArtist;
  let title = rawTitle;

  const separator = title.indexOf(' - ');
  if (separator > 0 && separator < 90) {
    const prefix = title.slice(0, separator).trim();
    const rest = title.slice(separator + 3).trim();
    const artistKey = artist ? foldText(artist) : '';
    const prefixKey = foldText(prefix);
    const restKey = foldText(rest);
    const prefixMatchesArtist =
      !artistKey || prefixKey.includes(artistKey) || artistKey.includes(prefixKey);

    if (artistKey && (restKey.startsWith(artistKey) || restKey.includes(artistKey))) {
      // "Song (Official Video) - Artist" keeps the song part.
      title = prefix;
    } else if (prefixMatchesArtist && rest) {
      // "Artist - Song" moves the artist prefix into its own field.
      artist = artist ?? prefix;
      title = rest;
    }
  }

  title = title
    .replace(
      /\s*[([][^)\]]*\b(official|lyric|lyrics|audio|video|visuali[sz]er|performance|m\/v|mv)\b[^)\]]*[)\]]/gi,
      ' '
    )
    .replace(/\s+(?:ft\.?|feat\.?)\s+.*$/i, ' ')
    .replace(/\s*[-–|]\s*(?:official|lyric|audio|video).*$/i, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return { title: title || rawTitle, artist };
}

/* -------------------------------------------------------------------------- */
/* Persistence                                                                */
/* -------------------------------------------------------------------------- */

export function loadImportedPlaylists(): ImportedPlaylist[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isImportedPlaylist).slice(0, MAX_SAVED_PLAYLISTS);
  } catch {
    return [];
  }
}

export function saveImportedPlaylist(playlist: ImportedPlaylist): ImportedPlaylist[] {
  const existing = loadImportedPlaylists().filter((entry) => entry.id !== playlist.id);
  const next = [playlist, ...existing].slice(0, MAX_SAVED_PLAYLISTS);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Non-fatal: the playlist is still shown for this session.
  }
  return next;
}

export function removeImportedPlaylist(id: string): ImportedPlaylist[] {
  const next = loadImportedPlaylists().filter((entry) => entry.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore.
  }
  return next;
}

function isImportedPlaylist(value: unknown): value is ImportedPlaylist {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ImportedPlaylist>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.sourceUrl === 'string' &&
    Array.isArray(candidate.tracks)
  );
}

export function describeImportError(error: unknown): string {
  if (error instanceof SpotifyApiError) return error.message;
  return error instanceof Error ? error.message : 'Could not import that playlist.';
}
