import { useEffect, useRef, useState } from 'react';
import { Music2, Plus, Trash2, Upload, CheckCircle2, AlertTriangle } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { MOODS, makeLocalTrackId, putLocalTrack, deleteLocalTrack, type StoredLocalTrack } from '../services/musicService';
import { loadLocalTracks, revokeLocalTrackUrl } from '../services/localLibrary';
import type { MoodId, Track } from '../types/music';
import { TrackArtworkCard } from '../components/TrackArtworkCard';

interface Draft {
  file: File;
  title: string;
  artist: string;
  genre: string;
  mood: MoodId;
  duration: number;
}

function fileBaseName(name: string): string {
  return name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Untitled';
}

async function readDuration(file: File): Promise<number> {
  const url = URL.createObjectURL(file);
  try {
    const audio = document.createElement('audio');
    audio.preload = 'metadata';
    audio.src = url;
    const duration = await new Promise<number>((resolve) => {
      audio.onloadedmetadata = () => resolve(Number.isFinite(audio.duration) ? audio.duration : 0);
      audio.onerror = () => resolve(0);
    });
    return Math.round(duration);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function AddSongScreen() {
  const localTracks = usePlayerStore((s) => s.localTracks);
  const setLibraryState = usePlayerStore((s) => s.setLibraryState);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const refreshLocal = async () => {
    const locals = await loadLocalTracks();
    setLibraryState({ localTracks: locals });
  };

  useEffect(() => {
    void refreshLocal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setNotice(null);
    const selected = Array.from(files).filter((f) => f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(f.name));
    if (selected.length === 0) {
      setError('Choose audio files (mp3, wav, ogg, m4a, aac, flac).');
      return;
    }
    const next: Draft[] = [];
    for (const file of selected) {
      const duration = await readDuration(file);
      next.push({
        file,
        title: fileBaseName(file.name),
        artist: '',
        genre: '',
        mood: 'Chill',
        duration,
      });
    }
    setDrafts((prev) => [...prev, ...next]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const updateDraft = (index: number, patch: Partial<Draft>) => {
    setDrafts((prev) => prev.map((d, i) => (i === index ? { ...d, ...patch } : d)));
  };

  const removeDraft = (index: number) => setDrafts((prev) => prev.filter((_, i) => i !== index));

  const saveAll = async () => {
    if (drafts.length === 0 || busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      for (const draft of drafts) {
        const record: StoredLocalTrack = {
          id: makeLocalTrackId(),
          title: draft.title.trim() || fileBaseName(draft.file.name),
          artist: draft.artist.trim() || 'Local Artist',
          album: 'My Uploads',
          genre: draft.genre.trim() || undefined,
          moods: [draft.mood],
          duration: draft.duration || 0,
          bpm: 100,
          createdAt: Date.now(),
          audioBlob: draft.file,
        };
        await putLocalTrack(record);
      }
      await refreshLocal();
      setNotice(`Saved ${drafts.length} ${drafts.length === 1 ? 'song' : 'songs'} to this device.`);
      setDrafts([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save songs.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (track: Track) => {
    try {
      await deleteLocalTrack(track.id);
      revokeLocalTrackUrl(track.id);
      await refreshLocal();
      setNotice(`Removed "${track.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove song.');
    }
  };

  const canSave = drafts.length > 0 && drafts.every((d) => d.title.trim().length > 0);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display-serif text-4xl sm:text-5xl font-normal tracking-[-0.03em] leading-[0.98]">
          Add Song
        </h1>
        <p className="text-sm text-[var(--muted)] mt-1.5">
          Upload audio files to your local library. Saved in this browser (IndexedDB).
        </p>
      </header>

      <section className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <Upload className="w-5 h-5 text-[var(--accent)]" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-extrabold tracking-tight">Upload audio</h2>
              <p className="text-xs text-[var(--muted)]">Pick one or more files, then edit details before saving.</p>
            </div>
          </div>
          <label className="min-h-[44px] px-4 rounded-full bg-[var(--accent)] text-[var(--on-accent)] text-sm font-bold inline-flex items-center gap-2 cursor-pointer hover:brightness-105 active:scale-95 transition-all">
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Choose files</span>
            <input
              ref={inputRef}
              type="file"
              accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac"
              multiple
              className="sr-only"
              onChange={(e) => void onFiles(e.target.files)}
            />
          </label>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 text-sm text-red-600 dark:text-red-300 bg-red-500/10 border border-red-500/25 rounded-[14px] px-3.5 py-2.5">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div role="status" className="flex items-start gap-2 text-sm text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-[14px] px-3.5 py-2.5">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        {drafts.length > 0 && (
          <div className="space-y-3">
            {drafts.map((draft, index) => (
              <div key={`${draft.file.name}-${index}`} className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-raised)]/40 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{draft.file.name}</div>
                    <div className="text-[11px] text-[var(--muted)]">
                      {(draft.file.size / (1024 * 1024)).toFixed(2)} MB{draft.duration ? ` · ${Math.floor(draft.duration / 60)}:${String(draft.duration % 60).padStart(2, '0')}` : ''}
                    </div>
                  </div>
                  <button type="button" onClick={() => removeDraft(index)} aria-label={`Remove ${draft.file.name}`} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[var(--muted)] hover:text-red-500 hover:bg-[var(--surface)] cursor-pointer">
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="text-xs font-semibold text-[var(--muted)] space-y-1">
                    <span>Title</span>
                    <input value={draft.title} onChange={(e) => updateDraft(index, { title: e.target.value })} className="w-full min-h-[44px] px-3 rounded-[12px] bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text)]" />
                  </label>
                  <label className="text-xs font-semibold text-[var(--muted)] space-y-1">
                    <span>Artist</span>
                    <input value={draft.artist} onChange={(e) => updateDraft(index, { artist: e.target.value })} placeholder="Artist name" className="w-full min-h-[44px] px-3 rounded-[12px] bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text)]" />
                  </label>
                  <label className="text-xs font-semibold text-[var(--muted)] space-y-1">
                    <span>Genre</span>
                    <input value={draft.genre} onChange={(e) => updateDraft(index, { genre: e.target.value })} placeholder="e.g. Pop, Lo-fi" className="w-full min-h-[44px] px-3 rounded-[12px] bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text)]" />
                  </label>
                  <label className="text-xs font-semibold text-[var(--muted)] space-y-1">
                    <span>Mood</span>
                    <select value={draft.mood} onChange={(e) => updateDraft(index, { mood: e.target.value as MoodId })} className="w-full min-h-[44px] px-3 rounded-[12px] bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text)]">
                      {MOODS.map((m) => <option key={m.id} value={m.id}>{m.id}</option>)}
                    </select>
                  </label>
                </div>
              </div>
            ))}
            <div className="flex justify-end">
              <button type="button" onClick={() => void saveAll()} disabled={!canSave || busy} className="min-h-[48px] px-6 rounded-full bg-[var(--accent)] text-[var(--on-accent)] text-sm font-extrabold disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed">
                {busy ? 'Saving…' : `Save ${drafts.length} ${drafts.length === 1 ? 'song' : 'songs'}`}
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display-serif text-2xl sm:text-3xl font-normal tracking-tight">Your uploaded songs</h2>
          <span className="text-xs font-semibold text-[var(--muted)]">{localTracks.length} saved</span>
        </div>
        {localTracks.length === 0 ? (
          <div className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-8 text-center space-y-2">
            <Music2 className="w-8 h-8 mx-auto text-[var(--muted)]/70" aria-hidden="true" />
            <div className="text-lg font-bold">No local songs yet</div>
            <p className="text-sm text-[var(--muted)]">Uploaded songs appear here and in Search, Playlists, and Stats.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {localTracks.map((track) => {
              const isCurrent = track.id === currentTrackId;
              return (
                <div key={track.id} className={`flex items-center justify-between gap-2 p-2.5 rounded-[20px] border ${isCurrent ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40' : 'bg-[var(--surface)] border-[var(--border)]'}`}>
                  <button type="button" onClick={() => playTrack(track, localTracks)} className="min-h-[48px] flex items-center gap-3.5 flex-1 min-w-0 text-left cursor-pointer">
                    <TrackArtworkCard artwork={track.artwork} title={track.title} size="sm" isActive={isCurrent} isPlaying={isCurrent && isPlaying} />
                    <div className="min-w-0 flex-1">
                      <div className={`text-sm font-bold truncate ${isCurrent ? 'text-[var(--accent)]' : ''}`}>{track.title}</div>
                      <div className="text-xs text-[var(--muted)] truncate mt-0.5">{track.artist} · {track.genre || 'Local'} · {track.album}</div>
                    </div>
                  </button>
                  <button type="button" onClick={() => void handleDelete(track)} aria-label={`Delete ${track.title}`} className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[var(--muted)] hover:text-red-500 hover:bg-[var(--surface-raised)] cursor-pointer">
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
