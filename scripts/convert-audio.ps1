# Convert `public/audio/*.wav` to 160 kbps MP3 (without deleting originals)

$audioDir = Join-Path $PSScriptRoot "..\public\audio"
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  Write-Error "ffmpeg is not installed or not in PATH. Install via: winget install Gyan.FFmpeg"
  exit 1
}

Get-ChildItem -Path $audioDir -Filter "*.wav" | ForEach-Object {
  $outFile = [System.IO.Path]::ChangeExtension($_.FullName, ".mp3")
  Write-Host "Converting $($_.Name) -> $([System.IO.Path]::GetFileName($outFile)) (160 kbps)"
  & ffmpeg -y -i $_.FullName -codec:a libmp3lame -b:a 160k -map_metadata -1 $outFile
}

Write-Host "Done. Original .wav files were preserved. Update audioUrl in src/services/musicService.ts once verified."
