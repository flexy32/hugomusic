import { useState, type FormEvent } from 'react';
import {
  Check,
  Disc3,
  ExternalLink,
  Image as ImageIcon,
  KeyRound,
  Loader2,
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

const TYPE_OPTIONS: { id: SpotifyResourceType; label: string }[] = [
  { id: 'playlist', label: 'Playlist' },
  { id: 'album', label: 'Album' },
];

export function SpotifyCoverCard() {
  const [tokenInput, setTokenInput] = useState('');
  const [hasToken, setHasToken] = useState(() => Boolean(getSpotifyToken()));
  const [resourceInput, setResourceInput] = useState('');
  const [resourceType, setResourceType] = useState<SpotifyResourceType>('playlist');
  const [cover, setCover] = useState<SpotifyCover | null>(() => loadSavedSpotifyCover());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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
        {hasToken && (
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] shrink-0">
            <Check className="w-3 h-3" aria-hidden="true" />
            Token saved
          </span>
        )}
      </div>

      {/* Access token */}
      <form onSubmit={handleSaveToken} className="space-y-2">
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
