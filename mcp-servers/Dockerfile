FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends git && rm -rf /var/lib/apt/lists/* \
    && git config --global --add safe.directory /app
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv

WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev

COPY mcp-servers ./mcp-servers
COPY content ./content
RUN chmod +x /app/mcp-servers/entrypoint.sh

ENV PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app/mcp-servers

EXPOSE 8001 8002
CMD ["/app/mcp-servers/entrypoint.sh"]
