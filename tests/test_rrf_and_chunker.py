from __future__ import annotations

from pathlib import Path

import rag_server
from ingest.chunker import chunk_file, clean_latex

ROOT_DIR = Path(__file__).resolve().parent.parent


def test_rrf_fuse_math_and_ranking() -> None:
    # Chunk 1: dense rank 1 + lexical rank 2 => 1/61 + 1/62
    # Chunk 2: dense rank 2 only => 1/62
    # Chunk 3: lexical rank 1 only => 1/61
    dense = [
        (1, "swinpath", "SwinPath", "Overview", "content/projects/swinpath.md", "chunk 1"),
        (2, "swinpath", "SwinPath", "Metrics", "content/projects/swinpath.md", "chunk 2"),
    ]
    lexical = [
        (3, "swinpath", "SwinPath", "DAG", "content/projects/swinpath.md", "chunk 3"),
        (1, "swinpath", "SwinPath", "Overview", "content/projects/swinpath.md", "chunk 1"),
    ]
    fused = rag_server._rrf_fuse(dense, lexical, top_k=3)
    assert [row["chunk_id"] for row in fused] == [1, 3, 2]
    assert fused[0]["rrf_score"] == round(1 / 61 + 1 / 62, 6)
    assert fused[1]["rrf_score"] == round(1 / 61, 6)
    assert fused[2]["rrf_score"] == round(1 / 62, 6)
    assert len(rag_server._rrf_fuse(dense, lexical, top_k=2)) == 2


def test_markdown_and_latex_section_chunking() -> None:
    md_chunks = chunk_file(ROOT_DIR / "content" / "projects" / "swinpath.md", root_dir=ROOT_DIR)
    assert len(md_chunks) >= 3
    assert all(c.project_slug == "swinpath" and c.doc_type == "md" for c in md_chunks)

    tex_chunks = chunk_file(
        ROOT_DIR / "cv_nguyen_lam_minh_huy.tex",
        project_slug="cv",
        root_dir=ROOT_DIR,
    )
    assert len(tex_chunks) >= 3
    assert "Education" in {c.section_title for c in tex_chunks}
    assert "95.65%" in clean_latex("Achieved 95.65\\% Hit Rate@1.")
