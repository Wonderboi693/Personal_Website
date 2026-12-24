import { useEffect, useState } from 'react';
import { X, Send, ChevronDown, ChevronRight } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type {
  AgentExecutionTrace,
  ChatMessage,
  Citation,
  TraceEvent,
} from '../types/portfolio';

interface RagAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  backendSource: 'live' | 'fallback';
  projectFilter: string | null;
  onProjectFilterChange: (slug: string | null) => void;
  messages: ChatMessage[];
  isLoading: boolean;
  onSendMessage: (query: string) => void;
}

const PROJECT_FILTERS: { label: string; slug: string | null }[] = [
  { label: 'All', slug: null },
  { label: 'SwinPath', slug: 'swinpath' },
  { label: 'GC10-DET', slug: 'metallic-surface-defect' },
  { label: 'Biometrics', slug: 'biometric-attendance' },
  { label: 'COS30018 VRP', slug: 'smartfm-tbrgs' },
];

const SUGGESTED_PROMPTS = [
  'SwinPath metrics and DAG architecture',
  'Compare YOLOv8s and RT-DETR-l on GC10-DET',
  'How does COS30082 prevent gallery poisoning?',
];

function TraceInspector({ trace }: { trace: AgentExecutionTrace }) {
  const [expanded, setExpanded] = useState(false);
  const [showRawJson, setShowRawJson] = useState(false);

  return (
    <div className="mt-2.5 border-t border-ice pt-2">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 font-mono text-[11px] text-ink-muted hover:text-ink cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 text-slate-blue" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-slate-blue" />
          )}
          <span className="font-medium text-slate-blue">Trace</span>
          <span>· {trace.contract.status}</span>
        </span>
        <span>
          {trace.latency_ms}ms · {trace.total_tokens} tok
        </span>
      </button>

      {expanded && (
        <div className="mt-2.5 flex flex-col gap-2.5 border-l-2 border-pastel pl-3 font-mono text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-ink-muted">
            <span>
              {trace.trace_id} · {trace.model}
            </span>
            <button
              type="button"
              onClick={() => setShowRawJson((prev) => !prev)}
              className="text-slate-blue underline cursor-pointer"
            >
              {showRawJson ? 'Structured' : 'JSON'}
            </button>
          </div>

          {showRawJson ? (
            <pre className="overflow-x-auto rounded-[4px] border border-ice bg-surface p-2.5 text-[11px] text-ink">
              {JSON.stringify(trace.contract, null, 2)}
            </pre>
          ) : (
            <div className="flex flex-col gap-1.5 text-ink-body">
              <div>
                <span className="text-ink-muted">summary: </span>
                {trace.contract.reasoning_summary}
              </div>
              <div>
                <span className="text-ink-muted">action: </span>
                <span className="font-medium text-slate-blue">
                  {trace.contract.next_action.type} → {trace.contract.next_action.name}
                </span>
              </div>
              {trace.contract.facts_used.length > 0 && (
                <div>
                  <div className="text-ink-muted">facts:</div>
                  <ul className="list-disc pl-4 space-y-0.5 mt-0.5">
                    {trace.contract.facts_used.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}
              {trace.contract.uncertainties.length > 0 && (
                <div className="text-sand-ink">
                  <div className="font-medium">uncertainties:</div>
                  <ul className="list-disc pl-4 space-y-0.5 mt-0.5">
                    {trace.contract.uncertainties.map((u) => (
                      <li key={u}>{u}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TraceEventsInspector({
  events,
  status,
  traceId,
  cached,
  routeIntent,
}: {
  events: TraceEvent[];
  status?: string;
  traceId?: string;
  cached?: boolean;
  routeIntent?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const totalLatency = events.reduce((acc, ev) => acc + (ev.latency_ms || 0), 0);
  const totalTokens = events.reduce(
    (acc, ev) => acc + (ev.input_tokens || 0) + (ev.output_tokens || 0),
    0,
  );

  return (
    <div className="mt-2.5 border-t border-ice pt-2">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 font-mono text-[11px] text-ink-muted hover:text-ink cursor-pointer"
      >
        <span className="inline-flex flex-wrap items-center gap-1.5">
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 text-slate-blue" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-slate-blue" />
          )}
          <span className="font-medium text-slate-blue">Trace</span>
          {status && (
            <span
              className={`rounded-[3px] px-1.5 py-0.5 font-medium ${
                status === 'done'
                  ? 'bg-sage/35 text-sage-ink'
                  : 'bg-peach/40 text-peach-ink'
              }`}
            >
              {status}
            </span>
          )}
          {routeIntent && (
            <span
              className={`rounded-[3px] px-1.5 py-0.5 font-medium ${
                routeIntent === 'blocked_unsafe'
                  ? 'bg-peach/40 text-peach-ink'
                  : 'bg-sand/50 text-sand-ink'
              }`}
            >
              {routeIntent}
            </span>
          )}
          {cached && (
            <span className="rounded-[3px] bg-sage/35 px-1.5 py-0.5 font-medium text-sage-ink">
              cached
            </span>
          )}
        </span>
        <span className="shrink-0 text-peach-ink">
          {Math.round(totalLatency)}ms · {totalTokens} tok
        </span>
      </button>

      {expanded && (
        <div className="mt-2.5 flex flex-col gap-1.5 border-l-2 border-pastel pl-3 font-mono text-[11px]">
          {traceId && (
            <div className="text-[10px] text-ink-muted">
              trace_id: <span className="text-ink">{traceId}</span>
            </div>
          )}
          {events.map((ev, idx) => (
            <div
              key={`${ev.event}-${idx}`}
              className="flex items-center justify-between gap-2 text-ink-body"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`font-medium ${
                    ev.event === 'cache_hit'
                      ? 'text-sage-ink'
                      : ev.event === 'provider_fallback' || ev.event === 'route_selected'
                        ? 'text-sand-ink'
                        : ev.error
                          ? 'text-peach-ink'
                          : 'text-slate-blue'
                  }`}
                >
                  {ev.event}
                </span>
                {ev.tool && <span className="truncate">→ {ev.tool}</span>}
                {ev.model && (
                  <span className="truncate text-ink-muted">({ev.model})</span>
                )}
                {ev.error && (
                  <span className="truncate text-peach-ink">{ev.error}</span>
                )}
              </div>
              <span className="shrink-0 text-[10px] text-ink-muted">
                {Math.round(ev.latency_ms)}ms
                {ev.input_tokens + ev.output_tokens > 0
                  ? ` · ${ev.input_tokens + ev.output_tokens}t`
                  : ''}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CitationList({
  citations,
  onSelectProject,
}: {
  citations: Citation[];
  onSelectProject: (slug: string | null) => void;
}) {
  if (citations.length === 0) return null;
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-ink-muted">
      <span>Sources:</span>
      {citations.map((cit, idx) => (
        <button
          key={`${cit.source_path || 'cit'}-${idx}`}
          type="button"
          onClick={() => onSelectProject(cit.project_slug || null)}
          title={cit.source_path || undefined}
          className="rounded-[3px] border border-lavender bg-lavender/30 px-1.5 py-0.5 text-lavender-ink hover:bg-lavender/50 transition-colors cursor-pointer"
        >
          {cit.project_slug || 'doc'}
          {cit.section_title ? `/${cit.section_title}` : ''}
          {typeof cit.rrf_score === 'number' ? ` (${cit.rrf_score.toFixed(3)})` : ''}
        </button>
      ))}
    </div>
  );
}

export function RagAssistantDrawer({
  isOpen,
  onClose,
  backendSource,
  projectFilter,
  onProjectFilterChange,
  messages,
  isLoading,
  onSendMessage,
}: RagAssistantDrawerProps) {
  const [input, setInput] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInput('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Portfolio assistant"
      className="fixed inset-0 z-50 flex justify-end bg-[#1E293B]/35"
      onClick={onClose}
    >
      <aside
        className="paper-surface-strong flex h-full w-full max-w-xl flex-col border-y-0 border-r-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2 font-mono text-[12px]">
              <span className="font-medium text-ink">Assistant</span>
              <span
                className={`rounded-[3px] border px-1.5 py-0.5 text-[11px] font-medium ${
                  backendSource === 'live'
                    ? 'border-sage bg-sage/35 text-sage-ink'
                    : 'border-sand bg-sand/50 text-sand-ink'
                }`}
              >
                {backendSource === 'live' ? 'live' : 'local'}
              </span>
            </div>
            <p className="text-[13px] text-ink-muted">
              Ask about projects, metrics, or traces.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-[4px] border border-ice p-1.5 text-slate-blue hover:bg-ice hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Project Filter Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-hairline bg-[#F4F7FB]/70 px-5 py-2">
          {PROJECT_FILTERS.map((item) => {
            const active = projectFilter === item.slug;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onProjectFilterChange(item.slug)}
                className={`shrink-0 rounded-[3px] px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-pastel text-ink font-medium'
                    : 'text-ink-muted hover:bg-ice/60 hover:text-slate-blue'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {messages.length === 0 && (
            <div className="flex flex-col gap-3 border-l-2 border-pastel pl-4">
              <p className="text-[16px] leading-[1.6] text-ink-body">
                Ask about any project, benchmark, or architecture decision.
              </p>
              <div className="flex flex-col items-start gap-1.5">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSendMessage(prompt)}
                    className="text-left font-mono text-[12px] text-slate-blue hover:underline cursor-pointer"
                  >
                    → {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[92%] rounded-[5px] px-4 py-3 text-[16px] leading-[1.65] ${
                  msg.role === 'user'
                    ? 'bg-pastel text-ink font-medium'
                    : 'paper-subsurface w-full text-ink'
                }`}
              >
                {msg.role === 'assistant' ? (
                  <>
                    <div className="report-prose [&>p:last-child]:mb-0">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {msg.content}
                      </ReactMarkdown>
                    </div>

                    {msg.citations && (
                      <CitationList
                        citations={msg.citations}
                        onSelectProject={onProjectFilterChange}
                      />
                    )}

                    {msg.traceEvents && msg.traceEvents.length > 0 && (
                      <TraceEventsInspector
                        events={msg.traceEvents}
                        status={msg.status}
                        traceId={msg.traceId}
                        cached={msg.cached}
                        routeIntent={msg.routeIntent}
                      />
                    )}

                    {msg.trace && <TraceInspector trace={msg.trace} />}
                  </>
                ) : (
                  msg.content
                )}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="font-mono text-[12px] text-slate-blue">
              Searching...
            </div>
          )}
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-hairline bg-[#F4F7FB]/75 p-4"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about SwinPath, GC10-DET, COS30082, or COS30018..."
            className="flex-1 rounded-[4px] border border-hairline bg-white/90 px-3.5 py-2 text-[15px] text-ink placeholder:text-ink-muted focus:border-slate-blue"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            aria-label="Send"
            className="inline-flex items-center justify-center rounded-[4px] border border-slate-blue/40 bg-pastel px-3.5 py-2 text-ink font-medium hover:bg-slate-blue hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </aside>
    </div>
  );
}
