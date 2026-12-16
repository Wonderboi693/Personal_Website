from __future__ import annotations

import os
from pathlib import Path
from typing import Any

import psycopg
import yaml
from dotenv import load_dotenv
from google import genai
from google.genai import types
from mcp.server.mcpserver import MCPServer
from pgvector.psycopg import register_vector

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")

EMBEDDING_DIM = 768
RRF_K = 60

mcp = MCPServer("portfolio-rag")


def _embed_query(query: str) -> list[float]:
    model = os.getenv("GEMINI_EMBEDDING_MODEL", "gemini-embedding-2")
    client = genai.Client()
    response = client.models.embed_content(
        model=model,
        contents=query,
        config=types.EmbedContentConfig(output_dimensionality=EMBEDDING_DIM),
    )
    embeddings = response.embeddings or []
    if not embeddings or embeddings[0].values is None:
        raise RuntimeError("Empty embedding returned by Gemini API.")
    values = list(embeddings[0].values)
    if len(values) != EMBEDDING_DIM:
        raise RuntimeError(f"Expected {EMBEDDING_DIM}-dim embedding, got {len(values)}")
    return values


def _rrf_fuse(
    dense_rows: list[tuple[Any, ...]],
    lexical_rows: list[tuple[Any, ...]],
    top_k: int,
) -> list[dict[str, Any]]:
    scores: dict[int, float] = {}
    records: dict[int, dict[str, Any]] = {}

    for rank, row in enumerate(dense_rows, start=1):
        chunk_id = int(row[0])
        scores[chunk_id] = scores.get(chunk_id, 0.0) + 1.0 / (RRF_K + rank)
        records.setdefault(
            chunk_id,
            {
                "chunk_id": chunk_id,
                "project_slug": row[1],
                "title": row[2],
                "section_title": row[3],
                "source_path": row[4],
                "content": row[5],
            },
        )

    for rank, row in enumerate(lexical_rows, start=1):
        chunk_id = int(row[0])
        scores[chunk_id] = scores.get(chunk_id, 0.0) + 1.0 / (RRF_K + rank)
        records.setdefault(
            chunk_id,
            {
                "chunk_id": chunk_id,
                "project_slug": row[1],
                "title": row[2],
                "section_title": row[3],
                "source_path": row[4],
                "content": row[5],
            },
        )

    ranked_ids = sorted(scores, key=lambda cid: scores[cid], reverse=True)[:top_k]
    return [{**records[cid], "rrf_score": round(scores[cid], 6)} for cid in ranked_ids]


@mcp.tool()
def hybrid_rag_search(
    query: str,
    top_k: int = 5,
    project_filter: str | None = None,
) -> list[dict[str, Any]]:
    """Search portfolio docs using dense pgvector + lexical tsvector with Reciprocal Rank Fusion."""
    bounded_k = max(1, min(top_k, 20))
    candidate_limit = max(bounded_k * 4, 20)
    query_vec = _embed_query(query)
    database_url = os.environ["DATABASE_URL"]

    filter_clause = "AND d.project_slug = %s" if project_filter else ""
    dense_params: list[Any] = [query_vec]
    if project_filter:
        dense_params.append(project_filter)
    dense_params.extend([query_vec, candidate_limit])

    lexical_params: list[Any] = [query, query]
    if project_filter:
        lexical_params.append(project_filter)
    lexical_params.extend([query, candidate_limit])

    with psycopg.connect(database_url) as conn:
        register_vector(conn)
        with conn.cursor() as cur:
            cur.execute(
                f"""
                SELECT
                  c.id,
                  d.project_slug,
                  d.title,
                  c.section_title,
                  d.source_path,
                  c.content,
                  1 - (c.embedding <=> %s::vector) AS dense_score
                FROM chunks c
                JOIN documents d ON d.id = c.document_id
                WHERE TRUE {filter_clause}
                ORDER BY c.embedding <=> %s::vector
                LIMIT %s
                """,
                dense_params,
            )
            dense_rows = cur.fetchall()

            cur.execute(
                f"""
                SELECT
                  c.id,
                  d.project_slug,
                  d.title,
                  c.section_title,
                  d.source_path,
                  c.content,
                  ts_rank_cd(c.tsv, plainto_tsquery('english', %s)) AS lexical_score
                FROM chunks c
                JOIN documents d ON d.id = c.document_id
                WHERE c.tsv @@ plainto_tsquery('english', %s) {filter_clause}
                ORDER BY lexical_score DESC
                LIMIT %s
                """,
                lexical_params,
            )
            lexical_rows = cur.fetchall()

    return _rrf_fuse(dense_rows, lexical_rows, bounded_k)


@mcp.tool()
def get_project_metadata(project_slug: str | None = None) -> dict[str, Any]:
    """Return structured portfolio and project metadata from content/site.config.yaml."""
    config_path = ROOT_DIR / "content" / "site.config.yaml"
    raw = yaml.safe_load(config_path.read_text(encoding="utf-8"))
    if not isinstance(raw, dict):
        raise RuntimeError("Invalid site.config.yaml structure.")

    if project_slug is None:
        return dict(raw)

    projects = raw.get("projects", [])
    for project in projects:
        if isinstance(project, dict) and project.get("id") == project_slug:
            return {"project": dict(project)}

    return {"error": f"Project '{project_slug}' not found."}


if __name__ == "__main__":
    port = int(os.getenv("MCP_RAG_PORT", "8001"))
    mcp.run(transport="sse", host="0.0.0.0", port=port)
