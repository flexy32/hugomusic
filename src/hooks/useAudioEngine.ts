import { useEffect, useRef } from 'react';
import { EQ_FREQUENCIES, usePlayerStore } from '../store/usePlayerStore';

export function useAudioEngine() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const filtersRef = useRef<BiquadFilterNode[]>([]);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const sourceAttachedRef = useRef(false);
  const lastTrackUrlRef = useRef<string | null>(null);
  const preloadAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastTickTimeRef = useRef<number | null>(null);
  const crossfadeTriggeredRef = useRef(false);

  const tracks = usePlayerStore((s) => s.tracks);
  const queue = usePlayerStore((s) => s.queue);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const eqBands = usePlayerStore((s) => s.eqBands);
  const eqEnabled = usePlayerStore((s) => s.eqEnabled);
  const seekRequest = usePlayerStore((s) => s.seekRequest);
  const crossfadeSeconds = usePlayerStore((s) => s.crossfadeSeconds);
  const sleepTimerEndsAt = usePlayerStore((s) => s.sleepTimerEndsAt);

  const setProgress = usePlayerStore((s) => s.setProgress);
  const clearSeekRequest = usePlayerStore((s) => s.clearSeekRequest);
  const setAudioStatus = usePlayerStore((s) => s.setAudioStatus);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const requestSeek = usePlayerStore((s) => s.requestSeek);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const previousTrack = usePlayerStore((s) => s.previousTrack);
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

        const gainNode = ctx.createGain();
        gainNode.gain.value = 1;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.8;

        let node: AudioNode = source;
        for (const filter of filters) {
          node.connect(filter);
          node = filter;
        }
        node.connect(gainNode);
        gainNode.connect(analyser);
        analyser.connect(ctx.destination);

        filtersRef.current = filters;
        gainNodeRef.current = gainNode;
        analyserRef.current = analyser;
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
      const savedTime = usePlayerStore.getState().currentTime;
      if (savedTime > 0 && savedTime < (audio.duration || Infinity) && audio.currentTime < 0.5) {
        audio.currentTime = savedTime;
      }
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

      // Optional crossfade transition near track end
      const cf = usePlayerStore.getState().crossfadeSeconds;
      if (
        cf > 0 &&
        !audio.paused &&
        Number.isFinite(audio.duration) &&
        audio.duration > cf + 1
      ) {
        const remaining = audio.duration - audio.currentTime;
        if (remaining <= cf && remaining > 0.15) {
          const ratio = Math.max(0.05, remaining / cf);
          if (gainNodeRef.current) {
            gainNodeRef.current.gain.value = ratio;
          } else {
            audio.volume = usePlayerStore.getState().volume * ratio;
          }
          if (remaining <= 0.35 && !crossfadeTriggeredRef.current) {
            crossfadeTriggeredRef.current = true;
            nextTrack(true);
          }
        }
      }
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
      crossfadeTriggeredRef.current = false;
      audio.src = currentTrack.audioUrl;
      audio.load();
      setAudioStatus(true, null);

      // Smooth fade-in when crossfade is enabled
      if (crossfadeSeconds > 0 && gainNodeRef.current && ctxRef.current) {
        const now = ctxRef.current.currentTime;
        gainNodeRef.current.gain.cancelScheduledValues(now);
        gainNodeRef.current.gain.setValueAtTime(0.05, now);
        gainNodeRef.current.gain.linearRampToValueAtTime(1, now + Math.min(crossfadeSeconds, 1.5));
      } else if (gainNodeRef.current) {
        gainNodeRef.current.gain.value = 1;
      }
      audio.volume = volume;
    }

    if (isPlaying) {
      void ensureWebAudioChain(audio).then(() => {
        audio.play().catch((err: unknown) => {
          setIsPlaying(false);
          if (!(err instanceof DOMException && err.name === 'AbortError')) {
            setAudioStatus(false, 'Unable to load or play this track. Tap Retry to try again.');
          }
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

  // Preload the next track in queue for gapless transitions
  useEffect(() => {
    if (typeof Audio === 'undefined' || !currentTrack) return;
    const list = queue.length > 0 ? queue : tracks;
    if (list.length <= 1) return;
    const idx = list.findIndex((t) => t.id === currentTrack.id);
    const next = list[(idx + 1) % list.length];
    if (!next || next.audioUrl === currentTrack.audioUrl) return;
    if (!preloadAudioRef.current) {
      preloadAudioRef.current = new Audio();
      preloadAudioRef.current.preload = 'auto';
    }
    if (preloadAudioRef.current.src !== new URL(next.audioUrl, window.location.href).href) {
      preloadAudioRef.current.src = next.audioUrl;
      preloadAudioRef.current.load();
    }
  }, [currentTrack, queue, tracks]);

  // Media Session API integration for lock-screen and media keys
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !currentTrack) {
      return;
    }
    const ms = navigator.mediaSession;
    if (typeof MediaMetadata !== 'undefined') {
      ms.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album,
        artwork: [
          {
            src: './hugo-logo.jpg',
            sizes: '256x256',
            type: 'image/jpeg',
          },
        ],
      });
    }
    ms.playbackState = isPlaying ? 'playing' : 'paused';

    const setHandler = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // Unsupported action in this browser
      }
    };

    setHandler('play', () => setIsPlaying(true));
    setHandler('pause', () => setIsPlaying(false));
    setHandler('previoustrack', () => previousTrack());
    setHandler('nexttrack', () => nextTrack(false));
    setHandler('seekto', (details) => {
      if (typeof details.seekTime === 'number') {
        requestSeek(details.seekTime);
      }
    });
    setHandler('seekbackward', (details) => {
      const cur = audioRef.current?.currentTime ?? 0;
      requestSeek(Math.max(0, cur - (details.seekOffset ?? 10)));
    });
    setHandler('seekforward', (details) => {
      const cur = audioRef.current?.currentTime ?? 0;
      const dur = audioRef.current?.duration ?? currentTrack.duration;
      requestSeek(Math.min(dur, cur + (details.seekOffset ?? 10)));
    });

    return () => {
      setHandler('play', null);
      setHandler('pause', null);
      setHandler('previoustrack', null);
      setHandler('nexttrack', null);
      setHandler('seekto', null);
      setHandler('seekbackward', null);
      setHandler('seekforward', null);
    };
  }, [currentTrack, isPlaying, nextTrack, previousTrack, requestSeek, setIsPlaying]);

  return { currentTrack, analyserRef };
}
