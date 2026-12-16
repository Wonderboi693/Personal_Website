from __future__ import annotations

import asyncio
import logging
import os
import time
from typing import Any

import httpx
from google import genai
from google.genai import types
from pydantic import BaseModel, ValidationError

from app.observability.tracer import RunTracer

logger = logging.getLogger(__name__)


class MarkdownDraft(BaseModel):
    markdown: str


async def _call_ollama[T: BaseModel](
    *,
    prompt: str,
    schema: type[T],
    system_instruction: str | None,
    temperature: float,
    model: str,
    http_client: httpx.AsyncClient | None,
) -> tuple[T, dict[str, Any]]:
    base_url = os.getenv("OLLAMA_BASE_URL", "http://host.docker.internal:11434").rstrip("/")
    messages: list[dict[str, str]] = []
    if system_instruction:
        messages.append({"role": "system", "content": system_instruction})
    messages.append({"role": "user", "content": prompt})

    payload: dict[str, Any] = {
        "model": model,
        "messages": messages,
        "stream": False,
        "think": False,
        "format": schema.model_json_schema(),
        "options": {"temperature": temperature, "num_ctx": 8192},
    }

    t0 = time.perf_counter()
    if http_client is not None:
        resp = await http_client.post(f"{base_url}/api/chat", json=payload)
    else:
        async with httpx.AsyncClient(timeout=120.0) as client:
            resp = await client.post(f"{base_url}/api/chat", json=payload)

    if resp.status_code >= 400:
        body = resp.text.strip()
        logger.warning("Ollama HTTP %s (%s): %s", resp.status_code, model, body)
        raise httpx.HTTPStatusError(
            f"Ollama HTTP {resp.status_code}: {body}",
            request=resp.request,
            response=resp,
        )
    data = resp.json()

    latency_ms = (time.perf_counter() - t0) * 1000.0
    content = data["message"]["content"]
    parsed = schema.model_validate_json(content)
    meta = {
        "provider": "ollama",
        "model": model,
        "latency_ms": round(latency_ms, 2),
        "input_tokens": int(data.get("prompt_eval_count") or 0),
        "output_tokens": int(data.get("eval_count") or 0),
    }
    return parsed, meta


async def _call_gemini[T: BaseModel](
    *,
    prompt: str,
    schema: type[T],
    system_instruction: str | None,
    temperature: float,
    model: str,
    genai_client: Any,
) -> tuple[T, dict[str, Any]]:
    client = genai_client if genai_client is not None else genai.Client()
    delays = (2.0, 4.0, 8.0, 16.0)
    t0 = time.perf_counter()

    response: Any = None
    for attempt in range(len(delays) + 1):
        try:
            response = await asyncio.to_thread(
                client.models.generate_content,
                model=model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    temperature=temperature,
                    response_mime_type="application/json",
                    response_schema=schema,
                ),
            )
            break
        except Exception as exc:
            msg = str(exc)
            transient = any(
                tok in msg for tok in ("429", "503", "RESOURCE_EXHAUSTED", "UNAVAILABLE")
            )
            if not transient or attempt >= len(delays):
                raise
            await asyncio.sleep(delays[attempt])

    latency_ms = (time.perf_counter() - t0) * 1000.0
    if not getattr(response, "text", None):
        raise ValueError("Empty response from Gemini model.")
    parsed = schema.model_validate_json(response.text)
    usage = getattr(response, "usage_metadata", None)
    meta = {
        "provider": "gemini",
        "model": model,
        "latency_ms": round(latency_ms, 2),
        "input_tokens": int(getattr(usage, "prompt_token_count", 0) or 0),
        "output_tokens": int(getattr(usage, "candidates_token_count", 0) or 0),
    }
    return parsed, meta


async def generate_structured[T: BaseModel](
    prompt: str,
    schema: type[T],
    system_instruction: str | None = None,
    temperature: float = 0.1,
    *,
    provider: str | None = None,
    ollama_model: str | None = None,
    gemini_model: str | None = None,
    tracer: RunTracer | None = None,
    genai_client: Any = None,
    http_client: httpx.AsyncClient | None = None,
) -> tuple[T, dict[str, Any]]:
    """Generate schema-validated output via Ollama (primary) with Gemini fallback."""
    selected = (provider or os.environ.get("LLM_PROVIDER") or "ollama").strip().lower()
    o_model = ollama_model or os.environ.get("OLLAMA_REASONING_MODEL") or "qwen3:8b"
    g_model = (
        gemini_model
        or os.getenv("GEMINI_FALLBACK_MODEL")
        or os.getenv("GEMINI_REASONING_MODEL")
        or "gemini-4-neon"
    )

    if selected in ("ollama", "auto"):
        try:
            return await _call_ollama(
                prompt=prompt,
                schema=schema,
                system_instruction=system_instruction,
                temperature=temperature,
                model=o_model,
                http_client=http_client,
            )
        except (httpx.HTTPError, ValidationError, KeyError, ValueError, TypeError) as exc:
            if tracer is not None:
                tracer.emit(
                    "provider_fallback",
                    from_provider="ollama",
                    to_provider="gemini",
                    model=g_model,
                    reason=str(exc),
                )

    return await _call_gemini(
        prompt=prompt,
        schema=schema,
        system_instruction=system_instruction,
        temperature=temperature,
        model=g_model,
        genai_client=genai_client,
    )
