import { DEMO_MODE, DEMO_MODEL, REPO_URL } from '@/lib/demo';

/** Banner height in demo mode; root layout.tsx sets --demo-banner-h to it. */
export const DEMO_BANNER_HEIGHT = '2.25rem';

/** One line across the top of every page in the read-only demo. */
export default function DemoBanner() {
  if (!DEMO_MODE) return null;
  return (
    <div
      role="note"
      className="fixed inset-x-0 top-0 z-[60] flex h-[var(--demo-banner-h)] items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap bg-stone-900 px-3 text-xs text-stone-100 sm:text-sm"
      style={{ fontFamily: 'Avenir, Helvetica, sans-serif' }}
    >
      <span className="font-medium">Read-only demo</span>
      <span className="hidden text-stone-400 md:inline">
        · Generated in advance with {DEMO_MODEL}
      </span>
      <span className="text-stone-400">·</span>
      <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="truncate underline underline-offset-2 hover:text-white">
        <span className="hidden sm:inline">Run it yourself to use your own videos</span>
        <span className="sm:hidden">Run it yourself</span> →
      </a>
    </div>
  );
}
