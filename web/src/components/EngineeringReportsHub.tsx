import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { X, Play } from 'lucide-react';
import { postTechnicalReport, postWeeklyReport } from '../lib/api';
import type { EngineeringReport, WorkflowReportResponse } from '../types/portfolio';
import { MermaidDiagram } from './MermaidDiagram';
import { ReviewerBadge } from './ReviewerBadge';

interface EngineeringReportsHubProps {
  reports: EngineeringReport[];
}

const REPORT_PROJECTS = [
  { label: 'SwinPath', slug: 'swinpath' },
  { label: 'Metallic Defect Detection', slug: 'metallic-surface-defect' },
  { label: 'Biometric Verification', slug: 'biometric-attendance' },
  { label: 'COS30018 Vehicle Routing', slug: 'smartfm-tbrgs' },
];

const TAG_STYLES: Record<EngineeringReport['tag'], string> = {
  CONFIG: 'border-pastel bg-ice/75 text-slate-blue',
  REPORT: 'border-lavender bg-lavender/35 text-lavender-ink',
  WEEKLY: 'border-sand bg-sand/50 text-sand-ink',
};

export function EngineeringReportsHub({ reports }: EngineeringReportsHubProps) {
  const [activeReport, setActiveReport] = useState<EngineeringReport | null>(null);
  const [activeTab, setActiveTab] = useState<'notes' | 'studio'>('notes');
  const [selectedSlug, setSelectedSlug] = useState(REPORT_PROJECTS[0].slug);
  const [workflowLoading, setWorkflowLoading] = useState(false);
  const [workflowError, setWorkflowError] = useState<string | null>(null);
  const [workflowOutput, setWorkflowOutput] = useState<WorkflowReportResponse | null>(null);

  useEffect(() => {
    if (!activeReport) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveReport(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeReport]);

  const runWeekly = async () => {
    setWorkflowLoading(true);
    setWorkflowError(null);
    try {
      const res = await postWeeklyReport();
      setWorkflowOutput(res);
    } catch (err) {
      setWorkflowError(err instanceof Error ? err.message : 'Failed to generate weekly report');
    } finally {
      setWorkflowLoading(false);
    }
  };

  const runTechnical = async () => {
    setWorkflowLoading(true);
    setWorkflowError(null);
    try {
      const res = await postTechnicalReport(selectedSlug);
      setWorkflowOutput(res);
    } catch (err) {
      setWorkflowError(err instanceof Error ? err.message : 'Failed to generate technical report');
    } finally {
      setWorkflowLoading(false);
    }
  };

  return (
    <section id="writing" className="w-full">
      <div className="mx-auto max-w-[1140px] px-5 py-12 md:px-10 md:py-16 flex flex-col gap-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.06em] text-slate-blue">
              <span>05 / NOTES</span>
              <span className="h-px w-8 bg-pastel" aria-hidden="true" />
            </div>
            <h2 className="font-display text-[34px] md:text-[42px] font-medium leading-[1.1] tracking-[-0.025em] text-ink">
              Engineering notes
            </h2>
            <p className="max-w-[58ch] text-[16px] leading-[1.65] text-ink-body">
              Runbooks, trade-off notes, and weekly logs checked against repository evidence.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Engineering notes views"
            className="paper-surface inline-flex self-start rounded-[4px] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'notes'}
              onClick={() => setActiveTab('notes')}
              className={`rounded-[3px] px-3.5 py-1.5 font-mono text-[12px] transition-colors cursor-pointer ${
                activeTab === 'notes'
                  ? 'bg-pastel text-ink font-medium'
                  : 'text-ink-muted hover:text-slate-blue'
              }`}
            >
              Notes
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'studio'}
              onClick={() => setActiveTab('studio')}
              className={`rounded-[3px] px-3.5 py-1.5 font-mono text-[12px] transition-colors cursor-pointer ${
                activeTab === 'studio'
                  ? 'bg-pastel text-ink font-medium'
                  : 'text-ink-muted hover:text-slate-blue'
              }`}
            >
              Workflows
            </button>
          </div>
        </div>

        {activeTab === 'studio' ? (
          <div className="paper-surface rounded-[6px] p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={workflowLoading}
                  onClick={runWeekly}
                  className="inline-flex items-center gap-2 rounded-[4px] border border-slate-blue/40 bg-pastel px-3.5 py-2 font-mono text-[12px] font-medium text-ink hover:bg-slate-blue hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  Run weekly report
                </button>

                <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Project for technical report"
                  value={selectedSlug}
                  onChange={(e) => setSelectedSlug(e.target.value)}
                  className="max-w-full rounded-[4px] border border-hairline bg-white/90 px-3 py-2 font-mono text-[12px] text-ink focus:border-slate-blue"
                >
                    {REPORT_PROJECTS.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={workflowLoading}
                    onClick={runTechnical}
                    className="inline-flex items-center gap-2 rounded-[4px] border border-slate-blue bg-surface px-3.5 py-2 font-mono text-[12px] font-medium text-slate-blue hover:bg-ice hover:text-ink disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Run report
                  </button>
                </div>
              </div>

              {workflowLoading && (
                <span className="font-mono text-[12px] text-slate-blue">
                  Running report...
                </span>
              )}
            </div>

            {workflowError && (
              <div className="border-l-2 border-peach-ink bg-peach/30 px-4 py-2.5 font-mono text-[12px] text-peach-ink">
                {workflowError}
              </div>
            )}

            {workflowOutput && (
              <div className="border-t border-ice pt-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ice pb-3">
                  <div className="flex items-center gap-2 font-mono text-[12px] text-ink">
                    <span className="text-slate-blue font-medium">{workflowOutput.filename}</span>
                    <span className="text-ink-muted">·</span>
                    <span
                      className={
                        workflowOutput.saved
                          ? 'font-medium text-sage-ink'
                          : 'font-medium text-sand-ink'
                      }
                    >
                      {workflowOutput.saved ? 'saved' : 'not saved'}
                    </span>
                  </div>
                  <ReviewerBadge
                    reviewer={{
                      verdict: workflowOutput.verdict,
                      score: workflowOutput.score,
                      trace_id: workflowOutput.trace_id,
                      blocking_issues: workflowOutput.blocking_issues,
                      non_blocking_issues: [],
                      evidence_checked: [],
                      recommended_next_step:
                        workflowOutput.verdict === 'pass' ? 'accept' : 'revise',
                    }}
                  />
                </div>

                {workflowOutput.blocking_issues.length > 0 && (
                  <ul className="list-disc pl-5 font-mono text-[12px] text-peach-ink space-y-1">
                    {workflowOutput.blocking_issues.map((issue) => (
                      <li key={issue}>{issue}</li>
                    ))}
                  </ul>
                )}

                <div className="report-prose">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      code({ className, children, ...props }) {
                        const match = /language-(\w+)/.exec(className || '');
                        const codeText = String(children).replace(/\n$/, '');
                        if (match?.[1] === 'mermaid') {
                          return <MermaidDiagram chart={codeText} />;
                        }
                        return (
                          <code className={className} {...props}>
                            {children}
                          </code>
                        );
                      },
                    }}
                  >
                    {workflowOutput.markdown.replace(/^---[\s\S]*?---\s*/, '')}
                  </ReactMarkdown>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="paper-surface divide-y divide-hairline rounded-[6px] overflow-hidden">
            {reports.map((report) => (
              <button
                key={report.id}
                type="button"
                onClick={() => setActiveReport(report)}
                className="group w-full text-left flex flex-col md:flex-row md:items-center gap-2.5 md:gap-6 px-5 md:px-8 py-5 hover:bg-ice/35 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 shrink-0 font-mono text-[11px]">
                  <span className="text-ink-muted">{report.index}</span>
                  <span
                    className={`rounded-[3px] border px-2 py-0.5 font-medium ${
                      TAG_STYLES[report.tag]
                    }`}
                  >
                    {report.tag}
                  </span>
                </div>

                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <span className="font-display text-[19px] font-medium text-ink">
                    {report.title}
                  </span>
                  <span className="text-[15px] leading-[1.55] text-ink-body">
                    {report.summary}
                  </span>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                  <ReviewerBadge reviewer={report.reviewer} compact />
                  <span
                    className="font-mono text-[14px] text-slate-blue transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Report Reader Modal */}
      {activeReport && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeReport.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/45 p-4"
          onClick={() => setActiveReport(null)}
        >
          <div
            className="paper-surface-strong flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-[6px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-hairline px-6 py-5">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2 font-mono text-[11px] text-ink-muted">
                  <span
                    className={`rounded-[3px] border px-2 py-0.5 font-medium ${
                      TAG_STYLES[activeReport.tag]
                    }`}
                  >
                    {activeReport.tag}
                  </span>
                  <span>·</span>
                  <span>{activeReport.date}</span>
                </div>
                <h3 className="font-display text-[26px] font-medium tracking-[-0.015em] text-ink">
                  {activeReport.title}
                </h3>
                <ReviewerBadge reviewer={activeReport.reviewer} />
              </div>

              <button
                type="button"
                onClick={() => setActiveReport(null)}
                aria-label="Close"
                className="rounded-[4px] border border-ice p-1.5 text-slate-blue hover:bg-ice hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-6">
              <div className="report-prose">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({ className, children, ...props }) {
                      const match = /language-(\w+)/.exec(className || '');
                      const codeText = String(children).replace(/\n$/, '');
                      if (match?.[1] === 'mermaid') {
                        return <MermaidDiagram chart={codeText} />;
                      }
                      return (
                        <code className={className} {...props}>
                          {children}
                        </code>
                      );
                    },
                  }}
                >
                  {activeReport.markdown}
                </ReactMarkdown>
              </div>

              {/* Review Audit */}
              <div className="border-t border-ice pt-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[12px]">
                  <span className="font-medium text-slate-blue">Review audit</span>
                  <span className="text-ink-muted">
                    next_step: {activeReport.reviewer.recommended_next_step}
                  </span>
                </div>

                {activeReport.reviewer.evidence_checked.length > 0 && (
                  <div>
                    <div className="font-mono text-[11px] text-ink-muted mb-1">
                      evidence_checked
                    </div>
                    <ul className="list-disc pl-5 text-[15px] text-ink space-y-0.5">
                      {activeReport.reviewer.evidence_checked.map((ev) => (
                        <li key={ev}>{ev}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeReport.reviewer.non_blocking_issues.length > 0 && (
                  <div>
                    <div className="font-mono text-[11px] font-medium text-sand-ink mb-1">
                      non_blocking_issues
                    </div>
                    <ul className="list-disc pl-5 text-[15px] text-ink-body space-y-0.5">
                      {activeReport.reviewer.non_blocking_issues.map((issue) => (
                        <li key={issue}>{issue}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
