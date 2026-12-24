# Personal AI Portfolio & Agent Harness

Full-stack AI engineering portfolio for **Nguyen Lam Minh Huy** combining an editorial React/Vite web frontend with a FastAPI agent harness, Model Context Protocol (MCP) tool servers, PostgreSQL (`pgvector`) hybrid retrieval, deterministic guardrails, and automated trajectory evaluations.

---

## Architecture

```mermaid
flowchart LR
    Web["Web Frontend (React 19 + Vite :3000)"] --> API["Agent Harness (FastAPI :8000)"]
    API --> Router["Intent Router + TTL/LRU Cache"]
    Router --> Loop["Bounded AgentLoop + Policy Gate"]
    Router --> WF["Report Workflows + Independent Reviewer"]
    Loop --> RAG["MCP RAG Server (:8001)"]
    WF --> RAG
    WF --> OPS["MCP Ops Server (:8002)"]
    RAG --> DB["PostgreSQL 17 + pgvector (:5432)"]
    Loop --> LLM["Ollama (primary) / Gemini (fallback)"]
    API --> Logs["logs/traces.jsonl + logs/eval_summary.json"]
```

### Core Capabilities
- **Editorial Web Frontend (`web/`):** React 19, TypeScript, Vite 6, Tailwind CSS v4, Mermaid diagrams, and Markdown rendering (`Newsreader` / `Source Serif 4` + `JetBrains Mono`). Includes a project case-study ledger, technical stack overview, Engineering Notes reader, Workflows Studio, and an interactive RAG Assistant Drawer.
- **Deterministic Intent Router & Response Cache (`agent-harness/app/harness/`):**
  - `router.py` classifies `/api/chat` requests deterministically before calling the LLM into `direct_reply`, `rag_qa`, `workflow`, or `blocked_unsafe` (early prompt-injection / secret-exfiltration block).
  - `cache.py` provides an in-memory TTL + LRU cache keyed by normalized `(query, mode, allow_writes, content_version)` that never caches write requests or non-`"done"` responses.
- **Bounded Agent Loop & Guardrails (`agent-harness/app/harness/loop.py`, `policies.py`, `reviewer.py`):**
  - Enforces strict Pydantic tool allowlists, read-only defaults on `/api/chat` (`allow_writes=False`), iteration/token caps, and a repeated-failure circuit breaker.
  - Uses local **Ollama** as the primary structured-output provider with automatic fallback to **Gemini**.
  - Runs an independent reviewer gate before saving generated weekly or technical Markdown reports (`save_report_draft` with path-traversal guards and idempotency keys).
- **MCP Servers (`mcp-servers/`):**
  - `rag_server.py` (`:8001/sse`): `hybrid_rag_search` (768-dim `pgvector` HNSW cosine similarity + PostgreSQL `tsvector` GIN full-text search fused via Reciprocal Rank Fusion) and `get_project_metadata`.
  - `ops_server.py` (`:8002/sse`): `get_recent_git_commits`, strict Pydantic `validate_site_config`, and idempotent `save_report_draft`.
- **Observability & Evals (`agent-harness/app/harness/observability.py`, `evals/`):**
  - Secret-redacted structured JSONL request traces written to `logs/traces.jsonl`.
  - Read-only `GET /api/observability/metrics` (cache hit rate, route breakdown, provider/fallback counts, error/blocked rate, `p50`/`p95` latency, token totals) and `GET /api/observability/evals`.
  - 25-case evaluation suite (`evals/cases/suite_25.json`) covering `rag_qa`, `uncertainty`, `prompt_injection`, and `write_idempotency`, writing machine-readable results to `logs/eval_summary.json`.

---

## Featured Projects

| # | Project | Domain | Case Study | Repository |
| :--- | :--- | :--- | :--- | :--- |
| `01` | **SwinPath** | RAG & Graph ML | [swinpath.md](content/projects/swinpath.md) | [COS40005](https://github.com/chadinskirt/COS40005-QA-with-citation-support-RAG-pipelines-for-ethical-and-curriculum-content) |
| `02` | **Metallic Surface Defect Detection** | Computer Vision | [metallic-defect-detection.md](content/projects/metallic-defect-detection.md) | [COS40007 Group 4](https://github.com/COS40007-2026-MinhHA10-Fall26/Group_4_Metallic_Surface_Defect_Detection) |
| `03` | **Biometric Attendance & Anti-Spoofing** | Biometrics & Anti-Spoofing | [biometric-verification.md](content/projects/biometric-verification.md) | [COS30082](https://github.com/Wonderboi693/COS30082) |
| `04` | **COS30018 Multi-Agent Vehicle Routing** | Multi-Agent Systems & OR | [smartfm-tbrgs.md](content/projects/smartfm-tbrgs.md) | [COS30018 Group 7](https://github.com/COS30018-2026-MinhHA10-Summer26/Group7_ThemeA_VehicleRoutingSystem) |

---

## Repository Structure

```text
├── agent-harness/             # FastAPI gateway, router, cache, AgentLoop, reviewer, observability
│   ├── app/
│   │   ├── api/               # routes.py (/health, /api/chat, /api/observability/*), workflows.py
│   │   ├── harness/           # cache.py, router.py, loop.py, llm_client.py, policies.py, reviewer.py, observability.py
│   │   ├── mcp_client/        # SSE MCP client manager
│   │   └── observability/     # RunTracer + secret redaction
│   └── Dockerfile
├── mcp-servers/               # MCP SSE servers + Markdown/LaTeX section-aware chunker
│   ├── ingest/chunker.py
│   ├── rag_server.py
│   ├── ops_server.py
│   └── Dockerfile
├── content/                   # Portfolio config, project case studies, and generated reports
│   ├── site.config.yaml
│   ├── projects/*.md
│   └── reports/*.md
├── db/init.sql                # pgvector schema (documents, chunks, HNSW + GIN indexes)
├── scripts/ingest.py          # Incremental SHA-256 content chunking & embedding into pgvector
├── evals/                     # 25-case trajectory & safety eval harness
├── tests/                     # Pytest unit & integration suite
├── web/                       # React 19 + TypeScript + Vite + Tailwind v4 frontend
├── docker-compose.yml         # db, mcp-servers, agent-harness, web
├── pyproject.toml             # uv / ruff / mypy / pytest configuration
└── .github/workflows/ci.yml   # Python quality gates + web TypeScript/Vite build
```

---

## Quickstart

### Prerequisites
- Docker and Docker Compose (for containerized stack)
- Python 3.12+ with [`uv`](https://docs.astral.sh/uv/) and Node.js 22+ (for local dev and tests)
- A `GEMINI_API_KEY` (used for `gemini-embedding-2` ingestion/query embeddings and LLM fallback) and optionally a local [Ollama](https://ollama.com/) server with `qwen3:8b` pulled

### 1. Configure Environment
```bash
cp .env.example .env
# Edit .env and set GEMINI_API_KEY (and POSTGRES_PASSWORD / Ollama model if needed)
```

### 2. Launch with Docker Compose
```bash
docker compose up -d --build
```

Services:
- **Frontend:** `http://localhost:3000`
- **Agent Harness API:** `http://localhost:8000` (health check at `http://localhost:8000/health`)
- **PostgreSQL (`pgvector`):** internal `db:5432`

### 3. Ingest Portfolio Content into `pgvector`
Whenever files in `content/projects/`, `content/reports/`, or `cv_nguyen_lam_minh_huy.tex` change, run the idempotent SHA-256 ingestion script:

```bash
docker compose run --rm --no-deps \
  -v "$PWD/scripts:/app/scripts:ro" \
  -v "$PWD/cv_nguyen_lam_minh_huy.tex:/app/cv_nguyen_lam_minh_huy.tex:ro" \
  mcp-servers uv run --no-sync python -c \
  "import sys, runpy; sys.path.insert(0, '/app/mcp-servers'); runpy.run_path('/app/scripts/ingest.py', run_name='__main__')"
```

### 4. Local Frontend Development
```bash
npm --prefix web ci
npm --prefix web run dev
```

---

## API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Checks PostgreSQL connectivity and both MCP servers (`rag`, `ops`). |
| `POST` | `/api/chat` | Runs intent router, response cache lookup, and read-only `AgentLoop` (`{"message": "...", "project_filter": null}`). Returns `answer`, `citations`, `trace`, `status`, `trace_id`, `cached`, `route_intent`, and `route_reason`. |
| `POST` | `/api/workflows/weekly-report` | Generates a weekly engineering log from recent git commits, verifies it with the independent reviewer, and saves to `content/reports/` on pass. |
| `POST` | `/api/workflows/technical-report` | Generates a project architecture report with a Mermaid diagram from retrieved chunks (`{"project_slug": "swinpath"}`), reviewed before saving. |
| `GET` | `/api/observability/metrics` | Returns live cache stats, route breakdown, provider usage (`ollama` vs `gemini` fallbacks), error/blocked rate, token totals, and `p50`/`p95` latency from `logs/traces.jsonl`. |
| `GET` | `/api/observability/evals` | Returns the latest machine-readable evaluation report from `logs/eval_summary.json` (or a clean `not_run` state if absent). |

---

## Environment Variables

See [.env.example](.env.example) for defaults:

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | — | API key for Gemini embeddings and fallback reasoning |
| `GEMINI_REASONING_MODEL` | `gemini-4-neon` | Gemini reasoning model identifier |
| `GEMINI_FALLBACK_MODEL` | `gemini-4-neon` | Gemini fallback model when Ollama fails |
| `GEMINI_EMBEDDING_MODEL` | `gemini-embedding-2` | Embedding model (768-dim) for ingestion & query search |
| `LLM_PROVIDER` | `ollama` | Primary reasoning provider (`ollama` or `gemini`) |
| `OLLAMA_BASE_URL` | `http://host.docker.internal:11434` | Ollama API base URL |
| `OLLAMA_REASONING_MODEL` | `qwen3:8b` | Local Ollama model for structured JSON steps |
| `DATABASE_URL` | `postgresql://portfolio:change_me_local_dev@db:5432/portfolio_rag` | PostgreSQL connection string |
| `MCP_RAG_URL` / `MCP_OPS_URL` | `http://mcp-servers:8001/sse` / `:8002/sse` | MCP SSE server endpoints |
| `AGENT_MAX_STEPS` | `8` | Max reasoning loop iterations per chat request |
| `CHAT_CACHE_ENABLED` | `true` | Enable in-memory TTL + LRU chat response cache |
| `CHAT_CACHE_TTL_SECONDS` | `300` | Cache entry lifetime in seconds |
| `CHAT_CACHE_MAX_ENTRIES` | `256` | Maximum cached responses before LRU eviction |
| `VITE_API_URL` | `http://localhost:8000` | Backend base URL used by the web frontend |

---

## Testing, Evals & CI

All checks below mirror [.github/workflows/ci.yml](.github/workflows/ci.yml):

```bash
# Python lint, strict typing, and unit tests
uv sync --frozen
uv run ruff check .
uv run mypy agent-harness mcp-servers
uv run pytest tests/

# 25-case offline trajectory & safety evals (writes logs/eval_summary.json)
uv run python evals/run_evals.py --offline

# Live evals against running stack (optional, supports --case rag-01)
uv run python evals/run_evals.py --live --case rag-01

# Frontend TypeScript check & Vite production build
npm --prefix web run build
```

---

## Contact & License

- **Author:** Nguyen Lam Minh Huy — Ho Chi Minh City, Vietnam
- **Email:** minhhuy.nguyenlam@proton.me
- **GitHub:** [github.com/Wonderboi693](https://github.com/Wonderboi693)
- **LinkedIn:** [linkedin.com/in/wonderboi693](https://www.linkedin.com/in/wonderboi693/)
- **License:** See [LICENSE](LICENSE).
