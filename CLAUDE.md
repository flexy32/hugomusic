# CLAUDE.md — Hugo Music

This file is automatically read by **Claude Code** when working in this repository.
For the full file-by-file architecture and feature map, see [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md).

## Project Identity
- **App**: Hugo Music (v4.2.2) — responsive Web & Android-companion music player inspired by and crediting **LastWave-Native** (GPL-3.0).
- **Live URL**: `https://flexy32.github.io/hugomusic/`
- **Repository**: `https://github.com/flexy32/hugomusic.git`
- **Stack**: React 19, TypeScript 5.8, Vite 7, Tailwind CSS v4 (`@tailwindcss/vite`), Zustand 5 (`persist` to `localStorage`), Lucide React, HTML5 `<audio>` + Web Audio API.

## Commands (Windows PowerShell)
- **Dev server**: `npm.cmd run dev`
- **Typecheck + Production build**: `npm.cmd run build` (runs `tsc -b && vite build` — always run and verify exit code `0` after edits)
- **Preview production build**: `npm.cmd run preview`
- **Regenerate local demo `.wav` audio**: `node scripts/generate-audio.mjs`

*(Note: Use `npm.cmd` instead of `npm` on Windows PowerShell if `npm.ps1` is blocked by execution policy.)*

## Architecture at a Glance
- **Entry & Routing**: `src/main.tsx` → `src/App.tsx`. The app opens directly in the Web Player at both `/` and `#/player`; `#/player/lab` deep-links the Explore gallery. `public/404.html` redirects unknown subpaths on GitHub Pages back to `/hugomusic/#/player` or `/hugomusic/`.
- **State (`src/store/usePlayerStore.ts`)**: Single Zustand store persisted under `localStorage` key `hugo-music-storage-v3`. Holds queue, playback state, `recentTrackIds`, `customPlaylists`, `likedIds`, `playCounts`, `secondsListened`, `weeklyActivity`, `theme`, `dynamicArtTheme`, `volume`, `eqBands`/`eqEnabled`/`eqPreset`, `crossfadeSeconds`, and `sleepTimer*`.
- **Audio Engine (`src/hooks/useAudioEngine.ts`)**: Owns the HTML5 `<audio>` element, Web Audio chain (`MediaElementAudioSourceNode` → 5 `BiquadFilterNode`s `[60, 250, 1000, 4000, 12000] Hz` → `GainNode` for crossfade → `AnalyserNode` for live visualizer → `destination`), next-track preloading (`preloadAudioRef`), Media Session API handlers, and persisted position restore on `loadedmetadata`.
- **Catalog (`src/services/musicService.ts`)**: `IMusicService` + `DemoMusicService` backed by 9 local royalty-free `.wav` tracks in `public/audio/` and 4 mood/time-of-day mixes (`Late Night`, `Study Focus`, `Workout Drive`, `Morning Warmup`).
- **PWA**: `public/manifest.webmanifest` + `public/sw.js` (registered in `src/main.tsx` only in production).
- **GitHub Pages Deployment**: `vite.config.ts` uses `base: '/hugomusic/'`. `.github/workflows/deploy.yml` builds and deploys `./dist` on push to `main` (GitHub Repo Settings → Pages → Source must be **GitHub Actions**).

## Coding Rules & Constraints
1. **Design Language**: Keep `Instrument Serif` display headings + `Inter` body font + CSS theme tokens (`--bg`, `--surface`, `--surface-raised`, `--text`, `--muted`, `--border`, `--accent`, `--on-accent`, `--accent-soft`) defined in `src/index.css` and `src/styles/theme.css`.
2. **No Accent Hue Slider**: The Accent Hue slider in `SettingsScreen.tsx` was intentionally removed; keep **Dynamic Album Art Colors** in the Theme card.
3. **Accessibility & Motion**: Maintain `44px–48px+` touch targets, `aria-label` on all icon buttons, `focus-visible` outlines, and `prefers-reduced-motion` fallbacks on all animations.
4. **Autoplay**: The Web Player's full-screen backdrop video (`src/components/PlayerBackdrop.tsx`) is muted and auto-plays by design. Do not add audible autoplay or additional page-load audio, and keep the backdrop hidden under `prefers-reduced-motion`.
5. **Licensed / Royalty-Free Audio Only**: Only use local `.wav` files or properly licensed/royalty-free sources (e.g. Jamendo, Free Music Archive).
6. **Responsive Breakpoints**: Verify layout at `360px`, `768px`, and `1280px` with no horizontal overflow.
