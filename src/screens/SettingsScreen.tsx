import { useEffect, useState } from 'react';
import {
  Info,
  Moon,
  Sliders,
  Sun,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  EQ_LABELS,
  EQ_PRESETS,
  usePlayerStore,
} from '../store/usePlayerStore';
import type { ThemeMode } from '../types/music';
import { resolveTheme } from '../utils/theme';
import { HugoLogo } from '../components/HugoLogo';

const THEME_OPTIONS: { id: ThemeMode; label: string; desc: string; swatch: string }[] = [
  { id: 'system', label: 'System', desc: 'Follow OS', swatch: 'linear-gradient(135deg, #FFFFFF 50%, #0A0A0A 50%)' },
  { id: 'light', label: 'Light', desc: '#FFFFFF', swatch: '#FFFFFF' },
  { id: 'dark', label: 'Dark', desc: '#0A0A0A', swatch: '#0A0A0A' },
  { id: 'amoled', label: 'AMOLED', desc: '#000000', swatch: '#000000' },
];

const SLEEP_OPTIONS: { label: string; minutes: number | null }[] = [
  { label: 'Off', minutes: null },
  { label: '15 min', minutes: 15 },
  { label: '30 min', minutes: 30 },
  { label: '60 min', minutes: 60 },
];

export function SettingsScreen() {
  const theme = usePlayerStore((s) => s.theme);
  const volume = usePlayerStore((s) => s.volume);
  const eqBands = usePlayerStore((s) => s.eqBands);
  const eqEnabled = usePlayerStore((s) => s.eqEnabled);
  const eqPreset = usePlayerStore((s) => s.eqPreset);
  const crossfadeSeconds = usePlayerStore((s) => s.crossfadeSeconds);
  const sleepTimerMinutes = usePlayerStore((s) => s.sleepTimerMinutes);
  const sleepTimerEndsAt = usePlayerStore((s) => s.sleepTimerEndsAt);

  const setTheme = usePlayerStore((s) => s.setTheme);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const setEqBand = usePlayerStore((s) => s.setEqBand);
  const setEqPreset = usePlayerStore((s) => s.setEqPreset);
  const setEqEnabled = usePlayerStore((s) => s.setEqEnabled);
  const setCrossfadeSeconds = usePlayerStore((s) => s.setCrossfadeSeconds);
  const setSleepTimer = usePlayerStore((s) => s.setSleepTimer);

  const [remainingText, setRemainingText] = useState<string | null>(null);

  useEffect(() => {
    if (!sleepTimerEndsAt) {
      setRemainingText(null);
      return;
    }
    const update = () => {
      const diff = Math.max(0, sleepTimerEndsAt - Date.now());
      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setRemainingText(`${mins}:${secs.toString().padStart(2, '0')}`);
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [sleepTimerEndsAt]);

  const resolved = resolveTheme(theme);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display-serif text-4xl sm:text-5xl font-normal tracking-[-0.03em] leading-[0.98]">
          Settings
        </h1>
        <p className="text-sm text-[var(--muted)] mt-1.5">
          Appearance, audio processing, and sleep timer
        </p>
      </header>

      {/* Theme Selection */}
      <section
        aria-labelledby="settings-theme"
        className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          {resolved === 'light' ? (
            <Sun className="w-5 h-5 text-[var(--accent)]" aria-hidden="true" />
          ) : (
            <Moon className="w-5 h-5 text-[var(--accent)]" aria-hidden="true" />
          )}
          <div>
            <h2 id="settings-theme" className="text-lg font-extrabold tracking-tight">
              Theme
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Choose System, Light, Dark, or pure-black AMOLED
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {THEME_OPTIONS.map((opt) => {
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                aria-pressed={active}
                className={`min-h-[56px] p-3 rounded-[18px] border text-left flex items-center gap-3 transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--surface-raised)]/55 hover:bg-[var(--surface-raised)]'
                }`}
              >
                <span
                  className="w-7 h-7 rounded-full border border-[var(--border)] shrink-0"
                  style={{ background: opt.swatch }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold leading-tight">{opt.label}</div>
                  <div className="text-[11px] text-[var(--muted)] truncate">{opt.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
          <div>
            <div className="text-sm font-bold">Accent Color</div>
            <div className="text-xs text-[var(--muted)]">
              Fixed Ivory accent used across the player
            </div>
          </div>
          <div className="inline-flex items-center gap-2 min-h-[40px] px-3 rounded-full bg-[var(--surface-raised)] border border-[var(--border)]">
            <span
              className="w-4 h-4 rounded-full border border-[var(--border)]"
              style={{ background: '#DAC0A7' }}
              aria-hidden="true"
            />
            <span className="text-xs font-extrabold text-[var(--text)]">#DAC0A7</span>
          </div>
        </div>
      </section>

      {/* Volume */}
      <section
        aria-labelledby="settings-volume"
        className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-5 h-5 text-[var(--accent)]" aria-hidden="true" />
            <h2 id="settings-volume" className="text-lg font-extrabold tracking-tight">
              Volume
            </h2>
          </div>
          <span className="text-sm font-extrabold text-[var(--accent)]">
            {Math.round(volume * 100)}%
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setVolume(volume === 0 ? 0.85 : 0)}
            aria-label={volume === 0 ? 'Unmute audio' : 'Mute audio'}
            className="min-w-[48px] min-h-[48px] rounded-full bg-[var(--surface-raised)] flex items-center justify-center hover:bg-[var(--accent)] hover:text-[var(--on-accent)] transition-colors cursor-pointer"
          >
            {volume === 0 ? (
              <VolumeX className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Volume2 className="w-5 h-5" aria-hidden="true" />
            )}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="Master volume"
            className="hugo-slider flex-1"
          />
        </div>
      </section>

      {/* 5-Band Equalizer */}
      <section
        aria-labelledby="settings-eq"
        className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-[var(--accent)]" aria-hidden="true" />
            <div>
              <h2 id="settings-eq" className="text-lg font-extrabold tracking-tight">
                5-Band Equalizer
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Web Audio biquad filters · {eqPreset}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEqEnabled(!eqEnabled)}
            aria-pressed={eqEnabled}
            className={`min-h-[48px] px-4 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
              eqEnabled
                ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                : 'bg-[var(--surface-raised)] text-[var(--muted)]'
            }`}
          >
            {eqEnabled ? 'Enabled' : 'Bypassed'}
          </button>
        </div>

        {/* Presets */}
        <div className="shelf-scroll flex items-center gap-2 overflow-x-auto pb-1">
          {Object.keys(EQ_PRESETS).map((preset) => {
            const active = eqPreset === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => setEqPreset(preset)}
                className={`min-h-[48px] px-4 rounded-full text-xs font-bold shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/50'
                    : 'bg-[var(--surface-raised)]/60 text-[var(--muted)] border-transparent hover:text-[var(--text)]'
                }`}
              >
                {preset}
              </button>
            );
          })}
        </div>

        {/* 5 Frequency Sliders */}
        <div className={`space-y-3 transition-opacity ${eqEnabled ? 'opacity-100' : 'opacity-45'}`}>
          {EQ_LABELS.map((label, idx) => {
            const gain = eqBands[idx] ?? 0;
            return (
              <div key={label} className="grid grid-cols-[64px_1fr_52px] items-center gap-3">
                <span className="text-xs font-bold text-[var(--muted)]">{label}</span>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={gain}
                  onChange={(e) => setEqBand(idx, Number(e.target.value))}
                  aria-label={`${label} equalizer gain`}
                  className="hugo-slider w-full"
                />
                <span className="text-xs font-extrabold text-right tabular-nums">
                  {gain > 0 ? `+${gain}` : gain} dB
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Crossfade / Gapless Transitions */}
      <section
        aria-labelledby="settings-crossfade"
        className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4"
      >
        <div>
          <h2 id="settings-crossfade" className="text-lg font-extrabold tracking-tight">
            Transitions &amp; Crossfade
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Smoothly blend into the next track before the current one ends
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { label: 'Gapless (Off)', value: 0 },
            { label: '2 sec', value: 2 },
            { label: '4 sec', value: 4 },
            { label: '6 sec', value: 6 },
          ].map((opt) => {
            const active = crossfadeSeconds === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => setCrossfadeSeconds(opt.value)}
                aria-pressed={active}
                className={`min-h-[48px] rounded-[16px] text-sm font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--on-accent)] border-transparent'
                    : 'bg-[var(--surface-raised)]/60 text-[var(--text)] border-[var(--border)] hover:bg-[var(--surface-raised)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Sleep Timer */}
      <section
        aria-labelledby="settings-sleep"
        className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Timer className="w-5 h-5 text-[var(--accent)]" aria-hidden="true" />
            <div>
              <h2 id="settings-sleep" className="text-lg font-extrabold tracking-tight">
                Sleep Timer
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Automatically pause playback after a set duration
              </p>
            </div>
          </div>

          {remainingText && (
            <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] tabular-nums">
              {remainingText} left
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {SLEEP_OPTIONS.map((opt) => {
            const active = sleepTimerMinutes === opt.minutes;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => setSleepTimer(opt.minutes)}
                aria-pressed={active}
                className={`min-h-[48px] rounded-[16px] text-sm font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--on-accent)] border-transparent'
                    : 'bg-[var(--surface-raised)]/60 text-[var(--text)] border-[var(--border)] hover:bg-[var(--surface-raised)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* About Section */}
      <section
        aria-labelledby="settings-about"
        className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-5 space-y-3"
      >
        <div className="flex items-center gap-3">
          <HugoLogo size={42} />
          <div>
            <h2 id="settings-about" className="text-lg font-extrabold tracking-tight">
              About Hugo Music
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Version 4.2.2 · Web Player · flexy32.github.io/hugomusic
            </p>
          </div>
        </div>

        <div className="rounded-[18px] bg-[var(--surface-raised)]/65 p-4 text-sm text-[var(--muted)] leading-relaxed flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong className="text-[var(--text)]">Hugo Music</strong> is a distraction-free web and
            Android music player featuring 24 curated tracks across 8 editorial mixes, synced lyrics,
            a live 5-band Web Audio equalizer, smooth crossfades, dynamic album-art theming, and an
            interactive WebGL Explore gallery—all installable as an offline-ready PWA.
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="https://github.com/flexy32/hugomusic"
            target="_blank"
            rel="noreferrer"
            className="min-h-[48px] px-5 rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-sm font-bold inline-flex items-center hover:text-[var(--accent)] transition-colors"
          >
            GitHub Repository
          </a>
        </div>
      </section>

      {/* About / Licensing */}
      <section
        aria-labelledby="settings-about"
        className="rounded-[24px] bg-[var(--surface)] border border-[var(--border)] p-5 space-y-3"
      >
        <div className="flex items-center gap-2.5">
          <Info className="w-5 h-5 text-[var(--accent)]" aria-hidden="true" />
          <div>
            <h2 id="settings-about" className="text-lg font-extrabold tracking-tight">
              About
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Hugo Music v4.2.2
            </p>
          </div>
        </div>
        <p className="text-sm text-[var(--muted)] leading-relaxed">
          Hugo Music is a responsive web music player inspired by and crediting{' '}
          <a
            href="https://github.com/LastWave-Native/LastWave"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--accent)] underline underline-offset-2"
          >
            LastWave-Native
          </a>{' '}
          (GPL-3.0). Source:{' '}
          <a
            href="https://github.com/flexy32/hugomusic"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--accent)] underline underline-offset-2"
          >
            github.com/flexy32/hugomusic
          </a>.
        </p>
        <p className="text-xs text-[var(--muted)]">
          Audio uses the Web Audio API (5-band EQ) with local licensed/royalty-free demo tracks and optional Jamendo catalog playback.
        </p>
      </section>
    </div>
  );
}


