from __future__ import annotations

import copy
import hashlib
import os
import threading
import time
from collections import OrderedDict
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent.parent.parent
DEFAULT_CONTENT_DIR = ROOT_DIR / "content"

CacheKey = tuple[str, str, bool, str]


def _parse_bool_env(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _parse_float_env(name: str, default: float) -> float:
    raw = os.getenv(name)
    if raw is None:
        return default
    try:
        return float(raw.strip())
    except ValueError:
        return default


def _parse_int_env(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None:
        return default
    try:
        return int(raw.strip())
    except ValueError:
        return default


def normalize_query(query: str) -> str:
    """Normalize a user query string for cache keying."""
    return " ".join(query.strip().lower().split())


def compute_content_version(content_dir: Path | None = None) -> str:
    """Compute a lightweight version fingerprint from content/ files."""
    target = content_dir or DEFAULT_CONTENT_DIR
    if not target.is_dir():
        return "v1"
    digest = hashlib.sha256()
    files = sorted(p for p in target.rglob("*") if p.is_file())
    if not files:
        return "v1"
    for path in files:
        stat = path.stat()
        rel = path.relative_to(target).as_posix()
        digest.update(f"{rel}:{stat.st_size}:{stat.st_mtime_ns}\n".encode())
    return digest.hexdigest()[:16]


@dataclass(slots=True)
class _CacheEntry:
    value: dict[str, Any]
    expires_at: float


class ResponseCache:
    """Thread-safe in-memory TTL + LRU cache for read-only completed chat responses."""

    def __init__(
        self,
        *,
        enabled: bool | None = None,
        ttl_seconds: float | None = None,
        max_entries: int | None = None,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self.enabled = (
            enabled if enabled is not None else _parse_bool_env("CHAT_CACHE_ENABLED", True)
        )
        self.ttl_seconds = (
            ttl_seconds
            if ttl_seconds is not None
            else _parse_float_env("CHAT_CACHE_TTL_SECONDS", 300.0)
        )
        self.max_entries = (
            max_entries
            if max_entries is not None
            else _parse_int_env("CHAT_CACHE_MAX_ENTRIES", 256)
        )
        self._clock = clock
        self._lock = threading.Lock()
        self._entries: OrderedDict[CacheKey, _CacheEntry] = OrderedDict()
        self._hits = 0
        self._misses = 0

    @staticmethod
    def make_key(
        query: str,
        *,
        mode: str = "rag_qa",
        allow_writes: bool = False,
        content_version: str = "v1",
    ) -> CacheKey:
        return (normalize_query(query), mode.strip().lower(), bool(allow_writes), content_version)

    def _prune_expired_locked(self, now: float) -> None:
        expired = [key for key, entry in self._entries.items() if now >= entry.expires_at]
        for key in expired:
            del self._entries[key]

    def get(
        self,
        query: str,
        *,
        mode: str = "rag_qa",
        allow_writes: bool = False,
        content_version: str = "v1",
    ) -> dict[str, Any] | None:
        with self._lock:
            if not self.enabled or allow_writes:
                self._misses += 1
                return None

            now = self._clock()
            key = self.make_key(
                query,
                mode=mode,
                allow_writes=allow_writes,
                content_version=content_version,
            )
            entry = self._entries.get(key)
            if entry is None:
                self._misses += 1
                return None

            if now >= entry.expires_at:
                del self._entries[key]
                self._misses += 1
                return None

            self._entries.move_to_end(key)
            self._hits += 1
            return copy.deepcopy(entry.value)

    def set(
        self,
        query: str,
        value: dict[str, Any],
        *,
        mode: str = "rag_qa",
        allow_writes: bool = False,
        content_version: str = "v1",
    ) -> bool:
        if not self.enabled or allow_writes or self.ttl_seconds <= 0 or self.max_entries <= 0:
            return False
        if value.get("status") != "done":
            return False

        key = self.make_key(
            query,
            mode=mode,
            allow_writes=allow_writes,
            content_version=content_version,
        )
        with self._lock:
            now = self._clock()
            self._prune_expired_locked(now)
            self._entries[key] = _CacheEntry(
                value=copy.deepcopy(value),
                expires_at=now + self.ttl_seconds,
            )
            self._entries.move_to_end(key)
            while len(self._entries) > self.max_entries:
                self._entries.popitem(last=False)
            return True

    def invalidate(
        self,
        query: str | None = None,
        *,
        mode: str | None = None,
    ) -> int:
        with self._lock:
            if query is None and mode is None:
                count = len(self._entries)
                self._entries.clear()
                return count

            norm_q = normalize_query(query) if query is not None else None
            norm_m = mode.strip().lower() if mode is not None else None
            to_delete = [
                key
                for key in self._entries
                if (norm_q is None or key[0] == norm_q) and (norm_m is None or key[1] == norm_m)
            ]
            for key in to_delete:
                del self._entries[key]
            return len(to_delete)

    def stats(self) -> dict[str, Any]:
        with self._lock:
            self._prune_expired_locked(self._clock())
            total = self._hits + self._misses
            hit_rate = round(self._hits / total, 4) if total > 0 else 0.0
            return {
                "enabled": self.enabled,
                "hits": self._hits,
                "misses": self._misses,
                "size": len(self._entries),
                "max_entries": self.max_entries,
                "ttl_seconds": self.ttl_seconds,
                "hit_rate": hit_rate,
            }
