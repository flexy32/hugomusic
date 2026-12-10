import { useMemo, useState } from 'react';
import { Flame, FolderPlus, Heart, ListMusic, Play, Plus, Trash2, X } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatTime } from '../utils/format';
import { TrackArtworkCard } from '../components/TrackArtworkCard';

type PlaylistTab = 'liked' | 'most-played' | 'custom';

export function PlaylistsScreen({ onGoToFeed }: { onGoToFeed: () => void }) {
  const [subTab, setSubTab] = useState<PlaylistTab>('liked');
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [addingToPlaylistId, setAddingToPlaylistId] = useState<string | null>(null);

  const tracks = usePlayerStore((s) => s.tracks);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const customPlaylists = usePlayerStore((s) => s.customPlaylists);
  const playCounts = usePlayerStore((s) => s.playCounts);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const playTrack = usePlayerStore((s) => s.playTrack);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const createPlaylist = usePlayerStore((s) => s.createPlaylist);
  const deletePlaylist = usePlayerStore((s) => s.deletePlaylist);
  const addTrackToPlaylist = usePlayerStore((s) => s.addTrackToPlaylist);
  const removeTrackFromPlaylist = usePlayerStore((s) => s.removeTrackFromPlaylist);

  const likedTracks = useMemo(
    () => tracks.filter((t) => likedIds.includes(t.id)),
    [tracks, likedIds]
  );

  const mostPlayedTracks = useMemo(
    () =>
      tracks
        .filter((t) => (playCounts[t.id] ?? 0) > 0)
        .sort((a, b) => (playCounts[b.id] ?? 0) - (playCounts[a.id] ?? 0)),
    [tracks, playCounts]
  );

  const activeList = subTab === 'liked' ? likedTracks : mostPlayedTracks;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display-serif text-4xl sm:text-5xl font-normal tracking-[-0.03em] leading-[0.98]">
            Playlists
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1.5">
            Your liked collection and heavy rotation
          </p>
        </div>

        {subTab !== 'custom' && activeList.length > 0 && (
          <button
            type="button"
            onClick={() => playTrack(activeList[0], activeList)}
            className="min-h-[48px] px-5 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-bold inline-flex items-center gap-2 shadow-sm hover:brightness-105 active:scale-95 transition-all cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            Play all
          </button>
        )}
      </header>

      {/* Segmented Switcher */}
      <div
        className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto max-w-full p-1.5 rounded-[20px] bg-[var(--surface)] border border-[var(--border)] gap-1"
        role="tablist"
        aria-label="Playlist collections"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'liked'}
          onClick={() => setSubTab('liked')}
          className={`min-h-[48px] px-2.5 sm:px-5 rounded-[14px] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
            subTab === 'liked'
              ? 'bg-[var(--accent)] text-[var(--on-accent)]'
              : 'text-[var(--muted)] hover:text-[var(--text)]'
          }`}
        >
          <Heart className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Liked ({likedTracks.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'most-played'}
          onClick={() => setSubTab('most-played')}
          className={`min-h-[48px] px-2.5 sm:px-5 rounded-[14px] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
            subTab === 'most-played'
              ? 'bg-[var(--accent)] text-[var(--on-accent)]'
              : 'text-[var(--muted)] hover:text-[var(--text)]'
          }`}
        >
          <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Top ({mostPlayedTracks.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'custom'}
          onClick={() => setSubTab('custom')}
          className={`min-h-[48px] px-2.5 sm:px-5 rounded-[14px] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
            subTab === 'custom'
              ? 'bg-[var(--accent)] text-[var(--on-accent)]'
              : 'text-[var(--muted)] hover:text-[var(--text)]'
          }`}
        >
          <ListMusic className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Custom ({customPlaylists.length})</span>
        </button>
      </div>

      {/* Custom Playlists View */}
      {subTab === 'custom' ? (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (newPlaylistName.trim()) {
                createPlaylist(newPlaylistName);
                setNewPlaylistName('');
              }
            }}
            className="flex flex-wrap sm:flex-nowrap gap-2.5"
          >
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="New playlist name..."
              aria-label="New playlist name"
              className="flex-1 min-w-[180px] min-h-[48px] px-4 rounded-[18px] bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--muted)]"
            />
            <button
              type="submit"
              className="min-h-[48px] px-5 rounded-[18px] bg-[var(--accent)] text-[var(--on-accent)] text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" aria-hidden="true" />
              Create Playlist
            </button>
          </form>

          {customPlaylists.length === 0 ? (
            <div className="rounded-[26px] bg-[var(--surface)] border border-[var(--border)] p-8 text-center space-y-2">
              <div className="text-lg font-bold">No custom playlists yet</div>
              <p className="text-sm text-[var(--muted)]">
                Create a playlist above and add your favorite tracks—saved automatically on this device.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {customPlaylists.map((pl) => {
                const plTracks = pl.trackIds
                  .map((id) => tracks.find((t) => t.id === id))
                  .filter((t): t is NonNullable<typeof t> => Boolean(t));
                const isAdding = addingToPlaylistId === pl.id;
                return (
                  <div
                    key={pl.id}
                    className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-extrabold tracking-tight">{pl.name}</h2>
                        <p className="text-xs text-[var(--muted)]">
                          {plTracks.length} {plTracks.length === 1 ? 'track' : 'tracks'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {plTracks.length > 0 && (
                          <button
                            type="button"
                            onClick={() => playTrack(plTracks[0], plTracks)}
                            className="min-h-[40px] px-4 rounded-full bg-[var(--accent)] text-[var(--on-accent)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                            Play
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setAddingToPlaylistId(isAdding ? null : pl.id)}
                          className="min-h-[40px] px-3.5 rounded-full bg-[var(--surface-raised)] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          {isAdding ? 'Done' : 'Add tracks'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePlaylist(pl.id)}
                          aria-label={`Delete playlist ${pl.name}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[var(--muted)] hover:text-red-500 hover:bg-[var(--surface-raised)] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {isAdding && (
                      <div className="rounded-[18px] bg-[var(--surface-raised)]/60 border border-[var(--border)] p-3 space-y-2 max-h-52 overflow-y-auto">
                        <div className="text-xs font-bold text-[var(--muted)]">
                          Tap tracks to add to {pl.name}:
                        </div>
                        {tracks.map((t) => {
                          const alreadyIn = pl.trackIds.includes(t.id);
                          return (
                            <button
                              key={t.id}
                              type="button"
                              disabled={alreadyIn}
                              onClick={() => addTrackToPlaylist(pl.id, t.id)}
                              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                                alreadyIn
                                  ? 'opacity-50 cursor-default'
                                  : 'hover:bg-[var(--surface)] cursor-pointer'
                              }`}
                            >
                              <span className="truncate">
                                {t.title} — {t.artist}
                              </span>
                              <span className="shrink-0 text-[var(--accent)]">
                                {alreadyIn ? 'Added' : '+ Add'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {plTracks.length > 0 && (
                      <div className="space-y-1.5">
                        {plTracks.map((t) => (
                          <div
                            key={t.id}
                            className="flex items-center justify-between gap-2 p-2 rounded-[16px] bg-[var(--surface-raised)]/40 hover:bg-[var(--surface-raised)] transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => playTrack(t, plTracks)}
                              className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                            >
                              <TrackArtworkCard
                                artwork={t.artwork}
                                title={t.title}
                                size="xs"
                                isActive={t.id === currentTrackId}
                                isPlaying={t.id === currentTrackId && isPlaying}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-bold truncate">{t.title}</div>
                                <div className="text-xs text-[var(--muted)] truncate">
                                  {t.artist} · {formatTime(t.duration)}
                                </div>
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeTrackFromPlaylist(pl.id, t.id)}
                              aria-label={`Remove ${t.title} from ${pl.name}`}
                              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[var(--muted)] hover:text-red-500 cursor-pointer"
                            >
                              <X className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : activeList.length === 0 ? (
        <div className="rounded-[26px] bg-[var(--surface)] border border-[var(--border)] p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--surface-raised)] flex items-center justify-center text-[var(--accent)]">
            {subTab === 'liked' ? (
              <Heart className="w-7 h-7" aria-hidden="true" />
            ) : (
              <Flame className="w-7 h-7" aria-hidden="true" />
            )}
          </div>
          <div>
            <h2 className="text-xl font-bold">
              {subTab === 'liked' ? 'No liked songs yet' : 'No plays recorded yet'}
            </h2>
            <p className="text-sm text-[var(--muted)] mt-1 max-w-sm mx-auto">
              {subTab === 'liked'
                ? 'Tap the heart button on any track to save it to your Liked Songs.'
                : 'Start playing tracks from your feed to build your Most Played mix.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToFeed}
            className="min-h-[48px] px-6 rounded-full bg-[var(--surface-raised)] font-bold text-sm hover:bg-[var(--accent)] hover:text-[var(--on-accent)] transition-colors cursor-pointer"
          >
            Explore Feed
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {activeList.map((track, idx) => {
            const isCurrent = track.id === currentTrackId;
            const isLiked = likedIds.includes(track.id);
            const plays = playCounts[track.id] ?? 0;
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
                  onClick={() => playTrack(track, activeList)}
                  className="min-h-[48px] flex items-center gap-3.5 flex-1 min-w-0 text-left cursor-pointer"
                >
                  <span className="w-6 text-center text-xs font-extrabold text-[var(--muted)]">
                    {idx + 1}
                  </span>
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
                      {track.artist} · {formatTime(track.duration)}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  {plays > 0 && (
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--surface-raised)] text-[var(--muted)]">
                      {plays} {plays === 1 ? 'play' : 'plays'}
                    </span>
                  )}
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
    </div>
  );
}
