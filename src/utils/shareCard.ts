import type { Track } from '../types/music';

function extractColors(gradient: string): string[] {
  const matches = gradient.match(/#[0-9a-fA-F]{6}/g);
  return matches && matches.length >= 2 ? matches : ['#4338CA', '#0A0A0A'];
}

export function downloadNowPlayingCard(track: Track): void {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 500;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const colors = extractColors(track.artwork.gradient);
  const bgGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  bgGrad.addColorStop(0, colors[0]);
  bgGrad.addColorStop(0.55, colors[1]);
  bgGrad.addColorStop(1, colors[2] ?? '#111111');

  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle dark scrim for crisp text legibility
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Inner glass card
  ctx.fillStyle = 'rgba(15, 15, 18, 0.58)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(48, 48, canvas.width - 96, canvas.height - 96, 32);
  ctx.fill();
  ctx.stroke();

  // Brand tag
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.font = '600 18px Inter, system-ui, sans-serif';
  ctx.fillText('HUGO MUSIC · NOW PLAYING', 92, 118);

  // Track Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 54px Inter, system-ui, sans-serif';
  ctx.fillText(track.title, 92, 232, canvas.width - 184);

  // Artist & Album
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '500 28px Inter, system-ui, sans-serif';
  ctx.fillText(`${track.artist} · ${track.album}`, 92, 286, canvas.width - 184);

  // Mood badges
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.roundRect(92, 342, 180, 44, 22);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 18px Inter, system-ui, sans-serif';
  ctx.fillText(track.moods.join(' · '), 114, 370);

  // Footer URL
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.font = '500 16px Inter, system-ui, sans-serif';
  ctx.fillText('flexy32.github.io/hugomusic', 92, 416);

  const link = document.createElement('a');
  const slug = track.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `${slug}-hugo-music.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
