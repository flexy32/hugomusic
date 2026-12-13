import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { musicService } from './services/musicService';
import { usePlayerStore } from './store/usePlayerStore';
import { useAudioEngine } from './hooks/useAudioEngine';
import type { MoodId } from './types/music';
import { applyThemeToDocument, extractHueFromGradient } from './utils/theme';
import { consumeSpotifyReturnView } from './services/spotifyAuth';
import { Navigation } from './components/Navigation';
import { MiniPlayer } from './components/MiniPlayer';
import { NowPlayingModal } from './components/NowPlayingModal';
import { LandingPage } from './screens/LandingPage';
import { FeedScreen } from './screens/FeedScreen';
import { SearchScreen } from './screens/SearchScreen';
import { PlaylistsScreen } from './screens/PlaylistsScreen';
import { StatsScreen } from './screens/StatsScreen';
import { SettingsScreen } from './screens/SettingsScreen';

const LabGalleryScreen = lazy(() =>
  import('./screens/LabGalleryScreen').then((m) => ({ default: m.LabGalleryScreen }))
);

function isPlayerHash(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hash.startsWith('#/player');
}

export function App() {
  const [searchMood, setSearchMood] = useState<MoodId | null>(null);
  const [inPlayer, setInPlayer] = useState<boolean>(() => isPlayerHash());

  const activeTab = usePlayerStore((s) => s.activeTab);
  const setActiveTab = usePlayerStore((s) => s.setActiveTab);
  const theme = usePlayerStore((s) => s.theme);
  const accentHue = usePlayerStore((s) => s.accentHue);
  const dynamicArtTheme = usePlayerStore((s) => s.dynamicArtTheme);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const tracks = usePlayerStore((s) => s.tracks);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isLoadingLibrary = usePlayerStore((s) => s.isLoadingLibrary);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const setLibraryState = usePlayerStore((s) => s.setLibraryState);

  const { analyserRef } = useAudioEngine();

  const loadLibrary = useCallback(async () => {
    setLibraryState({ isLoading: true, error: null });
    try {
      const tracks = await musicService.getTracks();
      setLibraryState({ tracks, isLoading: false, error: null });
    } catch (err) {
      setLibraryState({
        isLoading: false,
        error: err instanceof Error ? err.message : 'Failed to load music catalog.',
      });
    }
  }, [setLibraryState]);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  // Apply theme + accent hue (or dynamic album-art hue) and listen for system color-scheme changes
  useEffect(() => {
    if (!inPlayer) {
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute('content', '#000000');
      return;
    }

    const activeTrack = tracks.find((t) => t.id === currentTrackId) ?? null;
    const artHue =
      dynamicArtTheme && activeTrack ? extractHueFromGradient(activeTrack.artwork.gradient) : null;
    const effectiveHue = artHue ?? accentHue;

    applyThemeToDocument(theme, effectiveHue);

    if (theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const handler = () => applyThemeToDocument(theme, effectiveHue);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [inPlayer, theme, accentHue, dynamicArtTheme, tracks, currentTrackId]);

  // Per-song document title when in the player
  useEffect(() => {
    const currentTrack = tracks.find((t) => t.id === currentTrackId) ?? null;
    if (inPlayer && currentTrack) {
      document.title = `${currentTrack.title} - ${currentTrack.artist} | Hugo Music`;
    } else if (inPlayer) {
      document.title = 'Hugo Music';
    } else {
      document.title = 'Aurevon';
    }
  }, [inPlayer, tracks, currentTrackId]);

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash;
      setInPlayer(isPlayerHash());
      if (hash === '#/player/lab') {
        setActiveTab('lab');
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [setActiveTab]);

  // After Spotify redirects back, open Settings so the connection result or
  // the failure reason is visible instead of silently landing on Feed.
  useEffect(() => {
    if (!inPlayer) return;
    if (consumeSpotifyReturnView()) {
      setActiveTab('settings');
    }
  }, [inPlayer, setActiveTab]);

  // Global keyboard shortcuts inside the Web Player
  useEffect(() => {
    if (!inPlayer) return;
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
  }, [inPlayer]);

  const handleLaunchPlayer = (autoPlayNeonTide = false) => {
    window.location.hash = '#/player';
    setInPlayer(true);
    window.scrollTo({ top: 0 });
    if (autoPlayNeonTide && tracks.length > 0) {
      const neonTide = tracks.find((t) => t.id === 'neon-tide') ?? tracks[0];
      playTrack(neonTide, tracks);
    }
  };

  const handleLaunchLab = () => {
    window.location.hash = '#/player/lab';
    setActiveTab('lab');
    setInPlayer(true);
    window.scrollTo({ top: 0 });
  };

  const handleBackToWebsite = () => {
    window.location.hash = '';
    setInPlayer(false);
    window.scrollTo({ top: 0 });
  };

  const handleSelectMoodFromFeed = (mood: MoodId) => {
    setSearchMood(mood);
    setActiveTab('search');
  };

  if (!inPlayer) {
    return <LandingPage onLaunchPlayer={handleLaunchPlayer} onLaunchLab={handleLaunchLab} />;
  }

  return (
    <div className="min-h-dvh flex bg-[var(--bg)] text-[var(--text)]">
      <Navigation
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        likedCount={likedIds.length}
        onBackToWebsite={handleBackToWebsite}
      />

      <main
        className={
          activeTab === 'lab'
            ? 'flex-1 min-w-0 h-dvh overflow-hidden pb-[140px] min-[901px]:pb-[92px]'
            : 'flex-1 min-w-0 px-4 sm:px-8 pt-6 pb-[160px] min-[901px]:pb-[112px]'
        }
      >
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
              onBackToWebsite={handleBackToWebsite}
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
          {activeTab === 'settings' && (
            <SettingsScreen onBackToWebsite={handleBackToWebsite} />
          )}
        </div>
        )}
      </main>

      <MiniPlayer />
      <NowPlayingModal analyserRef={analyserRef} />
    </div>
  );
}

export default App;
