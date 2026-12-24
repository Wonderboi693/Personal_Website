from __future__ import annotations

import json
import os
import re
import uuid
from datetime import UTC, datetime
from pathlib import Path
from typing import Any, Literal

ROOT_DIR = Path(__file__).resolve().parent.parent.parent.parent
DEFAULT_TRACE_PATH = ROOT_DIR / "logs" / "traces.jsonl"

EventName = Literal[
    "run_started",
    "route_selected",
    "cache_hit",
    "cache_miss",
    "context_loaded",
    "model_called",
    "provider_fallback",
    "tool_requested",
    "tool_completed",
    "run_completed",
]

_SECRET_PATTERNS = (
    re.compile(r"AIza[0-9A-Za-z_-]{20,}"),
    re.compile(r"postgres(?:ql)?://[^\s\"'<>]+"),
    re.compile(r"Bearer\s+[A-Za-z0-9._-]{16,}"),
)


def redact_secrets(value: Any) -> Any:
    """Recursively redact GEMINI_API_KEY, DATABASE_URL, POSTGRES_PASSWORD, and secret patterns."""
    if isinstance(value, str):
        redacted = value
        for env_name in ("GEMINI_API_KEY", "DATABASE_URL", "POSTGRES_PASSWORD"):
            secret = os.getenv(env_name, "")
            if secret and len(secret) >= 4:
                redacted = redacted.replace(secret, f"[REDACTED:{env_name}]")
        for pattern in _SECRET_PATTERNS:
            redacted = pattern.sub("[REDACTED:SECRET]", redacted)
        return redacted
    if isinstance(value, dict):
        return {k: redact_secrets(v) for k, v in value.items()}
    if isinstance(value, list):
        return [redact_secrets(item) for item in value]
    return value


class RunTracer:
    """Structured JSONL tracer for a single agent run."""

    def __init__(
        self,
        *,
        run_id: str | None = None,
        trace_id: str | None = None,
        trace_path: Path = DEFAULT_TRACE_PATH,
    ) -> None:
        self.run_id = run_id or uuid.uuid4().hex
        self.trace_id = trace_id or uuid.uuid4().hex
        self.trace_path = trace_path
        self.events: list[dict[str, Any]] = []

    def emit(
        self,
        event: EventName,
        *,
        latency_ms: float = 0.0,
        input_tokens: int = 0,
        output_tokens: int = 0,
        **fields: Any,
    ) -> dict[str, Any]:
        record: dict[str, Any] = {
            "event": event,
            "run_id": self.run_id,
            "trace_id": self.trace_id,
            "timestamp": datetime.now(UTC).isoformat(),
            "latency_ms": round(latency_ms, 2),
            "input_tokens": input_tokens,
            "output_tokens": output_tokens,
            **fields,
        }
        safe_record: dict[str, Any] = redact_secrets(record)
        self.events.append(safe_record)
        self.trace_path.parent.mkdir(parents=True, exist_ok=True)
        with self.trace_path.open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(safe_record, default=str) + "\n")
        return safe_record
