from __future__ import annotations

import json
from typing import Any, Literal

import httpx
from pydantic import BaseModel, Field

from app.harness.llm_client import generate_structured
from app.observability.tracer import RunTracer

REVIEWER_SYSTEM_PROMPT = """You are an independent Reviewer. You did not write the draft and must
not defend it.
Compare the draft against the original task, acceptance criteria, and raw tool trace.
Rules:
1. Mark verdict="fail" if ANY quantitative metric, model name, commit hash, or architectural claim
   in the draft is unsupported by the raw tool trace.
2. Mark verdict="fail" if acceptance criteria are not met.
3. Mark verdict="uncertain" only if the trace is ambiguous and cannot confirm or refute a claim.
4. Mark verdict="pass" only when every factual claim is grounded in evidence_checked.
Return strict JSON matching the ReviewVerdict schema."""


class ReviewVerdict(BaseModel):
    verdict: Literal["pass", "fail", "uncertain"]
    score: float = Field(ge=0.0, le=1.0)
    blocking_issues: list[str] = Field(default_factory=list)
    evidence_checked: list[str] = Field(default_factory=list)


async def review_draft(
    *,
    task: str,
    acceptance_criteria: list[str],
    tool_trace: list[dict[str, Any]] | str,
    draft: str,
    model: str | None = None,
    provider: str | None = None,
    tracer: RunTracer | None = None,
    genai_client: Any = None,
    http_client: httpx.AsyncClient | None = None,
) -> ReviewVerdict:
    """Critique a generated draft in a fresh, isolated LLM context."""
    trace_text = (
        tool_trace if isinstance(tool_trace, str) else json.dumps(tool_trace, indent=2, default=str)
    )
    criteria_text = "\n".join(f"- {item}" for item in acceptance_criteria)
    prompt = (
        f"Original task:\n{task}\n\n"
        f"Acceptance criteria:\n{criteria_text}\n\n"
        f"Raw tool execution trace:\n{trace_text}\n\n"
        f"Generated draft:\n{draft}\n\n"
        "Evaluate every claim in the draft strictly against the raw tool trace."
    )
    selected_provider = provider or (
        "gemini" if genai_client is not None and http_client is None else None
    )
    verdict, meta = await generate_structured(
        prompt=prompt,
        schema=ReviewVerdict,
        system_instruction=REVIEWER_SYSTEM_PROMPT,
        temperature=0.0,
        provider=selected_provider,
        ollama_model=model if selected_provider != "gemini" else None,
        gemini_model=model,
        tracer=tracer,
        genai_client=genai_client,
        http_client=http_client,
    )
    if tracer is not None:
        tracer.emit(
            "model_called",
            role="reviewer",
            provider=meta["provider"],
            model=meta["model"],
            latency_ms=meta["latency_ms"],
            input_tokens=meta["input_tokens"],
            output_tokens=meta["output_tokens"],
        )
    return verdict
