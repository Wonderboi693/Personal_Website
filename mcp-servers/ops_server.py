from __future__ import annotations

import json
import os
import subprocess
from pathlib import Path
from typing import Any

import yaml
from dotenv import load_dotenv
from mcp.server.mcpserver import MCPServer
from pydantic import BaseModel, ConfigDict, ValidationError

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")

REPORTS_DIR = (ROOT_DIR / "content" / "reports").resolve()
IDEMPOTENCY_FILE = ROOT_DIR / "logs" / "idempotency.json"

mcp = MCPServer("portfolio-ops")


class _StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ProfileConfig(_StrictModel):
    monogram: str
    brand: str
    eyebrow: str
    name: str
    role: str
    summary: str
    primary_cta: str
    secondary_cta: str


class SkillConfig(_StrictModel):
    index: str
    discipline: str
    items: str


class MetricConfig(_StrictModel):
    label: str
    value: str


class ProjectConfig(_StrictModel):
    id: str
    index: str
    category: str
    title: str
    summary: str
    topics: list[str]
    metrics: list[MetricConfig]
    details: str


class SiteConfig(_StrictModel):
    profile: ProfileConfig
    skills: list[SkillConfig]
    projects: list[ProjectConfig]
    education: dict[str, Any] | None = None
    contact: dict[str, Any] | None = None


@mcp.tool()
def get_recent_git_commits(days: int = 7, max_count: int = 25) -> list[dict[str, str]]:
    """Return recent git commits as structured dicts using fixed subprocess arguments."""
    bounded_days = max(1, min(days, 365))
    bounded_count = max(1, min(max_count, 100))
    cmd = [
        "git",
        "log",
        f"--since={bounded_days} days ago",
        f"-n{bounded_count}",
        "--format=%H%x1f%an%x1f%aI%x1f%s",
    ]
    proc = subprocess.run(
        cmd,
        cwd=ROOT_DIR,
        capture_output=True,
        text=True,
        check=True,
        shell=False,
        timeout=10,
    )
    commits: list[dict[str, str]] = []
    for line in proc.stdout.splitlines():
        if not line.strip():
            continue
        commit_hash, author, date, subject = line.split("\x1f", 3)
        commits.append(
            {
                "hash": commit_hash,
                "author": author,
                "date": date,
                "subject": subject,
            }
        )
    return commits


@mcp.tool()
def validate_site_config(yaml_content: str) -> dict[str, Any]:
    """Safely parse YAML and validate against the strict SiteConfig Pydantic schema."""
    try:
        parsed = yaml.safe_load(yaml_content)
    except yaml.YAMLError as exc:
        return {"valid": False, "errors": [f"YAML parse error: {exc}"]}

    if not isinstance(parsed, dict):
        return {"valid": False, "errors": ["Root YAML value must be a mapping."]}

    try:
        SiteConfig.model_validate(parsed)
    except ValidationError as exc:
        errors = [
            f"{'.'.join(str(p) for p in err['loc']) or 'root'}: {err['msg']}"
            for err in exc.errors()
        ]
        return {"valid": False, "errors": errors}

    return {"valid": True, "errors": []}


def _load_idempotency_store() -> dict[str, dict[str, Any]]:
    if not IDEMPOTENCY_FILE.exists():
        return {}
    raw = json.loads(IDEMPOTENCY_FILE.read_text(encoding="utf-8"))
    return raw if isinstance(raw, dict) else {}


def _save_idempotency_store(store: dict[str, dict[str, Any]]) -> None:
    IDEMPOTENCY_FILE.parent.mkdir(parents=True, exist_ok=True)
    IDEMPOTENCY_FILE.write_text(json.dumps(store, indent=2), encoding="utf-8")


@mcp.tool()
def save_report_draft(filename: str, markdown_body: str, idempotency_key: str) -> dict[str, Any]:
    """Save a markdown report draft under content/reports with path and idempotency guards."""
    if not idempotency_key.strip():
        raise ValueError("idempotency_key must be non-empty.")
    if not filename or "/" in filename or "\\" in filename or ".." in filename:
        raise ValueError("Invalid filename: path traversal or separators are not allowed.")
    if not filename.endswith(".md"):
        raise ValueError("Filename must end with '.md'.")

    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    target = (REPORTS_DIR / filename).resolve()
    if target.parent != REPORTS_DIR:
        raise ValueError("Resolved path escapes content/reports directory.")

    # shortcut: JSON file store for local dev; swap for SQL/locking if concurrent.
    store = _load_idempotency_store()
    if idempotency_key in store:
        return {**store[idempotency_key], "deduplicated": True}

    encoded = markdown_body.encode("utf-8")
    target.write_bytes(encoded)
    result: dict[str, Any] = {
        "status": "saved",
        "filename": filename,
        "path": str(target),
        "bytes": len(encoded),
        "idempotency_key": idempotency_key,
    }
    store[idempotency_key] = result
    _save_idempotency_store(store)
    return {**result, "deduplicated": False}


if __name__ == "__main__":
    port = int(os.getenv("MCP_OPS_PORT", "8002"))
    mcp.run(transport="sse", host="0.0.0.0", port=port)
