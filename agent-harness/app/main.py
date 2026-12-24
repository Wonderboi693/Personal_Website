from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.api.workflows import router as workflows_router
from app.harness.cache import DEFAULT_CONTENT_DIR, ResponseCache
from app.harness.loop import AgentLoop
from app.harness.observability import DEFAULT_EVAL_SUMMARY_PATH
from app.mcp_client.manager import MCPManager
from app.observability.tracer import DEFAULT_TRACE_PATH

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(ROOT_DIR / ".env")

DEFAULT_CORS_ORIGINS = "http://localhost:3000,http://localhost:5173"
DEFAULT_CORS_ORIGIN_REGEX = r"^https://.*\.vercel\.app$"


def _parse_cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", DEFAULT_CORS_ORIGINS)
    origins = [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]
    frontend_origin = os.getenv("FRONTEND_ORIGIN", "").strip().rstrip("/")
    if frontend_origin and frontend_origin not in origins:
        origins.append(frontend_origin)
    return origins or ["http://localhost:3000", "http://localhost:5173"]


def create_app() -> FastAPI:
    application = FastAPI(title="personal-ai-site-harness", version="0.1.0")
    cors_regex = os.getenv("CORS_ORIGIN_REGEX", DEFAULT_CORS_ORIGIN_REGEX).strip() or None
    application.add_middleware(
        CORSMiddleware,
        allow_origins=_parse_cors_origins(),
        allow_origin_regex=cors_regex,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    mcp_manager = MCPManager()
    application.state.mcp_manager = mcp_manager
    application.state.agent_loop = AgentLoop(mcp_manager=mcp_manager)
    application.state.response_cache = ResponseCache()
    application.state.trace_path = DEFAULT_TRACE_PATH
    application.state.eval_summary_path = DEFAULT_EVAL_SUMMARY_PATH
    application.state.content_dir = DEFAULT_CONTENT_DIR
    application.include_router(router)
    application.include_router(workflows_router)
    return application


app = create_app()
