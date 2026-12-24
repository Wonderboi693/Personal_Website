from __future__ import annotations

import json
import os
from typing import Any

from mcp import ClientSession
from mcp.client.sse import sse_client

from app.harness.policies import ALLOWED_TOOLS, PolicyError, validate_tool_call


class MCPManager:
    """Discovers tools across MCP servers and dispatches policy-validated calls."""

    def __init__(
        self,
        rag_url: str | None = None,
        ops_url: str | None = None,
        timeout: float = 10.0,
    ) -> None:
        mcp_host = os.environ.get("MCP_HOST", "mcp-servers").strip() or "mcp-servers"
        self.servers: dict[str, str] = {
            "rag": rag_url or os.environ.get("MCP_RAG_URL") or f"http://{mcp_host}:8001/sse",
            "ops": ops_url or os.environ.get("MCP_OPS_URL") or f"http://{mcp_host}:8002/sse",
        }
        self.timeout = timeout
        self._tool_routes: dict[str, str] = {}
        self._tool_descriptions: dict[str, str] = {}

    async def discover_tools(self) -> dict[str, str]:
        """Query each configured MCP server and cache allowlisted tool routes."""
        routes: dict[str, str] = {}
        descriptions: dict[str, str] = {}
        for url in self.servers.values():
            async with (
                sse_client(url, timeout=self.timeout) as (read_stream, write_stream),
                ClientSession(read_stream, write_stream) as session,
            ):
                await session.initialize()
                result = await session.list_tools()
                for tool in result.tools:
                    if tool.name in ALLOWED_TOOLS:
                        routes[tool.name] = url
                        descriptions[tool.name] = tool.description or ""
        self._tool_routes = routes
        self._tool_descriptions = descriptions
        return dict(descriptions)

    async def call_tool(
        self,
        tool_name: str,
        arguments_json: str,
        *,
        allow_writes: bool = False,
    ) -> Any:
        """Validate tool call against policy and dispatch to the owning MCP server."""
        validated_args = validate_tool_call(
            tool_name,
            arguments_json,
            allow_writes=allow_writes,
        )
        if tool_name not in self._tool_routes:
            await self.discover_tools()
        url = self._tool_routes.get(tool_name)
        if not url:
            raise PolicyError(f"Tool '{tool_name}' is not registered on any MCP server.")

        async with (
            sse_client(url, timeout=self.timeout) as (read_stream, write_stream),
            ClientSession(read_stream, write_stream) as session,
        ):
            await session.initialize()
            result = await session.call_tool(tool_name, arguments=validated_args)

        if getattr(result, "isError", False):
            raise RuntimeError(f"MCP tool '{tool_name}' returned an error: {result.content}")

        structured = getattr(result, "structuredContent", None)
        if structured is not None:
            return structured

        texts = [
            getattr(item, "text", "")
            for item in getattr(result, "content", [])
            if getattr(item, "text", None) is not None
        ]
        joined = "\n".join(texts).strip()
        if not joined:
            return {}
        try:
            return json.loads(joined)
        except json.JSONDecodeError:
            return joined

    async def check_health(self) -> dict[str, str]:
        """Check connectivity to each MCP server."""
        status: dict[str, str] = {}
        for name, url in self.servers.items():
            try:
                async with (
                    sse_client(url, timeout=self.timeout) as (read_stream, write_stream),
                    ClientSession(read_stream, write_stream) as session,
                ):
                    await session.initialize()
                    await session.list_tools()
                status[name] = "ok"
            except Exception as exc:
                status[name] = f"error: {type(exc).__name__}: {exc}"
        return status
