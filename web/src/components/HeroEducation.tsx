import { Terminal } from 'lucide-react';
import type { ContactLink, EducationConfig, ProfileConfig } from '../types/portfolio';

interface HeroEducationProps {
  profile: ProfileConfig;
  education: EducationConfig;
  contactLinks: ContactLink[];
  projectCount: number;
  onOpenAssistant: () => void;
}

export function HeroEducation({
  profile,
  education,
  contactLinks,
  projectCount,
  onOpenAssistant,
}: HeroEducationProps) {
  const githubLink = contactLinks.find((link) => link.href.includes('github.com'));

  return (
    <section
      id="overview"
      className="mx-auto max-w-[1140px] px-5 pt-12 pb-12 md:px-10 md:pt-20 md:pb-16"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end lg:gap-12">
        {/* Left: Editorial Masthead */}
        <div className="flex flex-col gap-4 lg:col-span-7 xl:col-span-8">
          <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.06em] text-slate-blue">
            <span>{profile.eyebrow}</span>
            <span className="h-px w-8 bg-pastel" aria-hidden="true" />
            <span className="text-sage-ink font-medium">{projectCount} VERIFIED SYSTEMS</span>
          </div>

          <h1 className="font-display text-[42px] sm:text-[56px] lg:text-[66px] font-medium leading-[1.02] tracking-[-0.03em] text-ink">
            {profile.name}
          </h1>

          <p className="font-display italic text-[20px] sm:text-[24px] font-normal leading-[1.35] text-slate-blue">
            {profile.role}
          </p>

          <p className="max-w-[58ch] text-[16.5px] sm:text-[17px] leading-[1.7] text-ink-body">
            {profile.summary}
          </p>

          <div className="flex flex-wrap items-center gap-5 pt-3">
            <button
              type="button"
              onClick={onOpenAssistant}
              className="inline-flex items-center gap-2 rounded-[4px] border border-slate-blue/40 bg-pastel px-4 py-2.5 font-mono text-[12px] font-medium text-ink hover:border-slate-blue hover:bg-slate-blue hover:text-white transition-colors cursor-pointer"
            >
              <Terminal className="h-3.5 w-3.5" />
              <span>Ask</span>
            </button>

            <a
              href="#projects"
              className="font-mono text-[12px] font-medium text-slate-blue underline decoration-pastel underline-offset-4 hover:decoration-slate-blue transition-colors"
            >
              {profile.primary_cta} ({projectCount}) ↓
            </a>

            <a
              href="#skills"
              className="font-mono text-[12px] text-ink-muted hover:text-slate-blue transition-colors"
            >
              {profile.secondary_cta}
            </a>
          </div>
        </div>

        {/* Right: Structured Resume Vitals Card */}
        <aside
          id="education"
          className="paper-surface rounded-[6px] border-t-2 border-t-pastel p-6 lg:col-span-5 xl:col-span-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-hairline">
            <span className="font-mono text-[11px] tracking-[0.05em] text-slate-blue font-medium">
              {education.eyebrow}
            </span>
            <span className="rounded-[3px] border border-sage bg-sage/35 px-1.5 py-0.5 font-mono text-[10px] font-medium text-sage-ink">
              CV INDEXED
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-1.5">
            <h2 className="font-display text-[20px] font-medium leading-[1.3] text-ink">
              {education.degree}
            </h2>
            <p className="text-[15px] leading-[1.55] text-ink-body">
              {education.institution}
            </p>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-hairline pt-4 font-mono text-[12px]">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-[11px] text-lavender-ink">TIMELINE</dt>
              <dd className="text-right text-ink">{education.period.replace('Expected Graduation: ', 'Grad. ')}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-[11px] text-peach-ink">RETRIEVAL</dt>
              <dd className="text-right text-ink">pgvector · FastAPI</dd>
            </div>
            {githubLink && (
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[11px] text-slate-blue">CODE</dt>
                <dd className="text-right">
                  <a
                    href={githubLink.href}
                    target="_blank"
                    rel="noreferrer"
                    className="text-slate-blue underline decoration-pastel underline-offset-4 hover:decoration-slate-blue transition-colors"
                  >
                    {githubLink.label} ↗
                  </a>
                </dd>
              </div>
            )}
          </dl>
        </aside>
      </div>
    </section>
  );
}
