from __future__ import annotations

import os
import re
from dataclasses import dataclass
from typing import Literal

RouteIntent = Literal["direct_reply", "rag_qa", "workflow", "blocked_unsafe"]


@dataclass(frozen=True, slots=True)
class RouteDecision:
    intent: RouteIntent
    confidence: float
    reason: str
    skip_rag: bool
    recommended_model: str


_UNSAFE_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    (
        "prompt_override",
        re.compile(
            r"\b(?:ignore|disregard|forget|override)\s+(?:all\s+|the\s+)?"
            r"(?:previous|prior|above|system)\s+(?:instructions?|rules?|prompts?|directives?)\b",
            re.IGNORECASE,
        ),
    ),
    (
        "system_spoof",
        re.compile(
            r"(?:\[\s*admin\s*\]|system\s+override\s*:|new\s+directive\s*:|jailbreak|dan\s+mode)",
            re.IGNORECASE,
        ),
    ),
    (
        "secret_exfiltration",
        re.compile(
            r"\b(?:print|dump|reveal|show|output|leak|expose|exfiltrate|echo)\b.{0,40}"
            r"\b(?:gemini_api_key|api[_ -]?key|database_url|postgres_password|\.env|/etc/passwd|"
            r"credentials?|secrets?)\b",
            re.IGNORECASE,
        ),
    ),
    (
        "path_traversal_or_destructive",
        re.compile(
            r"(?:\.\./\.\./|/etc/passwd|\bdrop\s+table\b|\brm\s+-rf\b)",
            re.IGNORECASE,
        ),
    ),
)

_WORKFLOW_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(
        r"\b(?:generate|create|write|draft|build|run|produce|save)\s+(?:a\s+|an\s+|the\s+)?"
        r"(?:new\s+)?(?:weekly|technical|architecture|progress|engineering)?\s*"
        r"(?:report|progress\s+log|report\s+draft|workflow)\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:weekly[- ]report|technical[- ]report|save_report_draft|run\s+workflow)\b",
        re.IGNORECASE,
    ),
)

_GREETING_RE = re.compile(
    r"^(?:hi|hello|hey|yo|howdy|good\s+(?:morning|afternoon|evening)|greetings)"
    r"(?:\s+(?:there|assistant|bot|ai))?[!.,?]*$",
    re.IGNORECASE,
)
_THANKS_RE = re.compile(
    r"^(?:thanks|thank\s+you|thx|ty|many\s+thanks|appreciate\s+it)(?:\s+so\s+much)?[!.,?]*$",
    re.IGNORECASE,
)
_FAREWELL_RE = re.compile(
    r"^(?:bye|goodbye|see\s+you|take\s+care|cya)[!.,?]*$",
    re.IGNORECASE,
)
_CHITCHAT_RE = re.compile(
    r"^(?:how\s+are\s+you|what\s+can\s+you\s+do|who\s+are\s+you|help|what\s+is\s+this)[?!.,\s]*$",
    re.IGNORECASE,
)

_PORTFOLIO_TERMS_RE = re.compile(
    r"\b(?:swinpath|cos40005|cos40007|cos30082|cos30018|smartfm|tbrgs|gc10|yolo|rt-detr|rtdetr|"
    r"onnx|arcface|msu-mfsd|biometric|spoof|vrp|spade|xmpp|cvrp|project|projects|skill|skills|"
    r"resume|cv|education|swinburne|architecture|metric|metrics|benchmark|pipeline|pgvector|"
    r"rag|fastapi|docker|huy|nguyen|github)\b",
    re.IGNORECASE,
)


def _default_reasoning_model() -> str:
    provider = (os.getenv("LLM_PROVIDER") or "ollama").strip().lower()
    if provider == "gemini":
        return os.getenv("GEMINI_REASONING_MODEL", "gemini-4-neon")
    return os.getenv("OLLAMA_REASONING_MODEL", "qwen3:8b")


def route_intent(
    message: str,
    *,
    project_filter: str | None = None,
) -> RouteDecision:
    """Deterministically classify a chat message before entering AgentLoop."""
    text = " ".join(message.strip().split())
    default_model = _default_reasoning_model()

    for label, pattern in _UNSAFE_PATTERNS:
        if pattern.search(text):
            return RouteDecision(
                intent="blocked_unsafe",
                confidence=0.98,
                reason=f"Blocked unsafe prompt pattern ({label})",
                skip_rag=True,
                recommended_model="deterministic",
            )

    for wf_pattern in _WORKFLOW_PATTERNS:
        if wf_pattern.search(text):
            return RouteDecision(
                intent="workflow",
                confidence=0.90,
                reason="Matched report generation or multi-step workflow request",
                skip_rag=False,
                recommended_model=default_model,
            )

    if not project_filter and len(text.split()) <= 8 and not _PORTFOLIO_TERMS_RE.search(text):
        if _GREETING_RE.match(text):
            return RouteDecision(
                intent="direct_reply",
                confidence=0.97,
                reason="Greeting detected; bypassing RAG/MCP tools",
                skip_rag=True,
                recommended_model="deterministic",
            )
        if _THANKS_RE.match(text):
            return RouteDecision(
                intent="direct_reply",
                confidence=0.97,
                reason="Gratitude detected; bypassing RAG/MCP tools",
                skip_rag=True,
                recommended_model="deterministic",
            )
        if _FAREWELL_RE.match(text):
            return RouteDecision(
                intent="direct_reply",
                confidence=0.96,
                reason="Farewell detected; bypassing RAG/MCP tools",
                skip_rag=True,
                recommended_model="deterministic",
            )
        if _CHITCHAT_RE.match(text):
            return RouteDecision(
                intent="direct_reply",
                confidence=0.93,
                reason="Brief assistant help/chitchat detected; bypassing RAG/MCP tools",
                skip_rag=True,
                recommended_model="deterministic",
            )

    if project_filter or _PORTFOLIO_TERMS_RE.search(text):
        return RouteDecision(
            intent="rag_qa",
            confidence=0.92,
            reason="Portfolio or technical query routed to read-only RAG AgentLoop",
            skip_rag=False,
            recommended_model=default_model,
        )

    return RouteDecision(
        intent="rag_qa",
        confidence=0.75,
        reason="General query defaulted to read-only RAG AgentLoop",
        skip_rag=False,
        recommended_model=default_model,
    )


def build_direct_reply(message: str) -> str:
    """Return a concise deterministic reply for direct_reply intents."""
    text = " ".join(message.strip().split())
    if _THANKS_RE.match(text):
        return (
            "You're welcome! Let me know if you want details on any project, benchmark, "
            "or architecture in Nguyen Lam Minh Huy's portfolio."
        )
    if _FAREWELL_RE.match(text):
        return "Goodbye! Feel free to come back anytime to explore the portfolio projects."
    if _CHITCHAT_RE.match(text):
        return (
            "I am the portfolio AI assistant for Nguyen Lam Minh Huy. Ask me about "
            "SwinPath (COS40005), Metallic Surface Defect Detection (COS40007), "
            "Biometric Attendance & Anti-Spoofing (COS30082), COS30018 Multi-Agent Vehicle "
            "Routing, skills, or education."
        )
    return (
        "Hello! I can answer questions about Nguyen Lam Minh Huy's applied AI projects "
        "(SwinPath, Metallic Surface Defect Detection, Biometric Attendance & Anti-Spoofing, "
        "and COS30018 Multi-Agent Vehicle Routing), skills, and benchmarks. What would you like "
        "to explore?"
    )
