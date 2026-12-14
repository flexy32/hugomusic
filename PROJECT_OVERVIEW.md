# Hugo Music — Project Overview & System Map

This document connects every part of the **Hugo Music** codebase so any developer or AI assistant (such as Claude Code via [CLAUDE.md](./CLAUDE.md)) can immediately understand how the app is wired together.

---

## 1. End-to-End Flow

```text
GitHub Pages (/hugomusic/)
  ├── public/404.html ──────────► Redirects subpaths (/hugomusic/player) to /hugomusic/#/player
  ├── index.html ───────────────► Loads self-hosted fonts, manifest.webmanifest, theme-color, OG tags
  └── src/main.tsx ─────────────► Mounts <App /> + registers public/sw.js (production only)
        └── src/App.tsx (Web Player at "/" and "#/player")
              ├── PlayerBackdrop (muted looping video + theme-aware scrim, fade/scale entrance)
              ├── useAudioEngine() ◄──► usePlayerStore (Zustand + localStorage)
              ├── Navigation (Desktop sidebar + Mobile bottom bar + Dark/Light toggle)
              ├── Screens: FeedScreen (with AddPlaylistDialog) | SearchScreen | PlaylistsScreen | StatsScreen | SettingsScreen
              ├── MiniPlayer (persistent bottom bar + seek + volume + shuffle/repeat + error alert)
              └── NowPlayingModal (Artwork + AudioVisualizer, Synced Lyrics, Drag-to-Reorder Queue, Save PNG Card)
```

---

## 2. File-by-File Map

### Root & Deployment
| File | Purpose |
| --- | --- |
| `index.html` | App entry HTML; canonical/OG/Twitter metadata for `https://flexy32.github.io/hugomusic/`, self-hosted `@font-face` (`Instrument Serif`, `Inter`), `<link rel="manifest">`, and `<meta name="theme-color">`. |
| `vite.config.ts` | Vite + React + Tailwind v4 config with `base: '/hugomusic/'`. |
| `.github/workflows/deploy.yml` | GitHub Actions workflow that runs `npm ci`, `npm run build`, and deploys `./dist` to GitHub Pages. |
| `package.json` | Dependencies (`react`, `react-dom`, `zustand`, `lucide-react`, `tailwindcss`, `vite`, `typescript`). |
| `CLAUDE.md` | Project instructions and rules automatically loaded by Claude Code. |

### Public Assets & PWA (`public/`)
| File | Purpose |
| --- | --- |
| `public/404.html` | Prevents 404/blank pages when refreshing or opening deep links on GitHub Pages. |
| `public/manifest.webmanifest` | Installable PWA manifest (`start_url: "./#/player"`, `display: "standalone"`). |
| `public/sw.js` | Service Worker for offline caching of the app shell and static assets. |
| `public/hugo-logo.jpg` | Compressed `256×256` (7.6 KB) app icon & favicon. |
| `public/audio/*.wav` | 9 local royalty-free demo tracks (`neon-tide`, `solaris-drift`, `velvet-static`, `citrine-rush`, `glass-horizon`, `kinetic-pulse`, `sunlit-canopy`, `midnight-orbit`, `attinchey`). |
| `public/fonts/*.woff2` | Self-hosted `Instrument Serif` and `Inter` font files. |

### Core State, Audio & Utilities (`src/`)
| File | Purpose |
| --- | --- |
| `src/store/usePlayerStore.ts` | Zustand store persisted to `localStorage` (`hugo-music-storage-v3`). Manages queue (`playTrack`, `playNext`, `addToQueue`, `reorderQueue`, `removeFromQueue`), playback, `recentTrackIds`, `customPlaylists`, `likedIds`, `playCounts`, `secondsListened`, `weeklyActivity`, `theme`, `dynamicArtTheme`, `volume`, 5-band EQ, `crossfadeSeconds`, and `sleepTimer`. |
| `src/hooks/useAudioEngine.ts` | Connects `<audio>` to Web Audio (`5-band BiquadFilterNode` EQ → `GainNode` crossfade → `AnalyserNode` visualizer), preloads next track, integrates `navigator.mediaSession`, and restores persisted `currentTime` on load. |
| `src/services/musicService.ts` | `IMusicService` interface and `DemoMusicService` implementation + `MOODS`, `DEMO_TRACKS`, and `DEMO_MIXES` (`Late Night`, `Study Focus`, `Workout Drive`, `Morning Warmup`). |
| `src/services/spotifyAuth.ts` | Spotify Authorization Code + PKCE sign-in (`startSpotifyLogin`, `completeSpotifyLogin`), token refresh, and the one-shot return flags that reopen the Feed and the Add Playlist dialog after the redirect. |
| `src/services/spotifyService.ts` | Read-only Spotify Web API helper (`parseSpotifyResource`, `fetchSpotifyResourceMeta`, `fetchSpotifyResourceTracks`) that paginates playlists/albums and keeps covers, album names, durations, and source links. |
| `src/services/playlistImportService.ts` | `importPlaylist()` for public Spotify, Apple Music, YouTube Music, and Amazon Music links (Spotify via the Web API, the others via the reader proxy), plus `localStorage` persistence under `hugo-imported-playlists-v1` (max 8 playlists). |
| `src/utils/theme.ts` | `resolveTheme`, `computeAccentTokens`, `extractHueFromGradient`, and `applyThemeToDocument` (updates CSS variables and `<meta name="theme-color">`). |
| `src/utils/shareCard.ts` | `downloadNowPlayingCard(track)` renders a `900×500` PNG card on HTML5 Canvas and triggers download. |
| `src/utils/format.ts` | `formatTime` and `getGreeting`. |
| `src/types/music.ts` | TypeScript interfaces (`Track`, `Mix`, `HomeShelves`, `CustomPlaylist`, `ThemeMode`, `NavTab`, `RepeatMode`). |

### UI Components (`src/components/`)
| File | Purpose |
| --- | --- |
| `src/components/Navigation.tsx` | Responsive left sidebar (`> 900px`) and bottom nav (`<= 900px`) with quick Dark/Light theme toggle and return-to-website button. |
| `src/components/MiniPlayer.tsx` | Persistent bottom player bar with interactive seek scrubber, play/pause, next/prev, like, shuffle, repeat, volume/mute, and `audioError` retry alert. |
| `src/components/NowPlayingModal.tsx` | Full-screen modal with `Artwork` (`AudioVisualizer`), `Lyrics` (large animated synced lines + tap-to-seek), `Queue` (drag-to-reorder + Move Up/Down), and **Save Card** PNG export. |
| `src/components/AudioVisualizer.tsx` | 28-bar real-time canvas frequency visualizer powered by `AnalyserNode.getByteFrequencyData()` (respects `prefers-reduced-motion`). |
| `src/components/TrackArtworkCard.tsx` | Procedural SVG + gradient artwork renderer with active playing indicator. |
| `src/components/HugoLogo.tsx` | Lazy-loaded brand logo (`loading="lazy"`, `decoding="async"`). |
| `src/components/PlayerBackdrop.tsx` | Full-screen muted looping video behind the player with a theme-aware scrim (`bg-[var(--bg)]/80`), 300ms mount + 1400ms fade/scale entrance, and `prefers-reduced-motion` opt-out. |
| `src/components/AddPlaylistDialog.tsx` | Modal opened from the Feed's **Add Playlist** button: detects the provider from a pasted link, handles Spotify sign-in (or a pasted access token), imports the playlist, and lists saved playlists with expandable track rows and source links. |

### Screens (`src/screens/`)
| File | Purpose |
| --- | --- |
| `src/screens/FeedScreen.tsx` | Home feed with greeting, mobile Dark/Light toggle, **Add Playlist** (opens `AddPlaylistDialog`), **Continue listening**, **Jump back in**, **Moods**, **Picked for you** (Play Next / Queue / Like), and **Mixes to explore** (with time-of-day `"For Now"` highlight). |
| `src/screens/SearchScreen.tsx` | Fast search with 160ms debounced **Songs / Artists / Albums** suggestion chips and mood filter chips. |
| `src/screens/PlaylistsScreen.tsx` | **Liked**, **Top (Most Played)**, and **Custom** playlists (`localStorage`-persisted create/delete/add-tracks/play). |
| `src/screens/StatsScreen.tsx` | Listening KPIs, **Your week in music** 7-day bar chart, and **Top tracks**. |
| `src/screens/SettingsScreen.tsx` | Theme (`system`/`light`/`dark`/`amoled`), **Dynamic Album Art Colors** toggle, Volume, 5-Band EQ, **Transitions & Crossfade**, Sleep Timer, and **About Hugo Music** (`LastWave-Native` GPL-3.0 credits). |
