import type { ContactConfig } from '../types/portfolio';

interface ContactFooterProps {
  contact: ContactConfig;
}

export function ContactFooter({ contact }: ContactFooterProps) {
  return (
    <footer id="contact" className="mx-auto max-w-[1280px] px-6 md:px-20">
      <div className="h-px w-full bg-[#303945]" />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pt-[30px] pb-[38px]">
        <div className="flex flex-col gap-[7px]">
          <span className="font-mono text-[12px] leading-[16px] text-[#D3FA83]">
            {contact.eyebrow}
          </span>
          <h2 className="text-[24px] sm:text-[28px] font-semibold leading-[36px] text-[#F0F3EF]">
            {contact.heading}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-[22px]">
          {contact.links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target={link.href.startsWith('http') ? '_blank' : undefined}
              rel={link.href.startsWith('http') ? 'noreferrer' : undefined}
              className="font-mono text-[13px] leading-[17px] text-[#F0F3EF] hover:text-[#D3FA83] transition-colors"
            >
              {link.label} ↗
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
