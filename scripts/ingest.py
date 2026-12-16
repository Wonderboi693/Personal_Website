from __future__ import annotations

import hashlib
import os
import sys
from pathlib import Path

import psycopg
from dotenv import load_dotenv
from google import genai
from google.genai import types
from pgvector.psycopg import register_vector

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR / "mcp-servers") not in sys.path:
    sys.path.insert(0, str(ROOT_DIR / "mcp-servers"))

from ingest.chunker import Chunk, chunk_file  # noqa: E402

EMBEDDING_DIM = 768


def _sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _discover_sources(root_dir: Path) -> list[tuple[Path, str | None]]:
    sources: list[tuple[Path, str | None]] = []
    for folder in (root_dir / "content" / "projects", root_dir / "content" / "reports"):
        if folder.is_dir():
            for path in sorted(folder.iterdir()):
                if path.is_file() and path.suffix.lower() in {".md", ".tex"}:
                    sources.append((path, None))
    cv_path = root_dir / "cv_nguyen_lam_minh_huy.tex"
    if cv_path.is_file():
        sources.append((cv_path, "cv"))
    return sources


def _embed_texts(
    client: genai.Client,
    model: str,
    texts: list[str],
) -> list[list[float]]:
    if not texts:
        return []
    contents = [types.Content(parts=[types.Part.from_text(text=t)]) for t in texts]
    response = client.models.embed_content(
        model=model,
        contents=contents,
        config=types.EmbedContentConfig(output_dimensionality=EMBEDDING_DIM),
    )
    embeddings = response.embeddings or []
    vectors: list[list[float]] = []
    for emb in embeddings:
        if emb.values is None or len(emb.values) != EMBEDDING_DIM:
            raise ValueError(f"Expected {EMBEDDING_DIM}-dim embedding, got {emb.values}")
        vectors.append(list(emb.values))
    if len(vectors) != len(texts):
        raise ValueError(f"Expected {len(texts)} embeddings, got {len(vectors)}")
    return vectors


def _upsert_document(
    conn: psycopg.Connection,
    chunks: list[Chunk],
    embeddings: list[list[float]],
    content_hash: str,
) -> None:
    first = chunks[0]
    with conn.transaction(), conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO documents (project_slug, title, source_path, doc_type, content_hash)
            VALUES (%s, %s, %s, %s, %s)
            ON CONFLICT (source_path) DO UPDATE SET
              project_slug = EXCLUDED.project_slug,
              title = EXCLUDED.title,
              doc_type = EXCLUDED.doc_type,
              content_hash = EXCLUDED.content_hash,
              updated_at = NOW()
            RETURNING id
            """,
            (first.project_slug, first.title, first.source_path, first.doc_type, content_hash),
        )
        row = cur.fetchone()
        if row is None:
            raise RuntimeError(f"Failed to upsert document: {first.source_path}")
        doc_id = int(row[0])

        cur.execute("DELETE FROM chunks WHERE document_id = %s", (doc_id,))
        cur.executemany(
            """
            INSERT INTO chunks (document_id, section_title, chunk_index, content, embedding)
            VALUES (%s, %s, %s, %s, %s)
            """,
            [
                (doc_id, chunk.section_title, chunk.chunk_index, chunk.content, vec)
                for chunk, vec in zip(chunks, embeddings, strict=True)
            ],
        )


def ingest_all(root_dir: Path = ROOT_DIR) -> tuple[int, int]:
    """Ingest changed project/report docs and CV into PostgreSQL + pgvector."""
    load_dotenv(root_dir / ".env")
    database_url = os.environ["DATABASE_URL"]
    model = os.getenv("GEMINI_EMBEDDING_MODEL", "gemini-embedding-2")
    client = genai.Client()

    ingested = 0
    skipped = 0

    with psycopg.connect(database_url) as conn:
        register_vector(conn)
        for path, slug_override in _discover_sources(root_dir):
            rel_path = str(path.relative_to(root_dir))
            content_hash = _sha256_file(path)

            with conn.cursor() as cur:
                cur.execute(
                    "SELECT content_hash FROM documents WHERE source_path = %s",
                    (rel_path,),
                )
                existing = cur.fetchone()
                if existing is not None and existing[0] == content_hash:
                    skipped += 1
                    print(f"SKIP  {rel_path} (unchanged)")
                    continue

            chunks = chunk_file(path, project_slug=slug_override, root_dir=root_dir)
            if not chunks:
                skipped += 1
                print(f"SKIP  {rel_path} (empty)")
                continue

            embeddings = _embed_texts(client, model, [c.content for c in chunks])
            _upsert_document(conn, chunks, embeddings, content_hash)
            ingested += 1
            print(f"OK    {rel_path} ({len(chunks)} chunks)")

    return ingested, skipped


if __name__ == "__main__":
    ok_count, skip_count = ingest_all()
    print(f"Done: {ok_count} ingested, {skip_count} skipped.")
