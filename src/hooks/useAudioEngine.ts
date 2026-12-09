import { useEffect, useRef } from 'react';
import { EQ_FREQUENCIES, usePlayerStore } from '../store/usePlayerStore';

export function useAudioEngine() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const filtersRef = useRef<BiquadFilterNode[]>([]);
  const sourceAttachedRef = useRef(false);
  const lastTrackUrlRef = useRef<string | null>(null);
  const lastTickTimeRef = useRef<number | null>(null);

  const tracks = usePlayerStore((s) => s.tracks);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const eqBands = usePlayerStore((s) => s.eqBands);
  const eqEnabled = usePlayerStore((s) => s.eqEnabled);
  const seekRequest = usePlayerStore((s) => s.seekRequest);
  const sleepTimerEndsAt = usePlayerStore((s) => s.sleepTimerEndsAt);

  const setProgress = usePlayerStore((s) => s.setProgress);
  const clearSeekRequest = usePlayerStore((s) => s.clearSeekRequest);
  const setAudioStatus = usePlayerStore((s) => s.setAudioStatus);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const addListenedSeconds = usePlayerStore((s) => s.addListenedSeconds);
  const clearSleepTimer = usePlayerStore((s) => s.clearSleepTimer);

  const currentTrack = tracks.find((t) => t.id === currentTrackId) ?? null;

  const ensureWebAudioChain = async (audio: HTMLAudioElement) => {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }

    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Ignore resume failure before gesture
      }
    }

    if (!sourceAttachedRef.current) {
      try {
        const source = ctx.createMediaElementSource(audio);
        const filters = EQ_FREQUENCIES.map((freq, index) => {
          const filter = ctx.createBiquadFilter();
          if (index === 0) {
            filter.type = 'lowshelf';
          } else if (index === EQ_FREQUENCIES.length - 1) {
            filter.type = 'highshelf';
          } else {
            filter.type = 'peaking';
            filter.Q.value = 1.2;
          }
          filter.frequency.value = freq;
          filter.gain.value = eqEnabled ? (eqBands[index] ?? 0) : 0;
          return filter;
        });

        let node: AudioNode = source;
        for (const filter of filters) {
          node.connect(filter);
          node = filter;
        }
        node.connect(ctx.destination);

        filtersRef.current = filters;
        sourceAttachedRef.current = true;
      } catch {
        // Fallback: HTML5 audio continues playing directly without Web Audio graph
      }
    }
  };

  // Initialize plain HTML5 Audio element once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.crossOrigin = 'anonymous';
    audioRef.current = audio;

    const handleLoadedMetadata = () => {
      setProgress(audio.currentTime, audio.duration);
      setAudioStatus(false, null);
    };

    const handleTimeUpdate = () => {
      setProgress(audio.currentTime, audio.duration);
      const now = performance.now();
      if (!audio.paused && lastTickTimeRef.current !== null) {
        const elapsedSec = (now - lastTickTimeRef.current) / 1000;
        if (elapsedSec > 0 && elapsedSec < 2) {
          addListenedSeconds(elapsedSec);
        }
      }
      lastTickTimeRef.current = audio.paused ? null : now;
    };

    const handleWaiting = () => {
      setAudioStatus(true, null);
    };

    const handleCanPlay = () => {
      setAudioStatus(false, null);
    };

    const handlePlaying = () => {
      lastTickTimeRef.current = performance.now();
      setAudioStatus(false, null);
    };

    const handlePause = () => {
      lastTickTimeRef.current = null;
    };

    const handleEnded = () => {
      lastTickTimeRef.current = null;
      nextTrack(true);
    };

    const handleError = () => {
      lastTickTimeRef.current = null;
      setAudioStatus(false, 'Unable to load audio stream for this track.');
      setIsPlaying(false);
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, [addListenedSeconds, nextTrack, setAudioStatus, setIsPlaying, setProgress]);

  // Sync track source and play/pause state
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    const trackChanged = lastTrackUrlRef.current !== currentTrack.audioUrl;
    if (trackChanged) {
      lastTrackUrlRef.current = currentTrack.audioUrl;
      audio.src = currentTrack.audioUrl;
      audio.load();
      setAudioStatus(true, null);
    }

    if (isPlaying) {
      void ensureWebAudioChain(audio).then(() => {
        audio.play().catch(() => {
          setIsPlaying(false);
        });
      });
    } else {
      audio.pause();
    }
  }, [currentTrack, isPlaying, setAudioStatus, setIsPlaying]);

  // Sync volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // Sync 5-band equalizer gains
  useEffect(() => {
    filtersRef.current.forEach((filter, index) => {
      filter.gain.value = eqEnabled ? (eqBands[index] ?? 0) : 0;
    });
  }, [eqBands, eqEnabled]);

  // Handle explicit seeks
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || seekRequest === null) return;
    if (Number.isFinite(seekRequest)) {
      audio.currentTime = Math.max(0, Math.min(seekRequest, audio.duration || seekRequest));
    }
    clearSeekRequest();
  }, [seekRequest, clearSeekRequest]);

  // Sleep timer monitor
  useEffect(() => {
    if (!sleepTimerEndsAt) return;
    const interval = window.setInterval(() => {
      if (Date.now() >= sleepTimerEndsAt) {
        setIsPlaying(false);
        clearSleepTimer();
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [sleepTimerEndsAt, setIsPlaying, clearSleepTimer]);

  return { currentTrack };
}
