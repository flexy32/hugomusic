import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { musicService, getMusicSourceLabel } from './services/musicService';
import { usePlayerStore } from './store/usePlayerStore';
import { useAudioEngine } from './hooks/useAudioEngine';
import type { MoodId } from './types/music';
import { applyThemeToDocument } from './utils/theme';
import { consumeSpotifyReturnView } from './services/spotifyAuth';
import { loadLocalTracks } from './services/localLibrary';
import { Navigation } from './components/Navigation';
import { MiniPlayer } from './components/MiniPlayer';
import { NowPlayingModal } from './components/NowPlayingModal';
import { PlayerBackdrop } from './components/PlayerBackdrop';
import { FeedScreen } from './screens/FeedScreen';
import { SearchScreen } from './screens/SearchScreen';
import { PlaylistsScreen } from './screens/PlaylistsScreen';
import { StatsScreen } from './screens/StatsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { AddSongScreen } from './screens/AddSongScreen';

const LabGalleryScreen = lazy(() =>
  import('./screens/LabGalleryScreen').then((m) => ({ default: m.LabGalleryScreen }))
);

export function App() {
  const [searchMood, setSearchMood] = useState<MoodId | null>(null);
  const [updateWorker, setUpdateWorker] = useState<ServiceWorker | null>(null);

  const activeTab = usePlayerStore((s) => s.activeTab);
  const setActiveTab = usePlayerStore((s) => s.setActiveTab);
  const theme = usePlayerStore((s) => s.theme);
  const accentHue = usePlayerStore((s) => s.accentHue);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const tracks = usePlayerStore((s) => s.tracks);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isLoadingLibrary = usePlayerStore((s) => s.isLoadingLibrary);
  const setLibraryState = usePlayerStore((s) => s.setLibraryState);

  const { analyserRef } = useAudioEngine();

  const loadLibrary = useCallback(async () => {
    setLibraryState({ isLoading: true, error: null, notice: null });
    const localPromise = loadLocalTracks().catch((err) => {
      console.warn('Failed to load local tracks.', err);
      return [];
    });
    try {
      const [catalog, localTracks] = await Promise.all([musicService.getTracks(), localPromise]);
      const notice = /demo/i.test(getMusicSourceLabel()) && !/Jamendo \(auto-fallback/.test(getMusicSourceLabel())
        ? null
        : null;
      setLibraryState({ tracks: catalog, localTracks, isLoading: false, error: null, notice });
    } catch (err) {
      const localTracks = await localPromise;
      setLibraryState({
        localTracks,
        tracks: [],
        isLoading: false,
        error: err instanceof Error ? err.message : 'Failed to load music catalog.',
        notice: localTracks.length > 0 ? 'Showing your uploaded songs while the online catalog is unavailable.' : null,
      });
    }
  }, [setLibraryState]);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  // Apply theme + fixed Ivory accent and listen for system color-scheme changes
  useEffect(() => {
    applyThemeToDocument(theme, accentHue);

    if (theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const handler = () => applyThemeToDocument(theme, accentHue);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [theme, accentHue]);

  // Per-song document title
  useEffect(() => {
    const currentTrack = tracks.find((t) => t.id === currentTrackId) ?? null;
    document.title = currentTrack
      ? `${currentTrack.title} - ${currentTrack.artist} | Hugo Music`
      : 'Hugo Music';
  }, [tracks, currentTrackId]);

  // Deep link: #/player/lab opens the Explore gallery.
  useEffect(() => {
    const syncFromHash = () => {
      if (window.location.hash === '#/player/lab') {
        setActiveTab('lab');
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [setActiveTab]);

  // After Spotify redirects back, open the Feed so the connection result or
  // the failure reason is visible next to the Add Playlist dialog.
  useEffect(() => {
    if (consumeSpotifyReturnView()) {
      setActiveTab('feed');
    }
  }, [setActiveTab]);

  // Service worker update prompt.
  useEffect(() => {
    const onUpdate = (event: Event) => {
      const detail = (event as CustomEvent<{ worker?: ServiceWorker }>).detail;
      if (detail?.worker) setUpdateWorker(detail.worker);
    };
    window.addEventListener('hugo-sw-update', onUpdate as EventListener);
    return () => window.removeEventListener('hugo-sw-update', onUpdate as EventListener);
  }, []);

  // Global keyboard shortcuts inside the Web Player
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const state = usePlayerStore.getState();
      if (e.code === 'Space') {
        e.preventDefault();
        state.togglePlay();
      } else if (e.key === 'ArrowRight' && state.activeTab !== 'lab') {
        e.preventDefault();
        state.requestSeek(Math.min(state.duration || 9999, state.currentTime + 5));
      } else if (e.key === 'ArrowLeft' && state.activeTab !== 'lab') {
        e.preventDefault();
        state.requestSeek(Math.max(0, state.currentTime - 5));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        state.setVolume(state.volume + 0.05);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        state.setVolume(state.volume - 0.05);
      } else if (e.key === 'n' || e.key === 'N') {
        state.nextTrack(false);
      } else if (e.key === 'p' || e.key === 'P') {
        state.previousTrack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectMoodFromFeed = (mood: MoodId) => {
    setSearchMood(mood);
    setActiveTab('search');
  };

  return (
    <div className="relative min-h-dvh flex bg-[var(--bg)] text-[var(--text)]">
      <PlayerBackdrop />
      <Navigation
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        likedCount={likedIds.length}
      />

      <main
        className={
          activeTab === 'lab'
            ? 'relative z-10 flex-1 min-w-0 h-dvh overflow-hidden pb-[140px] min-[901px]:pb-[92px]'
            : 'relative z-10 flex-1 min-w-0 px-4 sm:px-8 pt-6 pb-[160px] min-[901px]:pb-[112px]'
        }
      >
        {updateWorker && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[var(--border)] bg-[var(--surface)]/90 px-4 py-3 shadow-sm backdrop-blur"
          >
            <div>
              <p className="text-sm font-bold">Update available</p>
              <p className="text-xs text-[var(--muted)]">Reload to use the latest version of Hugo Music.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setUpdateWorker(null)}
                className="min-h-[40px] px-3 rounded-full text-xs font-bold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                Later
              </button>
              <button
                type="button"
                onClick={() => updateWorker.postMessage({ type: 'SKIP_WAITING' })}
                className="min-h-[40px] px-4 rounded-full bg-[var(--accent)] text-[var(--on-accent)] text-xs font-bold cursor-pointer"
              >
                Reload
              </button>
            </div>
          </div>
        )}
        {activeTab === 'lab' ? (
          <div key="lab" className="w-full h-full animate-tab-enter">
            <Suspense
              fallback={
                <div
                  className="w-full h-full bg-[#0f0e14] flex flex-col items-center justify-center gap-4 p-8 animate-pulse"
                  aria-busy="true"
                  aria-label="Loading Explore WebGL Gallery"
                >
                  <div className="h-4 w-36 rounded bg-white/10" />
                  <div className="flex gap-4 w-full max-w-3xl justify-center">
                    <div className="w-32 h-44 rounded-xl bg-white/10" />
                    <div className="w-36 h-52 rounded-xl bg-white/15" />
                    <div className="w-32 h-44 rounded-xl bg-white/10" />
                  </div>
                  <div className="h-3 w-48 rounded bg-white/10" />
                </div>
              }
            >
              <LabGalleryScreen />
            </Suspense>
          </div>
        ) : (
        <div key={activeTab} className="max-w-5xl mx-auto animate-tab-enter">
          {activeTab === 'feed' && (
            <FeedScreen
              onSelectMood={handleSelectMoodFromFeed}
              onRetryLibrary={() => void loadLibrary()}
            />
          )}
          {activeTab === 'search' &&
            (isLoadingLibrary ? (
              <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading search">
                <div className="h-10 w-40 rounded-xl bg-[var(--surface-raised)]" />
                <div className="h-13 w-full rounded-[22px] bg-[var(--surface-raised)]" />
                <div className="space-y-2.5">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="h-16 rounded-[20px] bg-[var(--surface-raised)]" />
                  ))}
                </div>
              </div>
            ) : (
              <SearchScreen
                selectedMood={searchMood}
                onSelectMood={setSearchMood}
              />
            ))}
          {activeTab === 'playlists' &&
            (isLoadingLibrary ? (
              <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading playlists">
                <div className="h-10 w-44 rounded-xl bg-[var(--surface-raised)]" />
                <div className="h-14 w-64 rounded-[20px] bg-[var(--surface-raised)]" />
                <div className="space-y-2.5">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-16 rounded-[20px] bg-[var(--surface-raised)]" />
                  ))}
                </div>
              </div>
            ) : (
              <PlaylistsScreen onGoToFeed={() => setActiveTab('feed')} />
            ))}
          {activeTab === 'stats' &&
            (isLoadingLibrary ? (
              <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading stats">
                <div className="h-10 w-36 rounded-xl bg-[var(--surface-raised)]" />
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="h-32 rounded-[24px] bg-[var(--surface-raised)]" />
                  <div className="h-32 rounded-[24px] bg-[var(--surface-raised)]" />
                </div>
              </div>
            ) : (
              <StatsScreen onGoToFeed={() => setActiveTab('feed')} />
            ))}
          {activeTab === 'add' && <AddSongScreen />}
          {activeTab === 'settings' && <SettingsScreen />}
        </div>
        )}
      </main>

      <MiniPlayer />
      <NowPlayingModal analyserRef={analyserRef} />
    </div>
  );
}

export default App;