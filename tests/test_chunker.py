from pathlib import Path

from ingest.chunker import chunk_file, clean_latex

ROOT_DIR = Path(__file__).resolve().parent.parent


def test_chunk_markdown_preserves_sections_and_metrics() -> None:
    chunks = chunk_file(ROOT_DIR / "content" / "projects" / "swinpath.md", root_dir=ROOT_DIR)
    assert len(chunks) >= 3
    assert all(c.project_slug == "swinpath" and c.doc_type == "md" for c in chunks)
    combined = " ".join(c.content for c in chunks)
    assert "95.65% Hit Rate@1" in combined
    assert "89.0% cold-start NDCG@3" in combined


def test_clean_latex_strips_noise_and_keeps_metrics() -> None:
    raw = (
        "% comment\n"
        "\\textbf{SwinPath} achieved 95.65\\% Hit Rate@1 and \\emph{0.0\\%} violations."
    )
    cleaned = clean_latex(raw)
    assert "comment" not in cleaned
    assert "\\textbf" not in cleaned
    assert "95.65% Hit Rate@1" in cleaned
    assert "0.0% violations" in cleaned


def test_chunk_latex_cv_splits_sections() -> None:
    chunks = chunk_file(
        ROOT_DIR / "cv_nguyen_lam_minh_huy.tex",
        project_slug="cv",
        root_dir=ROOT_DIR,
    )
    assert len(chunks) >= 3
    sections = {c.section_title for c in chunks}
    assert "Education" in sections
    assert "Technical Skills" in sections
