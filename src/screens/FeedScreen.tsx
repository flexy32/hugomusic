import { useEffect, useState } from 'react';
import { AlertTriangle, Heart, ListMusic, ListStart, Moon, Play, Plus, RefreshCw, Shuffle, Sparkles, Sun } from 'lucide-react';
import { MOODS, musicService, getMusicSourceLabel } from '../services/musicService';
import { usePlayerStore } from '../store/usePlayerStore';
import type { HomeShelves, MoodId, Track } from '../types/music';
import { formatTime, getGreeting } from '../utils/format';
import { resolveTheme } from '../utils/theme';
import { TrackArtworkCard } from '../components/TrackArtworkCard';
import { AddPlaylistDialog } from '../components/AddPlaylistDialog';
import { HugoLogo } from '../components/HugoLogo';
import { consumeSpotifyReopenDialog } from '../services/spotifyAuth';

interface FeedScreenProps {
  onSelectMood: (mood: MoodId) => void;
  onRetryLibrary: () => void;
}

export function FeedScreen({ onSelectMood, onRetryLibrary }: FeedScreenProps) {
  const [shelves, setShelves] = useState<HomeShelves | null>(null);
  const [shelvesLoading, setShelvesLoading] = useState(true);
  const [addPlaylistOpen, setAddPlaylistOpen] = useState(false);

  const isLoadingLibrary = usePlayerStore((s) => s.isLoadingLibrary);
  const libraryError = usePlayerStore((s) => s.libraryError);
  const libraryNotice = usePlayerStore((s) => s.libraryNotice);
  const tracks = usePlayerStore((s) => s.tracks);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const recentTrackIds = usePlayerStore((s) => s.recentTrackIds);

  const playTrack = usePlayerStore((s) => s.playTrack);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const playNext = usePlayerStore((s) => s.playNext);
  const theme = usePlayerStore((s) => s.theme);
  const setTheme = usePlayerStore((s) => s.setTheme);
  const resolvedTheme = resolveTheme(theme);
  const isLightTheme = resolvedTheme === 'light';
  const sourceLabel = getMusicSourceLabel();

  const loadShelves = async () => {
    setShelvesLoading(true);
    try {
      const data = await musicService.getHomeShelves();
      setShelves(data);
    } catch (err) {
      console.warn('Could not load the feed.', err);
      setShelves({ jumpBackIn: [], pickedForYou: tracks.slice(0, 5), mixesToExplore: [] });
    } finally {
      setShelvesLoading(false);
    }
  };

  useEffect(() => {
    void loadShelves();
  }, []);

  // Reopen the playlist dialog after Spotify sends the listener back.
  useEffect(() => {
    if (consumeSpotifyReopenDialog()) {
      setAddPlaylistOpen(true);
    }
  }, []);

  const handlePlayMix = async (mixId: string) => {
    const mixTracks = await musicService.getMixTracks(mixId);
    if (mixTracks.length > 0) {
      playTrack(mixTracks[0], mixTracks);
    }
  };

  const SkeletonTrackRow = ({ i }: { i: number }) => (
    <div
      key={i}
      className="w-full flex items-center gap-3.5 p-2.5 rounded-[20px] bg-[var(--surface)] border border-[var(--border)] animate-pulse"
      aria-hidden="true"
    >
      <div className="w-12 h-12 rounded-[14px] bg-[var(--surface-raised)] shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 w-2/3 rounded bg-[var(--surface-raised)]" />
        <div className="h-3 w-1/2 rounded bg-[var(--surface-raised)]" />
      </div>
    </div>
  );

  const SkeletonArtworkCard = ({ i }: { i: number }) => (
    <div key={i} className="p-2.5 rounded-[22px] bg-[var(--surface)] border border-[var(--border)] animate-pulse" aria-hidden="true">
      <div className="w-full aspect-square rounded-[18px] bg-[var(--surface-raised)]" />
      <div className="px-1 pt-3 pb-1 space-y-2">
        <div className="h-3.5 w-3/4 rounded bg-[var(--surface-raised)]" />
        <div className="h-3 w-1/2 rounded bg-[var(--surface-raised)]" />
      </div>
    </div>
  );

  if (isLoadingLibrary || shelvesLoading) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading your feed">
        <header className="space-y-3">
          <div className="h-4 w-28 rounded bg-[var(--surface-raised)] animate-pulse" />
          <div className="h-10 w-56 rounded-xl bg-[var(--surface-raised)] animate-pulse" />
          <div className="h-4 w-64 rounded bg-[var(--surface-raised)] animate-pulse" />
        </header>
        <section className="space-y-3.5">
          <div className="h-7 w-44 rounded bg-[var(--surface-raised)] animate-pulse" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {[0, 1, 2, 3, 4].map((i) => <SkeletonArtworkCard key={i} i={i} />)}
          </div>
        </section>
        <section className="space-y-3.5">
          <div className="h-7 w-40 rounded bg-[var(--surface-raised)] animate-pulse" />
          <div className="flex flex-col gap-2.5">
            {[0, 1, 2, 3].map((i) => <SkeletonTrackRow key={i} i={i} />)}
          </div>
        </section>
      </div>
    );
  }

  if (libraryError) {
    return (
      <div className="min-h-[55vh] flex items-center justify-center">
        <div className="w-full max-w-md rounded-[28px] bg-[var(--surface)] border border-[var(--border)] p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent)]">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold">Could not load your music feed</h2>
          <p className="text-sm text-[var(--muted)]">{libraryError}</p>
          <button
            type="button"
            onClick={onRetryLibrary}
            className="min-h-[48px] px-6 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (tracks.length === 0) {
    return (
      <div className="min-h-[55vh] flex items-center justify-center">
        <div className="w-full max-w-md rounded-[28px] bg-[var(--surface)] border border-[var(--border)] p-8 text-center space-y-3">
          <h2 className="text-xl font-bold">No tracks in your library</h2>
          <p className="text-sm text-[var(--muted)]">
            Add a local song from the Add tab, or configure a Jamendo client ID to load online tracks.
          </p>
        </div>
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
      {libraryNotice && (
        <div role="status" className="flex items-start gap-2 text-xs sm:text-sm text-[var(--muted)] bg-[var(--surface)] border border-[var(--border)] rounded-[14px] px-3.5 py-2.5">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <span>{libraryNotice}</span>
        </div>
      )}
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
          <p className="text-[11px] text-[var(--muted)] mt-1">Source: {sourceLabel}</p>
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
            onClick={() => setAddPlaylistOpen(true)}
            className="min-h-[44px] px-3.5 sm:px-4 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] text-xs sm:text-sm font-bold inline-flex items-center gap-2 hover:bg-[var(--surface-raised)] active:scale-95 transition-all cursor-pointer"
          >
            <ListMusic className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Add Playlist</span>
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
                      {track.artist} Â· {isCurrent && currentTime > 0 ? `At ${formatTime(currentTime)}` : formatTime(track.duration)}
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
            {(shelves?.jumpBackIn ?? []).length} tracks
          </span>
        </div>

        <div className="shelf-scroll flex gap-4 overflow-x-auto pb-2 snap-x">
          {(shelves?.jumpBackIn ?? []).map((track: Track) => {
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
          {(shelves?.pickedForYou ?? []).map((track) => {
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
                      {track.artist} Â· {track.moods[0]} Â· {formatTime(track.duration)}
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
          {(shelves?.mixesToExplore ?? []).map((mix) => {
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
                    {isForNow ? `${mix.mood} Â· For Now` : mix.mood}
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

      <AddPlaylistDialog
        open={addPlaylistOpen}
        onClose={() => setAddPlaylistOpen(false)}
      />
    </div>
  );
}




