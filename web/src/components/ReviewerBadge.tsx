import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import type { ReviewerVerdict } from '../types/portfolio';

interface ReviewerBadgeProps {
  reviewer: ReviewerVerdict;
  compact?: boolean;
}

const VERDICT_STYLES = {
  pass: {
    pill: 'border-[#D3FA83]/40 bg-[#D3FA83]/10 text-[#D3FA83]',
    Icon: CheckCircle2,
  },
  uncertain: {
    pill: 'border-amber-400/40 bg-amber-400/10 text-amber-300',
    Icon: AlertTriangle,
  },
  fail: {
    pill: 'border-red-400/40 bg-red-400/10 text-red-300',
    Icon: XCircle,
  },
} as const;

export function ReviewerBadge({ reviewer, compact = false }: ReviewerBadgeProps) {
  const style = VERDICT_STYLES[reviewer.verdict];
  const Icon = style.Icon;

  return (
    <div className="inline-flex flex-wrap items-center gap-2 font-mono text-[11px] leading-[14px]">
      <span
        className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-1 uppercase ${style.pill}`}
      >
        <Icon className="h-3 w-3" />
        <span>{reviewer.verdict}</span>
      </span>
      <span className="rounded-[4px] bg-[#202934] px-2 py-1 text-[#F0F3EF]">
        score: {reviewer.score.toFixed(2)}
      </span>
      {!compact && (
        <span className="rounded-[4px] bg-[#202934] px-2 py-1 text-[#ADB8C0]">
          trace: {reviewer.trace_id}
        </span>
      )}
    </div>
  );
}
