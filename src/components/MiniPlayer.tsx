import {
  AlertCircle,
  Heart,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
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
  const audioError = usePlayerStore((s) => s.audioError);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeat = usePlayerStore((s) => s.repeat);
  const volume = usePlayerStore((s) => s.volume);
  const likedIds = usePlayerStore((s) => s.likedIds);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const previousTrack = usePlayerStore((s) => s.previousTrack);
  const requestSeek = usePlayerStore((s) => s.requestSeek);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const setVolume = usePlayerStore((s) => s.setVolume);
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
        {/* Interactive Seek Bar at top edge */}
        <div className="relative h-2 w-full bg-[var(--surface-raised)] group flex items-center">
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-150 pointer-events-none"
            style={{ width: `${pct}%` }}
          />
          <input
            type="range"
            min={0}
            max={total}
            step={0.1}
            value={Math.min(currentTime, total)}
            onChange={(e) => requestSeek(Number(e.target.value))}
            aria-label="Seek track position"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>

        {/* Audio Error Notice */}
        {audioError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 px-3 py-1.5 bg-red-500/12 border-b border-red-500/25 text-xs text-red-600 dark:text-red-300"
          >
            <span className="flex items-center gap-1.5 min-w-0 truncate">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{audioError}</span>
            </span>
            <button
              type="button"
              onClick={togglePlay}
              className="font-bold underline shrink-0 cursor-pointer px-1"
            >
              Retry
            </button>
          </div>
        )}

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
              onClick={toggleShuffle}
              aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
              aria-pressed={shuffle}
              className={`hidden md:flex min-w-[40px] min-h-[40px] items-center justify-center rounded-full transition-colors cursor-pointer ${
                shuffle
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <Shuffle className="w-4 h-4" aria-hidden="true" />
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

            <button
              type="button"
              onClick={cycleRepeat}
              aria-label={`Repeat mode: ${repeat}`}
              className={`hidden md:flex min-w-[40px] min-h-[40px] items-center justify-center rounded-full transition-colors cursor-pointer ${
                repeat !== 'off'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {repeat === 'one' ? (
                <Repeat1 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Repeat className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <div className="hidden lg:flex items-center gap-1.5 pl-1">
              <button
                type="button"
                onClick={() => setVolume(volume === 0 ? 0.85 : 0)}
                aria-label={volume === 0 ? 'Unmute audio' : 'Mute audio'}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                {volume === 0 ? (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volume"
                className="hugo-slider w-20"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
