import { Fragment, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { X, ShieldCheck, Play, Sparkles } from 'lucide-react';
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
  { label: 'SmartFM & TBRGS', slug: 'smartfm-tbrgs' },
];

export function EngineeringReportsHub({ reports }: EngineeringReportsHubProps) {
  const [activeReport, setActiveReport] = useState<EngineeringReport | null>(null);
  const [activeTab, setActiveTab] = useState<'notes' | 'studio'>('notes');
  const [selectedSlug, setSelectedSlug] = useState(REPORT_PROJECTS[0].slug);
  const [workflowLoading, setWorkflowLoading] = useState(false);
  const [workflowError, setWorkflowError] = useState<string | null>(null);
  const [workflowOutput, setWorkflowOutput] = useState<WorkflowReportResponse | null>(null);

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
    <section id="writing" className="mx-auto max-w-[1280px] px-6 md:px-20 pt-[57px] pb-[60px] flex flex-col gap-[25px]">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[12px] leading-[16px] text-[#D3FA83]">
            05 / WRITING
          </span>
          <h2 className="text-[34px] md:text-[41px] font-semibold leading-[1.17] tracking-[-0.0439em] text-[#F0F3EF]">
            Engineering notes
          </h2>
          <p className="text-[15px] font-normal leading-[24px] text-[#ADB8C0]">
            The decisions, configurations, and progress behind the projects — audited by the Independent Reviewer.
          </p>
        </div>

        <div className="inline-flex rounded-[6px] border border-[#303945] bg-[#151B23] p-1 self-start">
          <button
            type="button"
            onClick={() => setActiveTab('notes')}
            className={`rounded-[4px] px-3 py-1.5 font-mono text-[11px] transition-colors cursor-pointer ${
              activeTab === 'notes'
                ? 'bg-[#D3FA83] text-[#10151C] font-semibold'
                : 'text-[#ADB8C0] hover:text-[#F0F3EF]'
            }`}
          >
            Published Notes
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            className={`inline-flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 font-mono text-[11px] transition-colors cursor-pointer ${
              activeTab === 'studio'
                ? 'bg-[#D3FA83] text-[#10151C] font-semibold'
                : 'text-[#ADB8C0] hover:text-[#F0F3EF]'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            Workflows Studio
          </button>
        </div>
      </div>

      {activeTab === 'studio' ? (
        <div className="rounded-[10px] border border-[#303945] bg-[#151B23] p-6 flex flex-col gap-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={workflowLoading}
                onClick={runWeekly}
                className="inline-flex items-center gap-2 rounded-[6px] bg-[#D3FA83] px-4 py-2 font-mono text-[12px] font-semibold text-[#10151C] hover:brightness-95 disabled:opacity-40 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                Weekly Engineering Report
              </button>

              <div className="flex items-center gap-2">
                <select
                  value={selectedSlug}
                  onChange={(e) => setSelectedSlug(e.target.value)}
                  className="rounded-[6px] border border-[#303945] bg-[#0E1115] px-3 py-2 font-mono text-[12px] text-[#F0F3EF] focus:border-[#D3FA83] focus:outline-none"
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
                  className="inline-flex items-center gap-2 rounded-[6px] border border-[#303945] bg-[#202934] px-4 py-2 font-mono text-[12px] text-[#F0F3EF] hover:border-[#D3FA83] hover:text-[#D3FA83] disabled:opacity-40 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  Technical Architecture Report
                </button>
              </div>
            </div>

            {workflowLoading && (
              <span className="font-mono text-[12px] text-[#D3FA83] animate-pulse">
                Running synthesis + Independent Reviewer gate...
              </span>
            )}
          </div>

          {workflowError && (
            <div className="rounded-[8px] border border-red-400/40 bg-red-400/10 px-4 py-3 font-mono text-[12px] text-red-200">
              {workflowError}
            </div>
          )}

          {workflowOutput && (
            <div className="rounded-[8px] border border-[#303945] bg-[#0E1115] p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#303945] pb-3">
                <div className="flex items-center gap-2 font-mono text-[12px] text-[#F0F3EF]">
                  <span className="text-[#D3FA83]">{workflowOutput.filename}</span>
                  <span className="text-[#ADB8C0]">·</span>
                  <span className="text-[#ADB8C0]">
                    {workflowOutput.saved ? 'SAVED TO REPORTS' : 'NOT SAVED'}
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
                <ul className="list-disc pl-5 font-mono text-[12px] text-red-300 space-y-1">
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
        <div className="rounded-[10px] border border-[#303945] bg-[#151B23] overflow-hidden">
        {reports.map((report, idx) => (
          <Fragment key={report.id}>
            {idx > 0 && <div className="h-px w-full bg-[#303945]" />}
            <button
              type="button"
              onClick={() => setActiveReport(report)}
              className="w-full text-left flex flex-col md:flex-row md:items-center gap-3 md:gap-[18px] px-[22px] py-4 hover:bg-[#1B222C] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-[18px] shrink-0">
                <span className="font-mono text-[11px] leading-[14px] text-[#ADB8C0]">
                  {report.index}
                </span>
                <span className="w-[72px] font-mono text-[11px] leading-[14px] text-[#D3FA83]">
                  {report.tag}
                </span>
              </div>

              <div className="flex-1 flex flex-col gap-[3px]">
                <span className="text-[16px] font-semibold leading-[21px] text-[#F0F3EF]">
                  {report.title}
                </span>
                <span className="text-[13px] font-normal leading-[17px] text-[#ADB8C0]">
                  {report.summary}
                </span>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                <ReviewerBadge reviewer={report.reviewer} compact />
                <span className="font-mono text-[16px] leading-[21px] text-[#D3FA83]">
                  →
                </span>
              </div>
            </button>
          </Fragment>
        ))}
        </div>
      )}

      {/* Report Reader Modal */}
      {activeReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setActiveReport(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[88vh] rounded-[10px] border border-[#303945] bg-[#151B23] flex flex-col shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#303945] px-6 py-5">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2.5 font-mono text-[11px] text-[#ADB8C0]">
                  <span className="text-[#D3FA83]">{activeReport.tag}</span>
                  <span>·</span>
                  <span>{activeReport.date}</span>
                </div>
                <h3 className="text-[22px] font-semibold text-[#F0F3EF]">
                  {activeReport.title}
                </h3>
                <ReviewerBadge reviewer={activeReport.reviewer} />
              </div>

              <button
                type="button"
                onClick={() => setActiveReport(null)}
                aria-label="Close report"
                className="rounded-[6px] border border-[#303945] p-1.5 text-[#ADB8C0] hover:text-[#F0F3EF] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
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

              {/* Independent Reviewer Audit Box (GEMINI.md Section 15) */}
              <div className="rounded-[8px] border border-[#303945] bg-[#0E1115] p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 font-mono text-[12px] text-[#D3FA83]">
                    <ShieldCheck className="h-4 w-4" />
                    <span>INDEPENDENT REVIEWER AUDIT (SECTION 15)</span>
                  </div>
                  <span className="font-mono text-[11px] text-[#ADB8C0]">
                    next_step: {activeReport.reviewer.recommended_next_step}
                  </span>
                </div>

                {activeReport.reviewer.evidence_checked.length > 0 && (
                  <div>
                    <div className="font-mono text-[11px] text-[#ADB8C0] mb-1">
                      evidence_checked
                    </div>
                    <ul className="list-disc pl-5 text-[13px] text-[#F0F3EF] space-y-0.5">
                      {activeReport.reviewer.evidence_checked.map((ev) => (
                        <li key={ev}>{ev}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeReport.reviewer.non_blocking_issues.length > 0 && (
                  <div>
                    <div className="font-mono text-[11px] text-amber-300 mb-1">
                      non_blocking_issues
                    </div>
                    <ul className="list-disc pl-5 text-[13px] text-[#ADB8C0] space-y-0.5">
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
