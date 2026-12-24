import type {
  ChatApiResponse,
  HealthResponse,
  WorkflowReportResponse,
} from '../types/portfolio';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const DEFAULT_TIMEOUT_MS = 60_000;
const WORKFLOW_TIMEOUT_MS = 120_000;

async function requestJson<T>(
  path: string,
  init?: RequestInit,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<T> {
  const controller = new AbortController();
  const seconds = Math.round(timeoutMs / 1000);
  const timer = setTimeout(
    () => controller.abort(new Error(`Request timed out after ${seconds}s`)),
    timeoutMs,
  );
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}${detail ? `: ${detail}` : ''}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function getHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/health', { method: 'GET' }, 5000);
}

export async function postChat(
  message: string,
  projectFilter: string | null = null,
): Promise<ChatApiResponse> {
  return requestJson<ChatApiResponse>('/api/chat', {
    method: 'POST',
    body: JSON.stringify({
      message,
      project_filter: projectFilter,
    }),
  });
}

export async function postWeeklyReport(
  days: number = 7,
  maxCount: number = 25,
): Promise<WorkflowReportResponse> {
  return requestJson<WorkflowReportResponse>(
    '/api/workflows/weekly-report',
    {
      method: 'POST',
      body: JSON.stringify({ days, max_count: maxCount }),
    },
    WORKFLOW_TIMEOUT_MS,
  );
}

export async function postTechnicalReport(
  projectSlug: string,
): Promise<WorkflowReportResponse> {
  return requestJson<WorkflowReportResponse>(
    '/api/workflows/technical-report',
    {
      method: 'POST',
      body: JSON.stringify({ project_slug: projectSlug }),
    },
    WORKFLOW_TIMEOUT_MS,
  );
}
