import { useState } from 'react';
import { X, MessageSquare } from 'lucide-react';
import type { ProjectItem } from '../types/portfolio';

interface PortfolioShowcaseProps {
  projects: ProjectItem[];
  onAskAboutProject: (projectTitle: string) => void;
}

export function PortfolioShowcase({
  projects,
  onAskAboutProject,
}: PortfolioShowcaseProps) {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  return (
    <section id="projects" className="bg-[#10151C] w-full">
      <div className="mx-auto max-w-[1280px] px-6 md:px-20 pt-[46px] pb-[64px] flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[12px] leading-[16px] text-[#D3FA83]">
            03 / SELECTED WORK
          </span>
          <h2 className="text-[34px] md:text-[41px] font-semibold leading-[1.17] tracking-[-0.0439em] text-[#F0F3EF]">
            Projects
          </h2>
          <p className="text-[15px] font-normal leading-[24px] text-[#ADB8C0]">
            Four applied AI systems spanning digital pathology, industrial vision, biometric verification, and tabular anomaly detection.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((project) => (
            <article
              key={project.id}
              className="rounded-[10px] border border-[#303945] bg-[#151B23] px-6 py-[23px] flex flex-col gap-4 hover:border-[#465364] transition-colors"
            >
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 font-mono text-[12px] leading-[16px]">
                  <span className="text-[#D3FA83]">{project.index}</span>
                  <span className="text-[#ADB8C0]">/ {project.category}</span>
                </div>
                {project.metrics[0] && (
                  <span className="font-mono text-[11px] leading-[14px] text-[#D3FA83] bg-[#202934] px-2 py-1 rounded-[4px]">
                    {project.metrics[0].label}: {project.metrics[0].value}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5 flex-1">
                <h3 className="text-[24px] font-semibold leading-[30px] text-[#F0F3EF]">
                  {project.title}
                </h3>
                <p className="text-[14px] font-normal leading-[22px] text-[#ADB8C0]">
                  {project.summary}
                </p>
              </div>

              <div className="flex flex-wrap gap-[7px]">
                {project.topics.map((topic) => (
                  <span
                    key={topic}
                    className="rounded-[4px] bg-[#202934] px-2 py-[5px] font-mono text-[11px] leading-[14px] text-[#ADB8C0]"
                  >
                    {topic}
                  </span>
                ))}
              </div>

              <div className="h-px w-full bg-[#303945]" />

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelectedProject(project)}
                  className="text-[13px] font-semibold leading-[17px] text-[#D3FA83] hover:underline cursor-pointer"
                >
                  Explore case study →
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Case Study Detail Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="w-full max-w-2xl rounded-[10px] border border-[#303945] bg-[#151B23] p-6 md:p-8 flex flex-col gap-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[12px] text-[#D3FA83]">
                  {selectedProject.index} / {selectedProject.category}
                </span>
                <h3 className="text-[24px] font-semibold text-[#F0F3EF]">
                  {selectedProject.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close case study"
                className="rounded-[6px] border border-[#303945] p-1.5 text-[#ADB8C0] hover:text-[#F0F3EF] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-[15px] leading-[24px] text-[#ADB8C0]">
              {selectedProject.details}
            </p>

            <div className="grid grid-cols-2 gap-3">
              {selectedProject.metrics.map((m) => (
                <div
                  key={m.label}
                  className="rounded-[6px] border border-[#303945] bg-[#0E1115] px-4 py-3"
                >
                  <div className="font-mono text-[11px] text-[#ADB8C0]">{m.label}</div>
                  <div className="font-mono text-[18px] font-medium text-[#D3FA83] mt-0.5">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {selectedProject.topics.map((topic) => (
                <span
                  key={topic}
                  className="rounded-[4px] bg-[#202934] px-2.5 py-1 font-mono text-[11px] text-[#ADB8C0]"
                >
                  {topic}
                </span>
              ))}
            </div>

            <div className="h-px w-full bg-[#303945]" />

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="rounded-[6px] border border-[#303945] px-4 py-2 text-[13px] text-[#F0F3EF] hover:border-[#ADB8C0] cursor-pointer"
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
                className="inline-flex items-center gap-2 rounded-[6px] bg-[#D3FA83] px-4 py-2 text-[13px] font-semibold text-[#10151C] hover:brightness-95 cursor-pointer"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Ask RAG Agent about this</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
