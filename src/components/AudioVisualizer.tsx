import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

interface AudioVisualizerProps {
  analyserRef: RefObject<AnalyserNode | null>;
  isPlaying: boolean;
  className?: string;
}

export function AudioVisualizer({ analyserRef, isPlaying, className = '' }: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const barCount = 28;
    const dataArray = new Uint8Array(64);

    const draw = () => {
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      const accent =
        getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#4338CA';

      const analyser = analyserRef.current;
      if (analyser && isPlaying && !prefersReducedMotion) {
        analyser.getByteFrequencyData(dataArray);
      }

      const gap = 4;
      const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);

      for (let i = 0; i < barCount; i++) {
        let ratio = 0.14;
        if (analyser && isPlaying && !prefersReducedMotion) {
          const bin = dataArray[i % dataArray.length] ?? 0;
          ratio = Math.max(0.12, bin / 255);
        } else if (isPlaying) {
          ratio = 0.25 + 0.15 * Math.sin(i * 0.6);
        }
        const barHeight = Math.max(4, ratio * height);
        const x = i * (barWidth + gap);
        const y = height - barHeight;

        ctx.fillStyle = accent;
        ctx.globalAlpha = isPlaying ? 0.85 : 0.35;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, Math.min(barWidth / 2, 4));
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (isPlaying && !prefersReducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [analyserRef, isPlaying]);

  return (
    <canvas
      ref={canvasRef}
      width={320}
      height={48}
      aria-label="Live audio frequency visualizer"
      className={`w-full h-12 rounded-xl ${className}`}
    />
  );
}
