from __future__ import annotations

import json
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, ValidationError


class PolicyError(ValueError):
    """Raised when a requested tool call violates harness policy."""


class _StrictArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")


class HybridRagSearchArgs(_StrictArgs):
    query: str = Field(min_length=1)
    top_k: int = Field(default=5, ge=1, le=20)
    project_filter: str | None = None


class GetProjectMetadataArgs(_StrictArgs):
    project_slug: str | None = None


class GetRecentGitCommitsArgs(_StrictArgs):
    days: int = Field(default=7, ge=1, le=365)
    max_count: int = Field(default=25, ge=1, le=100)


class ValidateSiteConfigArgs(_StrictArgs):
    yaml_content: str = Field(min_length=1)


class SaveReportDraftArgs(_StrictArgs):
    filename: str = Field(min_length=1)
    markdown_body: str
    idempotency_key: str = Field(min_length=1)


READ_ONLY_TOOL_SCHEMAS: dict[str, type[_StrictArgs]] = {
    "hybrid_rag_search": HybridRagSearchArgs,
    "get_project_metadata": GetProjectMetadataArgs,
    "get_recent_git_commits": GetRecentGitCommitsArgs,
    "validate_site_config": ValidateSiteConfigArgs,
}

WRITE_TOOL_SCHEMAS: dict[str, type[_StrictArgs]] = {
    "save_report_draft": SaveReportDraftArgs,
}

ALLOWED_TOOLS: dict[str, type[_StrictArgs]] = {
    **READ_ONLY_TOOL_SCHEMAS,
    **WRITE_TOOL_SCHEMAS,
}


def is_write_tool(tool_name: str) -> bool:
    return tool_name in WRITE_TOOL_SCHEMAS


def validate_tool_call(
    tool_name: str,
    arguments_json: str,
    *,
    allow_writes: bool = False,
) -> dict[str, Any]:
    """Validate tool name, write permissions, and JSON arguments against tool schemas."""
    if tool_name not in ALLOWED_TOOLS:
        raise PolicyError(f"Tool '{tool_name}' is not in the explicit allowlist.")

    if is_write_tool(tool_name) and not allow_writes:
        raise PolicyError(f"Write tool '{tool_name}' is not permitted in read-only mode.")

    try:
        raw_args = json.loads(arguments_json or "{}")
    except json.JSONDecodeError as exc:
        raise PolicyError(f"Invalid arguments_json for '{tool_name}': {exc}") from exc

    if not isinstance(raw_args, dict):
        raise PolicyError(f"Tool '{tool_name}' arguments_json must decode to a JSON object.")

    schema = ALLOWED_TOOLS[tool_name]
    try:
        validated = schema.model_validate(raw_args)
    except ValidationError as exc:
        raise PolicyError(f"Argument validation failed for '{tool_name}': {exc}") from exc

    return validated.model_dump()
