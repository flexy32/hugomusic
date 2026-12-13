import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  ExternalLink,
  KeyRound,
  ListMusic,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  clearSpotifyToken,
  fetchSpotifyResourceMeta,
  fetchSpotifyResourceTracks,
  getSpotifyEmbedUrl,
  getSpotifyToken,
  parseSpotifyResource,
  saveSpotifyToken,
  SpotifyApiError,
  type SpotifyResourceType,
  type SpotifyTrack,
} from '../services/spotifyService';
import { getSpotifyRedirectUri } from '../config/spotify';
import {
  clearSpotifyAuthSession,
  hasSpotifyAuthSession,
  SPOTIFY_AUTH_EVENT,
  startSpotifyLogin,
  takeSpotifyAuthError,
} from '../services/spotifyAuth';

interface LoadedPlaylist {
  key: string;
  type: SpotifyResourceType;
  id: string;
  title?: string;
  subtitle?: string;
  totalTracks?: number;
  tracks: SpotifyTrack[];
}

function formatTrackTime(ms?: number): string {
  if (!ms || ms <= 0) return '–';
  const totalSeconds = Math.round(ms / 1000);
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

/**
 * Feed section that lets listeners paste a Spotify playlist or album link and
 * browse its track list. No cover art is shown — this is metadata only, and
 * Spotify audio never plays here.
 */
export function AddPlaylistCard() {
  const [hasToken, setHasToken] = useState(() => Boolean(getSpotifyToken()));
  const [connected, setConnected] = useState(() => hasSpotifyAuthSession());
  const [connecting, setConnecting] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [resourceInput, setResourceInput] = useState('');
  const [resourceType, setResourceType] = useState<SpotifyResourceType>('playlist');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playlists, setPlaylists] = useState<LoadedPlaylist[]>([]);
  const redirectUri = getSpotifyRedirectUri();

  useEffect(() => {
    const sync = () => {
      setConnected(hasSpotifyAuthSession());
      setHasToken(Boolean(getSpotifyToken()));
      const authError = takeSpotifyAuthError();
      if (authError) setError(authError);
    };
    sync();
    window.addEventListener(SPOTIFY_AUTH_EVENT, sync);
    return () => window.removeEventListener(SPOTIFY_AUTH_EVENT, sync);
  }, []);

  const handleConnect = async () => {
    setError(null);
    setConnecting(true);
    try {
      await startSpotifyLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open Spotify login.');
      setConnecting(false);
    }
  };

  const handleDisconnect = () => {
    clearSpotifyAuthSession();
    setConnected(false);
    setError(null);
  };

  const handleSaveToken = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const saved = saveSpotifyToken(tokenInput);
    setHasToken(Boolean(saved));
    setTokenInput('');
    setError(null);
  };

  const handleClearToken = () => {
    clearSpotifyToken();
    setHasToken(false);
    setTokenInput('');
    setError(null);
  };

  const handleResourceChange = (value: string) => {
    setResourceInput(value);
    const parsed = parseSpotifyResource(value, resourceType);
    if (parsed) setResourceType(parsed.type);
  };

  const handleAddPlaylist = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    setError(null);
    const ref = parseSpotifyResource(resourceInput, resourceType);
    if (!ref) {
      setError('Paste a valid Spotify playlist or album link, or a 22-character ID.');
      return;
    }

    const key = `${ref.type}:${ref.id}`;
    setResourceType(ref.type);
    setLoading(true);
    try {
      const [meta, tracks] = await Promise.all([
        fetchSpotifyResourceMeta(ref.type, ref.id).catch(() => null),
        fetchSpotifyResourceTracks(ref.type, ref.id),
      ]);
      setPlaylists((current) => [
        {
          key,
          type: ref.type,
          id: ref.id,
          title: meta?.title,
          subtitle: meta?.subtitle,
          totalTracks: meta?.totalTracks,
          tracks,
        },
        ...current.filter((playlist) => playlist.key !== key),
      ]);
      setResourceInput('');
    } catch (err) {
      setError(
        err instanceof SpotifyApiError ? err.message : 'Could not load that playlist.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRemovePlaylist = (key: string) => {
    setPlaylists((current) => current.filter((playlist) => playlist.key !== key));
  };

  return (
    <section
      aria-labelledby="feed-add-playlist"
      className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4"
    >
      <header className="flex items-start gap-2.5 min-w-0">
        <ListMusic className="w-5 h-5 text-[var(--accent)] shrink-0 mt-1" aria-hidden="true" />
        <div className="min-w-0">
          <h2
            id="feed-add-playlist"
            className="font-display-serif text-2xl sm:text-3xl font-normal tracking-tight"
          >
            Add Playlist
          </h2>
          <p className="text-sm text-[var(--muted)] mt-1">
            Paste a Spotify playlist or album link to see its tracks.
          </p>
        </div>
      </header>

      {/* Credentials — kept here because the Feed now owns playlist loading. */}
      {connected ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] bg-[var(--accent-soft)] border border-[var(--accent)]/30 px-4 py-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent)]">
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            Spotify connected
          </span>
          <button
            type="button"
            onClick={handleDisconnect}
            className="min-h-[40px] px-3 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-xs font-bold inline-flex items-center gap-1.5 text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Disconnect
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleConnect}
              disabled={connecting}
              className="min-h-[44px] px-4 rounded-full bg-[var(--accent)] text-[var(--on-accent)] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 hover:brightness-105 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-wait cursor-pointer"
            >
              {connecting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {connecting ? 'Opening Spotify…' : 'Connect Spotify'}
            </button>
            <span className="text-[11px] text-[var(--muted)]">
              {hasToken ? 'Using a saved access token.' : 'Or use an access token below.'}
            </span>
          </div>

          <details className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-raised)]/40 px-4 py-2.5">
            <summary className="text-xs font-bold cursor-pointer select-none inline-flex items-center gap-1.5 text-[var(--muted)] hover:text-[var(--text)]">
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              {hasToken ? 'Replace access token' : 'Use an access token'}
            </summary>
            <form onSubmit={handleSaveToken} className="space-y-2 pt-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="password"
                  value={tokenInput}
                  onChange={(event) => setTokenInput(event.target.value)}
                  placeholder="Authorization: Bearer BQC…"
                  autoComplete="off"
                  spellCheck={false}
                  aria-label="Spotify access token"
                  className="flex-1 min-h-[44px] px-4 rounded-[14px] bg-[var(--surface-raised)]/60 border border-[var(--border)] text-sm outline-none focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 rounded-full bg-[var(--accent)] text-[var(--on-accent)] text-xs font-extrabold hover:brightness-105 active:scale-95 transition-all cursor-pointer"
                  >
                    Save
                  </button>
                  {hasToken && (
                    <button
                      type="button"
                      onClick={handleClearToken}
                      className="min-h-[44px] px-4 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-xs font-bold text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <p className="text-[10px] leading-relaxed text-[var(--muted)]">
                Personal app only. Redirect URI:{' '}
                <code className="text-[var(--text)] break-all">{redirectUri}</code>
              </p>
            </form>
          </details>
        </div>
      )}

      {/* Playlist / album link */}
      <form onSubmit={handleAddPlaylist} className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="add-playlist-input" className="text-sm font-bold">
            Playlist or album link
          </label>
          <div
            className="inline-flex p-1 rounded-full bg-[var(--surface-raised)]/60 border border-[var(--border)]"
            role="group"
            aria-label="Default type for bare Spotify IDs"
          >
            {(['playlist', 'album'] as const).map((option) => {
              const active = resourceType === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setResourceType(option)}
                  aria-pressed={active}
                  className={`min-h-[36px] px-3.5 rounded-full text-[11px] font-extrabold capitalize transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="add-playlist-input"
            type="text"
            value={resourceInput}
            onChange={(event) => handleResourceChange(event.target.value)}
            placeholder="https://open.spotify.com/playlist/…"
            autoComplete="off"
            spellCheck={false}
            className="flex-1 min-h-[48px] px-4 rounded-[16px] bg-[var(--surface-raised)]/60 border border-[var(--border)] text-sm outline-none focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={loading}
            className="min-h-[48px] px-5 rounded-full bg-[var(--accent)] text-[var(--on-accent)] text-sm font-extrabold inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-wait cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="w-4 h-4" aria-hidden="true" />
            )}
            {loading ? 'Adding…' : 'Add Playlist'}
          </button>
        </div>
        <p className="text-[11px] leading-relaxed text-[var(--muted)]">
          Metadata only — Spotify audio never plays in Hugo.
        </p>
      </form>

      {error && (
        <p
          role="alert"
          className="text-xs leading-relaxed text-red-600 dark:text-red-300 bg-red-500/10 border border-red-500/25 rounded-[14px] px-3.5 py-2.5"
        >
          {error}
        </p>
      )}

      {playlists.length > 0 && (
        <div className="space-y-3 pt-3 border-t border-[var(--border)]">
          {playlists.map((playlist) => (
            <article
              key={playlist.key}
              className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-raised)]/40 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--muted)] font-bold">
                      {playlist.type}
                    </span>
                    <span className="text-[10px] font-bold text-[var(--muted)]">
                      · {playlist.tracks.length} tracks
                    </span>
                  </div>
                  <h3 className="text-base font-bold truncate">
                    {playlist.title ?? `${playlist.type} ${playlist.id}`}
                  </h3>
                  {playlist.subtitle && (
                    <p className="text-xs text-[var(--muted)] truncate">{playlist.subtitle}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={getSpotifyEmbedUrl(playlist)}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[40px] px-3 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-[11px] font-bold inline-flex items-center gap-1.5 hover:text-[var(--accent)] transition-colors"
                  >
                    Open
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleRemovePlaylist(playlist.key)}
                    aria-label={`Remove ${playlist.title ?? playlist.id}`}
                    className="min-h-[40px] min-w-[40px] px-2 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] inline-flex items-center justify-center text-[var(--muted)] hover:text-red-500 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {playlist.tracks.length > 0 ? (
                <ol className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                  {playlist.tracks.map((track) => (
                    <li key={track.id} className="flex items-baseline gap-2 text-xs">
                      <span className="w-5 shrink-0 text-right tabular-nums text-[var(--muted)]">
                        {track.trackNumber ?? '–'}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">
                          {track.title}
                          {track.explicit && (
                            <span
                              className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-[4px] bg-[var(--muted)]/20 text-[9px] font-extrabold text-[var(--muted)] align-middle"
                              title="Explicit"
                            >
                              E
                            </span>
                          )}
                        </span>
                        {track.artists && (
                          <span className="block truncate text-[11px] text-[var(--muted)]">
                            {track.artists}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 tabular-nums text-[11px] text-[var(--muted)]">
                        {formatTrackTime(track.durationMs)}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-[11px] text-[var(--muted)]">
                  Spotify returned no tracks for this {playlist.type}.
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
