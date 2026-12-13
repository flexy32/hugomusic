import { useEffect, useState } from 'react';
import { Flower2 } from 'lucide-react';

interface LandingPageProps {
  onLaunchPlayer?: (autoPlayNeonTide?: boolean) => void;
  onLaunchLab?: () => void;
}

const HERO_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260819_212700_3bb9329b-5c50-4257-a09b-ca85cf3654a3.mp4';

const NAV_LINKS = ['Home', 'Story', 'Collection', 'Inquire'] as const;

const EASE_ENTRANCE = 'ease-[cubic-bezier(0.16,1,0.3,1)]';
const EASE_OVERLAY = 'ease-[cubic-bezier(0.76,0,0.24,1)]';

export function LandingPage({ onLaunchPlayer }: LandingPageProps) {
  const [navMounted, setNavMounted] = useState(false);
  const [heroMounted, setHeroMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const navTimer = window.setTimeout(() => setNavMounted(true), 100);
    const heroTimer = window.setTimeout(() => setHeroMounted(true), 300);
    return () => {
      window.clearTimeout(navTimer);
      window.clearTimeout(heroTimer);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const navReveal = navMounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4';
  const navMotion = `transition-all duration-700 ${EASE_ENTRANCE} ${navReveal}`;

  const heroReveal = heroMounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8';
  const heroMotion = `transition-all duration-[900ms] ${EASE_ENTRANCE} ${heroReveal}`;

  const overlayLinkMotion = `transition-all duration-[600ms] ${EASE_OVERLAY} ${
    menuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
  }`;

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-black font-sans">
      {/* Full-screen overlay menu */}
      <div
        id="aurevon-menu"
        aria-hidden={!menuOpen}
        className={`fixed inset-0 z-40 flex flex-col items-center justify-center bg-black transition-all duration-700 ${EASE_OVERLAY} ${
          menuOpen ? 'visible opacity-100' : 'invisible opacity-0'
        }`}
      >
        <nav aria-label="Overlay navigation" className="flex flex-col items-center justify-center gap-8">
          {NAV_LINKS.map((label, index) => (
            <a
              key={label}
              href="#"
              onClick={() => setMenuOpen(false)}
              style={{ transitionDelay: menuOpen ? `${150 + index * 80}ms` : '0ms' }}
              className={`font-instrument text-4xl text-white hover:opacity-60 md:text-6xl ${overlayLinkMotion}`}
            >
              {label}
            </a>
          ))}
        </nav>
      </div>

      {/* Navbar */}
      <header
        className={`fixed top-0 left-0 z-50 w-full transition-all duration-500 ${
          scrolled ? 'bg-black/80 backdrop-blur-md' : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-6 md:h-20 md:px-10">
          <a
            href="#"
            className={`relative z-50 text-xl font-semibold tracking-tight text-white md:text-2xl ${navMotion}`}
          >
            Aurevon
          </a>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="aurevon-menu"
            style={{ transitionDelay: navMounted ? '200ms' : '0ms' }}
            className={`relative z-50 hidden items-center gap-2 rounded-full border border-white/20 px-5 py-2 text-sm text-white/90 hover:bg-white/10 md:flex ${navMotion}`}
          >
            {menuOpen ? 'Close' : 'Navigate'}
          </button>

          <Flower2
            aria-hidden="true"
            style={{ transitionDelay: navMounted ? '400ms' : '0ms' }}
            className={`hidden h-7 w-7 text-white/90 md:block ${navMotion}`}
          />

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            aria-controls="aurevon-menu"
            style={{ transitionDelay: navMounted ? '200ms' : '0ms' }}
            className={`relative z-50 flex h-8 w-8 flex-col items-center justify-center gap-1.5 md:hidden ${navMotion}`}
          >
            <span
              className={`h-[2px] w-6 bg-white transition-all duration-500 ${EASE_OVERLAY} ${
                menuOpen ? 'translate-y-[4px] rotate-45' : ''
              }`}
            />
            <span
              className={`h-[2px] w-6 bg-white transition-all duration-500 ${EASE_OVERLAY} ${
                menuOpen ? '-translate-y-[4px] -rotate-45' : ''
              }`}
            />
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative flex h-screen w-full items-end justify-center overflow-hidden">
        <div
          className={`absolute inset-0 transition-all duration-[1400ms] ${EASE_ENTRANCE} ${
            heroMounted ? 'scale-100 opacity-100' : 'scale-105 opacity-0'
          }`}
        >
          <video
            src={HERO_VIDEO_URL}
            autoPlay
            muted
            loop
            playsInline
            className="h-full w-full object-cover"
          />
        </div>

        <div className="relative z-10 mx-auto max-w-4xl px-6 pb-16 text-center md:pb-24">
          <h1
            style={{ transitionDelay: heroMounted ? '400ms' : '0ms' }}
            className={`font-instrument mb-5 text-[2.5rem] leading-[0.95] text-white sm:text-5xl md:mb-6 md:text-6xl lg:text-7xl ${heroMotion}`}
          >
            A carefully curated
            <br className="hidden sm:block" /> collection beyond compare
          </h1>

          <p
            style={{ transitionDelay: heroMounted ? '600ms' : '0ms' }}
            className={`mx-auto mb-8 max-w-md text-base text-white/70 md:mb-10 md:text-lg ${heroMotion}`}
          >
            Reserve your place in our private gallery.
          </p>

          <a
            href="#"
            style={{ transitionDelay: heroMounted ? '800ms' : '0ms' }}
            className={`inline-block rounded-full bg-white px-8 py-3.5 text-sm font-medium text-black transition-colors hover:bg-white/90 md:text-base ${heroMotion}`}
          >
            Join the waitlist
          </a>

          <div
            style={{ transitionDelay: heroMounted ? '900ms' : '0ms' }}
            className={`mt-6 ${heroMotion}`}
          >
            <a
              href="#/player"
              onClick={(event) => {
                event.preventDefault();
                onLaunchPlayer?.();
              }}
              className="text-xs font-medium uppercase tracking-[0.2em] text-white/60 transition-colors hover:text-white md:text-sm"
            >
              Open the web player →
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
