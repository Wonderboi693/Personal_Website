from __future__ import annotations

from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.api.workflows import router as workflows_router
from app.harness.loop import AgentLoop
from app.mcp_client.manager import MCPManager

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(ROOT_DIR / ".env")


def create_app() -> FastAPI:
    application = FastAPI(title="personal-ai-site-harness", version="0.1.0")
    application.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:3000", "http://localhost:5173"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    mcp_manager = MCPManager()
    application.state.mcp_manager = mcp_manager
    application.state.agent_loop = AgentLoop(mcp_manager=mcp_manager)
    application.include_router(router)
    application.include_router(workflows_router)
    return application


app = create_app()
