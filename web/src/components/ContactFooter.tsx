import type { ContactConfig } from '../types/portfolio';

interface ContactFooterProps {
  contact: ContactConfig;
}

export function ContactFooter({ contact }: ContactFooterProps) {
  return (
    <footer id="contact" className="mt-6 border-t border-hairline">
      <div className="mx-auto flex max-w-[1140px] flex-col justify-between gap-6 px-5 py-12 sm:flex-row sm:items-end md:px-10">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.06em] text-slate-blue">
            <span>{contact.eyebrow}</span>
            <span className="h-px w-8 bg-pastel" aria-hidden="true" />
          </div>
          <h2 className="font-display text-[26px] font-medium tracking-[-0.015em] text-ink">
            {contact.heading}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          {contact.links.map((link) => {
            const isExternal = link.href.startsWith('http');
            return (
              <a
                key={link.label}
                href={link.href}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noreferrer' : undefined}
                className="font-mono text-[13px] font-medium text-slate-blue underline decoration-pastel underline-offset-4 hover:decoration-slate-blue transition-colors"
              >
                {link.label}
                {isExternal ? ' ↗' : ''}
              </a>
            );
          })}
          <a
            href="#overview"
            className="font-mono text-[12px] text-ink-muted hover:text-slate-blue transition-colors"
          >
            Top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
