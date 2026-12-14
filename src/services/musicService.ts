import type { HomeShelves, Mix, MoodId, Track } from '../types/music';
import { MOODS, DEMO_MIXES, DEMO_TRACKS, DemoMusicService } from './demoCatalog';
import { getAllLocalTracks, makeLocalTrackId, putLocalTrack, deleteLocalTrack, type StoredLocalTrack } from './localTracksService';

export interface IMusicService {
  getTracks(): Promise<Track[]>;
  searchTracks(query: string, mood?: MoodId | null): Promise<Track[]>;
  getHomeShelves(): Promise<HomeShelves>;
  getMixTracks(mixId: string): Promise<Track[]>;
}

export { MOODS, DEMO_MIXES, DEMO_TRACKS };
export { getAllLocalTracks, makeLocalTrackId, putLocalTrack, deleteLocalTrack };
export type { StoredLocalTrack };

const JAMENDO_CLIENT_ID = (import.meta as ImportMeta & { env?: { VITE_JAMENDO_CLIENT_ID?: string } }).env?.VITE_JAMENDO_CLIENT_ID?.trim();
const JAMENDO_BASE = 'https://api.jamendo.com/v3.0';

const MOOD_TAGS: Record<MoodId, string[]> = {
  Chill: ['chillout', 'ambient', 'lounge'],
  Night: ['ambient', 'electronic', 'synthwave'],
  Focus: ['instrumental', 'ambient', 'classical'],
  Energy: ['electronic', 'dance', 'pop'],
  Happy: ['pop', 'indie', 'happy'],
  Workout: ['rock', 'dance', 'electronic'],
};

const MOOD_GRADIENTS: Record<MoodId, [string, string]> = {
  Chill: ['#1b4d3e', '#0d2b24'],
  Night: ['#271b4c', '#110d24'],
  Focus: ['#173a4f', '#0c1f2b'],
  Energy: ['#4b3909', '#241b05'],
  Happy: ['#523018', '#28160a'],
  Workout: ['#4f1a2c', '#240b14'],
};

const PATTERNS: Track['artwork']['pattern'][] = ['waves', 'orbits', 'prism', 'pulse', 'horizon', 'grid', 'canopy', 'eclipse'];

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function guessMoods(tags: string[]): MoodId[] {
  const lower = tags.map((t) => t.toLowerCase());
  const moods = (Object.keys(MOOD_TAGS) as MoodId[]).filter((mood) =>
    MOOD_TAGS[mood].some((tag) => lower.some((t) => t.includes(tag) || tag.includes(t)))
  );
  return moods.length > 0 ? moods.slice(0, 2) : ['Chill'];
}

function trackFromJamendo(item: any): Track {
  const id = String(item.id);
  const tags: string[] = [
    ...(item.musicinfo?.tags?.genres ?? []),
    ...(item.musicinfo?.tags?.instruments ?? []),
    ...(item.musicinfo?.tags?.vartags ?? []),
  ].filter(Boolean);
  const moods = guessMoods(tags);
  const primaryMood = moods[0] ?? 'Chill';
  const [a, b] = MOOD_GRADIENTS[primaryMood];
  const pattern = PATTERNS[hashString(id) % PATTERNS.length];
  const image = item.album_image || item.image || '';
  const duration = Math.max(20, Math.round(Number(item.duration) || 180));
  const bpm = Math.max(60, Math.round(Number(item.musicinfo?.speed) ? Number(item.musicinfo.speed) * 40 : 90 + (hashString(id) % 50)));
  return {
    id: `jamendo-${id}`,
    title: item.name || 'Untitled',
    artist: item.artist_name || 'Unknown artist',
    album: item.album_name || 'Jamendo',
    duration,
    audioUrl: item.audio || item.audiodownload || '',
    moods,
    bpm,
    artwork: image
      ? { gradient: `linear-gradient(135deg, ${a} 0%, ${b} 100%)`, glow: `${a}88`, pattern }
      : { gradient: `linear-gradient(135deg, ${a} 0%, ${b} 100%)`, glow: `${a}88`, pattern },
    lyrics: [],
    source: 'jamendo',
    genre: tags[0],
  };
}

async function jamendoFetch(path: string, params: Record<string, string>): Promise<any[]> {
  if (!JAMENDO_CLIENT_ID) throw new Error('Missing VITE_JAMENDO_CLIENT_ID. Add it to .env to use Jamendo.');
  const url = new URL(`${JAMENDO_BASE}${path}`);
  url.searchParams.set('client_id', JAMENDO_CLIENT_ID);
  url.searchParams.set('format', 'json');
  url.searchParams.set('audioformat', 'mp32');
  url.searchParams.set('imagesize', '300');
  url.searchParams.set('include', 'musicinfo');
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Jamendo request failed (${res.status}).`);
  const data = await res.json();
  if (data?.headers?.status !== 'success') {
    throw new Error(data?.headers?.error_message || 'Jamendo returned an error.');
  }
  return Array.isArray(data.results) ? data.results : [];
}

export class JamendoMusicService implements IMusicService {
  private cache: Track[] | null = null;

  async getTracks(): Promise<Track[]> {
    if (this.cache) return this.cache;
    const results = await jamendoFetch('/tracks/', {
      limit: '24',
      order: 'popularity_week',
      groupby: 'artist_id',
    });
    this.cache = results.map(trackFromJamendo).filter((t) => t.audioUrl);
    return this.cache;
  }

  async searchTracks(query: string, mood?: MoodId | null): Promise<Track[]> {
    const q = query.trim();
    if (!q && !mood) return this.getTracks();
    const params: Record<string, string> = { limit: '24', order: 'popularity_total' };
    if (q) params.search = q;
    if (mood) params.tags = (MOOD_TAGS[mood][0] ?? mood).toLowerCase();
    const results = await jamendoFetch('/tracks/', params);
    let tracks = results.map(trackFromJamendo).filter((t) => t.audioUrl);
    if (mood) {
      tracks = tracks.map((t) => ({ ...t, moods: Array.from(new Set([mood, ...t.moods])) as MoodId[] }));
    }
    if (q) {
      const ql = q.toLowerCase();
      const match = (t: Track) => t.title.toLowerCase().includes(ql) || t.artist.toLowerCase().includes(ql) || t.album.toLowerCase().includes(ql) || (t.genre ?? '').toLowerCase().includes(ql);
      tracks = [...tracks.filter(match), ...tracks.filter((t) => !match(t))];
      const seen = new Set<string>();
      tracks = tracks.filter((t) => (seen.has(t.id) ? false : (seen.add(t.id), true)));
    }
    return tracks;
  }

  async getHomeShelves(): Promise<HomeShelves> {
    const tracks = await this.getTracks();
    const pick = (mood: MoodId, n: number) => tracks.filter((t) => t.moods.includes(mood)).slice(0, n);
    const mixes: Mix[] = (Object.keys(MOOD_TAGS) as MoodId[]).map((mood) => {
      const moodTracks = pick(mood, 6);
      const [a, b] = MOOD_GRADIENTS[mood];
      return {
        id: `jamendo-mix-${mood.toLowerCase()}`,
        title: `${mood} Mix`,
        subtitle: `Jamendo picks for ${mood.toLowerCase()} vibes`,
        mood,
        trackIds: moodTracks.map((t) => t.id),
        gradient: `linear-gradient(135deg, ${a} 0%, ${b} 100%)`,
      };
    }).filter((m) => m.trackIds.length > 0);
    return {
      jumpBackIn: tracks.slice(0, 5),
      pickedForYou: tracks.slice(5, 10).length ? tracks.slice(5, 10) : tracks.slice(0, 5),
      mixesToExplore: mixes.length ? mixes : DEMO_MIXES,
    };
  }

  async getMixTracks(mixId: string): Promise<Track[]> {
    const tracks = await this.getTracks();
    const mood = (Object.keys(MOOD_TAGS) as MoodId[]).find((m) => `jamendo-mix-${m.toLowerCase()}` === mixId);
    if (mood) return tracks.filter((t) => t.moods.includes(mood)).slice(0, 8);
    const demo = DEMO_MIXES.find((m) => m.id === mixId);
    if (demo) return demo.trackIds.map((id) => DEMO_TRACKS.find((t) => t.id === id) ?? tracks.find((t) => t.id === id)).filter((t): t is Track => Boolean(t));
    return [];
  }
}

export class FallbackMusicService implements IMusicService {
  constructor(private primary: IMusicService, private fallback: IMusicService) {}
  private async run<T>(fn: (svc: IMusicService) => Promise<T>): Promise<T> {
    try {
      return await fn(this.primary);
    } catch (err) {
      console.warn('Primary music service failed, using demo fallback.', err);
      return fn(this.fallback);
    }
  }
  getTracks() { return this.run((s) => s.getTracks()); }
  searchTracks(query: string, mood?: MoodId | null) { return this.run((s) => s.searchTracks(query, mood)); }
  getHomeShelves() { return this.run((s) => s.getHomeShelves()); }
  getMixTracks(mixId: string) { return this.run((s) => s.getMixTracks(mixId)); }
}

const demoService = new DemoMusicService();
const jamendoService = new JamendoMusicService();
export const musicService: IMusicService = JAMENDO_CLIENT_ID
  ? new FallbackMusicService(jamendoService, demoService)
  : demoService;

export function getMusicSourceLabel(): string {
  if (!JAMENDO_CLIENT_ID) return 'Demo catalog (add VITE_JAMENDO_CLIENT_ID to .env for Jamendo)';
  return 'Jamendo (auto-fallback to demo if unavailable)';
}

const LOCAL_COLORS: Array<[string, string]> = [
  ['#7c3aed', '#1e1b4b'],
  ['#0ea5e9', '#082f49'],
  ['#16a34a', '#052e16'],
  ['#dc2626', '#450a0a'],
  ['#ca8a04', '#422006'],
  ['#db2777', '#500724'],
];

export function localTrackFromStored(stored: StoredLocalTrack, objectUrl: string): Track {
  const [a, b] = LOCAL_COLORS[hashString(stored.id) % LOCAL_COLORS.length];
  const pattern = PATTERNS[hashString(stored.id) % PATTERNS.length];
  const moods = (stored.moods.filter((m): m is MoodId => ['Chill','Night','Focus','Energy','Happy','Workout'].includes(m)) as MoodId[]);
  return {
    id: stored.id,
    title: stored.title,
    artist: stored.artist || 'Unknown artist',
    album: stored.album || 'My Uploads',
    duration: stored.duration || 0,
    audioUrl: objectUrl,
    moods: moods.length ? moods : ['Chill'],
    bpm: stored.bpm || 100,
    artwork: { gradient: `linear-gradient(135deg, ${a} 0%, ${b} 100%)`, glow: `${a}88`, pattern },
    lyrics: [],
    source: 'local',
    genre: stored.genre,
  };
}
