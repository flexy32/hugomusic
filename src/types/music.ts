export type MoodId = 'Chill' | 'Night' | 'Focus' | 'Energy' | 'Happy' | 'Workout';

export interface LyricLine {
  time: number; // seconds
  text: string;
}

export interface TrackArtwork {
  gradient: string;
  glow: string;
  pattern: 'waves' | 'orbits' | 'prism' | 'pulse' | 'horizon' | 'grid' | 'canopy' | 'eclipse';
}

export type TrackSource = 'demo' | 'jamendo' | 'local';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // seconds
  audioUrl: string;
  moods: MoodId[];
  bpm: number;
  artwork: TrackArtwork;
  lyrics: LyricLine[];
  source?: TrackSource;
  genre?: string;
}

export interface Mix {
  id: string;
  title: string;
  subtitle: string;
  mood: MoodId;
  trackIds: string[];
  gradient: string;
}

export interface HomeShelves {
  jumpBackIn: Track[];
  pickedForYou: Track[];
  mixesToExplore: Mix[];
}

export type ThemeMode = 'system' | 'light' | 'dark' | 'amoled';

export type NavTab = 'feed' | 'search' | 'playlists' | 'stats' | 'lab' | 'add' | 'settings';

export type RepeatMode = 'off' | 'all' | 'one';

export interface EqBand {
  frequency: number;
  label: string;
  gain: number; // -12 to +12 dB
}

export interface CustomPlaylist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
}
