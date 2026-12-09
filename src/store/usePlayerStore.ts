import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { NavTab, RepeatMode, ThemeMode, Track } from '../types/music';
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

  // Persisted preferences & user stats
  theme: ThemeMode;
  accentHue: number;
  likedIds: string[];
  playCounts: Record<string, number>;
  secondsListened: number;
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
  removeFromQueue: (trackId: string) => void;

  toggleShuffle: () => void;
  cycleRepeat: () => void;
  toggleLike: (trackId: string) => void;
  recordPlay: (trackId: string) => void;
  addListenedSeconds: (delta: number) => void;

  setTheme: (theme: ThemeMode) => void;
  setAccentHue: (hue: number) => void;
  setVolume: (volume: number) => void;
  setEqBand: (index: number, gain: number) => void;
  setEqPreset: (presetName: string) => void;
  setEqEnabled: (enabled: boolean) => void;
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

      theme: 'light',
      accentHue: DEFAULT_ACCENT_HUE,
      likedIds: [],
      playCounts: {},
      secondsListened: 0,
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

        set({
          queue: finalQueue,
          currentTrackId: track.id,
          isPlaying: true,
          currentTime: 0,
          duration: track.duration,
          audioError: null,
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
        set({
          currentTrackId: target.id,
          currentTime: 0,
          duration: target.duration,
          isPlaying: true,
          audioError: null,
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
        set({
          currentTrackId: target.id,
          currentTime: 0,
          duration: target.duration,
          isPlaying: true,
          audioError: null,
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

      recordPlay: (trackId) =>
        set((state) => ({
          playCounts: {
            ...state.playCounts,
            [trackId]: (state.playCounts[trackId] ?? 0) + 1,
          },
        })),

      addListenedSeconds: (delta) =>
        set((state) => ({
          secondsListened: state.secondsListened + delta,
        })),

      setTheme: (theme) => set({ theme }),
      setAccentHue: (accentHue) => set({ accentHue }),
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
      name: 'hugo-music-storage-v2',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        theme: state.theme,
        accentHue: state.accentHue,
        likedIds: state.likedIds,
        playCounts: state.playCounts,
        secondsListened: state.secondsListened,
        volume: state.volume,
        eqBands: state.eqBands,
        eqEnabled: state.eqEnabled,
        eqPreset: state.eqPreset,
        shuffle: state.shuffle,
        repeat: state.repeat,
      }),
    }
  )
);
