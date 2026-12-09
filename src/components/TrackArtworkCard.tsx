import type { TrackArtwork } from '../types/music';

interface TrackArtworkCardProps {
  artwork: TrackArtwork;
  title: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isActive?: boolean;
  isPlaying?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<TrackArtworkCardProps['size']>, string> = {
  xs: 'w-11 h-11 rounded-[12px]',
  sm: 'w-12 h-12 rounded-[14px]',
  md: 'w-full aspect-square rounded-[20px]',
  lg: 'w-44 h-44 sm:w-52 sm:h-52 rounded-[24px]',
  xl: 'w-full max-w-[300px] aspect-square rounded-[28px]',
};

function PatternOverlay({ pattern }: { pattern: TrackArtwork['pattern'] }) {
  switch (pattern) {
    case 'waves':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full opacity-35" fill="none" aria-hidden="true">
          <path d="M-10 72C18 48 42 92 70 68C94 48 108 66 130 52" stroke="white" strokeWidth="6" strokeLinecap="round" />
          <path d="M-10 92C20 68 48 110 76 88C98 70 112 86 130 74" stroke="white" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.65" />
          <circle cx="88" cy="30" r="14" fill="white" fillOpacity="0.28" />
        </svg>
      );
    case 'orbits':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full opacity-35" fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="40" stroke="white" strokeWidth="3" strokeDasharray="8 6" />
          <circle cx="60" cy="60" r="22" stroke="white" strokeWidth="4" />
          <circle cx="94" cy="38" r="8" fill="white" fillOpacity="0.8" />
        </svg>
      );
    case 'prism':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full opacity-35" fill="none" aria-hidden="true">
          <polygon points="60,18 102,94 18,94" stroke="white" strokeWidth="4" fill="white" fillOpacity="0.12" />
          <line x1="60" y1="18" x2="60" y2="94" stroke="white" strokeWidth="2.5" strokeOpacity="0.7" />
        </svg>
      );
    case 'pulse':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full opacity-40" fill="none" aria-hidden="true">
          <rect x="24" y="44" width="12" height="38" rx="6" fill="white" />
          <rect x="44" y="24" width="12" height="72" rx="6" fill="white" />
          <rect x="64" y="34" width="12" height="58" rx="6" fill="white" />
          <rect x="84" y="48" width="12" height="34" rx="6" fill="white" />
        </svg>
      );
    case 'horizon':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full opacity-35" fill="none" aria-hidden="true">
          <circle cx="60" cy="54" r="24" fill="white" fillOpacity="0.35" />
          <line x1="12" y1="68" x2="108" y2="68" stroke="white" strokeWidth="4" strokeLinecap="round" />
          <line x1="26" y1="82" x2="94" y2="82" stroke="white" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.7" />
        </svg>
      );
    case 'grid':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full opacity-30" fill="none" aria-hidden="true">
          <rect x="22" y="22" width="32" height="32" rx="10" fill="white" />
          <rect x="64" y="22" width="32" height="32" rx="10" stroke="white" strokeWidth="4" />
          <rect x="22" y="64" width="32" height="32" rx="10" stroke="white" strokeWidth="4" />
          <rect x="64" y="64" width="32" height="32" rx="10" fill="white" fillOpacity="0.55" />
        </svg>
      );
    case 'canopy':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full opacity-35" fill="none" aria-hidden="true">
          <circle cx="42" cy="48" r="24" fill="white" fillOpacity="0.35" />
          <circle cx="76" cy="44" r="20" fill="white" fillOpacity="0.25" />
          <circle cx="60" cy="74" r="26" fill="white" fillOpacity="0.28" />
        </svg>
      );
    case 'eclipse':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full opacity-40" fill="none" aria-hidden="true">
          <circle cx="56" cy="58" r="30" fill="white" fillOpacity="0.2" />
          <circle cx="70" cy="50" r="22" stroke="white" strokeWidth="4" />
        </svg>
      );
  }
}

export function TrackArtworkCard({
  artwork,
  title,
  size = 'md',
  isActive = false,
  isPlaying = false,
  className = '',
}: TrackArtworkCardProps) {
  return (
    <div
      className={`relative overflow-hidden shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
      style={{
        background: artwork.gradient,
        boxShadow: isActive ? `0 14px 34px ${artwork.glow}` : undefined,
      }}
      role="img"
      aria-label={`${title} artwork`}
    >
      <div className="absolute inset-0">
        <PatternOverlay pattern={artwork.pattern} />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-white/10" />
      {isActive && isPlaying && (
        <div className="absolute bottom-2 right-2 flex items-end gap-0.5 rounded-full bg-black/55 px-2 py-1.5 backdrop-blur-md">
          <span className="w-1 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
          <span className="w-1 h-3.5 rounded-full bg-[var(--accent)] animate-pulse [animation-delay:150ms]" />
          <span className="w-1 h-2.5 rounded-full bg-[var(--accent)] animate-pulse [animation-delay:300ms]" />
        </div>
      )}
    </div>
  );
}
