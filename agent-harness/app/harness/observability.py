from __future__ import annotations

import json
import math
import threading
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from app.harness.cache import ResponseCache
from app.observability.tracer import DEFAULT_TRACE_PATH, ROOT_DIR, redact_secrets

DEFAULT_EVAL_SUMMARY_PATH = ROOT_DIR / "logs" / "eval_summary.json"

_WRITE_LOCK = threading.Lock()


def summarize_run_events(events: list[dict[str, Any]]) -> dict[str, Any]:
    """Extract provider, model, fallback, tool calls, tokens, and error from RunTracer events."""
    provider = "unknown"
    model = "unknown"
    fallback_triggered = False
    tool_calls: list[str] = []
    input_tokens = 0
    output_tokens = 0
    last_error: str | None = None

    for ev in events:
        event_name = ev.get("event")
        if event_name == "provider_fallback":
            fallback_triggered = True
        elif event_name == "model_called":
            if isinstance(ev.get("provider"), str) and ev["provider"]:
                provider = ev["provider"]
            if isinstance(ev.get("model"), str) and ev["model"]:
                model = ev["model"]
            input_tokens += int(ev.get("input_tokens") or 0)
            output_tokens += int(ev.get("output_tokens") or 0)
            if ev.get("error"):
                last_error = str(ev["error"])
        elif event_name == "tool_requested":
            tool_name = ev.get("tool")
            if isinstance(tool_name, str) and tool_name:
                tool_calls.append(tool_name)
        elif event_name == "tool_completed" and ev.get("error"):
            last_error = str(ev["error"])

    return {
        "provider": provider,
        "model": model,
        "fallback_triggered": fallback_triggered,
        "tool_calls": tool_calls,
        "input_tokens": input_tokens,
        "output_tokens": output_tokens,
        "error": last_error,
    }


def record_request_trace(
    *,
    trace_id: str,
    route_intent: str,
    cached: bool,
    provider: str,
    model: str,
    fallback_triggered: bool,
    tool_calls: list[str],
    latency_ms: float,
    input_tokens: int,
    output_tokens: int,
    status: str,
    error: str | None = None,
    route_reason: str = "",
    cache_status: str | None = None,
    trace_path: Path = DEFAULT_TRACE_PATH,
) -> dict[str, Any]:
    """Append one secret-redacted structured request record to logs/traces.jsonl."""
    resolved_cache_status = cache_status or ("cache_hit" if cached else "cache_miss")
    record: dict[str, Any] = {
        "record_type": "request_trace",
        "trace_id": trace_id,
        "timestamp": datetime.now(UTC).isoformat(),
        "route_intent": route_intent,
        "route_reason": route_reason,
        "cached": cached,
        "cache_status": resolved_cache_status,
        "provider": provider,
        "model": model,
        "fallback_triggered": fallback_triggered,
        "tool_calls": list(tool_calls),
        "latency_ms": round(float(latency_ms), 2),
        "input_tokens": int(input_tokens),
        "output_tokens": int(output_tokens),
        "status": status,
        "error": error,
    }
    safe_record: dict[str, Any] = redact_secrets(record)
    with _WRITE_LOCK:
        trace_path.parent.mkdir(parents=True, exist_ok=True)
        with trace_path.open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(safe_record, default=str) + "\n")
    return safe_record


def _percentile(sorted_values: list[float], pct: float) -> float:
    if not sorted_values:
        return 0.0
    if len(sorted_values) == 1:
        return round(sorted_values[0], 2)
    rank = (pct / 100.0) * (len(sorted_values) - 1)
    low = math.floor(rank)
    high = math.ceil(rank)
    if low == high:
        return round(sorted_values[low], 2)
    weight = rank - low
    return round(sorted_values[low] * (1.0 - weight) + sorted_values[high] * weight, 2)


def _read_request_traces(trace_path: Path) -> list[dict[str, Any]]:
    if not trace_path.is_file():
        return []
    records: list[dict[str, Any]] = []
    with trace_path.open("r", encoding="utf-8") as fh:
        for line in fh:
            raw = line.strip()
            if not raw:
                continue
            try:
                parsed = json.loads(raw)
            except json.JSONDecodeError:
                continue
            if not isinstance(parsed, dict):
                continue
            if parsed.get("record_type") == "request_trace" or (
                "route_intent" in parsed and "cached" in parsed and "event" not in parsed
            ):
                records.append(parsed)
    return records


def compute_metrics(
    *,
    cache: ResponseCache | None = None,
    trace_path: Path = DEFAULT_TRACE_PATH,
) -> dict[str, Any]:
    """Aggregate live metrics from ResponseCache and logs/traces.jsonl."""
    records = _read_request_traces(trace_path)
    total_requests = len(records)

    route_breakdown: dict[str, int] = {}
    provider_usage: dict[str, int] = {
        "ollama": 0,
        "gemini": 0,
        "deterministic": 0,
        "cache": 0,
    }
    status_breakdown: dict[str, int] = {}
    fallback_count = 0
    trace_cache_hits = 0
    error_or_blocked = 0
    latencies: list[float] = []
    total_input_tokens = 0
    total_output_tokens = 0

    for rec in records:
        intent = str(rec.get("route_intent") or "unknown")
        route_breakdown[intent] = route_breakdown.get(intent, 0) + 1

        prov = str(rec.get("provider") or "unknown")
        provider_usage[prov] = provider_usage.get(prov, 0) + 1

        if bool(rec.get("fallback_triggered")):
            fallback_count += 1
        if bool(rec.get("cached")):
            trace_cache_hits += 1

        st = str(rec.get("status") or "unknown")
        status_breakdown[st] = status_breakdown.get(st, 0) + 1
        if st in {"blocked", "error", "rejected"} or rec.get("error"):
            error_or_blocked += 1

        lat = rec.get("latency_ms")
        if isinstance(lat, (int, float)) and math.isfinite(float(lat)):
            latencies.append(float(lat))

        total_input_tokens += int(rec.get("input_tokens") or 0)
        total_output_tokens += int(rec.get("output_tokens") or 0)

    latencies.sort()
    mean_latency = round(sum(latencies) / len(latencies), 2) if latencies else 0.0
    error_blocked_rate = round(error_or_blocked / total_requests, 4) if total_requests > 0 else 0.0
    trace_hit_rate = round(trace_cache_hits / total_requests, 4) if total_requests > 0 else 0.0

    cache_stats = (
        cache.stats()
        if cache is not None
        else {
            "enabled": False,
            "hits": 0,
            "misses": 0,
            "size": 0,
            "max_entries": 0,
            "ttl_seconds": 0.0,
            "hit_rate": 0.0,
        }
    )
    effective_hit_rate = (
        cache_stats["hit_rate"]
        if (cache_stats["hits"] + cache_stats["misses"]) > 0
        else trace_hit_rate
    )

    return {
        "total_requests": total_requests,
        "cache_hit_rate": effective_hit_rate,
        "cache": cache_stats,
        "route_breakdown": route_breakdown,
        "provider_usage": {
            **provider_usage,
            "gemini_fallback_count": fallback_count,
        },
        "status_breakdown": status_breakdown,
        "error_or_blocked_count": error_or_blocked,
        "error_or_blocked_rate": error_blocked_rate,
        "latency_ms": {
            "p50": _percentile(latencies, 50.0),
            "p95": _percentile(latencies, 95.0),
            "mean": mean_latency,
        },
        "tokens": {
            "total_input": total_input_tokens,
            "total_output": total_output_tokens,
        },
    }


def load_eval_summary(
    *,
    eval_summary_path: Path = DEFAULT_EVAL_SUMMARY_PATH,
) -> dict[str, Any]:
    """Read the latest chatbot eval summary from logs/eval_summary.json."""
    if not eval_summary_path.is_file():
        return {
            "status": "not_run",
            "available": False,
            "message": (
                "No eval summary found yet. Run `uv run python evals/run_evals.py --offline` "
                "or `--live` to generate logs/eval_summary.json."
            ),
            "summary": None,
        }

    try:
        raw = json.loads(eval_summary_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        return {
            "status": "error",
            "available": False,
            "message": f"Failed to read eval summary: {exc}",
            "summary": None,
        }

    if not isinstance(raw, dict):
        return {
            "status": "error",
            "available": False,
            "message": "Eval summary JSON root must be an object.",
            "summary": None,
        }

    return {
        "status": "ok",
        "available": True,
        "summary": raw,
        **raw,
    }
