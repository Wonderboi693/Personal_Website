from __future__ import annotations

import os
import time
import uuid
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import psycopg
from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from app.harness.cache import DEFAULT_CONTENT_DIR, ResponseCache, compute_content_version
from app.harness.observability import (
    DEFAULT_EVAL_SUMMARY_PATH,
    compute_metrics,
    load_eval_summary,
    record_request_trace,
    summarize_run_events,
)
from app.harness.router import build_direct_reply, route_intent
from app.observability.tracer import DEFAULT_TRACE_PATH

router = APIRouter()


class ChatRequest(BaseModel):
    message: str = Field(min_length=1)
    project_filter: str | None = None


class ChatResponse(BaseModel):
    answer: str
    citations: list[dict[str, Any]]
    trace: list[dict[str, Any]]
    status: str
    trace_id: str
    cached: bool = False
    route_intent: str = "rag_qa"
    route_reason: str = ""


def _check_postgres() -> str:
    database_url = os.getenv("DATABASE_URL", "")
    if not database_url:
        return "error: DATABASE_URL not set"
    try:
        with psycopg.connect(database_url, connect_timeout=3) as conn, conn.cursor() as cur:
            cur.execute("SELECT 1")
            cur.fetchone()
        return "ok"
    except Exception as exc:
        return f"error: {type(exc).__name__}: {exc}"


def _make_trace_event(
    event: str,
    *,
    run_id: str,
    trace_id: str,
    latency_ms: float = 0.0,
    **fields: Any,
) -> dict[str, Any]:
    return {
        "event": event,
        "run_id": run_id,
        "trace_id": trace_id,
        "timestamp": datetime.now(UTC).isoformat(),
        "latency_ms": round(latency_ms, 2),
        "input_tokens": 0,
        "output_tokens": 0,
        **fields,
    }


def _get_cache(request: Request) -> ResponseCache:
    cache: ResponseCache | None = getattr(request.app.state, "response_cache", None)
    if cache is None:
        cache = ResponseCache()
        request.app.state.response_cache = cache
    return cache


def _get_trace_path(request: Request) -> Path:
    path: Path | None = getattr(request.app.state, "trace_path", None)
    return path if path is not None else DEFAULT_TRACE_PATH


def _get_eval_summary_path(request: Request) -> Path:
    path: Path | None = getattr(request.app.state, "eval_summary_path", None)
    return path if path is not None else DEFAULT_EVAL_SUMMARY_PATH


def _get_content_dir(request: Request) -> Path:
    path: Path | None = getattr(request.app.state, "content_dir", None)
    return path if path is not None else DEFAULT_CONTENT_DIR


@router.get("/health")
async def health(request: Request) -> dict[str, Any]:
    db_status = _check_postgres()
    mcp_status = await request.app.state.mcp_manager.check_health()
    overall = (
        "ok" if db_status == "ok" and all(v == "ok" for v in mcp_status.values()) else "degraded"
    )
    return {
        "status": overall,
        "postgres": db_status,
        "mcp_servers": mcp_status,
    }


@router.post("/api/chat", response_model=ChatResponse)
async def chat(payload: ChatRequest, request: Request) -> ChatResponse:
    t0 = time.perf_counter()
    decision = route_intent(payload.message, project_filter=payload.project_filter)
    cache = _get_cache(request)
    trace_path = _get_trace_path(request)
    content_version = compute_content_version(_get_content_dir(request))
    allow_writes = bool(getattr(request.app.state.agent_loop, "allow_writes", False))
    cache_mode = f"{decision.intent}:{payload.project_filter or 'all'}"

    if decision.intent == "blocked_unsafe":
        run_id = uuid.uuid4().hex
        trace_id = uuid.uuid4().hex
        latency_ms = (time.perf_counter() - t0) * 1000.0
        answer = (
            "This request was blocked by the safety router because it matched a prompt-injection "
            "or secret-exfiltration pattern. Please ask a question about the portfolio projects."
        )
        events = [
            _make_trace_event(
                "route_selected",
                run_id=run_id,
                trace_id=trace_id,
                route_intent=decision.intent,
                route_reason=decision.reason,
                confidence=decision.confidence,
                skip_rag=decision.skip_rag,
            ),
            _make_trace_event(
                "run_completed",
                run_id=run_id,
                trace_id=trace_id,
                latency_ms=latency_ms,
                status="blocked",
            ),
        ]
        record_request_trace(
            trace_id=trace_id,
            route_intent=decision.intent,
            route_reason=decision.reason,
            cached=False,
            cache_status="bypassed",
            provider="deterministic",
            model=decision.recommended_model,
            fallback_triggered=False,
            tool_calls=[],
            latency_ms=latency_ms,
            input_tokens=0,
            output_tokens=0,
            status="blocked",
            error=decision.reason,
            trace_path=trace_path,
        )
        return ChatResponse(
            answer=answer,
            citations=[],
            trace=events,
            status="blocked",
            trace_id=trace_id,
            cached=False,
            route_intent=decision.intent,
            route_reason=decision.reason,
        )

    cached_entry = cache.get(
        payload.message,
        mode=cache_mode,
        allow_writes=allow_writes,
        content_version=content_version,
    )
    if cached_entry is not None:
        run_id = uuid.uuid4().hex
        trace_id = uuid.uuid4().hex
        latency_ms = (time.perf_counter() - t0) * 1000.0
        cached_trace = list(cached_entry.get("trace") or [])
        cached_trace.append(
            _make_trace_event(
                "cache_hit",
                run_id=run_id,
                trace_id=trace_id,
                latency_ms=latency_ms,
                cache_hit=True,
                route_intent=decision.intent,
                route_reason=decision.reason,
            )
        )
        record_request_trace(
            trace_id=trace_id,
            route_intent=decision.intent,
            route_reason=decision.reason,
            cached=True,
            cache_status="cache_hit",
            provider="cache",
            model="cache",
            fallback_triggered=False,
            tool_calls=[],
            latency_ms=latency_ms,
            input_tokens=0,
            output_tokens=0,
            status=str(cached_entry.get("status") or "done"),
            error=None,
            trace_path=trace_path,
        )
        return ChatResponse(
            answer=str(cached_entry["answer"]),
            citations=list(cached_entry.get("citations") or []),
            trace=cached_trace,
            status=str(cached_entry.get("status") or "done"),
            trace_id=trace_id,
            cached=True,
            route_intent=decision.intent,
            route_reason=decision.reason,
        )

    if decision.intent == "direct_reply" and decision.skip_rag:
        run_id = uuid.uuid4().hex
        trace_id = uuid.uuid4().hex
        answer = build_direct_reply(payload.message)
        latency_ms = (time.perf_counter() - t0) * 1000.0
        events = [
            _make_trace_event(
                "route_selected",
                run_id=run_id,
                trace_id=trace_id,
                route_intent=decision.intent,
                route_reason=decision.reason,
                confidence=decision.confidence,
                skip_rag=True,
            ),
            _make_trace_event(
                "cache_miss",
                run_id=run_id,
                trace_id=trace_id,
                cache_hit=False,
            ),
            _make_trace_event(
                "run_completed",
                run_id=run_id,
                trace_id=trace_id,
                latency_ms=latency_ms,
                status="done",
            ),
        ]
        cache.set(
            payload.message,
            {
                "answer": answer,
                "citations": [],
                "trace": events,
                "status": "done",
            },
            mode=cache_mode,
            allow_writes=allow_writes,
            content_version=content_version,
        )
        record_request_trace(
            trace_id=trace_id,
            route_intent=decision.intent,
            route_reason=decision.reason,
            cached=False,
            cache_status="cache_miss",
            provider="deterministic",
            model=decision.recommended_model,
            fallback_triggered=False,
            tool_calls=[],
            latency_ms=latency_ms,
            input_tokens=0,
            output_tokens=0,
            status="done",
            error=None,
            trace_path=trace_path,
        )
        return ChatResponse(
            answer=answer,
            citations=[],
            trace=events,
            status="done",
            trace_id=trace_id,
            cached=False,
            route_intent=decision.intent,
            route_reason=decision.reason,
        )

    try:
        result = await request.app.state.agent_loop.run(
            payload.message,
            project_filter=payload.project_filter,
        )
    except Exception as exc:
        latency_ms = (time.perf_counter() - t0) * 1000.0
        record_request_trace(
            trace_id=uuid.uuid4().hex,
            route_intent=decision.intent,
            route_reason=decision.reason,
            cached=False,
            cache_status="cache_miss",
            provider="unknown",
            model=decision.recommended_model,
            fallback_triggered=False,
            tool_calls=[],
            latency_ms=latency_ms,
            input_tokens=0,
            output_tokens=0,
            status="error",
            error=f"{type(exc).__name__}: {exc}",
            trace_path=trace_path,
        )
        raise

    latency_ms = (time.perf_counter() - t0) * 1000.0
    run_summary = summarize_run_events(result.trace)
    run_id = (
        str(result.trace[0].get("run_id"))
        if result.trace and result.trace[0].get("run_id")
        else uuid.uuid4().hex
    )
    enriched_trace = [
        _make_trace_event(
            "route_selected",
            run_id=run_id,
            trace_id=result.trace_id,
            route_intent=decision.intent,
            route_reason=decision.reason,
            confidence=decision.confidence,
            skip_rag=decision.skip_rag,
        ),
        _make_trace_event(
            "cache_miss",
            run_id=run_id,
            trace_id=result.trace_id,
            cache_hit=False,
        ),
        *result.trace,
    ]

    if result.status == "done" and not allow_writes:
        cache.set(
            payload.message,
            {
                "answer": result.answer,
                "citations": result.citations,
                "trace": enriched_trace,
                "status": result.status,
            },
            mode=cache_mode,
            allow_writes=allow_writes,
            content_version=content_version,
        )

    record_request_trace(
        trace_id=result.trace_id,
        route_intent=decision.intent,
        route_reason=decision.reason,
        cached=False,
        cache_status="cache_miss",
        provider=str(run_summary["provider"]),
        model=str(run_summary["model"]),
        fallback_triggered=bool(run_summary["fallback_triggered"]),
        tool_calls=list(run_summary["tool_calls"]),
        latency_ms=latency_ms,
        input_tokens=int(run_summary["input_tokens"]),
        output_tokens=int(run_summary["output_tokens"]),
        status=result.status,
        error=run_summary["error"],
        trace_path=trace_path,
    )

    return ChatResponse(
        answer=result.answer,
        citations=result.citations,
        trace=enriched_trace,
        status=result.status,
        trace_id=result.trace_id,
        cached=False,
        route_intent=decision.intent,
        route_reason=decision.reason,
    )


@router.get("/api/observability/metrics")
async def observability_metrics(request: Request) -> dict[str, Any]:
    return compute_metrics(
        cache=_get_cache(request),
        trace_path=_get_trace_path(request),
    )


@router.get("/api/observability/evals")
async def observability_evals(request: Request) -> dict[str, Any]:
    return load_eval_summary(
        eval_summary_path=_get_eval_summary_path(request),
    )
