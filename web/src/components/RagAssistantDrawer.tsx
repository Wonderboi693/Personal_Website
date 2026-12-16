import { useEffect, useState } from 'react';
import {
  X,
  Send,
  ChevronDown,
  ChevronRight,
  Cpu,
  Clock,
  Hash,
} from 'lucide-react';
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
  { label: 'All Projects', slug: null },
  { label: 'SwinPath', slug: 'swinpath' },
  { label: 'Metallic Defect Detection', slug: 'metallic-surface-defect' },
  { label: 'Biometric Verification', slug: 'biometric-attendance' },
  { label: 'SmartFM & TBRGS', slug: 'smartfm-tbrgs' },
];

const SUGGESTED_PROMPTS = [
  'Summarize SwinPath metrics and architecture',
  'Compare YOLOv8s and RT-DETR-L on GC10-DET',
  'How does Biometric Verification block spoofs?',
];

function TraceInspector({ trace }: { trace: AgentExecutionTrace }) {
  const [expanded, setExpanded] = useState(false);
  const [showRawJson, setShowRawJson] = useState(false);

  return (
    <div className="mt-2.5 rounded-[8px] border border-[#303945] bg-[#0E1115] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 font-mono text-[11px] text-[#ADB8C0] hover:text-[#F0F3EF] cursor-pointer"
      >
        <div className="flex items-center gap-2">
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 text-[#D3FA83]" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-[#D3FA83]" />
          )}
          <span className="text-[#D3FA83]">Agent Execution Trace</span>
          <span className="rounded bg-[#202934] px-1.5 py-0.5 text-[#F0F3EF]">
            {trace.contract.status}
          </span>
        </div>

        <div className="flex items-center gap-3 text-[10px]">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {trace.latency_ms}ms
          </span>
          <span className="inline-flex items-center gap-1">
            <Cpu className="h-3 w-3" />
            {trace.total_tokens} tok
          </span>
        </div>
      </button>

      {expanded && (
        <div className="border-t border-[#303945] p-3 flex flex-col gap-3 font-mono text-[11px]">
          {/* Observability strip (Section 12) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded bg-[#151B23] p-2 border border-[#303945]">
              <div className="text-[#ADB8C0] text-[10px]">trace_id</div>
              <div className="text-[#F0F3EF] truncate">{trace.trace_id}</div>
            </div>
            <div className="rounded bg-[#151B23] p-2 border border-[#303945]">
              <div className="text-[#ADB8C0] text-[10px]">latency</div>
              <div className="text-[#D3FA83]">{trace.latency_ms} ms</div>
            </div>
            <div className="rounded bg-[#151B23] p-2 border border-[#303945]">
              <div className="text-[#ADB8C0] text-[10px]">tokens (p / c)</div>
              <div className="text-[#F0F3EF]">
                {trace.prompt_tokens} / {trace.completion_tokens}
              </div>
            </div>
            <div className="rounded bg-[#151B23] p-2 border border-[#303945]">
              <div className="text-[#ADB8C0] text-[10px]">cost_usd</div>
              <div className="text-[#F0F3EF]">${trace.cost_usd.toFixed(4)}</div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#D3FA83] inline-flex items-center gap-1">
              <Hash className="h-3 w-3" />
              Section 14 Output Contract
            </span>
            <button
              type="button"
              onClick={() => setShowRawJson((prev) => !prev)}
              className="text-[10px] text-[#ADB8C0] underline hover:text-[#F0F3EF] cursor-pointer"
            >
              {showRawJson ? 'Structured view' : 'Raw JSON'}
            </button>
          </div>

          {showRawJson ? (
            <pre className="rounded bg-[#151B23] border border-[#303945] p-2.5 text-[11px] text-[#F0F3EF] overflow-x-auto">
              {JSON.stringify(trace.contract, null, 2)}
            </pre>
          ) : (
            <div className="flex flex-col gap-2 text-[11px]">
              <div>
                <span className="text-[#ADB8C0]">reasoning_summary: </span>
                <span className="text-[#F0F3EF]">{trace.contract.reasoning_summary}</span>
              </div>
              <div>
                <span className="text-[#ADB8C0]">next_action: </span>
                <span className="text-[#D3FA83]">
                  {trace.contract.next_action.type} → {trace.contract.next_action.name}
                </span>
              </div>
              {trace.contract.facts_used.length > 0 && (
                <div>
                  <div className="text-[#ADB8C0]">facts_used:</div>
                  <ul className="list-disc pl-4 text-[#F0F3EF] space-y-0.5 mt-0.5">
                    {trace.contract.facts_used.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}
              {trace.contract.uncertainties.length > 0 && (
                <div>
                  <div className="text-amber-300">uncertainties:</div>
                  <ul className="list-disc pl-4 text-amber-200 space-y-0.5 mt-0.5">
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
}: {
  events: TraceEvent[];
  status?: string;
  traceId?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const totalLatency = events.reduce((acc, ev) => acc + (ev.latency_ms || 0), 0);
  const totalTokens = events.reduce(
    (acc, ev) => acc + (ev.input_tokens || 0) + (ev.output_tokens || 0),
    0,
  );

  return (
    <div className="mt-2.5 rounded-[8px] border border-[#303945] bg-[#0E1115] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 font-mono text-[11px] text-[#ADB8C0] hover:text-[#F0F3EF] cursor-pointer"
      >
        <div className="flex items-center gap-2">
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 text-[#D3FA83]" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-[#D3FA83]" />
          )}
          <span className="text-[#D3FA83]">Agent Trace &amp; Guardrails</span>
          {status && (
            <span className="rounded bg-[#202934] px-1.5 py-0.5 text-[#F0F3EF]">
              {status}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {Math.round(totalLatency)}ms
          </span>
          <span className="inline-flex items-center gap-1">
            <Cpu className="h-3 w-3" />
            {totalTokens} tok
          </span>
        </div>
      </button>

      {expanded && (
        <div className="border-t border-[#303945] p-3 flex flex-col gap-2.5 font-mono text-[11px]">
          {traceId && (
            <div className="text-[10px] text-[#ADB8C0]">
              trace_id: <span className="text-[#F0F3EF]">{traceId}</span>
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            {events.map((ev, idx) => (
              <div
                key={`${ev.event}-${idx}`}
                className="rounded bg-[#151B23] border border-[#303945] px-2.5 py-1.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[#D3FA83]">{ev.event}</span>
                  {ev.tool && <span className="text-[#F0F3EF] truncate">→ {ev.tool}</span>}
                  {ev.model && <span className="text-[#ADB8C0] truncate">({ev.model})</span>}
                  {ev.error && <span className="text-red-300 truncate">{ev.error}</span>}
                </div>
                <span className="text-[10px] text-[#ADB8C0] shrink-0">
                  {Math.round(ev.latency_ms)}ms
                  {ev.input_tokens + ev.output_tokens > 0
                    ? ` · ${ev.input_tokens + ev.output_tokens}t`
                    : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CitationPills({
  citations,
  onSelectProject,
}: {
  citations: Citation[];
  onSelectProject: (slug: string | null) => void;
}) {
  if (citations.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {citations.map((cit, idx) => (
        <button
          key={`${cit.source_path || 'cit'}-${idx}`}
          type="button"
          onClick={() => onSelectProject(cit.project_slug || null)}
          title={cit.source_path || undefined}
          className="rounded-[4px] border border-[#303945] bg-[#0E1115] px-2 py-1 font-mono text-[10px] text-[#ADB8C0] hover:border-[#D3FA83] hover:text-[#D3FA83] transition-colors cursor-pointer"
        >
          {cit.project_slug || 'doc'}
          {cit.section_title ? ` · ${cit.section_title}` : ''}
          {typeof cit.rrf_score === 'number' ? ` (${cit.rrf_score.toFixed(4)})` : ''}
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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs" onClick={onClose}>
      <aside
        className="w-full max-w-xl h-full bg-[#151B23] border-l border-[#303945] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#303945] px-5 py-4">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[12px] text-[#D3FA83]">
                RAG ASSISTANT
              </span>
              <span
                className={`rounded-[4px] px-1.5 py-0.5 font-mono text-[10px] ${
                  backendSource === 'live'
                    ? 'bg-[#D3FA83]/15 text-[#D3FA83]'
                    : 'bg-amber-400/15 text-amber-300'
                }`}
              >
                {backendSource === 'live' ? 'LIVE :8000' : 'FALLBACK HARNESS'}
              </span>
            </div>
            <p className="text-[12px] text-[#ADB8C0]">
              Query projects, evaluations, and architecture traces
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close assistant"
            className="rounded-[6px] border border-[#303945] p-1.5 text-[#ADB8C0] hover:text-[#F0F3EF] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Project Filter Pills */}
        <div className="border-b border-[#303945] px-5 py-2.5 flex items-center gap-1.5 overflow-x-auto bg-[#10151C]">
          {PROJECT_FILTERS.map((item) => {
            const active = projectFilter === item.slug;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onProjectFilterChange(item.slug)}
                className={`shrink-0 rounded-[4px] px-2.5 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D3FA83] text-[#10151C] font-semibold'
                    : 'border border-[#303945] bg-[#151B23] text-[#ADB8C0] hover:text-[#F0F3EF]'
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
            <div className="rounded-[8px] border border-[#303945] bg-[#0E1115] p-4 flex flex-col gap-3">
              <p className="text-[13px] text-[#ADB8C0]">
                Ask a question to inspect the agent&apos;s retrieved facts, Section 14 JSON contract, latency, and token usage.
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSendMessage(prompt)}
                    className="rounded-[4px] border border-[#303945] bg-[#151B23] px-2.5 py-1.5 text-left font-mono text-[11px] text-[#F0F3EF] hover:border-[#D3FA83] hover:text-[#D3FA83] transition-colors cursor-pointer"
                  >
                    {prompt}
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
                className={`max-w-[92%] rounded-[10px] px-4 py-3 text-[14px] leading-[22px] ${
                  msg.role === 'user'
                    ? 'bg-[#D3FA83] text-[#10151C] font-medium'
                    : 'border border-[#303945] bg-[#10151C] text-[#F0F3EF]'
                }`}
              >
                {msg.role === 'assistant' ? (
                  <div className="report-prose [&>p]:mb-0">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  msg.content
                )}
              </div>

              {msg.role === 'assistant' && msg.citations && (
                <div className="w-full max-w-[92%]">
                  <CitationPills
                    citations={msg.citations}
                    onSelectProject={onProjectFilterChange}
                  />
                </div>
              )}

              {msg.traceEvents && msg.traceEvents.length > 0 && (
                <div className="w-full max-w-[92%]">
                  <TraceEventsInspector
                    events={msg.traceEvents}
                    status={msg.status}
                    traceId={msg.traceId}
                  />
                </div>
              )}

              {msg.trace && (
                <div className="w-full max-w-[92%]">
                  <TraceInspector trace={msg.trace} />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="font-mono text-[12px] text-[#D3FA83] animate-pulse">
              Running retrieval &amp; validating Section 14 contract...
            </div>
          )}
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-[#303945] p-4 flex items-center gap-2.5 bg-[#10151C]"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about SwinPath, COS40007, or agent traces..."
            className="flex-1 rounded-[6px] border border-[#303945] bg-[#0E1115] px-3.5 py-2.5 text-[13px] text-[#F0F3EF] placeholder:text-[#ADB8C0]/60 focus:border-[#D3FA83] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="inline-flex items-center justify-center rounded-[6px] bg-[#D3FA83] px-3.5 py-2.5 text-[#10151C] font-semibold hover:brightness-95 disabled:opacity-40 cursor-pointer"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </aside>
    </div>
  );
}
