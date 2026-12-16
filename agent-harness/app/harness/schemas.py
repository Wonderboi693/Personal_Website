from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class NextAction(BaseModel):
    type: Literal["tool", "response", "handoff"]
    name: str
    arguments_json: str = Field(
        default="{}",
        description="JSON-encoded object of arguments for the selected tool or action.",
    )


class AgentStep(BaseModel):
    status: Literal["continue", "done", "needs_input", "blocked"]
    reasoning_summary: str
    facts_used: list[str] = Field(default_factory=list)
    next_action: NextAction
    uncertainties: list[str] = Field(default_factory=list)
    success_evidence: list[str] = Field(default_factory=list)
