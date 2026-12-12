# Converting Local Audio to 160 kbps MP3

The local synthesized tracks in `public/audio/*.wav` are ~1.1–1.3 MB each. Converting them to 160 kbps MP3 reduces asset size by ~80% while keeping crisp audio quality.

## Windows (PowerShell)

1. Install `ffmpeg` if not already installed:
   ```powershell
   winget install Gyan.FFmpeg
   ```
2. Run the conversion script (preserves `.wav` originals):
   ```powershell
   .\scripts\convert-audio.ps1
   ```

## macOS / Linux (Bash)

```bash
for f in public/audio/*.wav; do
  ffmpeg -y -i "$f" -codec:a libmp3lame -b:a 160k -map_metadata -1 "${f%.wav}.mp3"
done
```

## Updating `src/services/musicService.ts`

After verifying that all `.mp3` files exist in `public/audio/` and play cleanly, update the `audioUrl` values in `src/services/musicService.ts` from `.wav` to `.mp3`. Do **not** delete the `.wav` originals until you confirm playback works in production.
