import { Terminal } from 'lucide-react';
import type { ProfileConfig } from '../types/portfolio';

interface NavbarProps {
  profile: ProfileConfig;
  backendSource: 'live' | 'fallback';
  onOpenAssistant: () => void;
}

const NAV_LINKS = [
  { label: 'Overview', href: '#overview' },
  { label: 'Projects', href: '#projects' },
  { label: 'Stack', href: '#skills' },
  { label: 'Notes', href: '#writing' },
  { label: 'Contact', href: '#contact' },
];

export function Navbar({ profile, backendSource, onOpenAssistant }: NavbarProps) {
  return (
    <header className="paper-nav sticky top-0 z-30">
      <div className="mx-auto flex max-w-[1140px] items-center justify-between gap-4 px-5 py-3.5 md:px-10 md:py-4">
        <a href="#overview" className="flex items-center gap-2.5 group min-w-0">
          <span className="inline-flex shrink-0 items-center justify-center rounded-[3px] border border-slate-blue/25 bg-pastel px-2 py-1 font-mono text-[11px] font-medium leading-none text-ink">
            {profile.monogram}
          </span>
          <span className="font-display truncate text-[17px] md:text-[18px] font-medium tracking-[-0.015em] text-ink group-hover:text-slate-blue transition-colors">
            {profile.brand}
          </span>
        </a>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-5 lg:gap-7">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="font-mono text-[12px] text-ink-muted hover:text-slate-blue underline-offset-4 hover:underline decoration-pastel transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <button
          type="button"
          onClick={onOpenAssistant}
          title={backendSource === 'live' ? 'Open assistant' : 'Open assistant (local fallback)'}
          className="inline-flex shrink-0 items-center gap-2 rounded-[4px] border border-slate-blue/35 bg-white/85 px-3 py-1.5 font-mono text-[12px] font-medium text-slate-blue hover:border-slate-blue hover:bg-ice hover:text-ink transition-colors cursor-pointer"
        >
          <Terminal className="h-3.5 w-3.5 text-slate-blue" />
          <span>Ask</span>
        </button>
      </div>

      {/* Compact mobile jump nav */}
      <nav
        aria-label="Section links"
        className="flex md:hidden items-center gap-5 overflow-x-auto border-t border-hairline px-5 py-2"
      >
        {NAV_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="shrink-0 font-mono text-[11px] text-ink-muted hover:text-slate-blue transition-colors"
          >
            {link.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
