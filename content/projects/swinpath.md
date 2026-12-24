# SwinPath — Citation-Grounded Syllabus QA & Prerequisite-Aware Course Advising System

## Project Metadata
- **Project:** SwinPath (COS40005 — Computing Technology Project A, Swinburne University of Technology)
- **Role:** Applied AI & Full-Stack Engineer (migrated RAG storage to PostgreSQL `pgvector`, implemented closed-world unit-code grounding, built the Current Students profile module, 5-major Core/Major/Elective curriculum modeling, agentic DAG + Random Forest recommender, cold-start evaluation harness, and Benchmarks UI)
- **Timeline:** October 2026 – December 2026
- **Tech Stack:** Python 3.12+, FastAPI, SQLAlchemy, PostgreSQL 16 (`pgvector`), `sentence-transformers` (`all-MiniLM-L6-v2`), Ollama (`qwen2.5:3b`), NetworkX, scikit-learn (`RandomForestClassifier`, `TfidfVectorizer`), React 18, Vite 5, KaTeX, Docker Compose
- **GitHub Repository:** https://github.com/chadinskirt/COS40005-QA-with-citation-support-RAG-pipelines-for-ethical-and-curriculum-content

## Problem Statement
University students navigating multi-year Computer Science degrees must interpret lengthy PDF unit outlines alongside complex `AND`, `OR`, and `ASSUMED` prerequisite rules across five majors (Artificial Intelligence, Data Science, Software Development, Internet of Things, and Cybersecurity). General-purpose LLM chatbots frequently hallucinate non-existent course codes, misquote assessment hurdles, or recommend courses whose prerequisites the student has not satisfied. SwinPath solves this by combining closed-world, citation-grounded syllabus retrieval with deterministic prerequisite graph enforcement and ML ranking.

## Retrieval & Verification Architecture
- **pgvector Hybrid Retrieval (`backend/rag_engine.py`):** Encodes syllabus sections with `all-MiniLM-L6-v2` into PostgreSQL 16 (`pgvector` `SyllabusChunk` embeddings) and queries with L2 distance (`MAX_DISTANCE_THRESHOLD = 1.6`).
- **Intent-Aware Section Filtering:** Distinguishes assessment/hurdle questions from prerequisite queries (`_detect_query_intent`) to expand queries and prioritize matching syllabus sections (`assessments`, `hurdles`, `prerequisites`, `summary`).
- **Deterministic-First Tool Routing & Local LLM (`qwen2.5:3b`):** Routes advising requests via deterministic intent/entity detection (`detect_tool_intents`) before invoking local **Ollama (`qwen2.5:3b`)** tool-calling over `tool_get_current_semester_recommendations` and `tool_lookup_unit_syllabus`.
- **Closed-World Verification & Abstention:** Abstains with explicit reason codes (`UNIT_NOT_FOUND` or `LOW_SIMILARITY`) whenever neither syllabus retrieval nor the recommender returns grounded records. Post-generation regex validation (`_validate_and_clean_answer`) strips any unverified course-code token absent from PostgreSQL or retrieved citations before returning inline numeric citations (`[1]`, `[2]`).

## Prerequisite Graph & Random Forest Ranking
- **NetworkX DAG Scheduler (`service/recommender.py`):** Dynamically builds a prerequisite Directed Acyclic Graph from PostgreSQL across 23 Swinburne Computer Science units, prunes uningested external codes, verifies acyclicity (`CurriculumCycleError`), and enforces `AND`, `OR`, and `ASSUMED` prerequisite rules.
- **Priority & Heuristic Scoring:** Prioritizes mandatory retakes of failed units (`1000.0` weight), then core (`300.0`), major (`200.0`), and elective (`100.0`) units weighted by downstream unlocked unit count (`+50.0` per unlocked descendant) and prerequisite grade strength.
- **200-Tree Random Forest Ranker (`service/rf_recommender.py`):** Scores DAG-eligible candidates using a `RandomForestClassifier` (`n_estimators=200`, `max_depth=8`, `class_weight="balanced"`) trained on 10 domain-grounded features: `is_retake`, `category_id`, `unlocks_count`, `prereq_count`, `prereq_avg_grade`, `student_gpa`, `completed_unit_count`, `is_cold_start`, `major_syllabus_similarity` (via `TfidfVectorizer` cosine similarity), and `unit_level`.

## Key Design Decisions
- **Deterministic Rules Outside the LLM:** Prerequisite eligibility and retake priority are computed strictly by the NetworkX DAG rather than prompted into the 3B local model, guaranteeing zero prerequisite violations.
- **Closed-World Syllabus Catalog:** Every course, prerequisite edge, and citation is gated against `get_ingested_unit_codes(db)` so unindexed external unit codes mentioned in raw PDF prose cannot leak into answers or Mermaid prerequisite diagrams.
- **Cold-Start Resilience:** Explicitly detects cold-start students (`<= 2` passed units), imputes missing grades with the cohort median GPA (`2.5`), and relies on TF-IDF major-to-syllabus similarity plus DAG structure to rank courses accurately even with zero prior history or unseen holdout units.

## Measured Benchmark Results
All figures below are recorded in `benchmarks/BENCHMARK_REPORT.md` and `benchmarks/latest_metrics.json` (generated 2026-11-30):

### RAG Accuracy Benchmark (28 Cases, Retrieval-Only Evaluation)
- **Hit Rate@1:** **95.65% Hit Rate@1** (`0.9565`)
- **Hit Rate@3 / Hit Rate@5:** **100.0%** (`1.0000`)
- **Mean Reciprocal Rank (MRR):** **0.9710**
- **Key-Fact Recall:** **100.0%** (`1.0000`)
- **Citation Validity Rate:** **100% Citation Validity Rate** (`1.0000`)
- **Abstention Performance:** **100.0% Abstention Precision**, **100.0% Abstention Recall**, and **100% Abstention F1** (5/5 unindexed units properly abstained)

### Recommendation Logic Benchmark (25 Cases: `DAG+RF+Agent` vs `DAG-Only` vs `Random`)
- **Prerequisite Violation Rate (PVR):** **0.00%** (`0.0% prerequisite violations`) for `DAG+RF+Agent` and `DAG-Only`, compared to **53.33%** for `Random`.
- **Overall Ranking (25 cases):** **90.57% NDCG@3** (`0.9057`), **89.33% Precision@3**, **89.33% Recall@3**, **100.0% Hit Rate@3**, **100.0% Retake Priority**, and **83.33% 4-Unit Top-3 alignment** (improving over `DAG-Only` at `78.12%` NDCG@3 and `73.33%` Precision@3).
- **Cold-Start Split (18 cases):** **93.14% NDCG@3** (`0.9314`) and **92.59% Precision@3** with **0.00% PVR** (up from `84.98%` NDCG@3 for `DAG-Only` and improving on the earlier **89.0% cold-start NDCG@3** standalone CV baseline). Sub-splits: Zero-History (5 cases) **93.33% Precision@3 / 90.61% NDCG@3**; Sparse-History (6 cases) **94.44% Precision@3 / 96.09% NDCG@3**.
- **Unseen-Unit Holdout Split (4 cases):** **92.60% NDCG@3** (`0.9260`) and **91.67% Precision@3** with **0.00% PVR** (vs `86.73%` NDCG@3 for `DAG-Only`).

## Deployment
Containerized in `docker-compose.yaml` as a reproducible three-service stack: PostgreSQL 16 (`pgvector/pgvector:pg16`), FastAPI backend (`backend/main.py` exposing `/api/chat`, `/api/recommend`, `/api/students/{id}`, `/api/documents/{filename}`, and `/api/benchmarks`), and a React 18 + Vite 5 frontend with an inline PDF citation viewer, Mermaid prerequisite graph renderer, and live benchmarks dashboard.
