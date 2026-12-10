import {
  Activity,
  ArrowLeft,
  Compass,
  Disc3,
  Heart,
  Library,
  Moon,
  ScanSearch,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { NavTab } from '../types/music';
import { usePlayerStore } from '../store/usePlayerStore';
import { resolveTheme } from '../utils/theme';
import { HugoLogo } from './HugoLogo';

interface NavigationProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  likedCount: number;
  onBackToWebsite?: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Compass }[] = [
  { id: 'feed', label: 'Feed', icon: Compass },
  { id: 'search', label: 'Search', icon: ScanSearch },
  { id: 'playlists', label: 'Playlists', icon: Library },
  { id: 'stats', label: 'Stats', icon: Activity },
  { id: 'lab', label: 'Lab', icon: Sparkles },
  { id: 'settings', label: 'Settings', icon: SlidersHorizontal },
];

export function Navigation({ activeTab, onSelectTab, likedCount, onBackToWebsite }: NavigationProps) {
  const theme = usePlayerStore((s) => s.theme);
  const setTheme = usePlayerStore((s) => s.setTheme);
  const resolvedTheme = resolveTheme(theme);
  const isLight = resolvedTheme === 'light';
  const toggleTheme = () => setTheme(isLight ? 'dark' : 'light');

  return (
    <>
      {/* Desktop Left Rail (> 900px) */}
      <aside
        className="hidden min-[901px]:flex flex-col w-[248px] shrink-0 border-r border-[var(--border)] bg-[var(--surface)]/65 backdrop-blur-xl px-4 py-6 justify-between sticky top-0 h-dvh"
        aria-label="Primary navigation"
      >
        <div>
          <div className="flex items-center gap-3 px-2 mb-8">
            <HugoLogo size={36} className="rounded-lg" />
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display-serif text-3xl tracking-tight leading-none">
                  Hugo
                </span>
                <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--muted)]">
                  MUSIC
                </span>
              </div>
              <div className="text-[11px] text-[var(--muted)] mt-1 flex items-center gap-1">
                <Disc3 className="w-3 h-3 text-[var(--accent)]" aria-hidden="true" />
                Web Player
              </div>
            </div>
          </div>

          <nav className="flex flex-col gap-1.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[48px] w-full flex items-center justify-between px-4 rounded-[18px] text-[15px] font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[var(--accent)] text-[var(--on-accent)] shadow-sm'
                      : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-raised)]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                  {id === 'playlists' && likedCount > 0 && (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-[var(--on-accent)]/15 text-[var(--on-accent)]'
                          : 'bg-[var(--surface-raised)] text-[var(--text)]'
                      }`}
                    >
                      <Heart className="w-3 h-3 fill-current" aria-hidden="true" />
                      {likedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5">
          <div className="rounded-[20px] bg-[var(--surface-raised)]/70 border border-[var(--border)] p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Audio Engine</div>
            <div className="text-sm font-semibold mt-1">HTML5 + 5-Band EQ</div>
            <div className="text-xs text-[var(--muted)] mt-1">Web Audio biquad chain active</div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
            className="min-h-[48px] w-full flex items-center justify-between px-4 rounded-[18px] text-sm font-semibold text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-raised)] border border-[var(--border)] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              {isLight ? (
                <Moon className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Sun className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isLight ? 'Dark Mode' : 'Light Mode'}</span>
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
              {resolvedTheme}
            </span>
          </button>

          {onBackToWebsite && (
            <button
              type="button"
              onClick={onBackToWebsite}
              className="min-h-[48px] w-full flex items-center gap-2.5 px-4 rounded-[18px] text-sm font-semibold text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-raised)] border border-[var(--border)] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Hugo Music Website</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Bottom Navigation (<= 900px) */}
      <nav
        className="min-[901px]:hidden fixed bottom-0 inset-x-0 z-30 glass-bar border-t px-2 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))]"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-6 gap-1 max-w-lg mx-auto">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-label={label}
                aria-current={isActive ? 'page' : undefined}
                className="min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-[16px] px-1 py-1 transition-colors cursor-pointer"
              >
                <span
                  className={`flex items-center justify-center w-12 h-7 rounded-full transition-all ${
                    isActive
                      ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                      : 'text-[var(--muted)]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
                <span
                  className={`text-[11px] leading-none font-semibold ${
                    isActive ? 'text-[var(--text)]' : 'text-[var(--muted)]'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
