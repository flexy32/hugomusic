import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Disc3,
  ExternalLink,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  LogIn,
  LogOut,
  Trash2,
} from 'lucide-react';
import {
  fetchSpotifyCover,
  getSpotifyEmbedUrl,
  getSpotifyToken,
  loadSavedSpotifyCover,
  parseSpotifyResource,
  saveSpotifyCover,
  saveSpotifyToken,
  clearSavedSpotifyCover,
  clearSpotifyToken,
  SpotifyApiError,
  type SpotifyCover,
  type SpotifyResourceType,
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

export function SpotifyCoverCard() {
  const [tokenInput, setTokenInput] = useState('');
  const [hasToken, setHasToken] = useState(() => Boolean(getSpotifyToken()));
  const [connected, setConnected] = useState(() => hasSpotifyAuthSession());
  const [connecting, setConnecting] = useState(false);
  const [resourceInput, setResourceInput] = useState('');
  const [resourceType, setResourceType] = useState<SpotifyResourceType>('playlist');
  const [cover, setCover] = useState<SpotifyCover | null>(() => loadSavedSpotifyCover());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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
    setNotice(saved ? 'Token saved in this browser.' : 'Token cleared.');
  };

  const handleClearToken = () => {
    clearSpotifyToken();
    setHasToken(false);
    setTokenInput('');
    setError(null);
    setNotice('Token removed from this browser.');
  };

  const handleLoadCover = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const parsed = parseSpotifyResource(resourceInput, resourceType);
      if (parsed) setResourceType(parsed.type);

      const next = await fetchSpotifyCover(
        resourceInput,
        parsed?.type ?? resourceType,
        tokenInput || undefined
      );
      setCover(next);
      saveSpotifyCover(next);
      setNotice(
        next.type === 'album'
          ? 'Album cover loaded.'
          : 'Playlist cover loaded. Playlists without a custom cover return no image.'
      );
    } catch (err) {
      setError(
        err instanceof SpotifyApiError
          ? err.message
          : 'Something went wrong while loading that cover.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveCover = () => {
    setCover(null);
    clearSavedSpotifyCover();
    setError(null);
    setNotice('Saved cover removed.');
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
              Preview a playlist or album cover. Metadata only — Spotify audio never plays here.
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

      {/* OAuth (PKCE) connection */}
      {connected ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-[var(--accent-soft)] border border-[var(--accent)]/30 px-4 py-3">
          <div className="min-w-0">
            <div className="text-sm font-bold">Connected to Spotify</div>
            <div className="text-[11px] text-[var(--muted)]">
              Tokens refresh automatically in this browser.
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
            owner needs Spotify Premium. Add{' '}
            <code className="text-[var(--text)]">{getSpotifyRedirectUri()}</code> under Redirect
            URIs in the Spotify dashboard first. Login uses PKCE — no Client Secret in the browser.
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
            placeholder={hasToken ? 'Paste a new token to replace the saved one' : 'Authorization: Bearer BQC…'}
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
          scope.
        </p>
      </form>
      </details>

      {/* Resource + preview */}
      <form onSubmit={handleLoadCover} className="space-y-2 pt-3 border-t border-[var(--border)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="spotify-resource" className="text-sm font-bold">
            Playlist or album
          </label>
          <div
            className="inline-flex p-1 rounded-full bg-[var(--surface-raised)]/60 border border-[var(--border)]"
            role="group"
            aria-label="Spotify resource type"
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
            placeholder="https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M"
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
            {loading ? 'Loading…' : 'Load cover'}
          </button>
        </div>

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

      {cover && (
        <div className="flex flex-col sm:flex-row gap-4 pt-3 border-t border-[var(--border)]">
          <img
            src={cover.url}
            alt={`Spotify ${cover.type} cover${cover.title ? ` for ${cover.title}` : ''}`}
            width={240}
            height={240}
            loading="lazy"
            className="w-full sm:w-40 aspect-square object-cover rounded-[18px] border border-[var(--border)] bg-[var(--surface-raised)]"
          />
          <div className="min-w-0 flex-1 flex flex-col gap-2">
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-[0.18em] text-[var(--muted)] font-bold">
                {cover.type}
              </div>
              <div className="text-sm font-bold truncate">
                {cover.title ?? `${cover.type} ${cover.id}`}
              </div>
              <div className="text-[11px] text-[var(--muted)] truncate">
                {cover.id}
                {cover.width && cover.height ? ` · ${cover.width}×${cover.height}` : ''}
              </div>
              <a
                href="https://open.spotify.com"
                target="_blank"
                rel="noreferrer"
                className="mt-1.5 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted)] hover:text-[var(--text)] transition-colors"
              >
                <SpotifyLogo className="w-3.5 h-3.5" />
                Cover art from Spotify
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-auto">
              <a
                href={getSpotifyEmbedUrl(cover)}
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] px-4 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-xs font-bold inline-flex items-center gap-1.5 hover:text-[var(--accent)] transition-colors"
              >
                Open on Spotify
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={handleRemoveCover}
                className="min-h-[44px] px-4 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-xs font-bold inline-flex items-center gap-1.5 text-[var(--muted)] hover:text-red-500 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
