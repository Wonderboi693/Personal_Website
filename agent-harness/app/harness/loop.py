from __future__ import annotations

import json
import os
import time
from dataclasses import dataclass, field
from typing import Any

import httpx

from app.harness.llm_client import generate_structured
from app.harness.policies import ALLOWED_TOOLS
from app.harness.schemas import AgentStep
from app.mcp_client.manager import MCPManager
from app.observability.tracer import RunTracer

SYSTEM_PROMPT = """You are the reasoning component of a portfolio AI assistant.
Act only through the provided MCP tools and return valid JSON matching the AgentStep schema.
Rules:
1. Never invent tool results, metrics, or citations.
2. When `Observations so far` is `None yet.`, ALWAYS call `hybrid_rag_search` or
   `get_project_metadata` first (`status="continue"`, `next_action.type="tool"`).
3. Once `Observations so far` contains a successful tool result, IMMEDIATELY set
   `status="done"` and `next_action.type="response"` with the final answer in
   `next_action.arguments_json` (`{"answer": "..."}`) and `reasoning_summary`.
4. Use `next_action.type = "tool"` with `arguments_json` matching the tool's parameter names.
   For profile, education, skills, or general portfolio questions, call
   `get_project_metadata` with `arguments_json="{}"` (omit `project_slug`).
5. If evidence is missing after searching, return `status="done"` and state what is missing."""


@dataclass
class AgentResult:
    answer: str
    citations: list[dict[str, Any]]
    trace: list[dict[str, Any]]
    status: str
    trace_id: str


@dataclass
class Budget:
    max_iterations: int = int(os.getenv("AGENT_MAX_STEPS", "8"))
    max_tokens: int = 32_000
    used_tokens: int = 0
    repeated_failure_count: int = 0
    observations: list[str] = field(default_factory=list)


def _extract_citations(tool_name: str, result: Any) -> list[dict[str, Any]]:
    if tool_name != "hybrid_rag_search" or not isinstance(result, list):
        return []
    citations: list[dict[str, Any]] = []
    for item in result:
        if isinstance(item, dict) and "source_path" in item:
            citations.append(
                {
                    "project_slug": item.get("project_slug"),
                    "title": item.get("title"),
                    "section_title": item.get("section_title"),
                    "source_path": item.get("source_path"),
                    "rrf_score": item.get("rrf_score"),
                }
            )
    return citations


def _extract_answer(step: AgentStep) -> str:
    try:
        args = json.loads(step.next_action.arguments_json or "{}")
        answer = args.get("answer") if isinstance(args, dict) else None
        if isinstance(answer, str) and answer.strip():
            return answer
    except json.JSONDecodeError:
        pass
    return step.reasoning_summary


class AgentLoop:
    """Bounded Plan -> Act -> Observe -> Check loop around gemini-4-neon."""

    def __init__(
        self,
        mcp_manager: MCPManager,
        *,
        model: str | None = None,
        provider: str | None = None,
        max_iterations: int = 8,
        max_tokens: int = 32_000,
        allow_writes: bool = False,
        genai_client: Any = None,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self.mcp_manager = mcp_manager
        self.model = model
        self.provider = provider
        self.max_iterations = max_iterations
        self.max_tokens = max_tokens
        self.allow_writes = allow_writes
        self._client = genai_client
        self._http_client = http_client

    async def run(
        self,
        message: str,
        *,
        project_filter: str | None = None,
        tracer: RunTracer | None = None,
    ) -> AgentResult:
        run_tracer = tracer or RunTracer()
        budget = Budget(max_iterations=self.max_iterations, max_tokens=self.max_tokens)
        citations: list[dict[str, Any]] = []
        seen_sources: set[tuple[Any, Any]] = set()

        run_tracer.emit("run_started", message=message, project_filter=project_filter)

        try:
            tools = await self.mcp_manager.discover_tools()
        except Exception as exc:
            tools = {}
            run_tracer.emit("context_loaded", tools=[], discovery_error=str(exc))
        else:
            run_tracer.emit("context_loaded", tools=list(tools.keys()))

        final_status = "blocked"
        final_answer = "Unable to complete request within loop budget."
        selected_provider = self.provider or (
            "gemini" if self._client is not None and self._http_client is None else None
        )

        for iteration in range(1, budget.max_iterations + 1):
            if budget.used_tokens >= budget.max_tokens:
                final_status = "blocked"
                final_answer = "Token budget exhausted before completion."
                break

            prompt = self._build_prompt(message, project_filter, tools, budget.observations)
            t0 = time.perf_counter()
            try:
                step, meta = await generate_structured(
                    prompt=prompt,
                    schema=AgentStep,
                    system_instruction=SYSTEM_PROMPT,
                    temperature=0.1,
                    provider=selected_provider,
                    ollama_model=self.model if selected_provider != "gemini" else None,
                    gemini_model=self.model,
                    tracer=run_tracer,
                    genai_client=self._client,
                    http_client=self._http_client,
                )
                budget.used_tokens += meta["input_tokens"] + meta["output_tokens"]
                run_tracer.emit(
                    "model_called",
                    iteration=iteration,
                    provider=meta["provider"],
                    model=meta["model"],
                    latency_ms=meta["latency_ms"],
                    input_tokens=meta["input_tokens"],
                    output_tokens=meta["output_tokens"],
                )
            except Exception as exc:
                latency_ms = (time.perf_counter() - t0) * 1000.0
                budget.repeated_failure_count += 1
                run_tracer.emit(
                    "model_called",
                    iteration=iteration,
                    provider=selected_provider or "ollama",
                    model=self.model or "default",
                    latency_ms=latency_ms,
                    error=str(exc),
                )
                if budget.repeated_failure_count >= 2:
                    final_status = "blocked"
                    final_answer = f"Circuit breaker tripped after repeated failures: {exc}"
                    break
                budget.observations.append(f"Model step failed: {exc}")
                continue

            if step.status == "done" or step.next_action.type == "response":
                final_status = "done" if step.status == "done" else step.status
                final_answer = _extract_answer(step)
                break

            if step.status in ("blocked", "needs_input") or step.next_action.type == "handoff":
                final_status = step.status
                final_answer = _extract_answer(step)
                break

            tool_name = step.next_action.name
            args_json = step.next_action.arguments_json
            run_tracer.emit(
                "tool_requested",
                iteration=iteration,
                tool=tool_name,
                arguments_json=args_json,
            )

            t_tool = time.perf_counter()
            try:
                tool_result = await self.mcp_manager.call_tool(
                    tool_name,
                    args_json,
                    allow_writes=self.allow_writes,
                )
                tool_latency = (time.perf_counter() - t_tool) * 1000.0
                run_tracer.emit(
                    "tool_completed",
                    iteration=iteration,
                    tool=tool_name,
                    latency_ms=tool_latency,
                    ok=True,
                )
                budget.repeated_failure_count = 0
                for cit in _extract_citations(tool_name, tool_result):
                    key = (cit.get("source_path"), cit.get("section_title"))
                    if key not in seen_sources:
                        seen_sources.add(key)
                        citations.append(cit)
                budget.observations.append(
                    f"Tool {tool_name} returned: {json.dumps(tool_result, default=str)[:12000]}"
                )
            except Exception as exc:
                tool_latency = (time.perf_counter() - t_tool) * 1000.0
                budget.repeated_failure_count += 1
                run_tracer.emit(
                    "tool_completed",
                    iteration=iteration,
                    tool=tool_name,
                    latency_ms=tool_latency,
                    ok=False,
                    error=str(exc),
                )
                if budget.repeated_failure_count >= 2:
                    final_status = "blocked"
                    final_answer = f"Circuit breaker tripped after repeated tool failures: {exc}"
                    break
                budget.observations.append(f"Tool {tool_name} failed: {exc}")

        run_tracer.emit("run_completed", status=final_status, total_tokens=budget.used_tokens)
        return AgentResult(
            answer=final_answer,
            citations=citations,
            trace=run_tracer.events,
            status=final_status,
            trace_id=run_tracer.trace_id,
        )

    @staticmethod
    def _build_prompt(
        message: str,
        project_filter: str | None,
        tools: dict[str, str],
        observations: list[str],
    ) -> str:
        lines: list[str] = []
        for name, desc in tools.items():
            schema = ALLOWED_TOOLS.get(name)
            params = ", ".join(schema.model_fields.keys()) if schema else ""
            lines.append(f"- {name}({params}): {desc}")
        tool_list = "\n".join(lines) or "None"
        obs_text = "\n".join(observations) if observations else "None yet."
        filter_line = f"Project filter: {project_filter}\n" if project_filter else ""
        return (
            f"User query: {message}\n"
            f"{filter_line}"
            f"Available tools:\n{tool_list}\n\n"
            f"Observations so far:\n{obs_text}\n\n"
            "Respond with the next AgentStep JSON."
        )
