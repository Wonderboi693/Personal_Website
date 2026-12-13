import { Terminal } from 'lucide-react';
import type { ProfileConfig } from '../types/portfolio';

interface NavbarProps {
  profile: ProfileConfig;
  backendSource: 'live' | 'fallback';
  onOpenAssistant: () => void;
}

const NAV_LINKS = [
  { label: 'Overview', href: '#overview' },
  { label: 'Education', href: '#education' },
  { label: 'Projects', href: '#projects' },
  { label: 'Technical skills', href: '#skills' },
  { label: 'Writing', href: '#writing' },
  { label: 'Contact', href: '#contact' },
];

export function Navbar({ profile, backendSource, onOpenAssistant }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#0E1115]/90 backdrop-blur-md">
      <div className="mx-auto max-w-[1280px] px-6 md:px-20">
        <div className="flex flex-wrap items-center justify-between gap-4 py-[23px]">
          <a href="#overview" className="flex items-center gap-3 group">
            <span className="inline-flex items-center justify-center rounded-[5px] bg-[#D3FA83] px-2 py-[5px] font-mono text-[13px] leading-[17px] text-[#10151C] font-medium">
              {profile.monogram}
            </span>
            <span className="text-[15px] font-semibold leading-[20px] text-[#F0F3EF] group-hover:text-[#D3FA83] transition-colors">
              {profile.brand}
            </span>
          </a>

          <nav className="hidden lg:flex items-center gap-[25px]">
            {NAV_LINKS.map((link, idx) => (
              <a
                key={link.href}
                href={link.href}
                className={`font-mono text-[13px] leading-[17px] transition-colors hover:text-[#D3FA83] ${
                  idx === 0 ? 'text-[#F0F3EF]' : 'text-[#ADB8C0]'
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            onClick={onOpenAssistant}
            className="inline-flex items-center gap-2 rounded-[6px] border border-[#303945] bg-[#151B23] px-3.5 py-2 font-mono text-[12px] leading-[16px] text-[#F0F3EF] hover:border-[#D3FA83] hover:text-[#D3FA83] transition-colors cursor-pointer"
          >
            <Terminal className="h-3.5 w-3.5 text-[#D3FA83]" />
            <span>Ask RAG Agent</span>
            <span
              title={
                backendSource === 'live'
                  ? 'Connected to localhost:8000'
                  : 'Using local typed fallback'
              }
              className={`h-2 w-2 rounded-full ${
                backendSource === 'live' ? 'bg-[#D3FA83]' : 'bg-amber-400'
              }`}
            />
          </button>
        </div>
        <div className="h-px w-full bg-[#303945]" />
      </div>
    </header>
  );
}
