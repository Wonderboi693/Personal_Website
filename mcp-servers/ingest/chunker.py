from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

_MD_HEADING_RE = re.compile(r"^(#{1,3})\s+(.+?)\s*$", re.MULTILINE)
_TEX_SECTION_RE = re.compile(r"\\(?:sub)?section\*?\{([^}]+)\}")
_TEX_COMMENT_RE = re.compile(r"(?<!\\)%.*$", re.MULTILINE)
_TEX_HREF_RE = re.compile(r"\\href\{[^}]*\}\{([^}]*)\}")
_TEX_WRAPPER_RE = re.compile(
    r"\\(?:textbf|emph|textit|texttt|underline|Large|LARGE|small|color\{[^}]*\})\{([^}]*)\}"
)
_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+|\n{2,}")


@dataclass(frozen=True, slots=True)
class Chunk:
    project_slug: str
    title: str
    source_path: str
    doc_type: str
    section_title: str
    chunk_index: int
    content: str


def _estimate_tokens(text: str) -> int:
    # Approximate token count for English technical prose (~0.75 words/token).
    return max(1, int(len(text.split()) * 1.33))


def clean_latex(text: str) -> str:
    """Strip LaTeX formatting noise while preserving prose, math, and metrics."""
    cleaned = _TEX_COMMENT_RE.sub("", text)
    cleaned = cleaned.replace(r"\%", "%").replace(r"\&", "&").replace(r"\_", "_")
    cleaned = cleaned.replace(r"\textbar{}", "|").replace(r"\;", " ")
    cleaned = _TEX_HREF_RE.sub(r"\1", cleaned)
    for _ in range(3):
        cleaned = _TEX_WRAPPER_RE.sub(r"\1", cleaned)
    cleaned = re.sub(r"\\begin\{[^}]+\}(?:\[[^\]]*\])?(?:\{[^}]*\})*", "", cleaned)
    cleaned = re.sub(r"\\end\{[^}]+\}", "", cleaned)
    cleaned = re.sub(r"\\item\b\s*", "- ", cleaned)
    cleaned = re.sub(r"\\\\(?:\[[^\]]*\])?", "\n", cleaned)
    cleaned = re.sub(r"\\[a-zA-Z]+\*?(?:\[[^\]]*\])?(?:\{[^}]*\})?", " ", cleaned)
    cleaned = re.sub(r"[ \t]+", " ", cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()


def _split_markdown(text: str) -> tuple[str | None, list[tuple[str, str]]]:
    matches = list(_MD_HEADING_RE.finditer(text))
    if not matches:
        return None, [("Overview", text.strip())]

    doc_title: str | None = None
    sections: list[tuple[str, str]] = []

    preamble = text[: matches[0].start()].strip()
    if preamble:
        sections.append(("Overview", preamble))

    for i, match in enumerate(matches):
        level, heading = match.group(1), match.group(2).strip()
        if level == "#" and doc_title is None:
            doc_title = heading
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        body = text[match.end() : end].strip()
        if body:
            sections.append((heading, body))

    return doc_title, sections


def _split_latex(text: str) -> tuple[str | None, list[tuple[str, str]]]:
    body_match = re.search(r"\\begin\{document\}(.*?)\\end\{document\}", text, re.DOTALL)
    body = body_match.group(1) if body_match else text

    matches = list(_TEX_SECTION_RE.finditer(body))
    if not matches:
        cleaned = clean_latex(body)
        return None, [("Overview", cleaned)] if cleaned else []

    sections: list[tuple[str, str]] = []
    preamble = clean_latex(body[: matches[0].start()])
    if preamble:
        sections.append(("Header", preamble))

    for i, match in enumerate(matches):
        heading = clean_latex(match.group(1))
        end = matches[i + 1].start() if i + 1 < len(matches) else len(body)
        sec_body = clean_latex(body[match.end() : end])
        if sec_body:
            sections.append((heading, sec_body))

    return None, sections


def _chunk_section(
    text: str,
    target_tokens: int = 500,
    overlap_tokens: int = 75,
) -> list[str]:
    units = [u.strip() for u in _SENTENCE_SPLIT_RE.split(text.strip()) if u.strip()]
    if not units:
        return []

    chunks: list[str] = []
    current: list[str] = []
    current_tokens = 0

    for unit in units:
        unit_tokens = _estimate_tokens(unit)
        if current and current_tokens + unit_tokens > target_tokens:
            chunks.append(" ".join(current))
            overlap: list[str] = []
            overlap_sum = 0
            for prev in reversed(current):
                prev_tokens = _estimate_tokens(prev)
                if overlap and overlap_sum + prev_tokens > overlap_tokens:
                    break
                overlap.append(prev)
                overlap_sum += prev_tokens
            current = list(reversed(overlap))
            current_tokens = overlap_sum

        current.append(unit)
        current_tokens += unit_tokens

    if current:
        chunks.append(" ".join(current))

    return chunks


def chunk_text(
    text: str,
    *,
    source_path: str,
    project_slug: str,
    doc_type: str,
    title: str | None = None,
    target_tokens: int = 500,
    overlap_tokens: int = 75,
) -> list[Chunk]:
    """Parse Markdown or LaTeX text into section-aware, sentence-bounded chunks."""
    if doc_type == "md":
        inferred_title, sections = _split_markdown(text)
    elif doc_type == "tex":
        inferred_title, sections = _split_latex(text)
    else:
        raise ValueError(f"Unsupported doc_type: {doc_type}")

    resolved_title = title or inferred_title or project_slug.replace("-", " ").title()
    chunks: list[Chunk] = []
    idx = 0

    for section_title, section_body in sections:
        for piece in _chunk_section(section_body, target_tokens, overlap_tokens):
            chunks.append(
                Chunk(
                    project_slug=project_slug,
                    title=resolved_title,
                    source_path=source_path,
                    doc_type=doc_type,
                    section_title=section_title,
                    chunk_index=idx,
                    content=piece,
                )
            )
            idx += 1

    return chunks


def chunk_file(
    path: Path,
    *,
    project_slug: str | None = None,
    root_dir: Path | None = None,
    target_tokens: int = 500,
    overlap_tokens: int = 75,
) -> list[Chunk]:
    """Read a .md or .tex file and return structured chunks."""
    doc_type = path.suffix.lower().lstrip(".")
    slug = project_slug or path.stem
    rel_path = str(path.relative_to(root_dir)) if root_dir else str(path)
    return chunk_text(
        path.read_text(encoding="utf-8"),
        source_path=rel_path,
        project_slug=slug,
        doc_type=doc_type,
        target_tokens=target_tokens,
        overlap_tokens=overlap_tokens,
    )
