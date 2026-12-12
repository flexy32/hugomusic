import { useEffect, useState } from 'react';
import { AlertTriangle, Heart, ListStart, Moon, Play, Plus, RefreshCw, Shuffle, Sparkles, Sun } from 'lucide-react';
import { MOODS, musicService } from '../services/musicService';
import { usePlayerStore } from '../store/usePlayerStore';
import type { HomeShelves, MoodId, Track } from '../types/music';
import { formatTime, getGreeting } from '../utils/format';
import { resolveTheme } from '../utils/theme';
import { TrackArtworkCard } from '../components/TrackArtworkCard';
import { HugoLogo } from '../components/HugoLogo';

interface FeedScreenProps {
  onSelectMood: (mood: MoodId) => void;
  onRetryLibrary: () => void;
  onBackToWebsite?: () => void;
}

export function FeedScreen({ onSelectMood, onRetryLibrary, onBackToWebsite }: FeedScreenProps) {
  const [shelves, setShelves] = useState<HomeShelves | null>(null);
  const [shelvesLoading, setShelvesLoading] = useState(true);
  const [shelvesError, setShelvesError] = useState<string | null>(null);

  const isLoadingLibrary = usePlayerStore((s) => s.isLoadingLibrary);
  const libraryError = usePlayerStore((s) => s.libraryError);
  const tracks = usePlayerStore((s) => s.tracks);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const recentTrackIds = usePlayerStore((s) => s.recentTrackIds);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const likedIds = usePlayerStore((s) => s.likedIds);

  const playTrack = usePlayerStore((s) => s.playTrack);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const playNext = usePlayerStore((s) => s.playNext);
  const theme = usePlayerStore((s) => s.theme);
  const setTheme = usePlayerStore((s) => s.setTheme);
  const isLightTheme = resolveTheme(theme) === 'light';

  const loadShelves = async () => {
    setShelvesLoading(true);
    setShelvesError(null);
    try {
      const data = await musicService.getHomeShelves();
      setShelves(data);
    } catch (err) {
      setShelvesError(err instanceof Error ? err.message : 'Unable to load feed.');
    } finally {
      setShelvesLoading(false);
    }
  };

  useEffect(() => {
    void loadShelves();
  }, []);

  const handlePlayMix = async (mixId: string) => {
    const mixTracks = await musicService.getMixTracks(mixId);
    if (mixTracks.length > 0) {
      playTrack(mixTracks[0], mixTracks);
    }
  };

  if (isLoadingLibrary || shelvesLoading) {
    return (
      <div className="space-y-8 animate-pulse" aria-busy="true" aria-label="Loading music feed">
        <div className="space-y-2">
          <div className="h-8 w-48 rounded-xl bg-[var(--surface-raised)]" />
          <div className="h-4 w-64 rounded-lg bg-[var(--surface)]" />
        </div>
        <div className="flex gap-4 overflow-hidden">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="w-40 shrink-0 space-y-2">
              <div className="w-40 h-40 rounded-[22px] bg-[var(--surface-raised)]" />
              <div className="h-4 w-28 rounded bg-[var(--surface-raised)]" />
              <div className="h-3 w-20 rounded bg-[var(--surface)]" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-16 rounded-[18px] bg-[var(--surface-raised)]" />
          ))}
        </div>
      </div>
    );
  }

  if (libraryError || shelvesError) {
    return (
      <div
        role="alert"
        className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-8 text-center space-y-4 my-6"
      >
        <div className="w-14 h-14 mx-auto rounded-2xl bg-red-500/15 text-red-400 flex items-center justify-center">
          <AlertTriangle className="w-7 h-7" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-xl font-bold">Could not load your music feed</h2>
          <p className="text-sm text-[var(--muted)] mt-1">
            {libraryError ?? shelvesError}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onRetryLibrary();
            void loadShelves();
          }}
          className="min-h-[48px] px-6 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Retry
        </button>
      </div>
    );
  }

  if (!shelves || tracks.length === 0) {
    return (
      <div className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-8 text-center space-y-3 my-6">
        <h2 className="text-xl font-bold">No tracks in your library</h2>
        <p className="text-sm text-[var(--muted)]">
          Connect a catalog service or refresh to populate your feed.
        </p>
      </div>
    );
  }

  const greeting = getGreeting();
  const hour = new Date().getHours();
  const recommendedMixId =
    hour < 12 ? 'mix-golden-hour' : hour < 18 ? 'mix-deep-focus' : 'mix-after-hours';
  const recentTracks = recentTrackIds
    .map((id) => tracks.find((t) => t.id === id))
    .filter((t): t is Track => Boolean(t));
  const resumeTrack = tracks.find((t) => t.id === currentTrackId) ?? null;

  return (
    <div className="space-y-8">
      {/* Header / Greeting */}
      <header className="flex flex-wrap items-start sm:items-center justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 min-[901px]:hidden mb-2">
            <HugoLogo size={28} className="rounded-md" />
            <span className="font-display-serif text-2xl tracking-tight leading-none">
              Hugo
            </span>
            <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--muted)]">
              MUSIC
            </span>
          </div>
          <h1 className="font-display-serif text-4xl sm:text-5xl font-normal tracking-[-0.03em] leading-[0.98]">
            {greeting}
          </h1>
          <p className="text-sm text-[var(--muted)] mt-2">
            Fresh waves tuned for your current mood
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              const randomIdx = Math.floor(Math.random() * tracks.length);
              const pick = tracks[randomIdx] ?? tracks[0];
              if (pick) playTrack(pick, tracks);
            }}
            className="min-h-[44px] px-4 rounded-full bg-[var(--accent)] text-[var(--on-accent)] text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm hover:brightness-110 active:scale-95 transition-all cursor-pointer"
          >
            <Shuffle className="w-4 h-4" aria-hidden="true" />
            <span>Shuffle All</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme(isLightTheme ? 'dark' : 'light')}
            aria-label={isLightTheme ? 'Switch to dark theme' : 'Switch to light theme'}
            className="min-[901px]:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] shrink-0 cursor-pointer"
          >
            {isLightTheme ? (
              <Moon className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {onBackToWebsite && (
            <button
              type="button"
              onClick={onBackToWebsite}
              className="min-[901px]:hidden min-h-[44px] px-4 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs font-bold text-[var(--muted)] hover:text-[var(--text)] shrink-0 cursor-pointer"
            >
              Website
            </button>
          )}
        </div>
      </header>

      {/* Continue Listening & Recently Played */}
      {(resumeTrack || recentTracks.length > 0) && (
        <section aria-labelledby="shelf-recent" className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 id="shelf-recent" className="font-display-serif text-2xl sm:text-3xl font-normal tracking-tight">
              Continue listening
            </h2>
            {resumeTrack && currentTime > 0 && (
              <span className="text-xs font-semibold text-[var(--muted)] tabular-nums">
                Resume at {formatTime(currentTime)}
              </span>
            )}
          </div>

          <div className="shelf-scroll flex gap-3 overflow-x-auto pb-1 snap-x">
            {(recentTracks.length > 0 ? recentTracks : resumeTrack ? [resumeTrack] : []).map((track) => {
              const isCurrent = track.id === currentTrackId;
              return (
                <button
                  key={`recent-${track.id}`}
                  type="button"
                  onClick={() => playTrack(track, tracks)}
                  className={`min-w-[220px] sm:min-w-[248px] shrink-0 snap-start flex items-center gap-3 p-2.5 rounded-[20px] border text-left transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40'
                      : 'bg-[var(--surface)] border-[var(--border)] hover:bg-[var(--surface-raised)]'
                  }`}
                >
                  <TrackArtworkCard
                    artwork={track.artwork}
                    title={track.title}
                    size="sm"
                    isActive={isCurrent}
                    isPlaying={isCurrent && isPlaying}
                  />
                  <div className="min-w-0 flex-1">
                    <div className={`text-sm font-bold truncate ${isCurrent ? 'text-[var(--accent)]' : ''}`}>
                      {track.title}
                    </div>
                    <div className="text-xs text-[var(--muted)] truncate mt-0.5">
                      {track.artist} · {isCurrent && currentTime > 0 ? `At ${formatTime(currentTime)}` : formatTime(track.duration)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Shelf 1: Jump back in (Horizontal Cards) */}
      <section aria-labelledby="shelf-jump-back-in" className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 id="shelf-jump-back-in" className="font-display-serif text-2xl sm:text-3xl font-normal tracking-tight">
            Jump back in
          </h2>
          <span className="text-xs font-semibold text-[var(--muted)]">
            {shelves.jumpBackIn.length} tracks
          </span>
        </div>

        <div className="shelf-scroll flex gap-4 overflow-x-auto pb-2 snap-x">
          {shelves.jumpBackIn.map((track: Track) => {
            const isCurrent = track.id === currentTrackId;
            return (
              <div
                key={track.id}
                className="w-[156px] sm:w-[176px] shrink-0 snap-start group"
              >
                <button
                  type="button"
                  onClick={() => playTrack(track, tracks)}
                  className={`w-full text-left rounded-[22px] p-2.5 border transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)]/50 shadow-sm'
                      : 'bg-[var(--surface)] border-[var(--border)] hover:bg-[var(--surface-raised)]'
                  }`}
                >
                  <div className="relative">
                    <TrackArtworkCard
                      artwork={track.artwork}
                      title={track.title}
                      size="md"
                      isActive={isCurrent}
                      isPlaying={isCurrent && isPlaying}
                    />
                    <span
                      className={`absolute bottom-2 left-2 w-10 h-10 rounded-full flex items-center justify-center shadow-md transition-all ${
                        isCurrent
                          ? 'bg-[var(--accent)] text-[var(--on-accent)] opacity-100'
                          : 'bg-black/70 text-white opacity-90 group-hover:opacity-100 group-hover:scale-105 backdrop-blur-md'
                      }`}
                      aria-hidden="true"
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </span>
                  </div>
                  <div className="mt-3 px-0.5">
                    <div
                      className={`text-sm font-bold truncate ${
                        isCurrent ? 'text-[var(--accent)]' : ''
                      }`}
                    >
                      {track.title}
                    </div>
                    <div className="text-xs text-[var(--muted)] truncate mt-0.5 flex items-center justify-between gap-1">
                      <span className="truncate">{track.artist}</span>
                      {isCurrent && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--accent)] text-[var(--on-accent)] shrink-0">
                          Playing
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mood Tiles */}
      <section aria-labelledby="shelf-moods" className="space-y-3.5">
        <h2 id="shelf-moods" className="font-display-serif text-2xl sm:text-3xl font-normal tracking-tight">
          Moods
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {MOODS.map((mood) => (
            <button
              key={mood.id}
              type="button"
              onClick={() => onSelectMood(mood.id)}
              className="min-h-[68px] rounded-[20px] p-4 text-left border border-white/10 text-white relative overflow-hidden hover:scale-[1.02] active:scale-[0.98] transition-transform cursor-pointer"
              style={{ background: mood.tint }}
            >
              <div className="text-base font-extrabold tracking-tight">{mood.id}</div>
              <div className="text-[11px] text-white/85 mt-0.5 line-clamp-1">
                {mood.description}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Shelf 2: Picked for you */}
      <section aria-labelledby="shelf-picked" className="space-y-3.5">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[var(--accent)]" aria-hidden="true" />
          <h2 id="shelf-picked" className="font-display-serif text-2xl sm:text-3xl font-normal tracking-tight">
            Picked for you
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {shelves.pickedForYou.map((track) => {
            const isCurrent = track.id === currentTrackId;
            const isLiked = likedIds.includes(track.id);
            return (
              <div
                key={track.id}
                className={`flex items-center justify-between gap-2 p-2.5 rounded-[20px] border transition-colors ${
                  isCurrent
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40'
                    : 'bg-[var(--surface)] border-[var(--border)] hover:bg-[var(--surface-raised)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => playTrack(track, tracks)}
                  className="min-h-[48px] flex items-center gap-3.5 flex-1 min-w-0 text-left cursor-pointer"
                >
                  <TrackArtworkCard
                    artwork={track.artwork}
                    title={track.title}
                    size="sm"
                    isActive={isCurrent}
                    isPlaying={isCurrent && isPlaying}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-bold truncate ${
                          isCurrent ? 'text-[var(--accent)]' : ''
                        }`}
                      >
                        {track.title}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--accent)] text-[var(--on-accent)] shrink-0">
                          Playing
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[var(--muted)] truncate mt-0.5">
                      {track.artist} · {track.moods[0]} · {formatTime(track.duration)}
                    </div>
                  </div>
                </button>

                <div className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => playNext(track)}
                    aria-label={`Play ${track.title} next`}
                    title="Play next"
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-raised)] transition-colors cursor-pointer"
                  >
                    <ListStart className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => addToQueue(track)}
                    aria-label={`Add ${track.title} to queue`}
                    title="Add to queue"
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-raised)] transition-colors cursor-pointer"
                  >
                    <Plus className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleLike(track.id)}
                    aria-label={isLiked ? `Unlike ${track.title}` : `Like ${track.title}`}
                    className={`min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                      isLiked
                        ? 'text-[var(--accent)]'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Shelf 3: Mixes to explore */}
      <section aria-labelledby="shelf-mixes" className="space-y-3.5">
        <h2 id="shelf-mixes" className="font-display-serif text-2xl sm:text-3xl font-normal tracking-tight">
          Mixes to explore
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {shelves.mixesToExplore.map((mix) => {
            const isForNow = mix.id === recommendedMixId;
            return (
              <button
                key={mix.id}
                type="button"
                onClick={() => void handlePlayMix(mix.id)}
                className="min-h-[120px] rounded-[24px] p-5 text-left text-white border border-white/10 flex flex-col justify-between relative overflow-hidden group hover:scale-[1.015] active:scale-[0.985] transition-transform cursor-pointer"
                style={{ background: mix.gradient }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-black/30 backdrop-blur-md">
                    {isForNow ? `${mix.mood} · For Now` : mix.mood}
                  </span>
                  <span className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center group-hover:bg-[var(--accent)] group-hover:text-[var(--on-accent)] transition-colors">
                    <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-lg font-extrabold tracking-tight">{mix.title}</div>
                  <div className="text-xs text-white/80 mt-0.5">{mix.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
