from __future__ import annotations

import os
from typing import Any

import psycopg
from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

router = APIRouter()


class ChatRequest(BaseModel):
    message: str = Field(min_length=1)
    project_filter: str | None = None


class ChatResponse(BaseModel):
    answer: str
    citations: list[dict[str, Any]]
    trace: list[dict[str, Any]]
    status: str
    trace_id: str


def _check_postgres() -> str:
    database_url = os.getenv("DATABASE_URL", "")
    if not database_url:
        return "error: DATABASE_URL not set"
    try:
        with psycopg.connect(database_url, connect_timeout=3) as conn, conn.cursor() as cur:
            cur.execute("SELECT 1")
            cur.fetchone()
        return "ok"
    except Exception as exc:
        return f"error: {type(exc).__name__}: {exc}"


@router.get("/health")
async def health(request: Request) -> dict[str, Any]:
    db_status = _check_postgres()
    mcp_status = await request.app.state.mcp_manager.check_health()
    overall = (
        "ok" if db_status == "ok" and all(v == "ok" for v in mcp_status.values()) else "degraded"
    )
    return {
        "status": overall,
        "postgres": db_status,
        "mcp_servers": mcp_status,
    }


@router.post("/api/chat", response_model=ChatResponse)
async def chat(payload: ChatRequest, request: Request) -> ChatResponse:
    result = await request.app.state.agent_loop.run(
        payload.message,
        project_filter=payload.project_filter,
    )
    return ChatResponse(
        answer=result.answer,
        citations=result.citations,
        trace=result.trace,
        status=result.status,
        trace_id=result.trace_id,
    )
