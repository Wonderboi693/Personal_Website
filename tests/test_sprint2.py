from __future__ import annotations

import json
from pathlib import Path
from types import SimpleNamespace
from typing import Any

import pytest
from fastapi.testclient import TestClient

import ops_server
from app.harness.loop import AgentLoop
from app.harness.policies import PolicyError, validate_tool_call
from app.main import create_app
from app.observability.tracer import RunTracer


def test_ops_git_commits_and_validate_site_config() -> None:
    commits = ops_server.get_recent_git_commits(days=365, max_count=5)
    assert isinstance(commits, list)
    if commits:
        assert {"hash", "author", "date", "subject"} <= set(commits[0].keys())

    yaml_text = Path("content/site.config.yaml").read_text(encoding="utf-8")
    valid = ops_server.validate_site_config(yaml_text)
    assert valid == {"valid": True, "errors": []}

    invalid = ops_server.validate_site_config("profile: {}\n")
    assert invalid["valid"] is False
    assert invalid["errors"]


def test_ops_save_report_draft_guards_and_idempotency(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    reports_dir = tmp_path / "reports"
    idem_file = tmp_path / "logs" / "idempotency.json"
    monkeypatch.setattr(ops_server, "REPORTS_DIR", reports_dir.resolve())
    monkeypatch.setattr(ops_server, "IDEMPOTENCY_FILE", idem_file)

    with pytest.raises(ValueError):
        ops_server.save_report_draft("../escape.md", "hi", "k1")
    with pytest.raises(ValueError):
        ops_server.save_report_draft("notes.txt", "hi", "k1")

    first = ops_server.save_report_draft("draft.md", "# Hello", "key-1")
    assert first["status"] == "saved"
    assert first["deduplicated"] is False

    (reports_dir / "draft.md").write_text("modified-check", encoding="utf-8")
    second = ops_server.save_report_draft("draft.md", "# Different", "key-1")
    assert second["deduplicated"] is True
    assert (reports_dir / "draft.md").read_text(encoding="utf-8") == "modified-check"


def test_policy_validation() -> None:
    parsed = validate_tool_call("hybrid_rag_search", '{"query": "SwinPath", "top_k": 3}')
    assert parsed["query"] == "SwinPath"
    assert parsed["top_k"] == 3

    with pytest.raises(PolicyError):
        validate_tool_call("unknown_tool", "{}")
    with pytest.raises(PolicyError):
        validate_tool_call(
            "save_report_draft",
            '{"filename": "a.md", "markdown_body": "x", "idempotency_key": "k"}',
            allow_writes=False,
        )
    with pytest.raises(PolicyError):
        validate_tool_call("hybrid_rag_search", "{not-json")


def test_tracer_redacts_secrets(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", "secret-gemini-key-12345")
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@localhost:5432/db")
    trace_file = tmp_path / "traces.jsonl"
    tracer = RunTracer(trace_path=trace_file)
    event = tracer.emit(
        "run_started",
        message="key=secret-gemini-key-12345 db=postgresql://user:pass@localhost:5432/db",
    )
    raw = trace_file.read_text(encoding="utf-8")
    assert "secret-gemini-key-12345" not in raw
    assert "postgresql://user:pass@localhost:5432/db" not in raw
    assert "[REDACTED:GEMINI_API_KEY]" in event["message"]


async def test_loop_circuit_breaker_trips_on_repeated_failures(tmp_path: Path) -> None:
    class _FailingMCP:
        async def discover_tools(self) -> dict[str, str]:
            return {"hybrid_rag_search": "search"}

        async def call_tool(self, name: str, args_json: str, *, allow_writes: bool = False) -> Any:
            raise RuntimeError("MCP down")

    step_payload = json.dumps(
        {
            "status": "continue",
            "reasoning_summary": "Need to search",
            "facts_used": [],
            "next_action": {
                "type": "tool",
                "name": "hybrid_rag_search",
                "arguments_json": '{"query": "SwinPath"}',
            },
            "uncertainties": [],
            "success_evidence": [],
        }
    )
    fake_response = SimpleNamespace(
        text=step_payload,
        usage_metadata=SimpleNamespace(prompt_token_count=10, candidates_token_count=5),
    )
    fake_client = SimpleNamespace(
        models=SimpleNamespace(generate_content=lambda **kwargs: fake_response)
    )

    loop = AgentLoop(mcp_manager=_FailingMCP(), genai_client=fake_client)  # type: ignore[arg-type]
    tracer = RunTracer(trace_path=tmp_path / "traces.jsonl")
    result = await loop.run("Tell me about SwinPath", tracer=tracer)
    assert result.status == "blocked"
    assert "Circuit breaker" in result.answer


def test_api_health_and_chat_routes(monkeypatch: pytest.MonkeyPatch) -> None:
    app = create_app()

    async def _fake_health() -> dict[str, str]:
        return {"rag": "ok", "ops": "ok"}

    async def _fake_run(message: str, *, project_filter: str | None = None) -> Any:
        return SimpleNamespace(
            answer=f"Echo: {message}",
            citations=[],
            trace=[{"event": "run_completed"}],
            status="done",
            trace_id="trace-123",
        )

    monkeypatch.setattr("app.api.routes._check_postgres", lambda: "ok")
    monkeypatch.setattr(app.state.mcp_manager, "check_health", _fake_health)
    monkeypatch.setattr(app.state.agent_loop, "run", _fake_run)

    client = TestClient(app)
    health_resp = client.get("/health")
    assert health_resp.status_code == 200
    assert health_resp.json()["status"] == "ok"

    chat_resp = client.post(
        "/api/chat",
        json={"message": "Tell me about SwinPath", "project_filter": None},
    )
    assert chat_resp.status_code == 200
    body = chat_resp.json()
    assert body["answer"] == "Echo: Tell me about SwinPath"
    assert body["status"] == "done"
    assert body["trace_id"] == "trace-123"
