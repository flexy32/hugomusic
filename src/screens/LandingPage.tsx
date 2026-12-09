import { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Pause, Play, X } from 'lucide-react';
import { EQ_LABELS, EQ_PRESETS, usePlayerStore } from '../store/usePlayerStore';
import { formatTime } from '../utils/format';
import { HugoLogo } from '../components/HugoLogo';

interface LandingPageProps {
  onLaunchPlayer: (autoPlayNeonTide?: boolean) => void;
}

type ActivePanel = 'features' | 'studio' | 'install' | 'contact' | null;

const HERO_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260328_083109_283f3553-e28f-428b-a723-d639c617eb2b.mp4';

const ANDROID_APK_URL =
  (import.meta as ImportMeta & { env?: { VITE_APK_URL?: string } }).env?.VITE_APK_URL?.trim() ??
  '';
const GITHUB_REPO_URL = 'https://github.com/flexy32/hugomusic';
const GITHUB_RELEASES_URL = 'https://github.com/flexy32/hugomusic/releases';

export function LandingPage({ onLaunchPlayer }: LandingPageProps) {
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const isRestartingRef = useRef(false);

  const tracks = usePlayerStore((s) => s.tracks);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const eqBands = usePlayerStore((s) => s.eqBands);
  const eqPreset = usePlayerStore((s) => s.eqPreset);

  const playTrack = usePlayerStore((s) => s.playTrack);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const setEqPreset = usePlayerStore((s) => s.setEqPreset);
  const setEqEnabled = usePlayerStore((s) => s.setEqEnabled);

  const activeTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) ?? tracks[0] ?? null,
    [tracks, currentTrackId]
  );

  // Custom video loop: 0.5s fade-in, 0.5s fade-out, 100ms pause on ended, and reduced-motion still frame
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      video.pause();
      video.style.opacity = '1';
      const setStillFrame = () => {
        if (video.duration && Number.isFinite(video.duration)) {
          video.currentTime = Math.min(1, video.duration / 2);
        }
      };
      if (video.readyState >= 1) {
        setStillFrame();
      } else {
        video.addEventListener('loadedmetadata', setStillFrame, { once: true });
      }
      return;
    }

    let rafId = 0;

    const tick = () => {
      if (!isRestartingRef.current) {
        const dur = video.duration;
        const cur = video.currentTime;
        if (Number.isFinite(dur) && dur > 0) {
          const fadeIn = Math.min(1, Math.max(0, cur / 0.5));
          const fadeOut = Math.min(1, Math.max(0, (dur - cur) / 0.5));
          video.style.opacity = String(Math.min(fadeIn, fadeOut));
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const handleEnded = () => {
      isRestartingRef.current = true;
      video.style.opacity = '0';
      restartTimerRef.current = window.setTimeout(() => {
        video.currentTime = 0;
        isRestartingRef.current = false;
        void video.play().catch(() => {});
      }, 100);
    };

    video.style.opacity = '0';
    video.addEventListener('ended', handleEnded);
    void video.play().catch(() => {});
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      video.removeEventListener('ended', handleEnded);
      if (restartTimerRef.current !== null) {
        window.clearTimeout(restartTimerRef.current);
      }
    };
  }, []);

  // Escape to dismiss open panels or mobile menu
  useEffect(() => {
    if (!activePanel && !mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActivePanel(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePanel, mobileMenuOpen]);

  const handleTogglePreview = () => {
    if (!activeTrack) {
      onLaunchPlayer(true);
      return;
    }
    if (currentTrackId === activeTrack.id) {
      togglePlay();
    } else {
      playTrack(activeTrack, tracks);
    }
  };

  const openPanel = (panel: ActivePanel) => {
    setMobileMenuOpen(false);
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  const navItems: { label: string; panel: ActivePanel }[] = [
    { label: 'Features', panel: 'features' },
    { label: 'Studio EQ', panel: 'studio' },
    { label: 'Install', panel: 'install' },
    { label: 'Contact', panel: 'contact' },
  ];

  const focusRingClass =
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black';

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-white text-black font-editorial-body flex flex-col justify-between">
      {/* Background Video Layer (z-0) */}
      <div className="pointer-events-none absolute top-[300px] inset-x-0 bottom-0 z-0 overflow-hidden">
        <video
          ref={videoRef}
          src={HERO_VIDEO_URL}
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Gradient Overlay Layer */}
      <div
        className="pointer-events-none absolute top-[300px] inset-x-0 bottom-0 z-[1] bg-gradient-to-b from-[var(--background)] via-transparent to-[var(--background)]"
        aria-hidden="true"
      />

      {/* Top Navigation (z-10) */}
      <header className="relative z-10 w-full">
        <div className="flex items-center justify-between px-6 sm:px-8 py-6 max-w-7xl mx-auto">
          <button
            type="button"
            onClick={() => {
              setActivePanel(null);
              setMobileMenuOpen(false);
            }}
            className={`flex items-baseline gap-1.5 text-left rounded-lg cursor-pointer ${focusRingClass}`}
          >
            <HugoLogo size={26} className="self-center mr-1 rounded-md" />
            <span className="font-display-serif text-3xl tracking-tight text-black leading-none">
              Hugo
            </span>
            <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#6F6F6F]">
              MUSIC
            </span>
          </button>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8">
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              className={`text-sm font-medium text-black transition-colors rounded cursor-pointer ${focusRingClass}`}
            >
              Home
            </button>
            {navItems.map((item) => {
              const isActive = activePanel === item.panel;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => openPanel(item.panel)}
                  aria-expanded={isActive}
                  className={`text-sm transition-colors rounded cursor-pointer ${
                    isActive ? 'text-black font-medium' : 'text-[#6F6F6F] hover:text-black'
                  } ${focusRingClass}`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className={`md:hidden inline-flex items-center justify-center w-11 h-11 rounded-full border border-black/15 bg-white/90 text-black cursor-pointer ${focusRingClass}`}
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Keyboard-Accessible Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden mx-6 mb-4 rounded-2xl bg-white/95 backdrop-blur-md border border-black/10 p-4 shadow-lg space-y-1">
            <button
              type="button"
              onClick={() => {
                setActivePanel(null);
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-black hover:bg-black/5 cursor-pointer ${focusRingClass}`}
            >
              Home
            </button>
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => openPanel(item.panel)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm text-[#6F6F6F] hover:text-black hover:bg-black/5 cursor-pointer ${focusRingClass}`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onLaunchPlayer(false)}
              className={`w-full mt-2 rounded-full px-5 py-3 bg-black text-white text-sm font-medium cursor-pointer ${focusRingClass}`}
            >
              Open Web Player
            </button>
          </div>
        )}
      </header>

      {/* Hero Section (z-10) */}
      <main
        className="relative z-10 flex-1 flex flex-col items-center text-center px-6 pb-40 max-w-4xl mx-auto w-full"
        style={{ paddingTop: 'calc(8rem - 75px)' }}
      >
        <h1 className="font-display-serif text-[clamp(3rem,9vw,4.5rem)] md:text-8xl leading-[0.95] tracking-[-2.46px] text-black font-normal animate-fade-rise">
          A little less noise.
          <br />
          A lot more <span className="italic text-[#6F6F6F]">music.</span>
        </h1>

        <p className="text-[15px] sm:text-lg text-[#6F6F6F] max-w-2xl mx-auto mt-8 leading-relaxed animate-fade-rise-delay">
          Synced lyrics, a live 5-band equalizer, and smooth transitions for Android and the web.
          Built on LastWave (GPL-3.0) so your listening stays calm, clear, and ad-free.
        </p>

        <div className="mt-10 flex flex-col items-center gap-5 animate-fade-rise-delay-2 w-full">
          <button
            type="button"
            onClick={() => onLaunchPlayer(!isPlaying)}
            className={`rounded-2xl px-14 py-4 bg-white/70 hover:bg-white/90 backdrop-blur-xl border border-black/15 shadow-[0_12px_36px_rgba(0,0,0,0.08)] text-black text-base font-semibold tracking-wide transition-all hover:scale-[1.03] active:scale-[0.99] cursor-pointer ${focusRingClass}`}
          >
            Enter
          </button>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#6F6F6F]">
            <button
              type="button"
              onClick={handleTogglePreview}
              className={`inline-flex items-center gap-1.5 hover:text-black transition-colors rounded cursor-pointer ${focusRingClass}`}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-black" aria-hidden="true" />
                  <span className="text-black font-medium">
                    Pause {activeTrack?.title ?? 'Neon Tide'} ({formatTime(currentTime)} /{' '}
                    {formatTime(duration > 0 ? duration : activeTrack?.duration ?? 28)})
                  </span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-black fill-current" aria-hidden="true" />
                  <span>Preview {activeTrack?.title ?? 'Neon Tide'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => openPanel('install')}
              className={`hover:text-black transition-colors rounded cursor-pointer ${focusRingClass}`}
            >
              Android APK (v4.2.2)
            </button>

            <button
              type="button"
              onClick={() => openPanel('studio')}
              className={`hover:text-black transition-colors rounded cursor-pointer ${focusRingClass}`}
            >
              Live Studio EQ
            </button>
          </div>

          {/* Hugo Music Brand & Specs Table */}
          <div className="w-full max-w-xl mt-4 rounded-3xl bg-white/80 backdrop-blur-xl border border-black/10 shadow-[0_16px_44px_rgba(0,0,0,0.06)] overflow-hidden text-left">
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-black/10 bg-white/60">
              <div className="flex items-center gap-3.5">
                <div className="p-1 rounded-2xl bg-white border border-black/10 shadow-xs">
                  <HugoLogo size={42} className="rounded-xl" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-black leading-tight">Hugo Music</div>
                  <div className="text-xs text-[#6F6F6F] mt-0.5">
                    v4.2.2 · Open-Source Audio Player
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-medium px-3 py-1 rounded-full bg-black/5 text-black">
                Web &amp; Android
              </span>
            </div>

            <table className="w-full text-xs sm:text-sm border-collapse">
              <tbody>
                {[
                  ['Audio Engine', 'HTML5 + 5-Band Web Audio Biquad EQ'],
                  ['Lyrics', 'Line-by-line synced with tap-to-seek'],
                  ['Themes', 'Light, Dark, AMOLED & Dynamic Accent'],
                  ['License', 'GPL-3.0 · Free & Ad-Free'],
                ].map(([label, value], i) => (
                  <tr
                    key={label}
                    className={i > 0 ? 'border-t border-black/8' : undefined}
                  >
                    <th
                      scope="row"
                      className="px-5 py-3 font-medium text-[#6F6F6F] w-[36%] align-top"
                    >
                      {label}
                    </th>
                    <td className="px-5 py-3 font-medium text-black">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Closable Editorial Panels */}
      {activePanel && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 bg-black/25 backdrop-blur-xs"
          onClick={() => setActivePanel(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Hugo Music details"
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white border border-black/10 p-6 sm:p-8 text-black shadow-2xl space-y-5 max-h-[85dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#6F6F6F]">
                  {activePanel === 'contact' ? 'concept · open source' : 'Hugo Music · v4.2.2'}
                </div>
                <h2 className="font-display-serif text-3xl sm:text-4xl tracking-tight mt-1">
                  {activePanel === 'features' && 'Designed for quiet focus'}
                  {activePanel === 'studio' && 'Live 5-Band Studio EQ'}
                  {activePanel === 'install' && 'Hugo Music for Android'}
                  {activePanel === 'contact' && 'Open source & contact'}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setActivePanel(null)}
                aria-label="Close panel"
                className={`w-10 h-10 rounded-full border border-black/10 flex items-center justify-center text-[#6F6F6F] hover:text-black hover:bg-black/5 shrink-0 cursor-pointer ${focusRingClass}`}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {activePanel === 'features' && (
              <div className="space-y-4 text-sm text-[#6F6F6F]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      title: 'Synced Lyrics',
                      desc: 'Line-by-line timed lyrics with tap-to-seek and Android translation support.',
                    },
                    {
                      title: 'Parametric EQ',
                      desc: '5-band Web Audio biquad chain in browser; 15-band EQ on Android.',
                    },
                    {
                      title: 'Smooth Automix',
                      desc: 'Gapless crossfade transitions between queued tracks.',
                    },
                    {
                      title: 'Offline & Android Auto',
                      desc: 'Download tracks on Android 7.0+ with lock-screen and car controls.',
                    },
                  ].map((f) => (
                    <div
                      key={f.title}
                      className="rounded-2xl border border-black/10 p-4 space-y-1 bg-[#FAFAFA]"
                    >
                      <div className="font-medium text-black">{f.title}</div>
                      <p className="text-xs leading-relaxed">{f.desc}</p>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchPlayer(false)}
                  className={`w-full rounded-full py-3 bg-black text-white font-medium cursor-pointer ${focusRingClass}`}
                >
                  Open Web Player
                </button>
              </div>
            )}

            {activePanel === 'studio' && (
              <div className="space-y-5">
                <p className="text-sm text-[#6F6F6F]">
                  Preview tracks or switch the live Web Audio equalizer preset—changes carry straight
                  into the full Web Player.
                </p>

                <div className="grid grid-cols-5 gap-2 items-end h-28 p-3 rounded-2xl bg-[#FAFAFA] border border-black/10">
                  {EQ_LABELS.map((label, idx) => {
                    const gain = eqBands[idx] ?? 0;
                    const pct = Math.round(((gain + 12) / 24) * 100);
                    return (
                      <div key={label} className="flex flex-col items-center gap-1.5 h-full">
                        <span className="text-[11px] font-medium tabular-nums text-black">
                          {gain > 0 ? `+${gain}` : gain}dB
                        </span>
                        <div className="flex-1 w-3 rounded-full bg-black/10 flex items-end overflow-hidden">
                          <div
                            className="w-full rounded-full bg-black transition-all duration-300"
                            style={{ height: `${Math.max(12, pct)}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-[#6F6F6F]">{label}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-2">
                  {Object.keys(EQ_PRESETS).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setEqEnabled(true);
                        setEqPreset(preset);
                      }}
                      className={`px-3.5 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                        eqPreset === preset
                          ? 'bg-black text-white'
                          : 'bg-black/5 text-[#6F6F6F] hover:text-black'
                      } ${focusRingClass}`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/10">
                  <button
                    type="button"
                    onClick={handleTogglePreview}
                    className={`rounded-full px-5 py-2.5 bg-black text-white text-xs font-medium inline-flex items-center gap-2 cursor-pointer ${focusRingClass}`}
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pause {activeTrack?.title ?? 'Neon Tide'}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        <span>Play {activeTrack?.title ?? 'Neon Tide'}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onLaunchPlayer(false)}
                    className={`text-xs font-medium underline underline-offset-4 hover:text-[#6F6F6F] cursor-pointer ${focusRingClass}`}
                  >
                    Open Full Player
                  </button>
                </div>
              </div>
            )}

            {activePanel === 'install' && (
              <div className="space-y-4 text-sm text-[#6F6F6F]">
                <p>
                  Standalone Android APK (version 4.2.2, Android 7.0+) inspired by the open-source
                  LastWave player under GPL-3.0.
                </p>
                <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm">
                  <li>Download the APK from GitHub Releases to your Android phone.</li>
                  <li>Open the file and allow installs from your browser or file manager.</li>
                  <li>
                    Remove any official LastWave build first if prompted (Hugo Music uses an
                    independent signing key).
                  </li>
                  <li>Launch Hugo Music and enjoy.</li>
                </ol>
                <div className="flex flex-wrap gap-3 pt-2">
                  <a
                    href={ANDROID_APK_URL || GITHUB_RELEASES_URL}
                    target={ANDROID_APK_URL ? undefined : '_blank'}
                    rel={ANDROID_APK_URL ? undefined : 'noopener noreferrer'}
                    download={ANDROID_APK_URL ? 'hugo-music-4.2.2.apk' : undefined}
                    className={`rounded-full px-6 py-3 bg-black text-white text-xs font-medium inline-flex items-center justify-center ${focusRingClass}`}
                  >
                    {ANDROID_APK_URL ? 'Download hugo-music.apk' : 'View GitHub Releases'}
                  </a>
                  <button
                    type="button"
                    onClick={() => onLaunchPlayer(false)}
                    className={`rounded-full px-5 py-3 border border-black/15 text-black text-xs font-medium cursor-pointer ${focusRingClass}`}
                  >
                    Use Web Player Instead
                  </button>
                </div>
              </div>
            )}

            {activePanel === 'contact' && (
              <div className="space-y-4 text-sm text-[#6F6F6F]">
                <p>
                  This intro panel is a static concept view (nothing is sent). Hugo Music is
                  maintained as an open-source web and Android project.
                </p>
                <div className="rounded-2xl bg-[#FAFAFA] border border-black/10 p-4 space-y-2 text-xs">
                  <div>
                    <span className="font-medium text-black">Domain:</span>{' '}
                    <a
                      href="https://gauravb.com.np"
                      className="underline underline-offset-2 hover:text-black"
                    >
                      gauravb.com.np
                    </a>
                  </div>
                  <div>
                    <span className="font-medium text-black">GitHub:</span>{' '}
                    <a
                      href={GITHUB_REPO_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2 hover:text-black"
                    >
                      github.com/flexy32/hugomusic
                    </a>
                  </div>
                  <div>
                    <span className="font-medium text-black">License:</span> Based on LastWave
                    (GPL-3.0). Not affiliated with LastWave authors, YouTube, or Spotify.
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer (z-20, always visible above background layers) */}
      <footer className="relative z-20 w-full text-center px-4 py-5 bg-white/85 backdrop-blur-xs">
        <p className="text-[12px] font-normal font-editorial-body text-black/60 leading-relaxed">
          Hugo Music ·{' '}
          <a
            href="https://gauravb.com.np"
            className="underline decoration-1 underline-offset-2 hover:decoration-2 focus-visible:decoration-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-black rounded-xs"
          >
            gauravb.com.np
          </a>{' '}
          ·{' '}
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-1 underline-offset-2 hover:decoration-2 focus-visible:decoration-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-black rounded-xs"
          >
            GitHub
          </a>
        </p>
      </footer>
    </div>
  );
}
