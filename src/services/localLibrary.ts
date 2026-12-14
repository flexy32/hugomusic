import type { Track } from '../types/music';
import { getAllLocalTracks, localTrackFromStored } from './musicService';

let cached: Track[] | null = null;
const objectUrls = new Map<string, string>();

export async function loadLocalTracks(): Promise<Track[]> {
  // revoke old URLs
  for (const url of objectUrls.values()) URL.revokeObjectURL(url);
  objectUrls.clear();
  const stored = await getAllLocalTracks();
  cached = stored.map((item) => {
    const url = URL.createObjectURL(item.audioBlob);
    objectUrls.set(item.id, url);
    return localTrackFromStored(item, url);
  });
  return cached;
}

export function getCachedLocalTracks(): Track[] {
  return cached ?? [];
}

export function revokeLocalTrackUrl(id: string) {
  const url = objectUrls.get(id);
  if (url) {
    URL.revokeObjectURL(url);
    objectUrls.delete(id);
  }
}
