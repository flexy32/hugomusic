# Hugo Music

A responsive web music player inspired by the open-source Android music player **LastWave** (GPL-3.0). Built with Vite, React, TypeScript, Tailwind CSS, Zustand, HTML5 `<audio>`, and the Web Audio API.

## Features

- **Design System**: `Instrument Serif` display headings + `Inter` body text (self-hosted in `public/fonts/`), Dark (`#100F0F`), Light (`#FAF7F1`), pure-black AMOLED (`#000000`), and System themes, plus **Dynamic Album Art Colors** that derive the accent from the playing track. Default accent is `#C9FB00` with `#012226` contrast ink.
- **Navigation**: Glass-styled bottom navigation bar on mobile (`<= 900px`) and a sticky left rail on desktop (`> 900px`), with `48px+` touch targets and accessible `aria-label` attributes on all icon-only controls.
- **Screens**:
  - **Feed**: Time-of-day greeting, **Add Playlist** (import public playlists from Spotify, Apple Music, YouTube Music, or Amazon Music), *Jump back in* shelf, Mood tiles, *Picked for you*, and *Mixes to explore*.
  - **Search**: Live-filtered search across titles, artists, albums, moods, and lyrics, with mood filter chips.
  - **Playlists**: *Liked Songs* and *Most Played* collections with empty states and one-tap Play All.
  - **Stats**: Minutes listened, total plays, and top tracks with proportional progress bars.
  - **Settings**: Theme selector, master volume, 5-band Web Audio biquad equalizer (`60 Hz`, `250 Hz`, `1k Hz`, `4k Hz`, `12k Hz`), crossfade, sleep timer (`Off`, `15 min`, `30 min`, `60 min`), and LastWave GPL-3.0 credits.
- **Add Playlist**: `AddPlaylistDialog` detects the provider from a pasted public link, walks through Spotify PKCE sign-in (or a pasted access token), then imports the track list with covers, album names, durations, and source links. Imported playlists are saved in `localStorage` (8 most recent).
- **Mini-Player & Full-Screen Now Playing**: Blurred glass mini-player above the navigation bar that expands into a full-screen Now Playing modal with artwork, seek bar, shuffle, previous, play/pause, next, repeat, like button, centered auto-scrolling synced lyrics, and interactive queue management.
- **Service Architecture**: Demo catalog of 9 original tracks and synthesized `.wav` audio files sits behind `IMusicService` (`src/services/musicService.ts`) so a real streaming API can replace `DemoMusicService` cleanly.

## Routes

- `/` and `/#/player` — Full Hugo Music Web Player (Feed, Search, Playlists, Stats, Settings, Mini-player, Now Playing) over a full-screen looping video backdrop.
- `/#/player/lab` — Explore WebGL gallery deep link.

## Run Instructions

```bash
npm install
npm run dev
```

To build for production:

```bash
npm run build
npm run preview
```

To regenerate the 8 local demo `.wav` tracks in `public/audio/`:

```bash
node scripts/generate-audio.mjs
```

## Attribution

Visual design and feature set inspired by **LastWave**, licensed under **GPL-3.0**.
