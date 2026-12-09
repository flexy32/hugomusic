import { useCallback, useEffect, useState } from 'react';
import { musicService } from './services/musicService';
import { usePlayerStore } from './store/usePlayerStore';
import { useAudioEngine } from './hooks/useAudioEngine';
import type { MoodId } from './types/music';
import { applyThemeToDocument } from './utils/theme';
import { Navigation } from './components/Navigation';
import { MiniPlayer } from './components/MiniPlayer';
import { NowPlayingModal } from './components/NowPlayingModal';
import { LandingPage } from './screens/LandingPage';
import { FeedScreen } from './screens/FeedScreen';
import { SearchScreen } from './screens/SearchScreen';
import { PlaylistsScreen } from './screens/PlaylistsScreen';
import { StatsScreen } from './screens/StatsScreen';
import { SettingsScreen } from './screens/SettingsScreen';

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
  const likedIds = usePlayerStore((s) => s.likedIds);
  const tracks = usePlayerStore((s) => s.tracks);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const setLibraryState = usePlayerStore((s) => s.setLibraryState);

  useAudioEngine();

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

  // Apply theme + accent hue and listen for system color-scheme changes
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

  useEffect(() => {
    const onHashChange = () => {
      setInPlayer(isPlayerHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleLaunchPlayer = (autoPlayNeonTide = false) => {
    window.location.hash = '#/player';
    setInPlayer(true);
    window.scrollTo({ top: 0 });
    if (autoPlayNeonTide && tracks.length > 0) {
      const neonTide = tracks.find((t) => t.id === 'neon-tide') ?? tracks[0];
      playTrack(neonTide, tracks);
    }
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
    return <LandingPage onLaunchPlayer={handleLaunchPlayer} />;
  }

  return (
    <div className="min-h-dvh flex bg-[var(--bg)] text-[var(--text)]">
      <Navigation
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        likedCount={likedIds.length}
        onBackToWebsite={handleBackToWebsite}
      />

      <main className="flex-1 min-w-0 px-4 sm:px-8 pt-6 pb-[160px] min-[901px]:pb-[112px]">
        <div className="max-w-5xl mx-auto">
          {activeTab === 'feed' && (
            <FeedScreen
              onSelectMood={handleSelectMoodFromFeed}
              onRetryLibrary={() => void loadLibrary()}
              onBackToWebsite={handleBackToWebsite}
            />
          )}
          {activeTab === 'search' && (
            <SearchScreen
              selectedMood={searchMood}
              onSelectMood={setSearchMood}
            />
          )}
          {activeTab === 'playlists' && (
            <PlaylistsScreen onGoToFeed={() => setActiveTab('feed')} />
          )}
          {activeTab === 'stats' && (
            <StatsScreen onGoToFeed={() => setActiveTab('feed')} />
          )}
          {activeTab === 'settings' && (
            <SettingsScreen onBackToWebsite={handleBackToWebsite} />
          )}
        </div>
      </main>

      <MiniPlayer />
      <NowPlayingModal />
    </div>
  );
}

export default App;
