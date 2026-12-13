import { buildFallbackTrace, mockReports, mockSiteConfig } from '../data/mockData';
import type {
  AgentExecutionTrace,
  ChatMessage,
  EngineeringReport,
  SiteConfig,
} from '../types/portfolio';

const API_BASE_URL = 'http://localhost:8000';
const REQUEST_TIMEOUT_MS = 2500;

export interface ApiResult<T> {
  data: T;
  source: 'live' | 'fallback';
}

async function fetchWithTimeout(
  input: string,
  init?: RequestInit,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchSiteConfig(): Promise<ApiResult<SiteConfig>> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/api/site`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as SiteConfig;
    return { data, source: 'live' };
  } catch {
    return { data: mockSiteConfig, source: 'fallback' };
  }
}

export async function fetchReports(): Promise<ApiResult<EngineeringReport[]>> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/api/reports`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as EngineeringReport[];
    return { data, source: 'live' };
  } catch {
    return { data: mockReports, source: 'fallback' };
  }
}

export interface ChatResponsePayload {
  answer: string;
  trace: AgentExecutionTrace;
}

export async function sendChatQuery(
  query: string,
  history: Pick<ChatMessage, 'role' | 'content'>[],
): Promise<ApiResult<ChatResponsePayload>> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, history }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as ChatResponsePayload;
    return { data, source: 'live' };
  } catch {
    return { data: buildFallbackTrace(query), source: 'fallback' };
  }
}
