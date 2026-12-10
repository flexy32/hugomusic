import { useMemo } from 'react';
import { BarChart3, Clock, Disc3, Play } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { TrackArtworkCard } from '../components/TrackArtworkCard';

export function StatsScreen({ onGoToFeed }: { onGoToFeed: () => void }) {
  const tracks = usePlayerStore((s) => s.tracks);
  const playCounts = usePlayerStore((s) => s.playCounts);
  const secondsListened = usePlayerStore((s) => s.secondsListened);
  const weeklyActivity = usePlayerStore((s) => s.weeklyActivity);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const totalPlays = useMemo(
    () => Object.values(playCounts).reduce((sum, count) => sum + count, 0),
    [playCounts]
  );

  const minutesListened = (secondsListened / 60).toFixed(1);

  const topTracks = useMemo(
    () =>
      tracks
        .map((track) => ({ track, plays: playCounts[track.id] ?? 0 }))
        .filter((item) => item.plays > 0)
        .sort((a, b) => b.plays - a.plays),
    [tracks, playCounts]
  );

  const maxPlays = topTracks[0]?.plays ?? 1;

  const weekDays = useMemo(() => {
    const days: { key: string; label: string; minutes: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { weekday: 'short' });
      const mins = (weeklyActivity[key] ?? 0) / 60;
      days.push({ key, label, minutes: mins });
    }
    return days;
  }, [weeklyActivity]);

  const maxWeekMinutes = Math.max(1, ...weekDays.map((d) => d.minutes));
  const totalWeekMinutes = weekDays.reduce((s, d) => s + d.minutes, 0);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display-serif text-4xl sm:text-5xl font-normal tracking-[-0.03em] leading-[0.98]">
          Stats
        </h1>
        <p className="text-sm text-[var(--muted)] mt-1.5">
          Your listening activity stored locally on this device
        </p>
      </header>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3.5">
        <div className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-5 space-y-2">
          <div className="w-10 h-10 rounded-[14px] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {minutesListened}
          </div>
          <div className="text-xs sm:text-sm font-semibold text-[var(--muted)]">
            Minutes listened
          </div>
        </div>

        <div className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-5 space-y-2">
          <div className="w-10 h-10 rounded-[14px] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
            <Disc3 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {totalPlays}
          </div>
          <div className="text-xs sm:text-sm font-semibold text-[var(--muted)]">
            Total plays
          </div>
        </div>
      </div>

      {/* Your Week in Music */}
      <section aria-labelledby="week-in-music-heading" className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 id="week-in-music-heading" className="font-display-serif text-2xl sm:text-3xl font-normal tracking-tight">
            Your week in music
          </h2>
          <span className="text-xs font-bold text-[var(--accent)] tabular-nums">
            {totalWeekMinutes.toFixed(1)} min this week
          </span>
        </div>
        <div className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-5">
          <div className="grid grid-cols-7 gap-2 items-end h-28">
            {weekDays.map((day) => {
              const pct = day.minutes > 0 ? Math.max(12, Math.round((day.minutes / maxWeekMinutes) * 100)) : 6;
              return (
                <div key={day.key} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] font-bold text-[var(--muted)] tabular-nums">
                    {day.minutes > 0 ? `${day.minutes.toFixed(1)}m` : '0'}
                  </span>
                  <div className="w-full max-w-[28px] flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-lg transition-all duration-500 ${
                        day.minutes > 0 ? 'bg-[var(--accent)]' : 'bg-[var(--surface-raised)]'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-[var(--muted)]">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Top Tracks with Bars */}
      <section aria-labelledby="top-tracks-heading" className="space-y-3.5">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[var(--accent)]" aria-hidden="true" />
          <h2 id="top-tracks-heading" className="font-display-serif text-2xl sm:text-3xl font-normal tracking-tight">
            Top tracks
          </h2>
        </div>

        {topTracks.length === 0 ? (
          <div className="rounded-[26px] bg-[var(--surface)] border border-[var(--border)] p-8 text-center space-y-4">
            <div className="text-lg font-bold">No listening history yet</div>
            <p className="text-sm text-[var(--muted)] max-w-sm mx-auto">
              Press play on any track to start tracking minutes listened and your top tracks.
            </p>
            <button
              type="button"
              onClick={onGoToFeed}
              className="min-h-[48px] px-6 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              Play a track
            </button>
          </div>
        ) : (
          <div className="rounded-[26px] bg-[var(--surface)] border border-[var(--border)] p-4 sm:p-5 space-y-4">
            {topTracks.map(({ track, plays }, index) => {
              const pct = Math.max(8, Math.round((plays / maxPlays) * 100));
              const isCurrent = track.id === currentTrackId;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => playTrack(track, tracks)}
                  className="w-full min-h-[56px] text-left rounded-[18px] p-2 hover:bg-[var(--surface-raised)]/70 transition-colors cursor-pointer block"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-center text-sm font-extrabold text-[var(--muted)]">
                      {index + 1}
                    </span>
                    <TrackArtworkCard
                      artwork={track.artwork}
                      title={track.title}
                      size="xs"
                      isActive={isCurrent}
                      isPlaying={isCurrent && isPlaying}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm font-bold truncate ${
                            isCurrent ? 'text-[var(--accent)]' : ''
                          }`}
                        >
                          {track.title}
                        </span>
                        <span className="text-xs font-extrabold text-[var(--text)] shrink-0">
                          {plays} {plays === 1 ? 'play' : 'plays'}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--muted)] truncate mb-1.5">
                        {track.artist}
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[var(--surface-raised)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
