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

function IllustrativeArt({ pattern }: { pattern: TrackArtwork['pattern'] }) {
  switch (pattern) {
    case 'waves':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none" aria-hidden="true">
          {/* Glowing moon over coastal tide */}
          <circle cx="88" cy="30" r="16" fill="white" fillOpacity="0.22" />
          <circle cx="88" cy="30" r="9" fill="white" fillOpacity="0.65" />
          <path d="M22 26L24 30L28 32L24 34L22 38L20 34L16 32L20 30Z" fill="white" fillOpacity="0.6" />
          <path d="M-8 76C16 54 38 88 64 66C88 46 106 68 128 54V124H-8Z" fill="white" fillOpacity="0.16" />
          <path d="M-8 88C18 68 44 100 72 78C96 60 110 80 128 68V124H-8Z" fill="white" fillOpacity="0.26" />
          <path d="M-8 102C20 84 48 112 78 94C98 82 114 96 128 86" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeOpacity="0.7" />
        </svg>
      );
    case 'orbits':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none" aria-hidden="true">
          {/* Celestial planet & orbital rings */}
          <ellipse cx="60" cy="60" rx="46" ry="18" transform="rotate(-24 60 60)" stroke="white" strokeWidth="2.5" strokeOpacity="0.45" />
          <ellipse cx="60" cy="60" rx="34" ry="12" transform="rotate(18 60 60)" stroke="white" strokeWidth="2" strokeDasharray="5 5" strokeOpacity="0.55" />
          <circle cx="60" cy="60" r="20" fill="white" fillOpacity="0.24" />
          <circle cx="60" cy="60" r="13" fill="white" fillOpacity="0.45" />
          <circle cx="96" cy="40" r="5" fill="white" fillOpacity="0.9" />
          <circle cx="24" cy="82" r="3" fill="white" fillOpacity="0.7" />
          <circle cx="34" cy="24" r="2" fill="white" fillOpacity="0.65" />
        </svg>
      );
    case 'prism':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none" aria-hidden="true">
          {/* Refracting glass prism & light beam */}
          <path d="M0 54L50 56" stroke="white" strokeWidth="3" strokeOpacity="0.55" />
          <path d="M68 56L120 34" stroke="white" strokeWidth="3" strokeOpacity="0.55" />
          <path d="M68 62L120 58" stroke="white" strokeWidth="2.5" strokeOpacity="0.4" />
          <path d="M68 68L120 82" stroke="white" strokeWidth="2.5" strokeOpacity="0.3" />
          <polygon points="60,20 100,92 20,92" fill="white" fillOpacity="0.14" stroke="white" strokeWidth="3" strokeLinejoin="round" strokeOpacity="0.7" />
          <polygon points="60,20 60,92 20,92" fill="white" fillOpacity="0.14" />
        </svg>
      );
    case 'pulse':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none" aria-hidden="true">
          {/* Layered audiophile equalizer sculpture */}
          <circle cx="60" cy="60" r="44" stroke="white" strokeWidth="1.5" strokeOpacity="0.22" />
          <rect x="20" y="50" width="10" height="32" rx="5" fill="white" fillOpacity="0.55" />
          <rect x="37" y="34" width="10" height="58" rx="5" fill="white" fillOpacity="0.75" />
          <rect x="54" y="22" width="12" height="76" rx="6" fill="white" fillOpacity="0.92" />
          <rect x="73" y="38" width="10" height="52" rx="5" fill="white" fillOpacity="0.75" />
          <rect x="90" y="54" width="10" height="28" rx="5" fill="white" fillOpacity="0.55" />
        </svg>
      );
    case 'horizon':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none" aria-hidden="true">
          {/* Sun & mountain reflection */}
          <circle cx="60" cy="50" r="22" fill="white" fillOpacity="0.45" />
          <path d="M0 72L28 46L52 68L78 40L120 72V120H0Z" fill="white" fillOpacity="0.24" />
          <line x1="10" y1="74" x2="110" y2="74" stroke="white" strokeWidth="2.5" strokeOpacity="0.6" />
          <line x1="26" y1="86" x2="94" y2="86" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.45" />
          <line x1="40" y1="98" x2="80" y2="98" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.3" />
        </svg>
      );
    case 'grid':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none" aria-hidden="true">
          {/* Kinetic Bauhaus vinyl & geometric blocks */}
          <rect x="18" y="18" width="38" height="38" rx="12" fill="white" fillOpacity="0.24" stroke="white" strokeWidth="2" strokeOpacity="0.5" />
          <circle cx="83" cy="37" r="19" fill="white" fillOpacity="0.65" />
          <circle cx="83" cy="37" r="6" fill="black" fillOpacity="0.25" />
          <circle cx="37" cy="83" r="19" stroke="white" strokeWidth="3" strokeOpacity="0.6" />
          <rect x="64" y="64" width="38" height="38" rx="12" fill="white" fillOpacity="0.4" />
        </svg>
      );
    case 'canopy':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none" aria-hidden="true">
          {/* Botanical sunlit foliage */}
          <circle cx="88" cy="26" r="14" fill="white" fillOpacity="0.4" />
          <path d="M20 96C20 56 48 34 84 34C84 70 56 96 20 96Z" fill="white" fillOpacity="0.32" />
          <path d="M18 98C34 78 56 56 80 38" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.65" />
          <path d="M48 106C56 76 78 58 106 56C100 86 76 106 48 106Z" fill="white" fillOpacity="0.22" />
        </svg>
      );
    case 'eclipse':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none" aria-hidden="true">
          {/* Solar eclipse corona & starfield */}
          <circle cx="58" cy="58" r="36" fill="white" fillOpacity="0.14" />
          <circle cx="58" cy="58" r="27" fill="white" fillOpacity="0.3" />
          <circle cx="66" cy="52" r="23" fill="black" fillOpacity="0.35" stroke="white" strokeWidth="2.5" strokeOpacity="0.7" />
          <circle cx="24" cy="26" r="2" fill="white" fillOpacity="0.8" />
          <circle cx="96" cy="28" r="2.5" fill="white" fillOpacity="0.75" />
          <circle cx="94" cy="92" r="2" fill="white" fillOpacity="0.7" />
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
        <IllustrativeArt pattern={artwork.pattern} />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-white/10" />
      {isActive && isPlaying && (
        <div className="absolute bottom-2 right-2 flex items-end gap-0.5 rounded-full bg-black/65 px-2 py-1.5 backdrop-blur-md">
          <span className="w-1 h-2 rounded-full bg-white animate-pulse" />
          <span className="w-1 h-3.5 rounded-full bg-white animate-pulse [animation-delay:150ms]" />
          <span className="w-1 h-2.5 rounded-full bg-white animate-pulse [animation-delay:300ms]" />
        </div>
      )}
    </div>
  );
}
