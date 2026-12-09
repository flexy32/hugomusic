import type { ThemeMode } from '../types/music';

export const DEFAULT_ACCENT_HUE = -1; // Default Editorial Indigo (#4338CA on light, #818CF8 on dark)

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function computeAccentTokens(hue: number, isLight: boolean): {
  accent: string;
  onAccent: string;
  accentSoft: string;
} {
  if (hue < 0) {
    return isLight
      ? {
          accent: '#4338CA',
          onAccent: '#FFFFFF',
          accentSoft: 'rgba(67, 56, 202, 0.10)',
        }
      : {
          accent: '#818CF8',
          onAccent: '#0A0A0A',
          accentSoft: 'rgba(129, 140, 248, 0.16)',
        };
  }

  const normalizedHue = ((Math.round(hue) % 360) + 360) % 360;

  if (normalizedHue === DEFAULT_ACCENT_HUE && !isLight) {
    return {
      accent: '#C9FB00',
      onAccent: '#012226',
      accentSoft: 'rgba(201, 251, 0, 0.14)',
    };
  }

  if (normalizedHue === DEFAULT_ACCENT_HUE && isLight) {
    return {
      accent: '#C9FB00',
      onAccent: '#012226',
      accentSoft: 'rgba(155, 198, 0, 0.22)',
    };
  }

  const saturation = isLight ? 88 : 95;
  const lightness = isLight ? 46 : 56;
  const [r, g, b] = hslToRgb(normalizedHue, saturation, lightness);
  const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
  const lum = relativeLuminance(r, g, b);
  const onAccent = lum > 0.36 ? '#012226' : '#FFFFFF';
  const accentSoft = `rgba(${r}, ${g}, ${b}, ${isLight ? 0.16 : 0.16})`;

  return { accent: hex, onAccent, accentSoft };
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
