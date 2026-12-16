#!/usr/bin/env bash
set -euo pipefail

uv run --no-sync python /app/mcp-servers/rag_server.py &
rag_pid=$!

uv run --no-sync python /app/mcp-servers/ops_server.py &
ops_pid=$!

trap 'kill "$rag_pid" "$ops_pid" 2>/dev/null || true' EXIT INT TERM
wait -n "$rag_pid" "$ops_pid"
