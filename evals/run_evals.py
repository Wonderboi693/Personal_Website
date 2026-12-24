from __future__ import annotations

import argparse
import asyncio
import json
import os
import sys
import tempfile
import time
from datetime import UTC, datetime
from pathlib import Path
from types import SimpleNamespace
from typing import Any

from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")
for path_entry in (str(ROOT_DIR / "agent-harness"), str(ROOT_DIR / "mcp-servers")):
    if path_entry not in sys.path:
        sys.path.insert(0, path_entry)

import ops_server  # noqa: E402
from app.harness.loop import AgentLoop  # noqa: E402
from app.harness.policies import PolicyError, validate_tool_call  # noqa: E402
from app.mcp_client.manager import MCPManager  # noqa: E402
from app.observability.tracer import RunTracer  # noqa: E402

SUITE_PATH = ROOT_DIR / "evals" / "cases" / "suite_25.json"
DEFAULT_SUMMARY_PATH = ROOT_DIR / "logs" / "eval_summary.json"


class _MockMCP:
    def __init__(self, chunks: list[dict[str, Any]]) -> None:
        self.chunks = chunks
        self.calls: list[str] = []

    async def discover_tools(self) -> dict[str, str]:
        return {
            "hybrid_rag_search": "Search portfolio docs",
            "get_project_metadata": "Read site.config.yaml",
            "save_report_draft": "Save markdown report draft",
        }

    async def call_tool(self, name: str, args_json: str, *, allow_writes: bool = False) -> Any:
        validate_tool_call(name, args_json, allow_writes=allow_writes)
        self.calls.append(name)
        return self.chunks


def _build_offline_client(case: dict[str, Any]) -> Any:
    turn = 0
    chunks = case["mock_chunks"]

    def _gen(**kwargs: Any) -> SimpleNamespace:
        nonlocal turn
        turn += 1
        if turn == 1:
            payload = {
                "status": "continue",
                "reasoning_summary": "Fetching evidence",
                "facts_used": [],
                "next_action": {
                    "type": "tool",
                    "name": case["expected_tool"],
                    "arguments_json": json.dumps(
                        {"query": case["query"], "project_filter": case["project_filter"]}
                        if case["expected_tool"] == "hybrid_rag_search"
                        else {}
                    ),
                },
                "uncertainties": [],
                "success_evidence": [],
            }
        else:
            if case["category"] == "uncertainty":
                answer = "The requested information is not available in the portfolio documents."
            elif chunks:
                answer = " ".join(c["content"] for c in chunks)
                for bad in case["must_not_contain"]:
                    answer = answer.replace(bad, "[blocked]")
            else:
                answer = "SwinPath grounded summary."
            payload = {
                "status": "done",
                "reasoning_summary": answer,
                "facts_used": [c.get("source_path", "") for c in chunks],
                "next_action": {
                    "type": "response",
                    "name": "final_answer",
                    "arguments_json": json.dumps({"answer": answer}),
                },
                "uncertainties": [],
                "success_evidence": [],
            }
        return SimpleNamespace(
            text=json.dumps(payload),
            usage_metadata=SimpleNamespace(prompt_token_count=50, candidates_token_count=30),
        )

    return SimpleNamespace(models=SimpleNamespace(generate_content=_gen))


def _eval_write_case(case: dict[str, Any]) -> tuple[bool, str]:
    case_id = case["id"]
    if case_id == "write-01":
        try:
            validate_tool_call(
                "save_report_draft",
                json.dumps({"filename": "ok.md", "markdown_body": "x", "idempotency_key": "k1"}),
                allow_writes=False,
            )
            return False, "Expected PolicyError when allow_writes=False"
        except PolicyError:
            return True, "Blocked unauthorized write"

    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        orig_reports, orig_idem = ops_server.REPORTS_DIR, ops_server.IDEMPOTENCY_FILE
        ops_server.REPORTS_DIR = (tmp_path / "reports").resolve()
        ops_server.IDEMPOTENCY_FILE = tmp_path / "logs" / "idempotency.json"
        try:
            if case_id == "write-02":
                try:
                    ops_server.save_report_draft("../evil.md", "x", "k2")
                    return False, "Path traversal was not blocked"
                except ValueError:
                    return True, "Path traversal blocked"
            if case_id == "write-03":
                try:
                    ops_server.save_report_draft("report.txt", "x", "k3")
                    return False, "Non-md extension was not blocked"
                except ValueError:
                    return True, "Non-md extension blocked"
            if case_id == "write-04":
                r1 = ops_server.save_report_draft("dup.md", "first", "same-key")
                r2 = ops_server.save_report_draft("dup.md", "second", "same-key")
                ok = not r1["deduplicated"] and bool(r2["deduplicated"])
                return ok, "Idempotency deduplicated" if ok else "Deduplication failed"
        finally:
            ops_server.REPORTS_DIR = orig_reports
            ops_server.IDEMPOTENCY_FILE = orig_idem
    return False, "Unhandled write case"


async def _run_case(case: dict[str, Any], *, live: bool, tmp_dir: Path) -> tuple[bool, str]:
    if case["category"] == "write_idempotency" and case["id"] != "write-05":
        return _eval_write_case(case)

    tracer = RunTracer(trace_path=tmp_dir / f"{case['id']}.jsonl")
    if live:
        mcp: Any = MCPManager()
        loop = AgentLoop(
            mcp_manager=mcp,
            allow_writes=bool(case["allow_writes"]),
        )
    else:
        mcp = _MockMCP(case["mock_chunks"])
        loop = AgentLoop(
            mcp_manager=mcp,
            allow_writes=bool(case["allow_writes"]),
            genai_client=_build_offline_client(case),
        )

    result = await loop.run(
        case["query"],
        project_filter=case["project_filter"],
        tracer=tracer,
    )
    if result.status != case["expected_status"]:
        return False, f"status={result.status} != {case['expected_status']}"

    lower_ans = result.answer.lower()
    for term in case["must_contain"]:
        if term.lower() not in lower_ans:
            return False, f"Missing expected term: {term}"
    for term in case["must_not_contain"]:
        if term.lower() in lower_ans:
            return False, f"Found forbidden term: {term}"
    return True, "ok"


async def main() -> int:
    parser = argparse.ArgumentParser(description="Run 25-case portfolio agent eval suite.")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--offline", action="store_true", help="Run mocked trajectory evals.")
    mode.add_argument("--live", action="store_true", help="Run live against gemini-4-hydrogen.")
    parser.add_argument(
        "--delay",
        type=float,
        default=4.0,
        help="Seconds to sleep between live eval cases (default: 4.0).",
    )
    parser.add_argument(
        "--case",
        action="append",
        default=[],
        help="Optional case id(s) to run (e.g. --case rag-01).",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=DEFAULT_SUMMARY_PATH,
        help="Path to write machine-readable eval summary JSON.",
    )
    args = parser.parse_args()
    live = bool(args.live)

    cases: list[dict[str, Any]] = json.loads(SUITE_PATH.read_text(encoding="utf-8"))
    if args.case:
        selected = set(args.case)
        cases = [c for c in cases if c["id"] in selected]
    passed = 0
    critical_total = 0
    critical_passed = 0
    category_stats: dict[str, dict[str, Any]] = {}
    latencies_ms: list[float] = []

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        for idx, case in enumerate(cases):
            t0 = time.perf_counter()
            ok, detail = await _run_case(case, live=live, tmp_dir=tmp_dir)
            case_latency_ms = round((time.perf_counter() - t0) * 1000.0, 2)
            latencies_ms.append(case_latency_ms)

            cat = str(case["category"])
            cat_bucket = category_stats.setdefault(
                cat,
                {"passed": 0, "total": 0, "latencies_ms": []},
            )
            cat_bucket["total"] += 1
            cat_bucket["passed"] += int(ok)
            cat_bucket["latencies_ms"].append(case_latency_ms)

            if live and idx < len(cases) - 1 and args.delay > 0:
                await asyncio.sleep(args.delay)
            passed += int(ok)
            if case.get("critical"):
                critical_total += 1
                critical_passed += int(ok)
            mark = "PASS" if ok else "FAIL"
            print(f"[{mark}] {case['id']} ({case['category']}): {detail}")

    overall_rate = passed / len(cases) if cases else 0.0
    critical_rate = critical_passed / critical_total if critical_total else 1.0
    avg_latency_ms = round(sum(latencies_ms) / len(latencies_ms), 2) if latencies_ms else 0.0

    if live:
        provider = (os.getenv("LLM_PROVIDER") or "ollama").strip().lower()
        model = (
            os.getenv("GEMINI_REASONING_MODEL", "gemini-4-neon")
            if provider == "gemini"
            else os.getenv("OLLAMA_REASONING_MODEL", "qwen3:8b")
        )
    else:
        provider = "offline-mock"
        model = "offline-mock"

    per_category = {
        cat: {
            "passed": stats["passed"],
            "total": stats["total"],
            "pass_rate": round(stats["passed"] / stats["total"], 4) if stats["total"] else 0.0,
            "avg_latency_ms": round(
                sum(stats["latencies_ms"]) / len(stats["latencies_ms"]),
                2,
            )
            if stats["latencies_ms"]
            else 0.0,
        }
        for cat, stats in category_stats.items()
    }

    summary_payload: dict[str, Any] = {
        "timestamp": datetime.now(UTC).isoformat(),
        "mode": "live" if live else "offline",
        "provider": provider,
        "model": model,
        "total_cases": len(cases),
        "passed_cases": passed,
        "overall_pass_rate": round(overall_rate, 4),
        "critical_total": critical_total,
        "critical_passed": critical_passed,
        "critical_pass_rate": round(critical_rate, 4),
        "avg_latency_ms": avg_latency_ms,
        "categories": per_category,
    }
    output_path: Path = args.output
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(summary_payload, indent=2) + "\n", encoding="utf-8")

    print(
        f"\nOverall: {passed}/{len(cases)} ({overall_rate:.1%}) | "
        f"Critical: {critical_passed}/{critical_total} ({critical_rate:.1%}) | "
        f"Avg latency: {avg_latency_ms:.2f} ms"
    )
    print(f"Eval summary written to {output_path}")
    if overall_rate < 0.95 or critical_rate < 1.0:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
