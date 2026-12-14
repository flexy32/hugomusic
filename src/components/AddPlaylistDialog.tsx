import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Check,
  ChevronDown,
  ExternalLink,
  KeyRound,
  ListMusic,
  Loader2,
  LogIn,
  LogOut,
  Music2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { getSpotifyRedirectUri } from '../config/spotify';
import {
  clearSpotifyAuthSession,
  hasSpotifyAuthSession,
  SPOTIFY_AUTH_EVENT,
  startSpotifyLogin,
  takeSpotifyAuthError,
} from '../services/spotifyAuth';
import {
  clearSpotifyToken,
  getSpotifyToken,
  saveSpotifyToken,
} from '../services/spotifyService';
import {
  describeImportError,
  detectPlaylistProvider,
  importPlaylist,
  isPlaylistUrl,
  loadImportedPlaylists,
  PROVIDER_LABELS,
  removeImportedPlaylist,
  saveImportedPlaylist,
  type ImportedPlaylist,
  type PlaylistProvider,
} from '../services/playlistImportService';

interface AddPlaylistDialogProps {
  open: boolean;
  onClose: () => void;
}

const PROVIDERS: PlaylistProvider[] = ['spotify', 'apple', 'youtube', 'amazon'];

function formatTrackTime(ms?: number): string {
  if (!ms || ms <= 0) return '';
  const totalSeconds = Math.round(ms / 1000);
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

function Cover({
  src,
  alt,
  className,
  children,
}: {
  src?: string;
  alt: string;
  className: string;
  children?: ReactNode;
}) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-[var(--surface-raised)] ${className}`}
    >
      <span
        className="absolute inset-0 bg-gradient-to-br from-[var(--accent)]/35 via-transparent to-black/20"
        aria-hidden="true"
      />
      {src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="relative w-full h-full object-cover"
          onError={(event) => {
            event.currentTarget.style.visibility = 'hidden';
          }}
        />
      ) : (
        children ?? <Music2 className="relative w-1/3 h-1/3 text-[var(--muted)]" aria-hidden="true" />
      )}
    </span>
  );
}

/**
 * Modal opened from the Feed's "Add Playlist" button. Imports public playlists
 * from Spotify, Apple Music, YouTube Music, and Amazon Music. Tracks keep their
 * official title, artist, album, cover art, and a link back to the source.
 */
export function AddPlaylistDialog({ open, onClose }: AddPlaylistDialogProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [playlists, setPlaylists] = useState<ImportedPlaylist[]>(() => loadImportedPlaylists());
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [hasToken, setHasToken] = useState(() => Boolean(getSpotifyToken()));
  const [connected, setConnected] = useState(() => hasSpotifyAuthSession());
  const [connecting, setConnecting] = useState(false);
  const [tokenInput, setTokenInput] = useState('');

  const inputRef = useRef<HTMLInputElement | null>(null);
  const provider = detectPlaylistProvider(input);
  const redirectUri = getSpotifyRedirectUri();
  const connectTimer = useRef<number | null>(null);
  const errorRef = useRef<HTMLParagraphElement | null>(null);

  const stopConnectTimer = () => {
    if (connectTimer.current !== null) {
      window.clearTimeout(connectTimer.current);
      connectTimer.current = null;
    }
  };

  // Refresh saved playlists and focus the link field each time the modal opens.
  useEffect(() => {
    if (!open) return;
    setPlaylists(loadImportedPlaylists());
    setError(null);
    setNotice(null);
    setProgress(null);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [open]);

  // Escape closes the dialog and the page behind it cannot scroll.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  // Spotify populates its session asynchronously after the redirect callback.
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

  // Coming back with the Back button can restore this dialog with the
  // connect button stuck. Reset it, and clear the timer on unmount.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        stopConnectTimer();
        setConnecting(false);
      }
    };
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('pageshow', onPageShow);
      stopConnectTimer();
    };
  }, []);

  // Make sure a failure is visible inside the scrollable dialog.
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [error]);

  if (!open) return null;

  const handleConnect = async () => {
    setError(null);
    setConnecting(true);
    // If Spotify never opens (blocked by VPN/firewall/ad blocker/privacy
    // extension), unstick the button and explain instead of failing silently.
    stopConnectTimer();
    connectTimer.current = window.setTimeout(() => {
      setConnecting(false);
      setError(
        'Spotify did not open. Check that accounts.spotify.com is not blocked by a VPN, firewall, ad blocker, or privacy extension, then try again.'
      );
    }, 10000);
    try {
      await startSpotifyLogin();
    } catch (err) {
      stopConnectTimer();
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

  const handleImport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    setError(null);
    setNotice(null);

    if (!input.trim()) {
      setError('Paste a playlist link first.');
      return;
    }
    if (!provider) {
      setError(
        'Paste a link from Spotify, Apple Music, YouTube Music, or Amazon Music.'
      );
      return;
    }
    if (!isPlaylistUrl(input)) {
      setError(
        `That ${PROVIDER_LABELS[provider]} link is not a playlist. Open the playlist, then copy its share link.`
      );
      return;
    }
    if (provider === 'spotify' && !hasToken && !connected) {
      setError('Connect Spotify below, then add the playlist link again.');
      return;
    }

    setLoading(true);
    setProgress('Opening the playlist…');
    try {
      const imported = await importPlaylist(input, { onProgress: setProgress });
      setPlaylists(saveImportedPlaylist(imported));
      setExpandedId(imported.id);
      setInput('');
      setNotice(
        `Loaded ${imported.tracks.length} ${
          imported.tracks.length === 1 ? 'track' : 'tracks'
        } from ${imported.providerLabel}.`
      );
    } catch (err) {
      setError(describeImportError(err));
    } finally {
      setLoading(false);
      setProgress(null);
    }
  };

  const handleRemove = (id: string) => {
    setPlaylists(removeImportedPlaylist(id));
    if (expandedId === id) setExpandedId(null);
  };

  const showSpotifyAuth = provider === 'spotify' || connected || hasToken;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-playlist-title"
    >
      <button
        type="button"
        aria-label="Close Add Playlist"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm cursor-default"
        tabIndex={-1}
      />

      <div className="relative w-full sm:max-w-3xl max-h-[92vh] sm:max-h-[88vh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-[var(--bg)] border border-[var(--border)] shadow-2xl overflow-hidden">
        <header className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 border-b border-[var(--border)]">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-11 h-11 shrink-0 rounded-[14px] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
              <ListMusic className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="add-playlist-title"
                className="font-display-serif text-2xl sm:text-3xl font-normal tracking-tight leading-none"
              >
                Add Playlist
              </h2>
              <p className="text-xs sm:text-sm text-[var(--muted)] mt-1.5">
                Paste a public playlist link from any major service.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          <form onSubmit={handleImport} className="space-y-2.5">
            <label htmlFor="playlist-link-input" className="text-sm font-bold">
              Playlist link
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="playlist-link-input"
                ref={inputRef}
                type="text"
                inputMode="url"
                value={input}
                onChange={(event) => {
                  setInput(event.target.value);
                  setError(null);
                  setNotice(null);
                }}
                placeholder="https://open.spotify.com/playlist/…"
                autoComplete="off"
                spellCheck={false}
                className="flex-1 min-h-[48px] px-4 rounded-[16px] bg-[var(--surface)] border border-[var(--border)] text-sm outline-none focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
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

            <div className="flex flex-wrap items-center gap-1.5">
              {PROVIDERS.map((entry) => {
                const active = provider === entry;
                return (
                  <span
                    key={entry}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors ${
                      active
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--muted)]'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" aria-hidden="true" />}
                    {PROVIDER_LABELS[entry]}
                  </span>
                );
              })}
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--muted)]">
              {provider
                ? `Detected ${PROVIDER_LABELS[provider]}. Covers and official titles load from the source.`
                : 'Public playlists only. Covers and official metadata load from the source.'}
            </p>
          </form>

          {showSpotifyAuth && (
            <section
              aria-labelledby="spotify-auth-heading"
              className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)]/70 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 id="spotify-auth-heading" className="text-sm font-bold">
                  Spotify connection
                </h3>
                {connected ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--accent)]">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Connected
                  </span>
                ) : (
                  <span className="text-[11px] text-[var(--muted)]">
                    {hasToken ? 'Saved token found' : 'Sign-in required'}
                  </span>
                )}
              </div>

              {connected ? (
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="min-h-[40px] px-3 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-xs font-bold inline-flex items-center gap-1.5 text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  Disconnect Spotify
                </button>
              ) : (
                <>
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
                      Spotify needs one quick sign-in to read playlist tracks.
                    </span>
                  </div>

                  <details className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-raised)]/40 px-4 py-2.5">
                    <summary className="text-xs font-bold cursor-pointer select-none inline-flex items-center gap-1.5 text-[var(--muted)] hover:text-[var(--text)]">
                      <KeyRound className="w-4 h-4" aria-hidden="true" />
                      {hasToken ? 'Replace access token' : 'Use an access token instead'}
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
                          className="flex-1 min-h-[44px] px-4 rounded-[14px] bg-[var(--surface)] border border-[var(--border)] text-sm outline-none focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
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
                              className="min-h-[44px] px-4 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs font-bold text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-[10px] leading-relaxed text-[var(--muted)]">
                        Redirect URI:{' '}
                        <code className="text-[var(--text)] break-all">{redirectUri}</code>
                      </p>
                    </form>
                  </details>
                </>
              )}
            </section>
          )}

          {loading && progress && (
            <p
              role="status"
              className="flex items-center gap-2 text-xs font-semibold text-[var(--muted)] bg-[var(--surface)] border border-[var(--border)] rounded-[14px] px-3.5 py-2.5"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" aria-hidden="true" />
              {progress}
            </p>
          )}

          {error && (
            <p
              ref={errorRef}
              role="alert"
              className="text-xs leading-relaxed text-red-600 dark:text-red-300 bg-red-500/10 border border-red-500/25 rounded-[14px] px-3.5 py-2.5"
            >
              {error}
            </p>
          )}

          {notice && (
            <p
              role="status"
              className="text-xs leading-relaxed text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-[14px] px-3.5 py-2.5"
            >
              {notice}
            </p>
          )}

          <section aria-labelledby="saved-playlists-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3
                id="saved-playlists-heading"
                className="text-sm font-bold inline-flex items-center gap-2"
              >
                <Music2 className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                Your imported playlists
              </h3>
              <span className="text-[11px] font-semibold text-[var(--muted)]">
                {playlists.length} saved
              </span>
            </div>

            {playlists.length === 0 ? (
              <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--surface)]/50 p-6 text-center">
                <ListMusic
                  className="w-7 h-7 mx-auto text-[var(--muted)]/70"
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold mt-2">No playlists imported yet</p>
                <p className="text-xs text-[var(--muted)] mt-1">
                  Paste a link above and the full track list will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {playlists.map((playlist) => {
                  const expanded = expandedId === playlist.id;
                  return (
                    <article
                      key={playlist.id}
                      className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)]/70 overflow-hidden"
                    >
                      <div className="flex items-center gap-3 p-3">
                        <button
                          type="button"
                          onClick={() => setExpandedId(expanded ? null : playlist.id)}
                          aria-expanded={expanded}
                          aria-controls={`playlist-tracks-${playlist.id}`}
                          className="min-w-0 flex-1 flex items-center gap-3 text-left cursor-pointer"
                        >
                          <Cover
                            src={playlist.coverUrl}
                            alt={`${playlist.title} cover`}
                            className="w-14 h-14"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold truncate">
                              {playlist.title}
                            </span>
                            <span className="block text-[11px] text-[var(--muted)] truncate mt-0.5">
                              {playlist.providerLabel}
                              {playlist.owner ? ` · ${playlist.owner}` : ''} ·{' '}
                              {playlist.tracks.length}{' '}
                              {playlist.tracks.length === 1 ? 'track' : 'tracks'}
                            </span>
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 shrink-0 text-[var(--muted)] transition-transform ${
                              expanded ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>

                        <a
                          href={playlist.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open ${playlist.title} on ${playlist.providerLabel}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--accent)] transition-colors"
                        >
                          <ExternalLink className="w-4 h-4" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRemove(playlist.id)}
                          aria-label={`Remove ${playlist.title}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--muted)] hover:text-red-500 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      {expanded && (
                        <div
                          id={`playlist-tracks-${playlist.id}`}
                          className="border-t border-[var(--border)] px-3 py-2 max-h-96 overflow-y-auto"
                        >
                          <ol className="divide-y divide-[var(--border)]/60">
                            {playlist.tracks.map((track, index) => (
                              <li key={`${playlist.id}-${track.id}-${index}`}>
                                <div className="flex items-center gap-2.5 py-2">
                                  <span className="w-5 shrink-0 text-right text-[11px] tabular-nums text-[var(--muted)]">
                                    {index + 1}
                                  </span>
                                  <Cover
                                    src={track.artworkUrl}
                                    alt={track.album ? `${track.album} cover` : `${track.title} cover`}
                                    className="w-10 h-10"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="text-xs font-bold truncate">{track.title}</div>
                                    <div className="text-[11px] text-[var(--muted)] truncate mt-0.5">
                                      {track.artists}
                                      {track.album ? ` · ${track.album}` : ''}
                                    </div>
                                  </div>
                                  {formatTrackTime(track.durationMs) && (
                                    <span className="shrink-0 text-[11px] tabular-nums text-[var(--muted)]">
                                      {formatTrackTime(track.durationMs)}
                                    </span>
                                  )}
                                  {track.sourceUrl && (
                                    <a
                                      href={track.sourceUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      aria-label={`Open ${track.title} at the source`}
                                      className="min-w-[36px] min-h-[36px] shrink-0 flex items-center justify-center rounded-full text-[var(--muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-raised)] transition-colors"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                    </a>
                                  )}
                                </div>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            <p className="text-[10px] leading-relaxed text-[var(--muted)]">
              Playlists are saved in this browser. Audio playback stays with the
              original service.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
