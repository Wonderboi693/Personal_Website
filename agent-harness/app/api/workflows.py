from __future__ import annotations

import json
import re
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from app.harness.llm_client import MarkdownDraft, generate_structured
from app.harness.observability import record_request_trace, summarize_run_events
from app.harness.reviewer import ReviewVerdict, review_draft
from app.observability.tracer import DEFAULT_TRACE_PATH, RunTracer

router = APIRouter(prefix="/api/workflows", tags=["workflows"])

_SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,62}$")


class WeeklyReportRequest(BaseModel):
    days: int = Field(default=7, ge=1, le=90)
    max_count: int = Field(default=25, ge=1, le=100)


class TechnicalReportRequest(BaseModel):
    project_slug: str = Field(min_length=1)


class WorkflowReportResponse(BaseModel):
    status: str
    filename: str
    verdict: str
    score: float
    blocking_issues: list[str]
    saved: bool
    trace_id: str
    markdown: str


def _prepend_frontmatter(body: str, *, verdict: ReviewVerdict, trace_id: str) -> str:
    frontmatter = (
        "---\n"
        f"verdict: {verdict.verdict}\n"
        f"score: {verdict.score:.2f}\n"
        f"trace_id: {trace_id}\n"
        "---\n\n"
    )
    return frontmatter + body.lstrip()


async def _generate_markdown(
    *,
    system_prompt: str,
    prompt: str,
    tracer: RunTracer,
    genai_client: Any = None,
) -> str:
    provider = "gemini" if genai_client is not None else None
    draft_model, meta = await generate_structured(
        prompt=prompt,
        schema=MarkdownDraft,
        system_instruction=system_prompt,
        temperature=0.2,
        provider=provider,
        tracer=tracer,
        genai_client=genai_client,
    )
    tracer.emit(
        "model_called",
        role="writer",
        provider=meta["provider"],
        model=meta["model"],
        latency_ms=meta["latency_ms"],
        input_tokens=meta["input_tokens"],
        output_tokens=meta["output_tokens"],
    )
    return draft_model.markdown.strip()


@router.post("/weekly-report", response_model=WorkflowReportResponse)
async def weekly_report(
    request: Request,
    payload: WeeklyReportRequest | None = None,
) -> WorkflowReportResponse:
    t0 = time.perf_counter()
    req = payload or WeeklyReportRequest()
    trace_path: Path = getattr(request.app.state, "trace_path", DEFAULT_TRACE_PATH)
    tracer = RunTracer(trace_path=trace_path)
    tracer.emit("run_started", workflow="weekly-report", days=req.days)

    mcp = request.app.state.mcp_manager
    args_json = json.dumps({"days": req.days, "max_count": req.max_count})
    tracer.emit("tool_requested", tool="get_recent_git_commits", arguments_json=args_json)
    commits = await mcp.call_tool("get_recent_git_commits", args_json)
    tracer.emit("tool_completed", tool="get_recent_git_commits", count=len(commits))

    genai_override = getattr(request.app.state, "genai_client", None)
    draft = await _generate_markdown(
        system_prompt=(
            "Write a concise Markdown engineering progress log from the git commits. "
            "Use plain, direct language (no AI filler, no hype verbs, no invented metrics). "
            "Cite only commit subjects, authors, and dates present in the trace."
        ),
        prompt=f"Recent commits JSON:\n{json.dumps(commits, indent=2, default=str)}",
        tracer=tracer,
        genai_client=genai_override,
    )

    criteria = [
        "Summarizes only commits present in the raw tool trace.",
        "Contains no fabricated metrics, model names, or unverified claims.",
        "Concise, direct Markdown prose without AI filler.",
    ]
    verdict = await review_draft(
        task="Generate a weekly engineering progress report from recent git commits.",
        acceptance_criteria=criteria,
        tool_trace=[{"tool": "get_recent_git_commits", "output": commits}],
        draft=draft,
        tracer=tracer,
        genai_client=genai_override,
    )

    iso_year, iso_week, _ = datetime.now(UTC).isocalendar()
    filename = f"weekly-{iso_year}-W{iso_week:02d}.md"
    final_md = _prepend_frontmatter(draft, verdict=verdict, trace_id=tracer.trace_id)

    saved = False
    if verdict.verdict == "pass":
        save_args = json.dumps(
            {
                "filename": filename,
                "markdown_body": final_md,
                "idempotency_key": f"weekly-{iso_year}-W{iso_week:02d}",
            }
        )
        tracer.emit("tool_requested", tool="save_report_draft", filename=filename)
        await mcp.call_tool("save_report_draft", save_args, allow_writes=True)
        tracer.emit("tool_completed", tool="save_report_draft", ok=True)
        saved = True

    tracer.emit("run_completed", status=verdict.verdict, saved=saved)
    summary = summarize_run_events(tracer.events)
    record_request_trace(
        trace_id=tracer.trace_id,
        route_intent="workflow",
        route_reason="weekly-report workflow",
        cached=False,
        cache_status="bypassed",
        provider=str(summary["provider"]),
        model=str(summary["model"]),
        fallback_triggered=bool(summary["fallback_triggered"]),
        tool_calls=list(summary["tool_calls"]),
        latency_ms=(time.perf_counter() - t0) * 1000.0,
        input_tokens=int(summary["input_tokens"]),
        output_tokens=int(summary["output_tokens"]),
        status="saved" if saved else "rejected",
        error=summary["error"],
        trace_path=trace_path,
    )
    return WorkflowReportResponse(
        status="saved" if saved else "rejected",
        filename=filename,
        verdict=verdict.verdict,
        score=verdict.score,
        blocking_issues=verdict.blocking_issues,
        saved=saved,
        trace_id=tracer.trace_id,
        markdown=final_md,
    )


@router.post("/technical-report", response_model=WorkflowReportResponse)
async def technical_report(
    payload: TechnicalReportRequest,
    request: Request,
) -> WorkflowReportResponse:
    if not _SLUG_RE.match(payload.project_slug):
        raise ValueError("Invalid project_slug format.")

    t0 = time.perf_counter()
    trace_path: Path = getattr(request.app.state, "trace_path", DEFAULT_TRACE_PATH)
    tracer = RunTracer(trace_path=trace_path)
    tracer.emit("run_started", workflow="technical-report", project_slug=payload.project_slug)

    mcp = request.app.state.mcp_manager
    search_args = json.dumps(
        {
            "query": f"{payload.project_slug} architecture metrics pipeline",
            "top_k": 8,
            "project_filter": payload.project_slug,
        }
    )
    tracer.emit("tool_requested", tool="hybrid_rag_search", arguments_json=search_args)
    chunks = await mcp.call_tool("hybrid_rag_search", search_args)
    tracer.emit("tool_completed", tool="hybrid_rag_search", count=len(chunks))

    genai_override = getattr(request.app.state, "genai_client", None)
    draft = await _generate_markdown(
        system_prompt=(
            "Write a concise technical architecture report in Markdown using ONLY facts from the "
            "retrieved chunks. Include a valid fenced ```mermaid``` flowchart or sequenceDiagram "
            "block showing the system pipeline. Do not invent metrics or model names."
        ),
        prompt=(
            f"Project slug: {payload.project_slug}\n\n"
            f"Retrieved chunks JSON:\n{json.dumps(chunks, indent=2, default=str)}"
        ),
        tracer=tracer,
        genai_client=genai_override,
    )

    criteria = [
        "Contains a valid fenced ```mermaid``` flowchart or sequenceDiagram block.",
        "All metrics, model names, and architectural claims match the retrieved chunks.",
        "Concise, direct Markdown prose without AI filler.",
    ]
    verdict = await review_draft(
        task=f"Generate a technical architecture report for project '{payload.project_slug}'.",
        acceptance_criteria=criteria,
        tool_trace=[{"tool": "hybrid_rag_search", "output": chunks}],
        draft=draft,
        tracer=tracer,
        genai_client=genai_override,
    )

    filename = f"tech-{payload.project_slug}.md"
    final_md = _prepend_frontmatter(draft, verdict=verdict, trace_id=tracer.trace_id)

    saved = False
    if verdict.verdict == "pass" and "```mermaid" in draft:
        save_args = json.dumps(
            {
                "filename": filename,
                "markdown_body": final_md,
                "idempotency_key": f"tech-{payload.project_slug}",
            }
        )
        tracer.emit("tool_requested", tool="save_report_draft", filename=filename)
        await mcp.call_tool("save_report_draft", save_args, allow_writes=True)
        tracer.emit("tool_completed", tool="save_report_draft", ok=True)
        saved = True

    tracer.emit("run_completed", status=verdict.verdict, saved=saved)
    summary = summarize_run_events(tracer.events)
    record_request_trace(
        trace_id=tracer.trace_id,
        route_intent="workflow",
        route_reason=f"technical-report workflow ({payload.project_slug})",
        cached=False,
        cache_status="bypassed",
        provider=str(summary["provider"]),
        model=str(summary["model"]),
        fallback_triggered=bool(summary["fallback_triggered"]),
        tool_calls=list(summary["tool_calls"]),
        latency_ms=(time.perf_counter() - t0) * 1000.0,
        input_tokens=int(summary["input_tokens"]),
        output_tokens=int(summary["output_tokens"]),
        status="saved" if saved else "rejected",
        error=summary["error"],
        trace_path=trace_path,
    )
    return WorkflowReportResponse(
        status="saved" if saved else "rejected",
        filename=filename,
        verdict=verdict.verdict,
        score=verdict.score,
        blocking_issues=verdict.blocking_issues,
        saved=saved,
        trace_id=tracer.trace_id,
        markdown=final_md,
    )
