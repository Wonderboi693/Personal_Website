import { useEffect, useState } from 'react';
import { X, Terminal } from 'lucide-react';
import type { ProjectItem } from '../types/portfolio';

interface PortfolioShowcaseProps {
  projects: ProjectItem[];
  onAskAboutProject: (projectTitle: string) => void;
}

const CATEGORY_ACCENTS = [
  'border-lavender bg-lavender/35 text-lavender-ink',
  'border-pastel bg-ice/75 text-slate-blue',
  'border-peach bg-peach/35 text-peach-ink',
  'border-sand bg-sand/50 text-sand-ink',
] as const;

export function PortfolioShowcase({
  projects,
  onAskAboutProject,
}: PortfolioShowcaseProps) {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  useEffect(() => {
    if (!selectedProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProject(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedProject]);

  const selectedIndex = selectedProject
    ? Math.max(0, projects.findIndex((p) => p.id === selectedProject.id))
    : 0;

  return (
    <section id="projects" className="w-full">
      <div className="mx-auto max-w-[1140px] px-5 py-12 md:px-10 md:py-16">
        <div className="mb-8 flex flex-col gap-2">
          <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.06em] text-slate-blue">
            <span>03 / PROJECTS</span>
            <span className="h-px w-8 bg-pastel" aria-hidden="true" />
          </div>
          <h2 className="font-display text-[34px] md:text-[42px] font-medium leading-[1.1] tracking-[-0.025em] text-ink">
            Selected work
          </h2>
          <p className="max-w-[60ch] text-[16px] leading-[1.65] text-ink-body">
            Four applied AI systems covering citation-grounded RAG, industrial vision, biometric anti-spoofing, and multi-agent vehicle routing.
          </p>
        </div>

        {/* Structured Editorial Project Ledger */}
        <div className="paper-surface divide-y divide-hairline rounded-[6px] overflow-hidden">
          {projects.map((project, idx) => {
            const categoryTone = CATEGORY_ACCENTS[idx % CATEGORY_ACCENTS.length];
            return (
              <article
                key={project.id}
                className="group grid grid-cols-1 gap-6 px-5 py-8 md:px-8 md:py-9 lg:grid-cols-12 lg:gap-10 hover:bg-white/60 transition-colors"
              >
                {/* Left metadata & title */}
                <div className="flex flex-col gap-3 lg:col-span-5">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-[0.03em]">
                    <span className="text-slate-blue">{project.index}</span>
                    <span
                      className={`rounded-[3px] border px-2 py-0.5 font-medium ${categoryTone}`}
                    >
                      {project.category}
                    </span>
                  </div>

                  <h3 className="font-display text-[26px] md:text-[28px] font-medium leading-[1.2] tracking-[-0.02em] text-ink">
                    {project.title}
                  </h3>

                  <p className="font-mono text-[11px] leading-[1.65] text-ink-muted">
                    {project.topics.join(' · ')}
                  </p>

                  <div className="flex flex-wrap items-center gap-5 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className="font-mono text-[12px] font-medium text-slate-blue underline decoration-pastel underline-offset-4 hover:decoration-slate-blue cursor-pointer"
                    >
                      Case study →
                    </button>
                    <button
                      type="button"
                      onClick={() => onAskAboutProject(project.title)}
                      className="inline-flex items-center gap-1.5 font-mono text-[12px] text-ink-muted hover:text-slate-blue transition-colors cursor-pointer"
                    >
                      <Terminal className="h-3 w-3 text-slate-blue" />
                      <span>Ask</span>
                    </button>
                  </div>
                </div>

                {/* Right summary & metric callouts */}
                <div className="flex flex-col justify-between gap-5 lg:col-span-7">
                  <p className="text-[16px] leading-[1.7] text-ink-body">
                    {project.summary}
                  </p>

                  {project.metrics.length > 0 && (
                    <dl className="paper-subsurface grid grid-cols-1 gap-4 rounded-[4px] px-4 py-4 sm:grid-cols-3">
                      {project.metrics.map((m, mIdx) => (
                        <div
                          key={m.label}
                          className={`min-w-0 border-l-2 pl-3 ${
                            mIdx === 0 ? 'border-peach' : 'border-ice'
                          }`}
                        >
                          <dt
                            className={`font-mono text-[11px] ${
                              mIdx === 0 ? 'text-peach-ink font-medium' : 'text-slate-blue'
                            }`}
                          >
                            {m.label}
                          </dt>
                          <dd className="mt-1 font-mono text-[13px] font-medium text-ink break-words">
                            {m.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Case Study Detail Modal */}
      {selectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedProject.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/45 p-4"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="paper-surface-strong flex max-h-[88vh] w-full max-w-2xl flex-col overflow-y-auto rounded-[6px] p-6 md:p-8 gap-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <span className="text-slate-blue">{selectedProject.index}</span>
                  <span
                    className={`rounded-[3px] border px-2 py-0.5 font-medium ${
                      CATEGORY_ACCENTS[selectedIndex % CATEGORY_ACCENTS.length]
                    }`}
                  >
                    {selectedProject.category}
                  </span>
                </div>
                <h3 className="font-display text-[28px] font-medium leading-[1.2] tracking-[-0.02em] text-ink">
                  {selectedProject.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close"
                className="rounded-[4px] border border-ice p-1.5 text-slate-blue hover:bg-ice hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-[16px] leading-[1.72] text-ink-body">
              {selectedProject.details}
            </p>

            <dl className="paper-subsurface grid grid-cols-1 gap-4 rounded-[4px] p-4 sm:grid-cols-3">
              {selectedProject.metrics.map((m, mIdx) => (
                <div
                  key={m.label}
                  className={`border-l-2 pl-3 ${
                    mIdx === 0 ? 'border-peach' : 'border-ice'
                  }`}
                >
                  <dt
                    className={`font-mono text-[11px] ${
                      mIdx === 0 ? 'text-peach-ink font-medium' : 'text-slate-blue'
                    }`}
                  >
                    {m.label}
                  </dt>
                  <dd className="mt-1 font-mono text-[13px] font-medium text-ink">
                    {m.value}
                  </dd>
                </div>
              ))}
            </dl>

            <p className="font-mono text-[12px] leading-[1.65] text-ink-muted">
              {selectedProject.topics.join(' · ')}
            </p>

            <div className="flex items-center justify-end gap-3 border-t border-ice pt-4">
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="rounded-[4px] border border-ice px-3.5 py-2 font-mono text-[12px] text-ink-muted hover:border-slate-blue hover:text-ink cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const title = selectedProject.title;
                  setSelectedProject(null);
                  onAskAboutProject(title);
                }}
                className="inline-flex items-center gap-2 rounded-[4px] border border-slate-blue/40 bg-pastel px-4 py-2 font-mono text-[12px] font-medium text-ink hover:bg-slate-blue hover:text-white transition-colors cursor-pointer"
              >
                <Terminal className="h-3.5 w-3.5" />
                <span>Ask</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
