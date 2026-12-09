import type { HomeShelves, Mix, MoodId, Track } from '../types/music';

export interface IMusicService {
  getTracks(): Promise<Track[]>;
  getTrackById(id: string): Promise<Track | undefined>;
  searchTracks(query: string, mood?: MoodId | null): Promise<Track[]>;
  getHomeShelves(): Promise<HomeShelves>;
  getMixTracks(mixId: string): Promise<Track[]>;
}

export const MOODS: { id: MoodId; description: string; tint: string }[] = [
  { id: 'Chill', description: 'Warm textures & slow tides', tint: 'linear-gradient(135deg, #1b4d3e, #0d2b24)' },
  { id: 'Night', description: 'Late hours & city glow', tint: 'linear-gradient(135deg, #271b4c, #110d24)' },
  { id: 'Focus', description: 'Steady pulse for deep work', tint: 'linear-gradient(135deg, #173a4f, #0c1f2b)' },
  { id: 'Energy', description: 'Bright synths & lift-off', tint: 'linear-gradient(135deg, #4b3909, #241b05)' },
  { id: 'Happy', description: 'Sunlit chords & open air', tint: 'linear-gradient(135deg, #523018, #28160a)' },
  { id: 'Workout', description: 'High-tempo drive & stamina', tint: 'linear-gradient(135deg, #4f1a2c, #240b14)' },
];

export const DEMO_TRACKS: Track[] = [
  {
    id: 'neon-tide',
    title: 'Neon Tide',
    artist: 'Aira Vale',
    album: 'Afterglow Signals',
    duration: 28,
    audioUrl: './audio/neon-tide.wav',
    moods: ['Night', 'Chill'],
    bpm: 92,
    artwork: {
      gradient: 'linear-gradient(140deg, #ff7ab8 0%, #6d3df0 55%, #00d4ff 100%)',
      glow: 'rgba(109, 61, 240, 0.35)',
      pattern: 'waves',
    },
    lyrics: [
      { time: 0, text: 'Streetlights blur across the bay' },
      { time: 4.5, text: 'We drift where the city sleeps' },
      { time: 9.5, text: 'Silver waves hum under glass' },
      { time: 14.5, text: 'Hold the signal till the dawn' },
      { time: 19.5, text: 'Every echo finds its tide' },
      { time: 24, text: 'Fading softly into lime' },
    ],
  },
  {
    id: 'solaris-drift',
    title: 'Solaris Drift',
    artist: 'Kaelen Ray',
    album: 'Quiet Telemetry',
    duration: 28,
    audioUrl: './audio/solaris-drift.wav',
    moods: ['Focus', 'Chill'],
    bpm: 84,
    artwork: {
      gradient: 'linear-gradient(135deg, #f9b233 0%, #c9fb00 50%, #0d6e6e 100%)',
      glow: 'rgba(201, 251, 0, 0.28)',
      pattern: 'orbits',
    },
    lyrics: [
      { time: 0, text: 'Golden dust in weightless air' },
      { time: 4.8, text: 'Tracing rings around the sun' },
      { time: 9.6, text: 'Slow horizons start to breathe' },
      { time: 14.4, text: 'Every thought aligns in time' },
      { time: 19.2, text: 'Calm currents carry us far' },
      { time: 24, text: 'Stillness at the edge of light' },
    ],
  },
  {
    id: 'velvet-static',
    title: 'Velvet Static',
    artist: 'Mina Solis',
    album: 'Nocturne Tape',
    duration: 26,
    audioUrl: './audio/velvet-static.wav',
    moods: ['Night', 'Focus'],
    bpm: 88,
    artwork: {
      gradient: 'linear-gradient(145deg, #41295a 0%, #2f0743 50%, #ff5e7e 100%)',
      glow: 'rgba(255, 94, 126, 0.3)',
      pattern: 'prism',
    },
    lyrics: [
      { time: 0, text: 'Soft hiss on a midnight dial' },
      { time: 4.2, text: 'Shadows fold along the wall' },
      { time: 8.6, text: 'Warm chords beneath the rain' },
      { time: 13.2, text: 'Velvet static clears the room' },
      { time: 17.8, text: 'Stay inside this quiet frame' },
      { time: 22.2, text: 'Turning noise to melody' },
    ],
  },
  {
    id: 'citrine-rush',
    title: 'Citrine Rush',
    artist: 'Lukas Vane',
    album: 'Voltage Club',
    duration: 26,
    audioUrl: './audio/citrine-rush.wav',
    moods: ['Energy', 'Workout'],
    bpm: 122,
    artwork: {
      gradient: 'linear-gradient(135deg, #c9fb00 0%, #37e29a 52%, #012226 100%)',
      glow: 'rgba(201, 251, 0, 0.36)',
      pattern: 'pulse',
    },
    lyrics: [
      { time: 0, text: 'Sparks awake the concrete floor' },
      { time: 4, text: 'Heartbeat locked to 122' },
      { time: 8.2, text: 'Citrus flashes in the dark' },
      { time: 12.6, text: 'Push past every second wind' },
      { time: 17.2, text: 'Feet on fire, eyes ahead' },
      { time: 21.8, text: 'Nothing slows this rush tonight' },
    ],
  },
  {
    id: 'glass-horizon',
    title: 'Glass Horizon',
    artist: 'Soraia Lin',
    album: 'Daybreak Mirrors',
    duration: 30,
    audioUrl: './audio/glass-horizon.wav',
    moods: ['Chill', 'Happy'],
    bpm: 96,
    artwork: {
      gradient: 'linear-gradient(135deg, #48c6ef 0%, #6f86d6 55%, #b8f2e6 100%)',
      glow: 'rgba(72, 198, 239, 0.32)',
      pattern: 'horizon',
    },
    lyrics: [
      { time: 0, text: 'Morning opens clear and wide' },
      { time: 5, text: 'Clouds dissolve above the pier' },
      { time: 10, text: 'Footsteps echo light as breeze' },
      { time: 15, text: 'Sky reflects a calmer hue' },
      { time: 20, text: 'Breathing in the open blue' },
      { time: 25, text: 'Glass horizon waits ahead' },
    ],
  },
  {
    id: 'kinetic-pulse',
    title: 'Kinetic Pulse',
    artist: 'Taro Mercer',
    album: 'Sprint Sector',
    duration: 24,
    audioUrl: './audio/kinetic-pulse.wav',
    moods: ['Workout', 'Energy'],
    bpm: 128,
    artwork: {
      gradient: 'linear-gradient(140deg, #ff512f 0%, #dd2476 55%, #1c1028 100%)',
      glow: 'rgba(221, 36, 118, 0.34)',
      pattern: 'grid',
    },
    lyrics: [
      { time: 0, text: 'Countdown drops, the engines hum' },
      { time: 4, text: 'Every stride becomes a beat' },
      { time: 8, text: 'Sharp reflections pass us by' },
      { time: 12, text: 'Keep the tempo climbing high' },
      { time: 16, text: 'Pure momentum in our veins' },
      { time: 20, text: 'Finish line in amber light' },
    ],
  },
  {
    id: 'sunlit-canopy',
    title: 'Sunlit Canopy',
    artist: 'Elodie Noor',
    album: 'Botanica',
    duration: 28,
    audioUrl: './audio/sunlit-canopy.wav',
    moods: ['Happy', 'Chill'],
    bpm: 106,
    artwork: {
      gradient: 'linear-gradient(135deg, #f6d365 0%, #fda085 52%, #9be15d 100%)',
      glow: 'rgba(246, 211, 101, 0.32)',
      pattern: 'canopy',
    },
    lyrics: [
      { time: 0, text: 'Leaves sway in the afternoon' },
      { time: 4.6, text: 'Warmth spills down between the pines' },
      { time: 9.2, text: 'Laughter carried on the wind' },
      { time: 14, text: 'Bright notes dancing on the lawn' },
      { time: 18.8, text: 'Golden hour holds us close' },
      { time: 23.6, text: 'Simple days feel endless now' },
    ],
  },
  {
    id: 'midnight-orbit',
    title: 'Midnight Orbit',
    artist: 'Rian Kove',
    album: 'Low Earth',
    duration: 30,
    audioUrl: './audio/midnight-orbit.wav',
    moods: ['Night', 'Energy'],
    bpm: 100,
    artwork: {
      gradient: 'linear-gradient(145deg, #0f2027 0%, #2c5364 50%, #c9fb00 100%)',
      glow: 'rgba(44, 83, 100, 0.42)',
      pattern: 'eclipse',
    },
    lyrics: [
      { time: 0, text: 'City lights shrink into stars' },
      { time: 5, text: 'Climbing past the velvet cloud' },
      { time: 10, text: 'Radio beacons blink below' },
      { time: 15, text: 'Weightless circles in the dark' },
      { time: 20, text: 'One more loop before sunrise' },
      { time: 25, text: 'Orbiting the quiet world' },
    ],
  },
  {
    id: 'attinchey-yabesh',
    title: 'Attinchey',
    artist: 'Yabesh',
    album: 'Single · Demo Preview',
    duration: 28,
    audioUrl: './audio/attinchey.wav',
    moods: ['Chill', 'Happy', 'Night'],
    bpm: 104,
    artwork: {
      gradient: 'linear-gradient(135deg, #1d4ed8 0%, #0f172a 55%, #c9fb00 100%)',
      glow: 'rgba(29, 78, 216, 0.38)',
      pattern: 'waves',
    },
    lyrics: [
      { time: 0, text: 'Warm groove rolling into the night' },
      { time: 4.6, text: 'Easy rhythm under neon sky' },
      { time: 9.2, text: 'Catch the pulse and let it sway' },
      { time: 14, text: 'Bright notes dancing on the breeze' },
      { time: 18.8, text: 'Midnight groove stays light and free' },
      { time: 23.6, text: 'Demo synth preview · connect API for full track' },
    ],
  },
];

export const DEMO_MIXES: Mix[] = [
  {
    id: 'mix-after-hours',
    title: 'After Hours Drift',
    subtitle: 'Midnight synths & coastal neon',
    mood: 'Night',
    trackIds: ['neon-tide', 'velvet-static', 'midnight-orbit'],
    gradient: 'linear-gradient(135deg, #311b69 0%, #161426 60%, #ff7ab8 100%)',
  },
  {
    id: 'mix-deep-focus',
    title: 'Deep Focus Flow',
    subtitle: 'Steady pulse, zero distractions',
    mood: 'Focus',
    trackIds: ['solaris-drift', 'velvet-static', 'glass-horizon'],
    gradient: 'linear-gradient(135deg, #0e3b43 0%, #152532 60%, #48c6ef 100%)',
  },
  {
    id: 'mix-lime-voltage',
    title: 'Lime Voltage',
    subtitle: 'High-BPM drive for movement',
    mood: 'Workout',
    trackIds: ['citrine-rush', 'kinetic-pulse', 'midnight-orbit'],
    gradient: 'linear-gradient(135deg, #3b4f07 0%, #182106 60%, #c9fb00 100%)',
  },
  {
    id: 'mix-golden-hour',
    title: 'Golden Hour Lounge',
    subtitle: 'Warm chords & open-air shimmer',
    mood: 'Happy',
    trackIds: ['sunlit-canopy', 'glass-horizon', 'solaris-drift'],
    gradient: 'linear-gradient(135deg, #6b3b12 0%, #2b1908 60%, #f6d365 100%)',
  },
];

const SIMULATED_DELAY_MS = 160;

class DemoMusicService implements IMusicService {
  private forceError = false;

  setSimulateError(enabled: boolean) {
    this.forceError = enabled;
  }

  private async wait() {
    await new Promise((resolve) => setTimeout(resolve, SIMULATED_DELAY_MS));
    if (this.forceError) {
      throw new Error('Could not reach the music catalog service.');
    }
  }

  async getTracks(): Promise<Track[]> {
    await this.wait();
    return DEMO_TRACKS;
  }

  async getTrackById(id: string): Promise<Track | undefined> {
    await this.wait();
    return DEMO_TRACKS.find((track) => track.id === id);
  }

  async searchTracks(query: string, mood?: MoodId | null): Promise<Track[]> {
    const q = query.trim().toLowerCase();
    return DEMO_TRACKS.filter((track) => {
      const matchesMood = !mood || track.moods.includes(mood);
      if (!matchesMood) return false;
      if (!q) return true;
      return (
        track.title.toLowerCase().includes(q) ||
        track.artist.toLowerCase().includes(q) ||
        track.album.toLowerCase().includes(q) ||
        track.moods.some((m) => m.toLowerCase().includes(q)) ||
        track.lyrics.some((l) => l.text.toLowerCase().includes(q))
      );
    });
  }

  async getHomeShelves(): Promise<HomeShelves> {
    await this.wait();
    return {
      jumpBackIn: [DEMO_TRACKS[8], DEMO_TRACKS[0], DEMO_TRACKS[3], DEMO_TRACKS[1], DEMO_TRACKS[4]],
      pickedForYou: [DEMO_TRACKS[8], DEMO_TRACKS[6], DEMO_TRACKS[2], DEMO_TRACKS[7], DEMO_TRACKS[5]],
      mixesToExplore: DEMO_MIXES,
    };
  }

  async getMixTracks(mixId: string): Promise<Track[]> {
    const mix = DEMO_MIXES.find((m) => m.id === mixId);
    if (!mix) return [];
    return mix.trackIds
      .map((id) => DEMO_TRACKS.find((t) => t.id === id))
      .filter((t): t is Track => Boolean(t));
  }
}

export const musicService = new DemoMusicService();
