import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { CustomPlaylist, NavTab, RepeatMode, ThemeMode, Track } from '../types/music';
import { DEFAULT_ACCENT_HUE } from '../utils/theme';

export const EQ_FREQUENCIES = [60, 250, 1000, 4000, 12000] as const;
export const EQ_LABELS = ['60 Hz', '250 Hz', '1k Hz', '4k Hz', '12k Hz'] as const;

export const EQ_PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0],
  'Bass Boost': [6, 4, 0, 1, 2],
  Vocal: [-2, 1, 5, 4, 1],
  Treble: [-1, 0, 2, 5, 7],
  'Late Night': [4, 2, -1, 1, -2],
};

interface PlayerState {
  // Catalog state
  tracks: Track[];
  isLoadingLibrary: boolean;
  libraryError: string | null;

  // Navigation & overlay state
  activeTab: NavTab;
  nowPlayingOpen: boolean;

  // Playback state
  queue: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  audioLoading: boolean;
  audioError: string | null;
  shuffle: boolean;
  repeat: RepeatMode;
  seekRequest: number | null;
  crossfadeSeconds: number;

  // Persisted preferences & user stats
  theme: ThemeMode;
  accentHue: number;
  dynamicArtTheme: boolean;
  likedIds: string[];
  recentTrackIds: string[];
  customPlaylists: CustomPlaylist[];
  playCounts: Record<string, number>;
  secondsListened: number;
  weeklyActivity: Record<string, number>;
  volume: number;
  eqBands: number[];
  eqEnabled: boolean;
  eqPreset: string;

  // Sleep timer (session-based)
  sleepTimerMinutes: number | null;
  sleepTimerEndsAt: number | null;

  // Actions
  setLibraryState: (payload: { tracks?: Track[]; isLoading?: boolean; error?: string | null }) => void;
  setActiveTab: (tab: NavTab) => void;
  setNowPlayingOpen: (open: boolean) => void;

  playTrack: (track: Track, newQueue?: Track[]) => void;
  togglePlay: () => void;
  setIsPlaying: (playing: boolean) => void;
  setProgress: (currentTime: number, duration: number) => void;
  requestSeek: (time: number) => void;
  clearSeekRequest: () => void;
  setAudioStatus: (loading: boolean, error: string | null) => void;
  nextTrack: (fromEnded?: boolean) => void;
  previousTrack: () => void;
  addToQueue: (track: Track) => void;
  playNext: (track: Track) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  removeFromQueue: (trackId: string) => void;

  toggleShuffle: () => void;
  cycleRepeat: () => void;
  toggleLike: (trackId: string) => void;
  createPlaylist: (name: string) => void;
  deletePlaylist: (playlistId: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  recordPlay: (trackId: string) => void;
  addListenedSeconds: (delta: number) => void;

  setTheme: (theme: ThemeMode) => void;
  setAccentHue: (hue: number) => void;
  setDynamicArtTheme: (enabled: boolean) => void;
  setVolume: (volume: number) => void;
  setEqBand: (index: number, gain: number) => void;
  setEqPreset: (presetName: string) => void;
  setEqEnabled: (enabled: boolean) => void;
  setCrossfadeSeconds: (seconds: number) => void;
  setSleepTimer: (minutes: number | null) => void;
  clearSleepTimer: () => void;
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      tracks: [],
      isLoadingLibrary: true,
      libraryError: null,

      activeTab: 'feed',
      nowPlayingOpen: false,

      queue: [],
      currentTrackId: null,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      audioLoading: false,
      audioError: null,
      shuffle: false,
      repeat: 'off',
      seekRequest: null,
      crossfadeSeconds: 0,

      theme: 'light',
      accentHue: DEFAULT_ACCENT_HUE,
      dynamicArtTheme: true,
      likedIds: [],
      recentTrackIds: [],
      customPlaylists: [],
      playCounts: {},
      secondsListened: 0,
      weeklyActivity: {},
      volume: 0.85,
      eqBands: [0, 0, 0, 0, 0],
      eqEnabled: true,
      eqPreset: 'Flat',

      sleepTimerMinutes: null,
      sleepTimerEndsAt: null,

      setLibraryState: ({ tracks, isLoading, error }) =>
        set((state) => {
          const nextTracks = tracks ?? state.tracks;
          const nextQueue = state.queue.length > 0 ? state.queue : nextTracks;
          const nextCurrent =
            state.currentTrackId && nextTracks.some((t) => t.id === state.currentTrackId)
              ? state.currentTrackId
              : nextTracks[0]?.id ?? null;
          return {
            tracks: nextTracks,
            queue: nextQueue,
            currentTrackId: nextCurrent,
            isLoadingLibrary: isLoading ?? state.isLoadingLibrary,
            libraryError: error !== undefined ? error : state.libraryError,
          };
        }),

      setActiveTab: (activeTab) => set({ activeTab }),
      setNowPlayingOpen: (nowPlayingOpen) => set({ nowPlayingOpen }),

      playTrack: (track, newQueue) => {
        const state = get();
        const queue = newQueue && newQueue.length > 0 ? newQueue : state.queue.length > 0 ? state.queue : state.tracks;
        const inQueue = queue.some((t) => t.id === track.id);
        const finalQueue = inQueue ? queue : [track, ...queue];
        const prevCount = state.playCounts[track.id] ?? 0;
        const recentTrackIds = [
          track.id,
          ...state.recentTrackIds.filter((id) => id !== track.id),
        ].slice(0, 10);

        set({
          queue: finalQueue,
          currentTrackId: track.id,
          isPlaying: true,
          currentTime: 0,
          duration: track.duration,
          audioError: null,
          recentTrackIds,
          playCounts: {
            ...state.playCounts,
            [track.id]: prevCount + 1,
          },
        });
      },

      togglePlay: () => {
        const { currentTrackId, queue, tracks, isPlaying } = get();
        if (!currentTrackId) {
          const fallback = queue[0] ?? tracks[0];
          if (fallback) {
            get().playTrack(fallback, queue.length > 0 ? queue : tracks);
          }
          return;
        }
        set({ isPlaying: !isPlaying, audioError: null });
      },

      setIsPlaying: (isPlaying) => set({ isPlaying }),

      setProgress: (currentTime, duration) =>
        set((state) => ({
          currentTime,
          duration: Number.isFinite(duration) && duration > 0 ? duration : state.duration,
        })),

      requestSeek: (time) => set({ seekRequest: time, currentTime: time }),
      clearSeekRequest: () => set({ seekRequest: null }),

      setAudioStatus: (audioLoading, audioError) => set({ audioLoading, audioError }),

      nextTrack: (fromEnded = false) => {
        const { queue, tracks, currentTrackId, shuffle, repeat, playCounts } = get();
        const list = queue.length > 0 ? queue : tracks;
        if (list.length === 0) return;

        if (fromEnded && repeat === 'one') {
          set({ currentTime: 0, seekRequest: 0, isPlaying: true });
          return;
        }

        const currentIdx = list.findIndex((t) => t.id === currentTrackId);
        let nextIdx = 0;

        if (shuffle && list.length > 1) {
          const candidates = list.map((_, idx) => idx).filter((idx) => idx !== currentIdx);
          nextIdx = candidates[Math.floor(Math.random() * candidates.length)];
        } else {
          nextIdx = currentIdx + 1;
          if (nextIdx >= list.length) {
            if (fromEnded && repeat === 'off') {
              set({ isPlaying: false, currentTime: 0, seekRequest: 0 });
              return;
            }
            nextIdx = 0;
          }
        }

        const target = list[nextIdx];
        if (!target) return;
        const recentTrackIds = [
          target.id,
          ...get().recentTrackIds.filter((id) => id !== target.id),
        ].slice(0, 10);
        set({
          currentTrackId: target.id,
          currentTime: 0,
          duration: target.duration,
          isPlaying: true,
          audioError: null,
          recentTrackIds,
          playCounts: {
            ...playCounts,
            [target.id]: (playCounts[target.id] ?? 0) + 1,
          },
        });
      },

      previousTrack: () => {
        const { queue, tracks, currentTrackId, currentTime, playCounts } = get();
        if (currentTime > 3) {
          set({ currentTime: 0, seekRequest: 0 });
          return;
        }
        const list = queue.length > 0 ? queue : tracks;
        if (list.length === 0) return;
        const currentIdx = list.findIndex((t) => t.id === currentTrackId);
        const prevIdx = currentIdx <= 0 ? list.length - 1 : currentIdx - 1;
        const target = list[prevIdx];
        if (!target) return;
        const recentTrackIds = [
          target.id,
          ...get().recentTrackIds.filter((id) => id !== target.id),
        ].slice(0, 10);
        set({
          currentTrackId: target.id,
          currentTime: 0,
          duration: target.duration,
          isPlaying: true,
          audioError: null,
          recentTrackIds,
          playCounts: {
            ...playCounts,
            [target.id]: (playCounts[target.id] ?? 0) + 1,
          },
        });
      },

      addToQueue: (track) =>
        set((state) => {
          if (state.queue.some((t) => t.id === track.id)) return state;
          return { queue: [...state.queue, track] };
        }),

      playNext: (track) =>
        set((state) => {
          const base = state.queue.length > 0 ? [...state.queue] : [...state.tracks];
          const filtered = base.filter((t) => t.id !== track.id);
          const currentIdx = filtered.findIndex((t) => t.id === state.currentTrackId);
          const insertIdx = currentIdx >= 0 ? currentIdx + 1 : 0;
          filtered.splice(insertIdx, 0, track);
          return { queue: filtered };
        }),

      reorderQueue: (fromIndex, toIndex) =>
        set((state) => {
          if (
            fromIndex === toIndex ||
            fromIndex < 0 ||
            toIndex < 0 ||
            fromIndex >= state.queue.length ||
            toIndex >= state.queue.length
          ) {
            return state;
          }
          const next = [...state.queue];
          const [moved] = next.splice(fromIndex, 1);
          next.splice(toIndex, 0, moved);
          return { queue: next };
        }),

      removeFromQueue: (trackId) =>
        set((state) => ({
          queue: state.queue.filter((t) => t.id !== trackId),
        })),

      toggleShuffle: () => set((state) => ({ shuffle: !state.shuffle })),

      cycleRepeat: () =>
        set((state) => ({
          repeat: state.repeat === 'off' ? 'all' : state.repeat === 'all' ? 'one' : 'off',
        })),

      toggleLike: (trackId) =>
        set((state) => {
          const exists = state.likedIds.includes(trackId);
          return {
            likedIds: exists
              ? state.likedIds.filter((id) => id !== trackId)
              : [...state.likedIds, trackId],
          };
        }),

      createPlaylist: (name) =>
        set((state) => {
          const trimmed = name.trim();
          if (!trimmed) return state;
          const newPlaylist: CustomPlaylist = {
            id: `pl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            name: trimmed,
            trackIds: [],
            createdAt: Date.now(),
          };
          return { customPlaylists: [newPlaylist, ...state.customPlaylists] };
        }),

      deletePlaylist: (playlistId) =>
        set((state) => ({
          customPlaylists: state.customPlaylists.filter((p) => p.id !== playlistId),
        })),

      addTrackToPlaylist: (playlistId, trackId) =>
        set((state) => ({
          customPlaylists: state.customPlaylists.map((p) =>
            p.id === playlistId && !p.trackIds.includes(trackId)
              ? { ...p, trackIds: [...p.trackIds, trackId] }
              : p
          ),
        })),

      removeTrackFromPlaylist: (playlistId, trackId) =>
        set((state) => ({
          customPlaylists: state.customPlaylists.map((p) =>
            p.id === playlistId
              ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId) }
              : p
          ),
        })),

      recordPlay: (trackId) =>
        set((state) => ({
          playCounts: {
            ...state.playCounts,
            [trackId]: (state.playCounts[trackId] ?? 0) + 1,
          },
        })),

      addListenedSeconds: (delta) =>
        set((state) => {
          const today = new Date().toISOString().slice(0, 10);
          return {
            secondsListened: state.secondsListened + delta,
            weeklyActivity: {
              ...state.weeklyActivity,
              [today]: (state.weeklyActivity[today] ?? 0) + delta,
            },
          };
        }),

      setTheme: (theme) => set({ theme }),
      setAccentHue: (accentHue) => set({ accentHue }),
      setDynamicArtTheme: (dynamicArtTheme) => set({ dynamicArtTheme }),
      setVolume: (volume) => set({ volume: Math.max(0, Math.min(1, volume)) }),

      setEqBand: (index, gain) =>
        set((state) => {
          const next = [...state.eqBands];
          next[index] = Math.max(-12, Math.min(12, gain));
          return { eqBands: next, eqPreset: 'Custom' };
        }),

      setEqPreset: (presetName) => {
        const preset = EQ_PRESETS[presetName];
        if (!preset) return;
        set({ eqBands: [...preset], eqPreset: presetName, eqEnabled: true });
      },

      setEqEnabled: (eqEnabled) => set({ eqEnabled }),
      setCrossfadeSeconds: (crossfadeSeconds) =>
        set({ crossfadeSeconds: Math.max(0, Math.min(8, crossfadeSeconds)) }),

      setSleepTimer: (minutes) => {
        if (!minutes) {
          set({ sleepTimerMinutes: null, sleepTimerEndsAt: null });
          return;
        }
        set({
          sleepTimerMinutes: minutes,
          sleepTimerEndsAt: Date.now() + minutes * 60 * 1000,
        });
      },

      clearSleepTimer: () => set({ sleepTimerMinutes: null, sleepTimerEndsAt: null }),
    }),
    {
      name: 'hugo-music-storage-v3',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        theme: state.theme,
        accentHue: state.accentHue,
        dynamicArtTheme: state.dynamicArtTheme,
        likedIds: state.likedIds,
        recentTrackIds: state.recentTrackIds,
        customPlaylists: state.customPlaylists,
        currentTrackId: state.currentTrackId,
        currentTime: state.currentTime,
        playCounts: state.playCounts,
        secondsListened: state.secondsListened,
        weeklyActivity: state.weeklyActivity,
        volume: state.volume,
        eqBands: state.eqBands,
        eqEnabled: state.eqEnabled,
        eqPreset: state.eqPreset,
        shuffle: state.shuffle,
        repeat: state.repeat,
        crossfadeSeconds: state.crossfadeSeconds,
      }),
    }
  )
);
