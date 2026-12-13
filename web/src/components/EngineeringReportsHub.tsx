import { Fragment, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { X, ShieldCheck } from 'lucide-react';
import type { EngineeringReport } from '../types/portfolio';
import { MermaidDiagram } from './MermaidDiagram';
import { ReviewerBadge } from './ReviewerBadge';

interface EngineeringReportsHubProps {
  reports: EngineeringReport[];
}

export function EngineeringReportsHub({ reports }: EngineeringReportsHubProps) {
  const [activeReport, setActiveReport] = useState<EngineeringReport | null>(null);

  return (
    <section id="writing" className="mx-auto max-w-[1280px] px-6 md:px-20 pt-[57px] pb-[60px] flex flex-col gap-[25px]">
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
