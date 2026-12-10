import { useEffect, useMemo, useState } from 'react';
import { Disc3, Heart, ListStart, Music2, Plus, Search as SearchIcon, User, X } from 'lucide-react';
import { MOODS, musicService } from '../services/musicService';
import { usePlayerStore } from '../store/usePlayerStore';
import type { MoodId, Track } from '../types/music';
import { formatTime } from '../utils/format';
import { TrackArtworkCard } from '../components/TrackArtworkCard';

interface SearchScreenProps {
  selectedMood: MoodId | null;
  onSelectMood: (mood: MoodId | null) => void;
}

export function SearchScreen({ selectedMood, onSelectMood }: SearchScreenProps) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [results, setResults] = useState<Track[]>([]);
  const [searching, setSearching] = useState(false);

  const tracks = usePlayerStore((s) => s.tracks);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const likedIds = usePlayerStore((s) => s.likedIds);

  const playTrack = usePlayerStore((s) => s.playTrack);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const playNext = usePlayerStore((s) => s.playNext);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, 160);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    setSearching(true);
    void musicService.searchTracks(debouncedQuery, selectedMood).then((tracks) => {
      if (!cancelled) {
        setResults(tracks);
        setSearching(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, selectedMood]);

  const suggestions = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return [];
    const items: { label: string; kind: 'song' | 'artist' | 'album'; value: string }[] = [];
    const seen = new Set<string>();
    for (const t of tracks) {
      if (t.title.toLowerCase().includes(q) && !seen.has(`s:${t.title}`)) {
        seen.add(`s:${t.title}`);
        items.push({ label: t.title, kind: 'song', value: t.title });
      }
      if (t.artist.toLowerCase().includes(q) && !seen.has(`a:${t.artist}`)) {
        seen.add(`a:${t.artist}`);
        items.push({ label: t.artist, kind: 'artist', value: t.artist });
      }
      if (t.album.toLowerCase().includes(q) && !seen.has(`al:${t.album}`)) {
        seen.add(`al:${t.album}`);
        items.push({ label: t.album, kind: 'album', value: t.album });
      }
      if (items.length >= 6) break;
    }
    return items;
  }, [debouncedQuery, tracks]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display-serif text-4xl sm:text-5xl font-normal tracking-[-0.03em] leading-[0.98]">
          Search
        </h1>
        <p className="text-sm text-[var(--muted)] mt-1.5">
          Filter by title, artist, lyrics, or mood
        </p>
      </header>

      {/* Search Box */}
      <div className="relative">
        <SearchIcon
          className="w-5 h-5 text-[var(--muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search songs, artists, or lyrics..."
          aria-label="Search songs, artists, or lyrics"
          className="w-full min-h-[52px] pl-12 pr-14 rounded-[22px] bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full absolute right-1 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Debounced Suggestions for Songs, Artists & Albums */}
      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" aria-label="Search suggestions">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)] mr-1">
            Suggestions
          </span>
          {suggestions.map((item) => (
            <button
              key={`${item.kind}-${item.label}`}
              type="button"
              onClick={() => setQuery(item.value)}
              className="min-h-[36px] px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
            >
              {item.kind === 'song' && <Music2 className="w-3.5 h-3.5" aria-hidden="true" />}
              {item.kind === 'artist' && <User className="w-3.5 h-3.5" aria-hidden="true" />}
              {item.kind === 'album' && <Disc3 className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Mood Chips */}
      <div className="shelf-scroll flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by mood">
        <button
          type="button"
          onClick={() => onSelectMood(null)}
          aria-pressed={selectedMood === null}
          className={`min-h-[48px] px-5 rounded-full text-sm font-bold shrink-0 border transition-all cursor-pointer ${
            selectedMood === null
              ? 'bg-[var(--accent)] text-[var(--on-accent)] border-transparent'
              : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)] hover:text-[var(--text)]'
          }`}
        >
          All
        </button>
        {MOODS.map((mood) => {
          const active = selectedMood === mood.id;
          return (
            <button
              key={mood.id}
              type="button"
              onClick={() => onSelectMood(active ? null : mood.id)}
              aria-pressed={active}
              className={`min-h-[48px] px-5 rounded-full text-sm font-bold shrink-0 border transition-all cursor-pointer ${
                active
                  ? 'bg-[var(--accent)] text-[var(--on-accent)] border-transparent'
                  : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)] hover:text-[var(--text)]'
              }`}
            >
              {mood.id}
            </button>
          );
        })}
      </div>

      {/* Live Results */}
      <section aria-label="Search results" className="space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-[var(--muted)]">
          <span>
            {searching
              ? 'Searching...'
              : `${results.length} ${results.length === 1 ? 'track' : 'tracks'} found`}
          </span>
        </div>

        {results.length === 0 && !searching ? (
          <div className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-8 text-center space-y-3">
            <div className="text-lg font-bold">No matching tracks</div>
            <p className="text-sm text-[var(--muted)]">
              Try a different keyword or clear the active mood filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                onSelectMood(null);
              }}
              className="min-h-[48px] px-5 rounded-full bg-[var(--surface-raised)] font-bold text-sm hover:bg-[var(--accent)] hover:text-[var(--on-accent)] transition-colors cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {results.map((track) => {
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
                    onClick={() => playTrack(track, results)}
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
                      <div
                        className={`text-sm font-bold truncate ${
                          isCurrent ? 'text-[var(--accent)]' : ''
                        }`}
                      >
                        {track.title}
                      </div>
                      <div className="text-xs text-[var(--muted)] truncate mt-0.5">
                        {track.artist} · {track.album} · {formatTime(track.duration)}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center shrink-0">
                    <span className="hidden sm:inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--surface-raised)] text-[var(--muted)] mr-1">
                      {track.moods[0]}
                    </span>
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
        )}
      </section>
    </div>
  );
}
