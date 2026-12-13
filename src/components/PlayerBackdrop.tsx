import { useEffect, useState } from 'react';

const BACKDROP_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260819_212700_3bb9329b-5c50-4257-a09b-ca85cf3654a3.mp4';

/**
 * Full-screen looping backdrop for the Web Player.
 * Reuses the landing page's entrance: mount after 300ms, then fade + settle
 * from scale-105 over 1400ms with the same entrance easing.
 */
export function PlayerBackdrop() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true), 300);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden motion-reduce:hidden"
    >
      <div
        className={`absolute inset-0 transition-all duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
          mounted ? 'scale-100 opacity-100' : 'scale-105 opacity-0'
        }`}
      >
        <video
          src={BACKDROP_VIDEO_URL}
          autoPlay
          muted
          loop
          playsInline
          className="h-full w-full object-cover"
        />
        {/* Theme-aware scrim keeps the player's text and controls legible. */}
        <div className="absolute inset-0 bg-[var(--bg)]/80" />
      </div>
    </div>
  );
}
