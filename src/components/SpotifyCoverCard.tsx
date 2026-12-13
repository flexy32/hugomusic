import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Disc3,
  ExternalLink,
  Image as ImageIcon,
  KeyRound,
  ListMusic,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  fetchSpotifyAlbumTracks,
  fetchSpotifyCovers,
  getSpotifyEmbedUrl,
  getSpotifyToken,
  loadSavedSpotifyCovers,
  parseSpotifyResource,
  refreshSpotifyCover,
  saveSpotifyCovers,
  saveSpotifyToken,
  clearSavedSpotifyCovers,
  clearSpotifyToken,
  SpotifyApiError,
  type SpotifyCover,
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

const TYPE_OPTIONS: { id: SpotifyResourceType; label: string }[] = [
  { id: 'playlist', label: 'Playlist' },
  { id: 'album', label: 'Album' },
];

/** Official Spotify mark, used only for attribution per the design guidelines. */
function SpotifyLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      role="img"
      aria-label="Spotify"
      fill="#1ED760"
      focusable="false"
    >
      <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
    </svg>
  );
}

function coverKey(cover: Pick<SpotifyCover, 'type' | 'id'>): string {
  return `${cover.type}:${cover.id}`;
}

function formatTrackTime(ms?: number): string {
  if (!ms || ms <= 0) return '–';
  const totalSeconds = Math.round(ms / 1000);
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

export function SpotifyCoverCard() {
  const [tokenInput, setTokenInput] = useState('');
  const [hasToken, setHasToken] = useState(() => Boolean(getSpotifyToken()));
  const [connected, setConnected] = useState(() => hasSpotifyAuthSession());
  const [connecting, setConnecting] = useState(false);
  const [resourceInput, setResourceInput] = useState('');
  const [resourceType, setResourceType] = useState<SpotifyResourceType>('album');
  const [covers, setCovers] = useState<SpotifyCover[]>(() => loadSavedSpotifyCovers());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const redirectUri = getSpotifyRedirectUri();

  const [tracksByAlbum, setTracksByAlbum] = useState<Record<string, SpotifyTrack[]>>({});
  const [tracksLoading, setTracksLoading] = useState<string | null>(null);
  const [tracksError, setTracksError] = useState<Record<string, string>>({});
  const [openTracks, setOpenTracks] = useState<string | null>(null);
  const [refreshingCover, setRefreshingCover] = useState<string | null>(null);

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
    setNotice(null);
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
    setNotice('Disconnected from Spotify.');
  };

  const handleCopyRedirect = async () => {
    try {
      await navigator.clipboard.writeText(redirectUri);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setError('Could not copy automatically. Select the redirect URI and copy it manually.');
    }
  };

  const handleResourceChange = (value: string) => {
    setResourceInput(value);
    const parsed = parseSpotifyResource(value, resourceType);
    if (parsed) setResourceType(parsed.type);
  };

  const handleSaveToken = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const saved = saveSpotifyToken(tokenInput);
    setHasToken(Boolean(saved));
    setTokenInput('');
    setError(null);
    setNotice(
      saved
        ? connected
          ? 'Token saved. Your connected session still takes priority.'
          : 'Token saved in this browser.'
        : 'Token cleared.'
    );
  };

  const handleClearToken = () => {
    clearSpotifyToken();
    setHasToken(false);
    setTokenInput('');
    setError(null);
    setNotice('Token removed from this browser.');
  };

  const handleLoadCovers = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    setError(null);
    setNotice(null);
    setTracksError({});
    setOpenTracks(null);
    setLoading(true);
    try {
      const parsed = parseSpotifyResource(resourceInput, resourceType);
      const fallback = parsed?.type ?? resourceType;
      if (parsed) setResourceType(parsed.type);

      const batch = await fetchSpotifyCovers(resourceInput, fallback, tokenInput || undefined);
      setCovers(batch.covers);
      saveSpotifyCovers(batch.covers);
      setTracksByAlbum({});

      const label = batch.covers.length === 1 ? 'cover' : 'covers';
      const hasAlbum = batch.covers.some((cover) => cover.type === 'album');
      const base = batch.skipped.length
        ? `Loaded ${batch.covers.length} ${label}. Skipped: ${batch.skipped.join(' · ')}`
        : `Loaded ${batch.covers.length} ${label}.`;
      setNotice(
        hasAlbum && !batch.skipped.length
          ? `${base} Use Tracks on an album to preview its track list.`
          : base
      );
    } catch (err) {
      setError(
        err instanceof SpotifyApiError
          ? err.message
          : 'Something went wrong while loading those covers.'
      );
    } finally {
      setLoading(false);
    }
  };

  const loadAlbumTracks = async (cover: SpotifyCover) => {
    const key = coverKey(cover);
    setTracksLoading(key);
    setTracksError((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });

    try {
      const tracks = await fetchSpotifyAlbumTracks(cover.id, tokenInput || undefined);
      setTracksByAlbum((current) => ({ ...current, [key]: tracks }));
    } catch (err) {
      setTracksError((current) => ({
        ...current,
        [key]:
          err instanceof SpotifyApiError ? err.message : 'Could not load the track list.',
      }));
    } finally {
      setTracksLoading((current) => (current === key ? null : current));
    }
  };

  const handleToggleTracks = (cover: SpotifyCover) => {
    if (cover.type !== 'album') return;

    const key = coverKey(cover);
    if (openTracks === key) {
      setOpenTracks(null);
      return;
    }

    setOpenTracks(key);
    if (tracksByAlbum[key]) return;
    void loadAlbumTracks(cover);
  };

  const handleRetryCover = async (cover: SpotifyCover) => {
    if (refreshingCover) return;

    const key = coverKey(cover);
    setError(null);
    setNotice(null);
    setRefreshingCover(key);
    try {
      const refreshed = await refreshSpotifyCover(cover, tokenInput || undefined);
      setCovers((current) => {
        const next = current.map((entry) => (coverKey(entry) === key ? refreshed : entry));
        saveSpotifyCovers(next);
        return next;
      });
      // Album metadata may have changed, so drop everything cached for it.
      setTracksByAlbum((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
      setTracksError((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
      setNotice(
        refreshed.warning ??
          `Cover refreshed${refreshed.title ? ` for ${refreshed.title}` : ''}.`
      );
      // The open track panel would be empty after dropping the cache; reload it.
      if (refreshed.type === 'album' && openTracks === key) {
        void loadAlbumTracks(refreshed);
      }
    } catch (err) {
      setError(err instanceof SpotifyApiError ? err.message : 'Could not refresh that cover.');
    } finally {
      setRefreshingCover((current) => (current === key ? null : current));
    }
  };

  const handleRemoveCover = (cover: SpotifyCover) => {
    const key = coverKey(cover);
    setCovers((current) => {
      const next = current.filter((entry) => coverKey(entry) !== key);
      saveSpotifyCovers(next);
      return next;
    });
    setTracksByAlbum((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    if (openTracks === key) setOpenTracks(null);
    setError(null);
    setNotice('Saved cover removed.');
  };

  const handleClearCovers = () => {
    setCovers([]);
    clearSavedSpotifyCovers();
    setTracksByAlbum({});
    setOpenTracks(null);
    setError(null);
    setNotice('All saved covers removed.');
  };

  return (
    <section
      aria-labelledby="settings-spotify"
      className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <Disc3 className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <h2 id="settings-spotify" className="text-lg font-extrabold tracking-tight">
              Spotify Cover Art
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Preview covers and album track lists. Metadata only — Spotify audio never plays here.
            </p>
          </div>
        </div>
        {connected ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] shrink-0">
            <Check className="w-3 h-3" aria-hidden="true" />
            Connected
          </span>
        ) : hasToken ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] shrink-0">
            <Check className="w-3 h-3" aria-hidden="true" />
            Token saved
          </span>
        ) : null}
      </div>

      <p className="text-[11px] leading-relaxed text-[var(--muted)]">
        {connected
          ? 'Requests use your connected Spotify session, which refreshes automatically.'
          : hasToken
            ? 'Requests use the access token saved in this browser.'
            : 'No Spotify credential yet — connect below, or paste a token manually.'}
      </p>

      {/* OAuth (PKCE) connection */}
      {connected ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-[var(--accent-soft)] border border-[var(--accent)]/30 px-4 py-3">
          <div className="min-w-0">
            <div className="text-sm font-bold">Connected to Spotify</div>
            <div className="text-[11px] text-[var(--muted)]">
              Requests refresh automatically.
              {hasToken ? ' Your saved token is ignored while connected.' : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={handleDisconnect}
            className="min-h-[44px] px-4 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-xs font-extrabold inline-flex items-center gap-1.5 text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Disconnect
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            onClick={handleConnect}
            disabled={connecting}
            className="w-full sm:w-auto min-h-[48px] px-5 rounded-full bg-[var(--accent)] text-[var(--on-accent)] text-sm font-extrabold inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-wait cursor-pointer"
          >
            {connecting ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogIn className="w-4 h-4" aria-hidden="true" />
            )}
            {connecting ? 'Opening Spotify…' : 'Connect Spotify'}
          </button>
          <p className="text-[11px] leading-relaxed text-[var(--muted)]">
            Personal app: only the owner and up to 5 allowlisted accounts can connect, and the
            owner needs Spotify Premium. Register this exact Redirect URI in the Spotify dashboard:
          </p>
          <div className="flex items-center gap-2 min-w-0">
            <code className="text-[11px] text-[var(--text)] bg-[var(--surface-raised)]/60 border border-[var(--border)] rounded-[10px] px-2.5 py-1.5 truncate min-w-0 flex-1">
              {redirectUri}
            </code>
            <button
              type="button"
              onClick={() => void handleCopyRedirect()}
              className="min-h-[44px] shrink-0 px-3 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-[11px] font-bold inline-flex items-center gap-1.5 hover:text-[var(--accent)] transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="text-[11px] leading-relaxed text-[var(--muted)]">
            Login uses PKCE — no Client Secret in the browser.
          </p>
        </div>
      )}

      {/* Access token fallback */}
      <details className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-raised)]/40 px-4 py-3">
        <summary className="text-xs font-bold cursor-pointer select-none inline-flex items-center gap-1.5 text-[var(--muted)] hover:text-[var(--text)]">
          <KeyRound className="w-4 h-4" aria-hidden="true" />
          Or paste an access token manually
        </summary>
        <form onSubmit={handleSaveToken} className="space-y-2 pt-3">
          <label htmlFor="spotify-token" className="text-sm font-bold flex items-center gap-1.5">
            <KeyRound className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
            Access token
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="spotify-token"
              type="password"
              value={tokenInput}
              onChange={(event) => setTokenInput(event.target.value)}
              placeholder={
                hasToken ? 'Paste a new token to replace the saved one' : 'Authorization: Bearer BQC…'
              }
              autoComplete="off"
              spellCheck={false}
              className="flex-1 min-h-[48px] px-4 rounded-[16px] bg-[var(--surface-raised)]/60 border border-[var(--border)] text-sm outline-none focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="min-h-[48px] px-5 rounded-full bg-[var(--accent)] text-[var(--on-accent)] text-sm font-extrabold hover:brightness-105 active:scale-95 transition-all cursor-pointer"
              >
                Save token
              </button>
              {hasToken && (
                <button
                  type="button"
                  onClick={handleClearToken}
                  className="min-h-[48px] min-w-[48px] px-4 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-sm font-bold text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
                  aria-label="Clear saved Spotify token"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-[var(--muted)]">
            Quick-test only: the token is stored in this browser&apos;s localStorage and sent
            directly to api.spotify.com. Spotify tokens expire after about an hour. Private
            playlists need the <code className="text-[var(--text)]">playlist-read-private</code>{' '}
            scope. A connected session is used first, so remove the saved token if you want the
            pasted one to win.
          </p>
        </form>
      </details>

      {/* Resource + preview */}
      <form onSubmit={handleLoadCovers} className="space-y-2 pt-3 border-t border-[var(--border)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="spotify-resource" className="text-sm font-bold">
            Playlist or album links
          </label>
          <div
            className="inline-flex p-1 rounded-full bg-[var(--surface-raised)]/60 border border-[var(--border)]"
            role="group"
            aria-label="Default type for bare Spotify IDs"
          >
            {TYPE_OPTIONS.map((option) => {
              const active = resourceType === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setResourceType(option.id)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-4 rounded-full text-[11px] font-extrabold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="spotify-resource"
            type="text"
            value={resourceInput}
            onChange={(event) => handleResourceChange(event.target.value)}
            placeholder="https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy"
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
              <ImageIcon className="w-4 h-4" aria-hidden="true" />
            )}
            {loading ? 'Loading…' : 'Load covers'}
          </button>
        </div>
        <p className="text-[11px] leading-relaxed text-[var(--muted)]">
          Paste up to 20 links or IDs, separated by commas or new lines. Albums load together in a
          single <code className="text-[var(--text)]">/albums?ids=</code> request.
        </p>

        {error && (
          <p
            role="alert"
            className="text-xs leading-relaxed text-red-600 dark:text-red-300 bg-red-500/10 border border-red-500/25 rounded-[14px] px-3.5 py-2.5"
          >
            {error}
          </p>
        )}
        {!error && notice && (
          <p
            aria-live="polite"
            className="text-xs leading-relaxed text-[var(--muted)] bg-[var(--surface-raised)]/60 border border-[var(--border)] rounded-[14px] px-3.5 py-2.5"
          >
            {notice}
          </p>
        )}
      </form>

      {covers.length > 0 && (
        <div className="space-y-3 pt-3 border-t border-[var(--border)]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold">
              Loaded covers
              <span className="ml-2 text-[11px] font-bold text-[var(--muted)]">
                {covers.length}
              </span>
            </h3>
            <button
              type="button"
              onClick={handleClearCovers}
              className="min-h-[44px] px-3 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-[11px] font-bold text-[var(--muted)] hover:text-red-500 transition-colors cursor-pointer"
            >
              Clear all
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {covers.map((cover) => {
              const key = coverKey(cover);
              const isOpen = openTracks === key;
              const tracks = tracksByAlbum[key];
              const trackError = tracksError[key];
              const panelId = `spotify-tracks-${cover.type}-${cover.id}`;

              return (
                <article
                  key={key}
                  className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-raised)]/40 p-3 space-y-2.5"
                >
                  <img
                    src={cover.url}
                    alt={`Spotify ${cover.type} cover${cover.title ? ` for ${cover.title}` : ''}`}
                    width={240}
                    height={240}
                    loading="lazy"
                    className="w-full aspect-square object-cover rounded-[14px] border border-[var(--border)] bg-[var(--surface-raised)]"
                  />

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--muted)] font-bold">
                        {cover.type}
                      </span>
                      {cover.year && (
                        <span className="text-[10px] font-bold text-[var(--muted)]">
                          · {cover.year}
                        </span>
                      )}
                      {cover.totalTracks ? (
                        <span className="text-[10px] font-bold text-[var(--muted)]">
                          · {cover.totalTracks} tracks
                        </span>
                      ) : null}
                    </div>
                    <div className="text-sm font-bold truncate">
                      {cover.title ?? `${cover.type} ${cover.id}`}
                    </div>
                    {cover.subtitle && (
                      <div className="text-[11px] text-[var(--muted)] truncate">
                        {cover.subtitle}
                      </div>
                    )}
                    <div className="text-[10px] text-[var(--muted)] truncate">
                      {cover.id}
                      {cover.width && cover.height ? ` · ${cover.width}×${cover.height}` : ''}
                    </div>
                  </div>

                  {cover.warning && (
                    <div className="text-[11px] leading-relaxed text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-[12px] px-2.5 py-2 space-y-1.5">
                      <p className="flex items-start gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="min-w-0">{cover.warning}</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleRetryCover(cover)}
                        disabled={refreshingCover === key}
                        className="min-h-[44px] px-3 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-[11px] font-bold inline-flex items-center gap-1.5 text-[var(--muted)] hover:text-[var(--text)] transition-colors disabled:opacity-60 disabled:cursor-wait cursor-pointer"
                      >
                        {refreshingCover === key ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {refreshingCover === key ? 'Retrying…' : 'Retry metadata'}
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {cover.type === 'album' && (
                      <button
                        type="button"
                        onClick={() => void handleToggleTracks(cover)}
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        className="min-h-[44px] px-3 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-[11px] font-bold inline-flex items-center gap-1.5 hover:text-[var(--accent)] transition-colors cursor-pointer"
                      >
                        {tracksLoading === key ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <ListMusic className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {isOpen ? 'Hide tracks' : 'Tracks'}
                      </button>
                    )}
                    <a
                      href={getSpotifyEmbedUrl(cover)}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[44px] px-3 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-[11px] font-bold inline-flex items-center gap-1.5 hover:text-[var(--accent)] transition-colors"
                    >
                      Open
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleRemoveCover(cover)}
                      className="min-h-[44px] min-w-[44px] px-3 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-[11px] font-bold inline-flex items-center justify-center text-[var(--muted)] hover:text-red-500 transition-colors cursor-pointer"
                      aria-label={`Remove cover${cover.title ? ` for ${cover.title}` : ''}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {isOpen && cover.type === 'album' && (
                    <div id={panelId} className="pt-1">
                      {tracksLoading === key && (
                        <p className="text-[11px] text-[var(--muted)]">Loading track list…</p>
                      )}
                      {trackError && (
                        <div className="space-y-1.5">
                          <p
                            role="alert"
                            className="text-[11px] leading-relaxed text-red-600 dark:text-red-300 bg-red-500/10 border border-red-500/25 rounded-[12px] px-3 py-2"
                          >
                            {trackError}
                          </p>
                          <button
                            type="button"
                            onClick={() => void loadAlbumTracks(cover)}
                            disabled={tracksLoading === key}
                            className="min-h-[44px] px-3 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-[11px] font-bold inline-flex items-center gap-1.5 text-[var(--muted)] hover:text-[var(--text)] transition-colors disabled:opacity-60 disabled:cursor-wait cursor-pointer"
                          >
                            {tracksLoading === key ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            {tracksLoading === key ? 'Retrying…' : 'Retry track list'}
                          </button>
                        </div>
                      )}
                      {tracks &&
                        (tracks.length > 0 ? (
                          <ol className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                            {tracks.map((track) => (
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
                            Spotify returned no tracks for this album.
                          </p>
                        ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <a
            href="https://open.spotify.com"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted)] hover:text-[var(--text)] transition-colors"
          >
            <SpotifyLogo className="w-3.5 h-3.5" />
            Cover art and metadata from Spotify
          </a>
        </div>
      )}
    </section>
  );
}
