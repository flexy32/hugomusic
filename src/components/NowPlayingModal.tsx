import { useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Disc3,
  Download,
  GripVertical,
  Heart,
  ListMusic,
  Loader2,
  Mic2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
} from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatTime } from '../utils/format';
import { downloadNowPlayingCard } from '../utils/shareCard';
import { AudioVisualizer } from './AudioVisualizer';
import { TrackArtworkCard } from './TrackArtworkCard';

type NowPlayingTab = 'player' | 'lyrics' | 'queue';

interface NowPlayingModalProps {
  analyserRef: RefObject<AnalyserNode | null>;
}

export function NowPlayingModal({ analyserRef }: NowPlayingModalProps) {
  const [tab, setTab] = useState<NowPlayingTab>('player');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const activeLyricRef = useRef<HTMLButtonElement | null>(null);
  const lyricsContainerRef = useRef<HTMLDivElement | null>(null);

  const nowPlayingOpen = usePlayerStore((s) => s.nowPlayingOpen);
  const tracks = usePlayerStore((s) => s.tracks);
  const queue = usePlayerStore((s) => s.queue);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const audioLoading = usePlayerStore((s) => s.audioLoading);
  const audioError = usePlayerStore((s) => s.audioError);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeat = usePlayerStore((s) => s.repeat);
  const likedIds = usePlayerStore((s) => s.likedIds);

  const setNowPlayingOpen = usePlayerStore((s) => s.setNowPlayingOpen);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const previousTrack = usePlayerStore((s) => s.previousTrack);
  const requestSeek = usePlayerStore((s) => s.requestSeek);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const reorderQueue = usePlayerStore((s) => s.reorderQueue);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);

  const track = tracks.find((t) => t.id === currentTrackId);

  const activeLyricIndex = useMemo(() => {
    if (!track || track.lyrics.length === 0) return -1;
    let idx = 0;
    for (let i = 0; i < track.lyrics.length; i++) {
      if (currentTime >= track.lyrics[i].time) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [track, currentTime]);

  // Auto-scroll active lyric line to center
  useEffect(() => {
    if (!nowPlayingOpen || tab !== 'lyrics') return;
    if (activeLyricRef.current) {
      activeLyricRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeLyricIndex, nowPlayingOpen, tab]);

  // Escape key closes modal
  useEffect(() => {
    if (!nowPlayingOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNowPlayingOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nowPlayingOpen, setNowPlayingOpen]);

  if (!nowPlayingOpen || !track) return null;

  const isLiked = likedIds.includes(track.id);
  const totalDuration = duration > 0 ? duration : track.duration;
  const progressPct = totalDuration > 0 ? Math.min(100, (currentTime / totalDuration) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[var(--bg)] text-[var(--text)] overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Now Playing"
    >
      {/* LastWave-style ambient background glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30 blur-3xl scale-110 transition-all duration-700"
        style={{ background: track.artwork.gradient }}
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute inset-0 bg-[var(--bg)]/70 backdrop-blur-3xl" aria-hidden="true" />

      {/* Top Header */}
      <header className="relative z-10 flex items-center justify-between gap-2 px-3 sm:px-8 pt-4 pb-2 max-w-5xl w-full mx-auto">
        <button
          type="button"
          onClick={() => setNowPlayingOpen(false)}
          aria-label="Collapse Now Playing"
          className="min-w-[48px] min-h-[48px] shrink-0 flex items-center justify-center rounded-full bg-[var(--surface)]/75 border border-[var(--border)] hover:bg-[var(--surface-raised)] transition-colors cursor-pointer"
        >
          <ChevronDown className="w-6 h-6" aria-hidden="true" />
        </button>

        {/* Segmented View Tabs */}
        <div
          className="inline-flex items-center p-1 rounded-full bg-[var(--surface)]/80 border border-[var(--border)] backdrop-blur-md min-w-0"
          role="tablist"
          aria-label="Now Playing views"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'player'}
            onClick={() => setTab('player')}
            className={`min-h-[40px] px-2.5 sm:px-4 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              tab === 'player'
                ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            <Disc3 className="w-4 h-4 hidden sm:block" aria-hidden="true" />
            <span>Artwork</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'lyrics'}
            onClick={() => setTab('lyrics')}
            className={`min-h-[40px] px-2.5 sm:px-4 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              tab === 'lyrics'
                ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            <Mic2 className="w-4 h-4 hidden sm:block" aria-hidden="true" />
            <span>Lyrics</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'queue'}
            onClick={() => setTab('queue')}
            className={`min-h-[40px] px-2.5 sm:px-4 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              tab === 'queue'
                ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            <ListMusic className="w-4 h-4 hidden sm:block" aria-hidden="true" />
            <span>Queue</span>
            <span className="hidden min-[420px]:inline">({queue.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => downloadNowPlayingCard(track)}
            aria-label={`Save shareable card for ${track.title}`}
            title="Save shareable image card"
            className="min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center rounded-full bg-[var(--surface)]/75 border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => toggleLike(track.id)}
            aria-label={isLiked ? `Unlike ${track.title}` : `Like ${track.title}`}
            className={`min-w-[48px] min-h-[48px] shrink-0 flex items-center justify-center rounded-full bg-[var(--surface)]/75 border border-[var(--border)] transition-colors cursor-pointer ${
              isLiked ? 'text-[var(--accent)]' : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between max-w-2xl w-full mx-auto px-5 sm:px-8 pb-[max(24px,env(safe-area-inset-bottom))]">
        {/* Dynamic Tab Body */}
        <div className="flex-1 min-h-0 flex flex-col justify-center py-4">
          {tab === 'player' && (
            <div className="flex flex-col items-center justify-center gap-6">
              <TrackArtworkCard
                artwork={track.artwork}
                title={track.title}
                size="xl"
                isActive
                isPlaying={isPlaying}
                className="shadow-[var(--shadow-lg)] max-w-[min(300px,38dvh)]"
              />
              <div className="w-full flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h2 className="font-display-serif text-3xl sm:text-4xl font-normal tracking-tight truncate">
                    {track.title}
                  </h2>
                  <p className="text-sm sm:text-base text-[var(--muted)] truncate mt-0.5">
                    {track.artist} · {track.album}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {track.moods.map((m, idx) => (
                    <span
                      key={m}
                      className={`text-xs font-semibold px-3 py-1 rounded-full bg-[var(--surface)]/80 border border-[var(--border)] text-[var(--muted)] ${
                        idx > 0 ? 'hidden sm:inline-block' : ''
                      }`}
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>
              <AudioVisualizer analyserRef={analyserRef} isPlaying={isPlaying} />
            </div>
          )}

          {tab === 'lyrics' && (
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <div className="text-base font-bold truncate">{track.title}</div>
                  <div className="text-xs text-[var(--muted)]">{track.artist} · Synced Lyrics</div>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                  Tap line to seek
                </span>
              </div>

              <div
                ref={lyricsContainerRef}
                className="flex-1 overflow-y-auto py-24 px-2 space-y-4 rounded-[24px] bg-[var(--surface)]/45 border border-[var(--border)] backdrop-blur-md"
              >
                {track.lyrics.length === 0 ? (
                  <div className="text-center text-[var(--muted)] py-12">
                    No synced lyrics available for this track.
                  </div>
                ) : (
                  track.lyrics.map((line, index) => {
                    const isActive = index === activeLyricIndex;
                    return (
                      <button
                        key={`${line.time}-${index}`}
                        ref={isActive ? activeLyricRef : null}
                        type="button"
                        onClick={() => requestSeek(line.time)}
                        className={`w-full min-h-[48px] text-left px-5 py-3 rounded-[18px] transition-all duration-300 motion-reduce:transition-none cursor-pointer block ${
                          isActive
                            ? 'text-[var(--on-accent)] bg-[var(--accent)] shadow-md text-2xl sm:text-3xl font-extrabold scale-[1.02]'
                            : 'text-[var(--text)]/70 hover:text-[var(--text)] text-base sm:text-lg font-medium'
                        }`}
                      >
                        {line.text}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {tab === 'queue' && (
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <div className="text-base font-bold">Up Next</div>
                  <div className="text-xs text-[var(--muted)]">
                    {queue.length} {queue.length === 1 ? 'track' : 'tracks'} in queue
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1 rounded-[24px] bg-[var(--surface)]/45 border border-[var(--border)] p-3 backdrop-blur-md">
                {queue.length === 0 ? (
                  <div className="text-center py-12 text-[var(--muted)] text-sm">
                    Your queue is empty. Pick a track from Feed or Search.
                  </div>
                ) : (
                  queue.map((qTrack, idx) => {
                    const isCurrent = qTrack.id === track.id;
                    return (
                      <div
                        key={`${qTrack.id}-${idx}`}
                        draggable
                        onDragStart={() => setDragIndex(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragIndex !== null && dragIndex !== idx) {
                            reorderQueue(dragIndex, idx);
                          }
                          setDragIndex(null);
                        }}
                        onDragEnd={() => setDragIndex(null)}
                        className={`flex items-center justify-between gap-2 p-2 rounded-[18px] border transition-colors ${
                          dragIndex === idx ? 'opacity-60' : ''
                        } ${
                          isCurrent
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40'
                            : 'bg-[var(--surface)]/65 border-transparent hover:border-[var(--border)]'
                        }`}
                      >
                        <span
                          className="text-[var(--muted)] cursor-grab active:cursor-grabbing pl-1 hidden sm:inline-flex"
                          aria-hidden="true"
                        >
                          <GripVertical className="w-4 h-4" />
                        </span>
                        <button
                          type="button"
                          onClick={() => playTrack(qTrack, queue)}
                          className="min-h-[48px] flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <TrackArtworkCard
                            artwork={qTrack.artwork}
                            title={qTrack.title}
                            size="xs"
                            isActive={isCurrent}
                            isPlaying={isCurrent && isPlaying}
                          />
                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-sm font-bold truncate ${
                                isCurrent ? 'text-[var(--accent)]' : ''
                              }`}
                            >
                              {qTrack.title}
                            </div>
                            <div className="text-xs text-[var(--muted)] truncate">
                              {qTrack.artist} · {formatTime(qTrack.duration)}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center shrink-0">
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => reorderQueue(idx, idx - 1)}
                              aria-label={`Move ${qTrack.title} up in queue`}
                              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-raised)] transition-colors cursor-pointer"
                            >
                              <ArrowUp className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                          {idx < queue.length - 1 && (
                            <button
                              type="button"
                              onClick={() => reorderQueue(idx, idx + 1)}
                              aria-label={`Move ${qTrack.title} down in queue`}
                              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-raised)] transition-colors cursor-pointer"
                            >
                              <ArrowDown className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => removeFromQueue(qTrack.id)}
                              aria-label={`Remove ${qTrack.title} from queue`}
                              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[var(--muted)] hover:text-red-500 hover:bg-[var(--surface-raised)] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Audio Error Notice */}
        {audioError && (
          <div
            role="alert"
            className="mb-3 flex items-center justify-between gap-3 rounded-[16px] bg-red-500/12 border border-red-500/30 px-4 py-2.5 text-xs sm:text-sm text-red-600 dark:text-red-300"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              {audioError}
            </span>
            <button
              type="button"
              onClick={togglePlay}
              className="font-bold underline shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Seek Bar & Transport Controls */}
        <div className="space-y-4 pt-2">
          <div>
            <div className="relative flex items-center">
              <input
                type="range"
                min={0}
                max={totalDuration}
                step={0.1}
                value={Math.min(currentTime, totalDuration)}
                onChange={(e) => requestSeek(Number(e.target.value))}
                aria-label="Seek track position"
                className="hugo-slider w-full"
                style={{
                  background: `linear-gradient(to right, var(--accent) ${progressPct}%, transparent ${progressPct}%)`,
                  borderRadius: '999px',
                }}
              />
            </div>
            <div className="flex justify-between text-xs font-semibold text-[var(--muted)] -mt-1">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(totalDuration)}</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
              aria-pressed={shuffle}
              className={`min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                shuffle
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-raised)]'
              }`}
            >
              <Shuffle className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={previousTrack}
              aria-label="Previous track"
              className="min-w-[52px] min-h-[52px] flex items-center justify-center rounded-full bg-[var(--surface)]/80 border border-[var(--border)] hover:bg-[var(--surface-raised)] active:scale-95 transition-all cursor-pointer"
            >
              <SkipBack className="w-6 h-6 fill-current" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-[72px] h-[72px] flex items-center justify-center rounded-[26px] bg-[var(--accent)] text-[var(--on-accent)] shadow-lg hover:brightness-105 active:scale-95 transition-all cursor-pointer"
            >
              {audioLoading && isPlaying ? (
                <Loader2 className="w-8 h-8 animate-spin" aria-hidden="true" />
              ) : isPlaying ? (
                <Pause className="w-8 h-8 fill-current" aria-hidden="true" />
              ) : (
                <Play className="w-8 h-8 fill-current ml-1" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => nextTrack(false)}
              aria-label="Next track"
              className="min-w-[52px] min-h-[52px] flex items-center justify-center rounded-full bg-[var(--surface)]/80 border border-[var(--border)] hover:bg-[var(--surface-raised)] active:scale-95 transition-all cursor-pointer"
            >
              <SkipForward className="w-6 h-6 fill-current" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={cycleRepeat}
              aria-label={`Repeat mode: ${repeat}`}
              className={`min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                repeat !== 'off'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-raised)]'
              }`}
            >
              {repeat === 'one' ? (
                <Repeat1 className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Repeat className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
