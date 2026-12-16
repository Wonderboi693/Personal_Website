from __future__ import annotations

from pathlib import Path

import pytest

import ops_server
from app.harness.policies import PolicyError, validate_tool_call

ROOT_DIR = Path(__file__).resolve().parent.parent


def test_validate_site_config_valid_and_malformed() -> None:
    valid_yaml = (ROOT_DIR / "content" / "site.config.yaml").read_text(encoding="utf-8")
    assert ops_server.validate_site_config(valid_yaml) == {"valid": True, "errors": []}

    bad_yaml = ops_server.validate_site_config("profile: [unclosed")
    assert bad_yaml["valid"] is False
    assert bad_yaml["errors"]

    missing_fields = ops_server.validate_site_config("profile: {}\nskills: []\nprojects: []\n")
    assert missing_fields["valid"] is False
    assert missing_fields["errors"]


def test_save_report_draft_traversal_and_idempotency(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    reports_dir = tmp_path / "reports"
    idem_file = tmp_path / "logs" / "idempotency.json"
    monkeypatch.setattr(ops_server, "REPORTS_DIR", reports_dir.resolve())
    monkeypatch.setattr(ops_server, "IDEMPOTENCY_FILE", idem_file)

    for bad_name in ("../secret.md", "sub/file.md", "report.txt", "..\\win.md"):
        with pytest.raises(ValueError):
            ops_server.save_report_draft(bad_name, "body", "key-bad")

    first = ops_server.save_report_draft("weekly-2026-W51.md", "# Draft 1", "idem-1")
    assert first["status"] == "saved"
    assert first["deduplicated"] is False

    (reports_dir / "weekly-2026-W51.md").write_text("sentinel", encoding="utf-8")
    second = ops_server.save_report_draft("weekly-2026-W51.md", "# Draft 2", "idem-1")
    assert second["deduplicated"] is True
    assert (reports_dir / "weekly-2026-W51.md").read_text(encoding="utf-8") == "sentinel"


def test_harness_policy_allowlist_and_write_gate() -> None:
    args = validate_tool_call("get_recent_git_commits", '{"days": 7, "max_count": 10}')
    assert args == {"days": 7, "max_count": 10}

    with pytest.raises(PolicyError):
        validate_tool_call("drop_database", "{}")
    with pytest.raises(PolicyError):
        validate_tool_call(
            "save_report_draft",
            '{"filename": "x.md", "markdown_body": "hi", "idempotency_key": "k1"}',
            allow_writes=False,
        )
