import { Heart, Loader2, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatTime } from '../utils/format';
import { TrackArtworkCard } from './TrackArtworkCard';

export function MiniPlayer() {
  const tracks = usePlayerStore((s) => s.tracks);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const audioLoading = usePlayerStore((s) => s.audioLoading);
  const likedIds = usePlayerStore((s) => s.likedIds);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const previousTrack = usePlayerStore((s) => s.previousTrack);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const setNowPlayingOpen = usePlayerStore((s) => s.setNowPlayingOpen);

  const track = tracks.find((t) => t.id === currentTrackId);
  if (!track) return null;

  const isLiked = likedIds.includes(track.id);
  const total = duration > 0 ? duration : track.duration;
  const pct = Math.max(0, Math.min(100, (currentTime / total) * 100));

  return (
    <div
      className="fixed z-20 left-3 right-3 bottom-[calc(68px+env(safe-area-inset-bottom))] min-[901px]:left-[272px] min-[901px]:right-6 min-[901px]:bottom-4"
      role="region"
      aria-label="Mini player"
    >
      <div className="max-w-4xl mx-auto glass-panel rounded-[22px] overflow-hidden shadow-[var(--shadow-lg)]">
        {/* Progress bar at top edge */}
        <div className="h-[3px] w-full bg-[var(--surface-raised)]">
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 p-2 pl-2.5">
          <button
            type="button"
            onClick={() => setNowPlayingOpen(true)}
            aria-label={`Open Now Playing for ${track.title} by ${track.artist}`}
            className="min-h-[48px] flex items-center gap-3 flex-1 min-w-0 text-left rounded-[16px] pr-2 hover:bg-[var(--surface-raised)]/60 transition-colors cursor-pointer"
          >
            <TrackArtworkCard
              artwork={track.artwork}
              title={track.title}
              size="sm"
              isActive
              isPlaying={isPlaying}
            />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold truncate text-[var(--accent)]">{track.title}</div>
              <div className="text-xs text-[var(--muted)] truncate tabular-nums">
                {track.artist}
                <span className="hidden sm:inline">
                  {' '}
                  · {formatTime(currentTime)} / {formatTime(total)}
                </span>
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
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

            <button
              type="button"
              onClick={previousTrack}
              aria-label="Previous track"
              className="hidden sm:flex min-w-[44px] min-h-[44px] items-center justify-center rounded-full text-[var(--text)] hover:bg-[var(--surface-raised)] transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] shadow-sm hover:brightness-105 active:scale-95 transition-all cursor-pointer"
            >
              {audioLoading && isPlaying ? (
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
              ) : isPlaying ? (
                <Pause className="w-5 h-5 fill-current" aria-hidden="true" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => nextTrack(false)}
              aria-label="Next track"
              className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full text-[var(--text)] hover:bg-[var(--surface-raised)] transition-colors cursor-pointer"
            >
              <SkipForward className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
