export interface ProfileConfig {
  monogram: string;
  brand: string;
  eyebrow: string;
  name: string;
  role: string;
  summary: string;
  primary_cta: string;
  secondary_cta: string;
}

export interface EducationConfig {
  eyebrow: string;
  title: string;
  degree: string;
  institution: string;
  period: string;
}

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface ProjectItem {
  id: string;
  index: string;
  category: string;
  title: string;
  summary: string;
  topics: string[];
  metrics: ProjectMetric[];
  details: string;
}

export interface SkillDiscipline {
  index: string;
  discipline: string;
  items: string;
}

export interface ContactLink {
  label: string;
  href: string;
}

export interface ContactConfig {
  eyebrow: string;
  heading: string;
  links: ContactLink[];
}

export interface SiteConfig {
  profile: ProfileConfig;
  education: EducationConfig;
  projects: ProjectItem[];
  skills: SkillDiscipline[];
  contact: ContactConfig;
}

/** GEMINI.md Section 15 Independent Reviewer Verdict */
export type ReviewerVerdictStatus = 'pass' | 'fail' | 'uncertain';

export interface ReviewerVerdict {
  verdict: ReviewerVerdictStatus;
  score: number;
  trace_id: string;
  blocking_issues: string[];
  non_blocking_issues: string[];
  evidence_checked: string[];
  recommended_next_step: 'accept' | 'revise' | 'human_review';
}

export interface EngineeringReport {
  id: string;
  index: string;
  tag: 'CONFIG' | 'REPORT' | 'WEEKLY';
  title: string;
  summary: string;
  date: string;
  markdown: string;
  reviewer: ReviewerVerdict;
}

/** GEMINI.md Section 14 Output Contract */
export type AgentContractStatus = 'continue' | 'done' | 'needs_input' | 'blocked';

export interface AgentNextAction {
  type: 'tool' | 'response' | 'handoff';
  name: string;
  arguments: Record<string, unknown>;
}

export interface AgentOutputContract {
  status: AgentContractStatus;
  reasoning_summary: string;
  facts_used: string[];
  next_action: AgentNextAction;
  uncertainties: string[];
  success_evidence: string[];
}

export interface AgentExecutionTrace {
  trace_id: string;
  run_id: string;
  model: string;
  latency_ms: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  cost_usd: number;
  contract: AgentOutputContract;
}

export interface Citation {
  project_slug?: string | null;
  title?: string | null;
  section_title?: string | null;
  source_path?: string | null;
  rrf_score?: number | null;
}

export interface TraceEvent {
  event: string;
  run_id: string;
  trace_id: string;
  timestamp: string;
  latency_ms: number;
  input_tokens: number;
  output_tokens: number;
  iteration?: number;
  tool?: string;
  model?: string;
  status?: string;
  error?: string;
  [key: string]: unknown;
}

export interface ChatApiResponse {
  answer: string;
  citations: Citation[];
  trace: TraceEvent[];
  status: string;
  trace_id: string;
  cached?: boolean;
  route_intent?: string;
  route_reason?: string;
}

export interface WorkflowReportResponse {
  status: string;
  filename: string;
  verdict: ReviewerVerdictStatus;
  score: number;
  blocking_issues: string[];
  saved: boolean;
  trace_id: string;
  markdown: string;
}

export interface HealthResponse {
  status: string;
  postgres: string;
  mcp_servers: Record<string, string>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  citations?: Citation[];
  traceEvents?: TraceEvent[];
  status?: string;
  traceId?: string;
  cached?: boolean;
  routeIntent?: string;
  trace?: AgentExecutionTrace;
}
