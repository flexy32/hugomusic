import type { ThemeMode } from '../types/music';

export const DEFAULT_ACCENT_HUE = -1; // Fixed Ivory accent (#DAC0A7)

const IVORY_ACCENT = '#DAC0A7';
const IVORY_ACCENT_SOFT = 'rgba(218, 192, 167, 0.18)';
const IVORY_ON_ACCENT = '#1A1410';

export function computeAccentTokens(_hue: number, _isLight: boolean): {
  accent: string;
  onAccent: string;
  accentSoft: string;
} {
  // Fixed single accent color (Ivory) regardless of theme or playing track.
  return {
    accent: IVORY_ACCENT,
    onAccent: IVORY_ON_ACCENT,
    accentSoft: IVORY_ACCENT_SOFT,
  };
}

export function resolveTheme(mode: ThemeMode): 'light' | 'dark' | 'amoled' {
  if (mode === 'system') {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    return 'dark';
  }
  return mode;
}

function rgbToHue(r: number, g: number, b: number): number {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  if (delta === 0) return 240;
  let h = 0;
  if (max === rn) h = ((gn - bn) / delta) % 6;
  else if (max === gn) h = (bn - rn) / delta + 2;
  else h = (rn - gn) / delta + 4;
  return Math.round((h * 60 + 360) % 360);
}

export function extractHueFromGradient(gradient: string): number | null {
  const match = gradient.match(/#([0-9a-fA-F]{6})/);
  if (!match) return null;
  const hex = match[1];
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return rgbToHue(r, g, b);
}

export function applyThemeToDocument(mode: ThemeMode, accentHue: number): void {
  if (typeof document === 'undefined') return;
  const resolved = resolveTheme(mode);
  const root = document.documentElement;
  root.setAttribute('data-resolved-theme', resolved);

  const tokens = computeAccentTokens(accentHue, resolved === 'light');
  root.style.setProperty('--accent', tokens.accent);
  root.style.setProperty('--on-accent', tokens.onAccent);
  root.style.setProperty('--accent-soft', tokens.accentSoft);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    const bgMap = {
      light: '#FFFFFF',
      dark: '#0A0A0A',
      amoled: '#000000',
    };
    metaTheme.setAttribute('content', bgMap[resolved]);
  }
}
