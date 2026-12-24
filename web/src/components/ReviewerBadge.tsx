import type { ReviewerVerdict } from '../types/portfolio';

interface ReviewerBadgeProps {
  reviewer: ReviewerVerdict;
  compact?: boolean;
}

const VERDICT_STYLES = {
  pass: 'border-sage bg-sage/35 text-sage-ink',
  uncertain: 'border-sand bg-sand/50 text-sand-ink',
  fail: 'border-peach bg-peach/45 text-peach-ink',
} as const;

export function ReviewerBadge({ reviewer, compact = false }: ReviewerBadgeProps) {
  return (
    <div className="inline-flex flex-wrap items-center gap-2 font-mono text-[11px] leading-none text-ink-muted">
      <span
        className={`rounded-[3px] border px-1.5 py-0.5 font-medium uppercase ${
          VERDICT_STYLES[reviewer.verdict]
        }`}
      >
        {reviewer.verdict}
      </span>
      <span className="text-ink">{reviewer.score.toFixed(2)}</span>
      {!compact && (
        <>
          <span aria-hidden="true">·</span>
          <span>{reviewer.trace_id}</span>
        </>
      )}
    </div>
  );
}
