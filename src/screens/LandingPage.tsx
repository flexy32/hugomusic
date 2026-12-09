import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Car,
  Check,
  ChevronDown,
  Disc3,
  Download,
  Globe,
  Headphones,
  Heart,
  Mic2,
  Moon,
  Palette,
  Pause,
  Play,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Waves,
  WifiOff,
} from 'lucide-react';
import { EQ_LABELS, EQ_PRESETS, usePlayerStore } from '../store/usePlayerStore';
import type { ThemeMode } from '../types/music';
import { formatTime } from '../utils/format';
import { HugoLogo } from '../components/HugoLogo';
import { TrackArtworkCard } from '../components/TrackArtworkCard';

interface LandingPageProps {
  onLaunchPlayer: (autoPlayNeonTide?: boolean) => void;
}

// Configure with a hosted GitHub Releases APK URL when publishing Android binaries.
const ANDROID_APK_URL =
  (import.meta as ImportMeta & { env?: { VITE_APK_URL?: string } }).env?.VITE_APK_URL?.trim() ??
  '';
const GITHUB_REPO_URL = 'https://github.com/flexy32/hugomusic';
const GITHUB_RELEASES_URL = 'https://github.com/flexy32/hugomusic/releases';

const FLAGSHIP_FEATURES = [
  {
    icon: Mic2,
    title: 'Line-by-Line Synced Lyrics',
    description:
      'Time-aligned lyrics stay centered with every bar. Tap any verse to jump straight to that moment in the browser, with full translation and romanization support on Android.',
    badge: 'Real-Time Sync',
    highlights: ['Tap-to-seek verses', 'Centered auto-scroll', 'Translation & romanization'],
  },
  {
    icon: Sliders,
    title: 'Studio-Grade Parametric EQ',
    description:
      'Sculpt lows, warm mids, and crisp highs through a live 5-band Web Audio biquad chain in the Web Player, or unlock a 15-band parametric EQ with headphone profiles on Android.',
    badge: 'Web Audio API',
    highlights: ['5-band live biquad chain', 'Instant acoustic presets', '15-band EQ on Android'],
  },
] as const;

const COMPACT_FEATURES = [
  {
    icon: Waves,
    title: 'Smooth Automix',
    description: 'Intelligent crossfades blend consecutive tracks with zero awkward silence.',
    badge: 'Transitions',
  },
  {
    icon: Palette,
    title: 'Material You & AMOLED',
    description: 'Adaptive accent palettes paired with Light, Dark, and pure-black surfaces.',
    badge: 'Design System',
  },
  {
    icon: WifiOff,
    title: 'Offline Cache',
    description: 'Store tracks and playlists on Android for uninterrupted playback anywhere.',
    badge: 'Android',
  },
  {
    icon: Car,
    title: 'System & Android Auto',
    description: 'Lock-screen controls, home-screen widget, sleep timer, and dashboard mode.',
    badge: 'Everywhere',
  },
] as const;

const INSTALL_STEPS = [
  {
    step: '01',
    title: 'Download the APK',
    description: 'Save the signed Hugo Music 4.2.2 Android package directly to your device.',
  },
  {
    step: '02',
    title: 'Allow Installation',
    description: 'Open the APK and allow installs from your browser or file manager when asked.',
  },
  {
    step: '03',
    title: 'Check Existing Builds',
    description:
      'Because Hugo Music uses an independent signing key, remove any conflicting LastWave build first if prompted.',
  },
  {
    step: '04',
    title: 'Tune & Listen',
    description: 'Open Hugo Music, dial in your EQ and theme, and start listening.',
  },
] as const;

const FAQS = [
  {
    q: 'What is Hugo Music based on?',
    a: 'Hugo Music is an independent build and web player inspired by the open-source LastWave Android app, distributed under the GPL-3.0 license with zero ads or tracking.',
  },
  {
    q: 'How does the Web Player run without installing anything?',
    a: 'The Web Player runs natively in your browser using HTML5 Audio routed through a live Web Audio API 5-band biquad equalizer, complete with synced lyrics, queue management, search, and listening stats.',
  },
  {
    q: 'Which Android versions are supported?',
    a: 'The Android package targets Android 7.0 (Nougat) and newer, including lock-screen controls, home-screen widgets, offline caching, and Android Auto.',
  },
  {
    q: 'Why can’t the APK install directly over an official LastWave app?',
    a: 'Hugo Music is signed with its own independent certificate, so Android treats it as a separate package rather than an in-place update.',
  },
] as const;

const ACCENT_SWATCHES = [
  { label: 'Roasted Crema', hue: 28, color: '#C89B6E' },
  { label: 'Acid Lime', hue: 72, color: '#C9FB00' },
  { label: 'Electric Cyan', hue: 192, color: '#0CD4F2' },
  { label: 'Studio Violet', hue: 262, color: '#8F6BFF' },
  { label: 'Solar Amber', hue: 42, color: '#F7B731' },
] as const;

const THEME_MODES: { id: ThemeMode; label: string }[] = [
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
  { id: 'amoled', label: 'AMOLED' },
  { id: 'system', label: 'System' },
];

export function LandingPage({ onLaunchPlayer }: LandingPageProps) {
  const [roastTheme, setRoastTheme] = useState<'dark' | 'light'>('dark');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const tracks = usePlayerStore((s) => s.tracks);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const playerTheme = usePlayerStore((s) => s.theme);
  const accentHue = usePlayerStore((s) => s.accentHue);
  const eqBands = usePlayerStore((s) => s.eqBands);
  const eqPreset = usePlayerStore((s) => s.eqPreset);

  const playTrack = usePlayerStore((s) => s.playTrack);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const previousTrack = usePlayerStore((s) => s.previousTrack);
  const requestSeek = usePlayerStore((s) => s.requestSeek);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const setPlayerTheme = usePlayerStore((s) => s.setTheme);
  const setAccentHue = usePlayerStore((s) => s.setAccentHue);
  const setEqPreset = usePlayerStore((s) => s.setEqPreset);
  const setEqEnabled = usePlayerStore((s) => s.setEqEnabled);

  const isDarkRoast = roastTheme === 'dark';

  const activeTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) ?? tracks[0] ?? null,
    [tracks, currentTrackId]
  );

  const featuredAuditions = useMemo(() => tracks.slice(0, 4), [tracks]);

  const activeLyricIndex = useMemo(() => {
    if (!activeTrack || activeTrack.lyrics.length === 0) return 0;
    let idx = 0;
    for (let i = 0; i < activeTrack.lyrics.length; i++) {
      if (currentTime >= activeTrack.lyrics[i].time) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [activeTrack, currentTime]);

  const totalDuration = duration > 0 ? duration : activeTrack?.duration ?? 28;
  const isLiked = activeTrack ? likedIds.includes(activeTrack.id) : false;

  const handleHeroPlayToggle = () => {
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

  return (
    <div
      className={`${
        isDarkRoast ? 'coffee-theme-dark' : 'coffee-theme-light'
      } min-h-dvh bg-[var(--bg)] text-[var(--text)] relative overflow-x-clip transition-colors duration-300`}
    >
      {/* Subtle Espresso & Crema Studio Lighting */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[760px]"
        style={{
          background: isDarkRoast
            ? 'radial-gradient(ellipse 58% 46% at 74% 20%, rgba(200, 155, 110, 0.16), transparent 72%), radial-gradient(ellipse 48% 42% at 16% 10%, rgba(92, 58, 36, 0.28), transparent 70%)'
            : 'radial-gradient(ellipse 58% 46% at 74% 20%, rgba(200, 155, 110, 0.22), transparent 72%), radial-gradient(ellipse 48% 42% at 16% 10%, rgba(111, 69, 43, 0.08), transparent 70%)',
        }}
        aria-hidden="true"
      />

      {/* Sticky Editorial Glass Header */}
      <header className="sticky top-0 z-40 glass-bar border-b border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-[76px] flex items-center justify-between gap-4">
          <a
            href="#top"
            className="flex items-center gap-3 min-h-[44px] focus-visible:rounded-xl"
          >
            <div className="p-0.5 rounded-[12px] border border-[var(--accent)]/40 bg-[var(--surface)]">
              <HugoLogo size={34} />
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-base sm:text-lg font-extrabold tracking-tight">
                Hugo Music
              </span>
              <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)]">
                v4.2.2
              </span>
            </div>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 rounded-full px-1.5 py-1 bg-[var(--surface)]/75 border border-[var(--border)]"
          >
            {[
              { href: '#features', label: 'Features' },
              { href: '#sound', label: 'Studio EQ' },
              { href: '#download', label: 'Platforms' },
              { href: '#install', label: 'Install' },
              { href: '#faq', label: 'FAQ' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-raised)] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setRoastTheme(isDarkRoast ? 'light' : 'dark')}
              aria-label={isDarkRoast ? 'Switch to Warm Cream theme' : 'Switch to Dark Espresso theme'}
              title={isDarkRoast ? 'Warm Cream mode' : 'Dark Espresso mode'}
              className="min-w-[44px] min-h-[44px] rounded-full bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-[var(--accent)] hover:bg-[var(--surface-raised)] transition-colors cursor-pointer"
            >
              {isDarkRoast ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onLaunchPlayer(false)}
              className="min-h-[44px] px-5 rounded-full bg-[var(--text)] text-[var(--bg)] text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-sm hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>Web Player</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-16 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-7 space-y-7 text-center lg:text-left">
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
                <span className="w-2 h-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                <span>Edition 4.2.2 · Open-Source Audio · Web &amp; Android</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[4rem] font-extrabold tracking-[-0.03em] leading-[1.03]">
                Pure sound,{' '}
                <span className="text-[var(--accent)]">crafted</span> for quiet focus.
              </h1>

              <p className="text-base sm:text-lg text-[var(--muted)] max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Hugo Music brings warm editorial clarity to your listening—pairing time-synced
                lyrics, a real-time multi-band equalizer, and seamless crossfades across Android
                and the web.
              </p>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onLaunchPlayer(!isPlaying)}
                  className="min-h-[54px] px-7 rounded-full bg-[var(--text)] text-[var(--bg)] text-sm sm:text-base font-extrabold inline-flex items-center gap-2.5 shadow-lg hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>Launch Web Player</span>
                </button>

                <button
                  type="button"
                  onClick={handleHeroPlayToggle}
                  className="min-h-[54px] px-6 rounded-full bg-[var(--surface)] border border-[var(--accent)]/35 hover:border-[var(--accent)] hover:bg-[var(--surface-raised)] text-sm sm:text-base font-bold inline-flex items-center gap-2.5 transition-all cursor-pointer"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                      <span>Pause Preview</span>
                    </>
                  ) : (
                    <>
                      <Headphones className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                      <span>Audition {activeTrack?.title ?? 'Neon Tide'}</span>
                    </>
                  )}
                </button>

                <a
                  href="#download"
                  className="min-h-[54px] px-5 rounded-full text-sm font-bold text-[var(--muted)] hover:text-[var(--text)] inline-flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                  <span>Android APK</span>
                </a>
              </div>

              {/* Architectural Spec Strip */}
              <div className="pt-6 border-t border-[var(--border)] grid grid-cols-2 sm:grid-cols-4 gap-5 max-w-2xl mx-auto lg:mx-0 text-left">
                {[
                  { label: 'Audio Engine', value: '5-Band Biquad' },
                  { label: 'Lyrics', value: 'Time-Synced' },
                  { label: 'Android', value: '7.0+ (SDK 24)' },
                  { label: 'License', value: 'GPL-3.0 Free' },
                ].map((spec) => (
                  <div key={spec.label} className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                      {spec.label}
                    </div>
                    <div className="text-sm font-extrabold tracking-tight">{spec.value}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Luxury Audiophile Player Showcase */}
            <div className="lg:col-span-5">
              <div className="relative max-w-[388px] mx-auto">
                {/* Warm Coffee Halo */}
                <div
                  className="pointer-events-none absolute -inset-8 rounded-[52px] blur-3xl opacity-55 transition-all duration-700"
                  style={{
                    background: isDarkRoast
                      ? 'radial-gradient(circle, rgba(200, 155, 110, 0.35), rgba(92, 58, 36, 0.2) 60%, transparent 80%)'
                      : 'radial-gradient(circle, rgba(200, 155, 110, 0.45), rgba(111, 69, 43, 0.14) 60%, transparent 80%)',
                  }}
                  aria-hidden="true"
                />

                {/* Precision Bevel Chassis */}
                <div
                  className="relative rounded-[38px] p-2.5 bg-gradient-to-b from-[var(--surface-raised)] to-[var(--surface)] border border-[var(--accent)]/25 shadow-[var(--shadow-lg)]"
                  aria-label="Interactive Hugo Music player preview"
                >
                  <div className="rounded-[30px] bg-[var(--bg)] border border-[var(--border)] p-5 space-y-4">
                    {/* Top Hardware Bar */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {isPlaying ? (
                          <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                            <span className="w-0.5 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
                            <span className="w-0.5 h-3 rounded-full bg-[var(--accent)] animate-pulse [animation-delay:120ms]" />
                            <span className="w-0.5 h-1.5 rounded-full bg-[var(--accent)] animate-pulse [animation-delay:240ms]" />
                          </span>
                        ) : (
                          <Disc3 className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                        )}
                        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
                          {isPlaying ? 'Now Playing' : 'Studio Preview'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onLaunchPlayer(false)}
                        className="text-[11px] font-bold px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                      >
                        Full App
                      </button>
                    </div>

                    {/* Quick Track Audition Strip */}
                    {featuredAuditions.length > 0 && (
                      <div
                        className="shelf-scroll flex items-center gap-1.5 overflow-x-auto pb-0.5"
                        aria-label="Quick preview tracks"
                      >
                        {featuredAuditions.map((item) => {
                          const selected = activeTrack?.id === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => playTrack(item, tracks)}
                              className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                                selected
                                  ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                                  : 'bg-[var(--surface)] text-[var(--muted)] border border-[var(--border)] hover:text-[var(--text)]'
                              }`}
                            >
                              {item.title}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Artwork Frame */}
                    {activeTrack && (
                      <div className="relative rounded-[22px] p-1 bg-[var(--surface)] border border-[var(--border)]">
                        <TrackArtworkCard
                          artwork={activeTrack.artwork}
                          title={activeTrack.title}
                          size="md"
                          isActive={isPlaying}
                          isPlaying={isPlaying}
                          className="rounded-[18px]"
                        />
                        <div className="absolute top-3 left-3 flex items-center gap-1.5">
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#120D0A]/75 text-white border border-white/15 backdrop-blur-md">
                            {activeTrack.moods[0]}
                          </span>
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#120D0A]/75 text-[#E5CBB0] border border-white/15 backdrop-blur-md">
                            {activeTrack.bpm} BPM
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Track Meta & Like */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-lg font-extrabold tracking-tight truncate">
                          {activeTrack?.title ?? 'Neon Tide'}
                        </div>
                        <div className="text-xs text-[var(--muted)] truncate mt-0.5">
                          {activeTrack
                            ? `${activeTrack.artist} · ${activeTrack.album}`
                            : 'Aira Vale · Afterglow Signals'}
                        </div>
                      </div>
                      {activeTrack && (
                        <button
                          type="button"
                          onClick={() => toggleLike(activeTrack.id)}
                          aria-label={
                            isLiked
                              ? `Unlike ${activeTrack.title}`
                              : `Like ${activeTrack.title}`
                          }
                          className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                            isLiked
                              ? 'text-[var(--accent)] bg-[var(--accent-soft)] border-[var(--accent)]/40'
                              : 'text-[var(--muted)] hover:text-[var(--text)] bg-[var(--surface)] border-[var(--border)]'
                          }`}
                        >
                          <Heart
                            className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </div>

                    {/* Synced Lyrics Glass Card */}
                    {activeTrack && activeTrack.lyrics.length > 0 && (
                      <div className="rounded-[18px] bg-[var(--surface)] border border-[var(--border)] px-3.5 py-3 space-y-1">
                        <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                          Synced Lyrics
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const line = activeTrack.lyrics[activeLyricIndex];
                            if (line) {
                              if (!isPlaying) playTrack(activeTrack, tracks);
                              requestSeek(line.time);
                            }
                          }}
                          className="w-full text-left cursor-pointer"
                        >
                          <p className="text-sm font-extrabold leading-snug line-clamp-1">
                            {activeTrack.lyrics[activeLyricIndex]?.text}
                          </p>
                          <p className="text-xs text-[var(--muted)] mt-0.5 line-clamp-1">
                            {activeTrack.lyrics[activeLyricIndex + 1]?.text ??
                              activeTrack.lyrics[0]?.text}
                          </p>
                        </button>
                      </div>
                    )}

                    {/* Seek Slider */}
                    <div className="space-y-1">
                      <input
                        type="range"
                        min={0}
                        max={totalDuration}
                        step={0.1}
                        value={Math.min(currentTime, totalDuration)}
                        onChange={(e) => requestSeek(Number(e.target.value))}
                        aria-label="Preview track progress"
                        className="hugo-slider w-full"
                      />
                      <div className="flex justify-between text-[11px] font-semibold text-[var(--muted)] tabular-nums">
                        <span>{formatTime(currentTime)}</span>
                        <span>{formatTime(totalDuration)}</span>
                      </div>
                    </div>

                    {/* Transport Controls */}
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={previousTrack}
                        aria-label="Previous preview track"
                        className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
                      >
                        <SkipBack className="w-5 h-5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={handleHeroPlayToggle}
                        aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
                        className="w-14 h-14 rounded-full bg-[var(--text)] text-[var(--bg)] flex items-center justify-center shadow-md hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                      >
                        {isPlaying ? (
                          <Pause className="w-6 h-6 fill-current" aria-hidden="true" />
                        ) : (
                          <Play className="w-6 h-6 fill-current ml-0.5" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => nextTrack(false)}
                        aria-label="Next preview track"
                        className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
                      >
                        <SkipForward className="w-5 h-5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Studio Sound & Player Personalization Section */}
        <section id="sound" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <div className="max-w-2xl space-y-2 mb-9">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
              Acoustic &amp; Visual Studio
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Dial in your sound &amp; player palette
            </h2>
            <p className="text-sm sm:text-base text-[var(--muted)]">
              Adjust the live 5-band Web Audio equalizer right here, or pre-configure the Web
              Player’s surface and Material accent hue before launching.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Live 5-Band EQ Console */}
            <div className="rounded-[28px] bg-[var(--surface)] border border-[var(--border)] p-6 sm:p-7 flex flex-col justify-between space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
                    <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Web Audio Biquad Chain</span>
                  </div>
                  <h3 className="text-xl font-extrabold tracking-tight">
                    5-Band Equalizer · {eqPreset}
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/25">
                  Live DSP
                </span>
              </div>

              {/* Vertical Frequency Meters */}
              <div className="grid grid-cols-5 gap-3 items-end h-40 px-4 py-4 rounded-[22px] bg-[var(--bg)] border border-[var(--border)]">
                {EQ_LABELS.map((label, idx) => {
                  const gain = eqBands[idx] ?? 0;
                  const heightPct = Math.round(((gain + 12) / 24) * 100);
                  return (
                    <div key={label} className="flex flex-col items-center gap-2 h-full">
                      <span className="text-[11px] font-bold tabular-nums text-[var(--text)]">
                        {gain > 0 ? `+${gain}` : gain} dB
                      </span>
                      <div className="flex-1 w-full max-w-[26px] rounded-full bg-[var(--surface-raised)] relative overflow-hidden flex items-end p-0.5">
                        <div
                          className="w-full rounded-full transition-all duration-300"
                          style={{
                            height: `${Math.max(14, heightPct)}%`,
                            background: isDarkRoast
                              ? 'linear-gradient(to top, #6F452B, #C89B6E 70%, #FFFFFF)'
                              : 'linear-gradient(to top, #3B2314, #6F452B 70%, #C89B6E)',
                          }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-[var(--muted)]">
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* EQ Presets */}
              <div className="flex flex-wrap gap-2">
                {Object.keys(EQ_PRESETS).map((presetName) => {
                  const active = eqPreset === presetName;
                  return (
                    <button
                      key={presetName}
                      type="button"
                      onClick={() => {
                        setEqEnabled(true);
                        setEqPreset(presetName);
                      }}
                      className={`min-h-[40px] px-4 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-[var(--text)] text-[var(--bg)]'
                          : 'bg-[var(--surface-raised)] text-[var(--muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {presetName}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Web Player Theme & Accent Configurator */}
            <div className="rounded-[28px] bg-[var(--surface)] border border-[var(--border)] p-6 sm:p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
                  <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Web Player Personalization</span>
                </div>
                <h3 className="text-xl font-extrabold tracking-tight">
                  Surface Modes &amp; Material Accent
                </h3>
                <p className="text-sm text-[var(--muted)]">
                  Choose the Web Player’s surface and accent color below—your selection saves
                  automatically when you open the full app.
                </p>
              </div>

              <div className="space-y-5">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted)] mb-2.5">
                    Player Surface Mode
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {THEME_MODES.map((mode) => {
                      const active = playerTheme === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setPlayerTheme(mode.id)}
                          aria-pressed={active}
                          className={`min-h-[44px] px-3 rounded-[14px] text-xs font-bold border transition-all cursor-pointer ${
                            active
                              ? 'bg-[var(--text)] text-[var(--bg)] border-transparent'
                              : 'bg-[var(--bg)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]'
                          }`}
                        >
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted)] mb-2.5">
                    Player Accent Hue
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {ACCENT_SWATCHES.map((swatch) => {
                      const active = Math.abs(accentHue - swatch.hue) <= 4;
                      return (
                        <button
                          key={swatch.label}
                          type="button"
                          onClick={() => setAccentHue(swatch.hue)}
                          aria-label={`Set Web Player accent to ${swatch.label}`}
                          aria-pressed={active}
                          className={`min-h-[42px] px-3.5 rounded-full border text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]'
                              : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/25"
                            style={{ backgroundColor: swatch.color }}
                            aria-hidden="true"
                          />
                          <span>{swatch.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Architectural Bento Grid */}
        <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
                Crafted Details
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                Everything engineered for unhurried listening
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onLaunchPlayer(false)}
              className="self-start sm:self-auto min-h-[44px] px-5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs sm:text-sm font-bold inline-flex items-center gap-2 hover:border-[var(--accent)] transition-colors cursor-pointer"
            >
              <span>Explore in Web Player</span>
              <ArrowRight className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4">
            {/* Two Flagship Wide Cards */}
            {FLAGSHIP_FEATURES.map(({ icon: Icon, title, description, badge, highlights }) => (
              <article
                key={title}
                className="lg:col-span-6 rounded-[28px] bg-[var(--surface)] border border-[var(--border)] p-7 flex flex-col justify-between space-y-6 hover:border-[var(--accent)]/40 transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-12 h-12 rounded-[16px] bg-[var(--accent)] text-[var(--on-accent)] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] px-3 py-1 rounded-full bg-[var(--bg)] text-[var(--accent)] border border-[var(--border)]">
                      {badge}
                    </span>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-extrabold tracking-tight">{title}</h3>
                    <p className="text-sm text-[var(--muted)] leading-relaxed">{description}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border)]">
                  {highlights.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs font-semibold px-3 py-1 rounded-full bg-[var(--bg)] text-[var(--muted)] border border-[var(--border)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            ))}

            {/* Four Compact Bento Cards */}
            {COMPACT_FEATURES.map(({ icon: Icon, title, description, badge }) => (
              <article
                key={title}
                className="lg:col-span-3 rounded-[26px] bg-[var(--surface)] border border-[var(--border)] p-6 flex flex-col justify-between space-y-5 hover:border-[var(--accent)]/40 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-[14px] bg-[var(--surface-raised)] text-[var(--accent)] border border-[var(--border)] flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
                    {badge}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-extrabold tracking-tight">{title}</h3>
                  <p className="text-sm text-[var(--muted)] leading-relaxed">{description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Platforms & Download Section */}
        <section id="download" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <div className="max-w-2xl space-y-2 mb-10">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
              Platforms
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Instant on the web, native on Android
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Web Player Card */}
            <div className="rounded-[28px] bg-[var(--surface)] border border-[var(--border)] p-7 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-12 h-12 rounded-[16px] bg-[var(--text)] text-[var(--bg)] flex items-center justify-center">
                    <Globe className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/25">
                    Ready in Browser
                  </span>
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold tracking-tight">
                    Hugo Music Web Player
                  </h3>
                  <p className="text-sm text-[var(--muted)] mt-1.5 leading-relaxed">
                    Launch directly in any modern browser—stream the demo catalog with live synced
                    lyrics, mood discovery, queue management, listening stats, and Web Audio EQ.
                  </p>
                </div>
                <ul className="space-y-2.5 pt-1 text-sm">
                  {[
                    'Zero installation on desktop and mobile',
                    'Live 5-band biquad equalizer & sleep timer',
                    'Glass mini-player and full-screen Now Playing view',
                  ].map((point) => (
                    <li key={point} className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onLaunchPlayer(false)}
                className="min-h-[52px] w-full sm:w-auto px-7 rounded-full bg-[var(--text)] text-[var(--bg)] font-extrabold inline-flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Open Web Player</span>
              </button>
            </div>

            {/* Android APK Card */}
            <div className="rounded-[28px] bg-[var(--surface)] border border-[var(--accent)]/30 p-7 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-12 h-12 rounded-[16px] bg-[var(--accent)] text-[var(--on-accent)] flex items-center justify-center">
                    <Smartphone className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-[var(--bg)] text-[var(--muted)] border border-[var(--border)]">
                    v4.2.2 · Android 7.0+
                  </span>
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold tracking-tight">
                    Hugo Music for Android
                  </h3>
                  <p className="text-sm text-[var(--muted)] mt-1.5 leading-relaxed">
                    Standalone Android APK inspired by LastWave (GPL-3.0) with offline track
                    caching, 15-band parametric EQ, home-screen widgets, and Android Auto.
                  </p>
                </div>
                <ul className="space-y-2.5 pt-1 text-sm">
                  {[
                    'Offline song & playlist caching for travel',
                    '15-band parametric EQ, tempo & pitch controls',
                    'Signed independently · Zero ads or telemetry',
                  ].map((point) => (
                    <li key={point} className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {ANDROID_APK_URL ? (
                  <a
                    href={ANDROID_APK_URL}
                    download="hugo-music-4.2.2.apk"
                    className="min-h-[52px] px-7 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-extrabold inline-flex items-center justify-center gap-2 hover:brightness-105 transition-all"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Download hugo-music.apk</span>
                  </a>
                ) : (
                  <a
                    href={GITHUB_RELEASES_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[52px] px-7 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-extrabold inline-flex items-center justify-center gap-2 hover:brightness-105 transition-all"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>View GitHub Releases</span>
                  </a>
                )}

                <a
                  href="#install"
                  className="min-h-[48px] px-4 rounded-full text-sm font-bold text-[var(--muted)] hover:text-[var(--text)] inline-flex items-center gap-1 transition-colors"
                >
                  <span>Install Guide</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* How to Install Section */}
        <section id="install" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <div className="max-w-2xl space-y-2 mb-10">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
              Android Setup
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Four steps to install on Android
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {INSTALL_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-6 space-y-3.5"
              >
                <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-extrabold bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/25">
                  Step {item.step}
                </span>
                <h3 className="text-base font-extrabold tracking-tight">{item.title}</h3>
                <p className="text-sm text-[var(--muted)] leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-[22px] bg-[var(--surface)] border border-[var(--border)] p-5 flex items-start gap-3.5">
            <ShieldCheck className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              <strong className="text-[var(--text)]">Independent Signing Notice:</strong> If you
              already have an upstream LastWave build installed, Android will not allow an in-place
              overwrite because Hugo Music uses a separate signing certificate. Back up any local
              data before switching builds.
            </p>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <div className="text-center max-w-xl mx-auto space-y-2 mb-10">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
              FAQ
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Frequently asked questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-[22px] bg-[var(--surface)] border border-[var(--border)] overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full min-h-[60px] px-6 py-4 flex items-center justify-between gap-4 text-left font-bold text-base hover:bg-[var(--surface-raised)]/45 transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-[var(--accent)] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-[var(--muted)] leading-relaxed border-t border-[var(--border)] pt-4">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--surface)]/55">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="p-0.5 rounded-[12px] border border-[var(--accent)]/35 bg-[var(--bg)]">
              <HugoLogo size={32} />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight">
                Hugo Music · v4.2.2 ·{' '}
                <a
                  href="https://gauravb.com.np"
                  className="text-[var(--accent)] hover:underline transition-colors"
                >
                  gauravb.com.np
                </a>
              </div>
              <div className="text-xs text-[var(--muted)] mt-0.5">
                Inspired by LastWave (GPL-3.0). Not affiliated with LastWave authors, YouTube, or
                Spotify.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[var(--muted)]">
            <a href="#features" className="hover:text-[var(--text)] transition-colors">
              Features
            </a>
            <a href="#sound" className="hover:text-[var(--text)] transition-colors">
              Studio EQ
            </a>
            <a href="#download" className="hover:text-[var(--text)] transition-colors">
              Download
            </a>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--text)] transition-colors"
            >
              GitHub
            </a>
            <button
              type="button"
              onClick={() => onLaunchPlayer(false)}
              className="px-4 py-2 rounded-full bg-[var(--text)] text-[var(--bg)] hover:opacity-90 transition-opacity cursor-pointer"
            >
              Launch Web Player
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
