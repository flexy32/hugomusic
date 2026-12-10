import type { HomeShelves, Mix, MoodId, Track } from '../types/music';

export interface IMusicService {
  getTracks(): Promise<Track[]>;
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
  {
    id: 'starlight-echo',
    title: 'Starlight Echo',
    artist: 'Nora Kestrel',
    album: 'A-List Pop Signals',
    duration: 28,
    audioUrl: './audio/starlight-echo.wav',
    moods: ['Happy', 'Energy'],
    bpm: 118,
    artwork: {
      gradient: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 52%, #06b6d4 100%)',
      glow: 'rgba(236, 72, 153, 0.36)',
      pattern: 'prism',
    },
    lyrics: [
      { time: 0, text: 'Radio static turns to gold' },
      { time: 4.5, text: 'Chasing rooftops after nine' },
      { time: 9.2, text: 'Every chorus hits the skyline' },
      { time: 14, text: 'Starlight echoing in stereo' },
      { time: 19, text: 'Hands up in the silver haze' },
      { time: 24, text: 'Play it back until tomorrow' },
    ],
  },
  {
    id: 'crimson-highway',
    title: 'Crimson Highway',
    artist: 'Zane Mercer',
    album: 'Global Chart Pulse',
    duration: 26,
    audioUrl: './audio/crimson-highway.wav',
    moods: ['Energy', 'Night'],
    bpm: 124,
    artwork: {
      gradient: 'linear-gradient(135deg, #ef4444 0%, #991b1b 55%, #1e1b4b 100%)',
      glow: 'rgba(239, 68, 68, 0.36)',
      pattern: 'horizon',
    },
    lyrics: [
      { time: 0, text: 'Tail lights paint the avenue' },
      { time: 4.2, text: 'Fast lane humming through the dark' },
      { time: 8.6, text: 'Crimson sky behind the mirror' },
      { time: 13.2, text: 'Zero brakes on open asphalt' },
      { time: 17.8, text: 'Engine singing in the bassline' },
      { time: 22.2, text: 'Driving straight into the spark' },
    ],
  },
  {
    id: 'lofi-rain',
    title: 'Lo-Fi Rain',
    artist: 'Sora & Tape',
    album: 'Coffeehouse Beats',
    duration: 30,
    audioUrl: './audio/lofi-rain.wav',
    moods: ['Chill', 'Focus'],
    bpm: 74,
    artwork: {
      gradient: 'linear-gradient(135deg, #334155 0%, #0f172a 55%, #38bdf8 100%)',
      glow: 'rgba(56, 189, 248, 0.28)',
      pattern: 'waves',
    },
    lyrics: [
      { time: 0, text: 'Raindrops tap the windowpane' },
      { time: 5, text: 'Warm tape hiss in quiet rooms' },
      { time: 10, text: 'Steam rises from a ceramic cup' },
      { time: 15, text: 'Slow chords drift across the desk' },
      { time: 20, text: 'Pages turning in soft focus' },
      { time: 25, text: 'Evening settles into calm' },
    ],
  },
  {
    id: 'matcha-clouds',
    title: 'Matcha Clouds',
    artist: 'Kiko Mori',
    album: 'Sunday Study Club',
    duration: 28,
    audioUrl: './audio/matcha-clouds.wav',
    moods: ['Chill', 'Focus'],
    bpm: 78,
    artwork: {
      gradient: 'linear-gradient(135deg, #22c55e 0%, #14532d 58%, #bef264 100%)',
      glow: 'rgba(34, 197, 94, 0.3)',
      pattern: 'canopy',
    },
    lyrics: [
      { time: 0, text: 'Morning sun on wooden floors' },
      { time: 4.6, text: 'Soft vinyl crackle in the air' },
      { time: 9.4, text: 'Drifting through a quiet breeze' },
      { time: 14.2, text: 'Unfinished sketches on the table' },
      { time: 19, text: 'Light filters through the leaves' },
      { time: 23.8, text: 'No rush at all today' },
    ],
  },
  {
    id: 'silk-afterdark',
    title: 'Silk Afterdark',
    artist: 'Devon Cruz',
    album: 'Velvet R&B Sessions',
    duration: 30,
    audioUrl: './audio/silk-afterdark.wav',
    moods: ['Night', 'Chill'],
    bpm: 86,
    artwork: {
      gradient: 'linear-gradient(135deg, #7c3aed 0%, #3b0764 55%, #f43f5e 100%)',
      glow: 'rgba(124, 58, 237, 0.34)',
      pattern: 'eclipse',
    },
    lyrics: [
      { time: 0, text: 'Dim the amber hallway lights' },
      { time: 5, text: 'Velvet basslines pull us close' },
      { time: 10, text: 'Whispers linger on the beat' },
      { time: 15, text: 'Midnight slows the whole city down' },
      { time: 20, text: 'Silk and shadow intertwine' },
      { time: 25, text: 'Lost inside the afterhours' },
    ],
  },
  {
    id: 'moonlight-rnb',
    title: 'Moonlight R&B',
    artist: 'Talia Vance',
    album: 'R&B Now Anthology',
    duration: 28,
    audioUrl: './audio/moonlight-rnb.wav',
    moods: ['Night', 'Chill'],
    bpm: 90,
    artwork: {
      gradient: 'linear-gradient(135deg, #1e1b4b 0%, #4c1d95 52%, #e879f9 100%)',
      glow: 'rgba(232, 121, 249, 0.3)',
      pattern: 'orbits',
    },
    lyrics: [
      { time: 0, text: 'Silver crescent on the glass' },
      { time: 4.6, text: 'Warm keys answer every sigh' },
      { time: 9.2, text: 'Slowing down to catch the groove' },
      { time: 14, text: 'Moonlight paints the quiet floor' },
      { time: 18.8, text: 'Hold the note a little longer' },
      { time: 23.5, text: 'Until the morning comes around' },
    ],
  },
  {
    id: 'mint-frequency',
    title: 'Mint Frequency',
    artist: 'Vektor & Kora',
    album: 'DanceXL Club',
    duration: 26,
    audioUrl: './audio/mint-frequency.wav',
    moods: ['Energy', 'Workout'],
    bpm: 126,
    artwork: {
      gradient: 'linear-gradient(135deg, #10b981 0%, #06b6d4 52%, #0f172a 100%)',
      glow: 'rgba(16, 185, 129, 0.36)',
      pattern: 'pulse',
    },
    lyrics: [
      { time: 0, text: 'Strobe lights cut the midnight fog' },
      { time: 4.2, text: 'Sub-bass shaking every wall' },
      { time: 8.6, text: 'Mint lasers sweep across the crowd' },
      { time: 13.2, text: 'Locked inside the 126' },
      { time: 17.8, text: 'Filter opens to the sky' },
      { time: 22.2, text: 'Drop the beat and let it fly' },
    ],
  },
  {
    id: 'hyper-chroma',
    title: 'Hyper Chroma',
    artist: 'Rina Sato',
    album: 'Mint Electronic',
    duration: 24,
    audioUrl: './audio/hyper-chroma.wav',
    moods: ['Energy', 'Workout'],
    bpm: 132,
    artwork: {
      gradient: 'linear-gradient(135deg, #f43f5e 0%, #a855f7 50%, #3b82f6 100%)',
      glow: 'rgba(168, 85, 247, 0.38)',
      pattern: 'grid',
    },
    lyrics: [
      { time: 0, text: 'Prism shards across the floor' },
      { time: 4, text: 'Rising arps in hyperdrive' },
      { time: 8, text: 'Chromatic waves collide in air' },
      { time: 12, text: 'Feel the tempo climb again' },
      { time: 16, text: 'Full spectrum lighting up the room' },
      { time: 20, text: 'Never coming down tonight' },
    ],
  },
  {
    id: 'ivory-etude',
    title: 'Ivory Etude',
    artist: 'Clara Lind',
    album: 'Peaceful Keys',
    duration: 30,
    audioUrl: './audio/ivory-etude.wav',
    moods: ['Focus', 'Chill'],
    bpm: 72,
    artwork: {
      gradient: 'linear-gradient(135deg, #e2e8f0 0%, #64748b 55%, #1e293b 100%)',
      glow: 'rgba(148, 163, 184, 0.28)',
      pattern: 'horizon',
    },
    lyrics: [
      { time: 0, text: 'Soft felt hammers on the strings' },
      { time: 5, text: 'Quiet space between the notes' },
      { time: 10, text: 'Morning light across the keys' },
      { time: 15, text: 'Breathing in a measured calm' },
      { time: 20, text: 'Every chord dissolves in air' },
      { time: 25, text: 'Pure focus, clear and still' },
    ],
  },
  {
    id: 'still-water',
    title: 'Still Water',
    artist: 'Soren Bell',
    album: 'Pure Focus Ambient',
    duration: 30,
    audioUrl: './audio/still-water.wav',
    moods: ['Focus', 'Chill'],
    bpm: 68,
    artwork: {
      gradient: 'linear-gradient(135deg, #0ea5e9 0%, #0369a1 55%, #082f49 100%)',
      glow: 'rgba(14, 165, 233, 0.3)',
      pattern: 'waves',
    },
    lyrics: [
      { time: 0, text: 'Ripples fade on glass-calm lakes' },
      { time: 5, text: 'Horizon blurs in silver mist' },
      { time: 10, text: 'Deep breath, steady and slow' },
      { time: 15, text: 'Thoughts align like distant stars' },
      { time: 20, text: 'Floating weightless in the blue' },
      { time: 25, text: 'Silence holds the final tone' },
    ],
  },
  {
    id: 'apex-808',
    title: 'Apex 808',
    artist: 'Kairo Vance',
    album: 'Beast Mode Heavy',
    duration: 24,
    audioUrl: './audio/apex-808.wav',
    moods: ['Workout', 'Energy'],
    bpm: 138,
    artwork: {
      gradient: 'linear-gradient(135deg, #f97316 0%, #dc2626 55%, #18181b 100%)',
      glow: 'rgba(249, 115, 22, 0.38)',
      pattern: 'pulse',
    },
    lyrics: [
      { time: 0, text: 'Heavy 808s shake the ground' },
      { time: 4, text: 'One more rep, no backing down' },
      { time: 8, text: 'Adrenaline in overdrive' },
      { time: 12, text: 'Lock the focus, set the pace' },
      { time: 16, text: 'Breaking through the final wall' },
      { time: 20, text: 'Built for the apex, own the floor' },
    ],
  },
  {
    id: 'iron-sprint',
    title: 'Iron Sprint',
    artist: 'Maddox Lane',
    album: 'Power Workout',
    duration: 24,
    audioUrl: './audio/iron-sprint.wav',
    moods: ['Workout', 'Energy'],
    bpm: 140,
    artwork: {
      gradient: 'linear-gradient(135deg, #eab308 0%, #b91c1c 55%, #09090b 100%)',
      glow: 'rgba(234, 179, 8, 0.36)',
      pattern: 'grid',
    },
    lyrics: [
      { time: 0, text: 'Clock is ticking, hit the stride' },
      { time: 4, text: '140 BPM in my veins' },
      { time: 8, text: 'No excuses, full velocity' },
      { time: 12, text: 'Push harder past the finish line' },
      { time: 16, text: 'Thunder rolling in the chest' },
      { time: 20, text: 'Victory earned in sweat and steel' },
    ],
  },
  {
    id: 'golden-coast',
    title: 'Golden Coast',
    artist: 'Indie Sun',
    album: 'ALT CTRL Summer',
    duration: 28,
    audioUrl: './audio/golden-coast.wav',
    moods: ['Happy', 'Chill'],
    bpm: 108,
    artwork: {
      gradient: 'linear-gradient(135deg, #fbbf24 0%, #f97316 52%, #0284c7 100%)',
      glow: 'rgba(251, 191, 36, 0.34)',
      pattern: 'horizon',
    },
    lyrics: [
      { time: 0, text: 'Salt air drifting through the pines' },
      { time: 4.6, text: 'Windows down along Highway 1' },
      { time: 9.2, text: 'Golden hour on the Pacific' },
      { time: 14, text: 'Acoustic chords and ocean spray' },
      { time: 18.8, text: 'Laughing till the stars come out' },
      { time: 23.6, text: 'Summer stays inside this song' },
    ],
  },
  {
    id: 'paper-kites',
    title: 'Paper Kites',
    artist: 'The Northbound',
    album: 'Acoustic Indie',
    duration: 28,
    audioUrl: './audio/paper-kites.wav',
    moods: ['Happy', 'Chill'],
    bpm: 98,
    artwork: {
      gradient: 'linear-gradient(135deg, #38bdf8 0%, #818cf8 55%, #f472b6 100%)',
      glow: 'rgba(129, 140, 248, 0.32)',
      pattern: 'canopy',
    },
    lyrics: [
      { time: 0, text: 'Paper kites above the hill' },
      { time: 4.6, text: 'Open chords in afternoon light' },
      { time: 9.2, text: 'Wind carries every melody' },
      { time: 14, text: 'Footsteps on a gravel road' },
      { time: 18.8, text: 'Simple songs we used to sing' },
      { time: 23.6, text: 'Brighter skies are waiting ahead' },
    ],
  },
  {
    id: 'aurora-circuit',
    title: 'Aurora Circuit',
    artist: 'Lyra & Synth',
    album: 'New Music Daily',
    duration: 26,
    audioUrl: './audio/aurora-circuit.wav',
    moods: ['Energy', 'Happy', 'Night'],
    bpm: 116,
    artwork: {
      gradient: 'linear-gradient(135deg, #34d399 0%, #3b82f6 50%, #a855f7 100%)',
      glow: 'rgba(52, 211, 153, 0.36)',
      pattern: 'orbits',
    },
    lyrics: [
      { time: 0, text: 'Northern lights across the grid' },
      { time: 4.2, text: 'Electric currents start to sing' },
      { time: 8.6, text: 'Emerald ribbons in the sky' },
      { time: 13.2, text: 'Synthwave pulses wide awake' },
      { time: 17.8, text: 'Dancing on the polar edge' },
      { time: 22.2, text: 'Glowing till the break of day' },
    ],
  },
  {
    id: 'kasari',
    title: 'Kasari',
    artist: 'Yabesh Thapa',
    album: 'Single · Demo Preview',
    duration: 28,
    audioUrl: './audio/kasari.wav',
    moods: ['Chill', 'Night'],
    bpm: 90,
    artwork: {
      gradient: 'linear-gradient(140deg, #f9b233 0%, #c0392b 55%, #2c1810 100%)',
      glow: 'rgba(192, 57, 43, 0.35)',
      pattern: 'horizon',
    },
    lyrics: [],
  },
];

export const DEMO_MIXES: Mix[] = [
  {
    id: 'mix-global-hits',
    title: 'Global Top Hits',
    subtitle: 'Today’s chart-topping pop & synth anthems',
    mood: 'Happy',
    trackIds: ['starlight-echo', 'crimson-highway', 'aurora-circuit', 'attinchey-yabesh', 'sunlit-canopy'],
    gradient: 'linear-gradient(135deg, #ec4899 0%, #6d28d9 55%, #06b6d4 100%)',
  },
  {
    id: 'mix-lofi-beats',
    title: 'Lo-Fi Beats',
    subtitle: 'Chill beats to relax, study & unwind',
    mood: 'Chill',
    trackIds: ['lofi-rain', 'matcha-clouds', 'solaris-drift', 'velvet-static'],
    gradient: 'linear-gradient(135deg, #1e293b 0%, #0f172a 58%, #38bdf8 100%)',
  },
  {
    id: 'mix-dance-xl',
    title: 'DanceXL / Mint',
    subtitle: 'Fresh electronic, house & festival energy',
    mood: 'Energy',
    trackIds: ['mint-frequency', 'hyper-chroma', 'citrine-rush', 'kinetic-pulse', 'aurora-circuit'],
    gradient: 'linear-gradient(135deg, #10b981 0%, #0f172a 55%, #a855f7 100%)',
  },
  {
    id: 'mix-rnb-now',
    title: 'Late Night R&B',
    subtitle: 'Midnight grooves, velvet bass & coastal neon',
    mood: 'Night',
    trackIds: ['silk-afterdark', 'moonlight-rnb', 'neon-tide', 'velvet-static', 'midnight-orbit'],
    gradient: 'linear-gradient(135deg, #311b69 0%, #161426 60%, #ff7ab8 100%)',
  },
  {
    id: 'mix-deep-focus',
    title: 'Pure Focus & Piano',
    subtitle: 'Peaceful keys & ambient clarity, zero distractions',
    mood: 'Focus',
    trackIds: ['ivory-etude', 'still-water', 'solaris-drift', 'glass-horizon'],
    gradient: 'linear-gradient(135deg, #0e3b43 0%, #152532 60%, #48c6ef 100%)',
  },
  {
    id: 'mix-lime-voltage',
    title: 'Beast Mode',
    subtitle: 'High-BPM 808s & sprint power for training',
    mood: 'Workout',
    trackIds: ['apex-808', 'iron-sprint', 'citrine-rush', 'kinetic-pulse', 'hyper-chroma'],
    gradient: 'linear-gradient(135deg, #7c2d12 0%, #18181b 60%, #f97316 100%)',
  },
  {
    id: 'mix-golden-hour',
    title: 'Indie & Horizon',
    subtitle: 'Sunlit acoustic chords & coastal road trips',
    mood: 'Happy',
    trackIds: ['golden-coast', 'paper-kites', 'sunlit-canopy', 'glass-horizon'],
    gradient: 'linear-gradient(135deg, #6b3b12 0%, #2b1908 60%, #f6d365 100%)',
  },
  {
    id: 'mix-after-hours',
    title: 'After Hours Club',
    subtitle: 'Deep midnight electronics & skyline drift',
    mood: 'Night',
    trackIds: ['neon-tide', 'crimson-highway', 'midnight-orbit', 'mint-frequency'],
    gradient: 'linear-gradient(135deg, #4c1d95 0%, #09090b 60%, #e879f9 100%)',
  },
];

const SIMULATED_DELAY_MS = 160;

class DemoMusicService implements IMusicService {
  private async wait() {
    await new Promise((resolve) => setTimeout(resolve, SIMULATED_DELAY_MS));
  }

  async getTracks(): Promise<Track[]> {
    await this.wait();
    return DEMO_TRACKS;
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
