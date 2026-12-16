from __future__ import annotations

import json
from pathlib import Path
from types import SimpleNamespace
from typing import Any

import httpx

from app.harness.llm_client import generate_structured
from app.harness.loop import AgentLoop
from app.harness.reviewer import review_draft
from app.harness.schemas import AgentStep
from app.observability.tracer import RunTracer


class _DummyMCP:
    def __init__(self, *, fail_calls: bool = False) -> None:
        self.fail_calls = fail_calls

    async def discover_tools(self) -> dict[str, str]:
        return {"hybrid_rag_search": "Search portfolio docs"}

    async def call_tool(self, name: str, args_json: str, *, allow_writes: bool = False) -> Any:
        if self.fail_calls:
            raise RuntimeError("MCP unavailable")
        return [{"project_slug": "swinpath", "source_path": "content/projects/swinpath.md"}]


def _step_response(status: str = "continue", action_type: str = "tool") -> SimpleNamespace:
    payload = json.dumps(
        {
            "status": status,
            "reasoning_summary": "Step summary",
            "facts_used": [],
            "next_action": {
                "type": action_type,
                "name": "hybrid_rag_search",
                "arguments_json": '{"query": "SwinPath"}',
            },
            "uncertainties": [],
            "success_evidence": [],
        }
    )
    return SimpleNamespace(
        text=payload,
        usage_metadata=SimpleNamespace(prompt_token_count=20, candidates_token_count=10),
    )


async def test_loop_circuit_breaker_on_repeated_failures(tmp_path: Path) -> None:
    client = SimpleNamespace(
        models=SimpleNamespace(generate_content=lambda **kw: _step_response("continue", "tool"))
    )
    loop = AgentLoop(mcp_manager=_DummyMCP(fail_calls=True), genai_client=client)  # type: ignore[arg-type]
    result = await loop.run("SwinPath metrics", tracer=RunTracer(trace_path=tmp_path / "t.jsonl"))
    assert result.status == "blocked"
    assert "Circuit breaker" in result.answer


async def test_loop_respects_max_iterations_cap(tmp_path: Path) -> None:
    calls = 0

    def _gen(**kw: Any) -> SimpleNamespace:
        nonlocal calls
        calls += 1
        return _step_response("continue", "tool")

    client = SimpleNamespace(models=SimpleNamespace(generate_content=_gen))
    loop = AgentLoop(
        mcp_manager=_DummyMCP(fail_calls=False),  # type: ignore[arg-type]
        max_iterations=3,
        genai_client=client,
    )
    result = await loop.run("Loop forever", tracer=RunTracer(trace_path=tmp_path / "t.jsonl"))
    assert result.status == "blocked"
    assert calls == 3


async def test_reviewer_rejects_synthetic_hallucinated_metrics() -> None:
    verdict_json = json.dumps(
        {
            "verdict": "fail",
            "score": 0.1,
            "blocking_issues": ["Claimed 99.9% accuracy is not present in raw tool trace."],
            "evidence_checked": ["swinpath.md: 95.65% Hit Rate@1"],
        }
    )
    fake_client = SimpleNamespace(
        models=SimpleNamespace(
            generate_content=lambda **kw: SimpleNamespace(text=verdict_json)
        )
    )
    verdict = await review_draft(
        task="Summarize SwinPath",
        acceptance_criteria=["Only cite metrics present in the tool trace."],
        tool_trace=[{"tool": "hybrid_rag_search", "output": [{"content": "95.65% Hit Rate@1"}]}],
        draft="SwinPath achieved 99.9% Hit Rate@1.",
        genai_client=fake_client,
    )
    assert verdict.verdict == "fail"
    assert verdict.blocking_issues


async def test_loop_retries_transient_429_and_succeeds(
    tmp_path: Path, monkeypatch: Any
) -> None:
    async def _fast_sleep(_: float) -> None:
        return None

    monkeypatch.setattr("app.harness.llm_client.asyncio.sleep", _fast_sleep)
    attempts = 0

    def _gen(**kw: Any) -> SimpleNamespace:
        nonlocal attempts
        attempts += 1
        if attempts == 1:
            raise RuntimeError("429 RESOURCE_EXHAUSTED")
        return _step_response("done", "response")

    client = SimpleNamespace(models=SimpleNamespace(generate_content=_gen))
    loop = AgentLoop(mcp_manager=_DummyMCP(fail_calls=False), genai_client=client)  # type: ignore[arg-type]
    result = await loop.run("SwinPath", tracer=RunTracer(trace_path=tmp_path / "t.jsonl"))
    assert result.status == "done"
    assert attempts == 2


async def test_llm_client_ollama_structured_and_gemini_fallback(tmp_path: Path) -> None:
    step_json = _step_response("done", "response").text

    def _ok_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "message": {"content": step_json},
                "prompt_eval_count": 42,
                "eval_count": 18,
            },
        )

    async with httpx.AsyncClient(transport=httpx.MockTransport(_ok_handler)) as mock_http:
        parsed, meta = await generate_structured(
            "Test prompt",
            AgentStep,
            provider="ollama",
            http_client=mock_http,
        )
    assert parsed.status == "done"
    assert meta["provider"] == "ollama"
    assert meta["input_tokens"] == 42
    assert meta["output_tokens"] == 18

    def _fail_handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("Connection refused", request=request)

    fake_gemini = SimpleNamespace(
        models=SimpleNamespace(generate_content=lambda **kw: _step_response("done", "response"))
    )
    tracer = RunTracer(trace_path=tmp_path / "fallback.jsonl")
    async with httpx.AsyncClient(transport=httpx.MockTransport(_fail_handler)) as fail_http:
        parsed_fb, meta_fb = await generate_structured(
            "Test fallback",
            AgentStep,
            provider="ollama",
            tracer=tracer,
            genai_client=fake_gemini,
            http_client=fail_http,
        )
    assert parsed_fb.status == "done"
    assert meta_fb["provider"] == "gemini"
    assert any(ev["event"] == "provider_fallback" for ev in tracer.events)
