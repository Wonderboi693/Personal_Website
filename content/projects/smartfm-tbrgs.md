# COS30018 Multi-Agent Vehicle Routing System (Group 7 — Theme A)

## Project Metadata
- **Project:** Multi-Agent Vehicle Routing System (`Group7_ThemeA_VehicleRoutingSystem`, COS30018 — Intelligent Systems, Swinburne University of Technology)
- **Role:** Multi-Agent Systems, Route Optimization & ML Engineer (20 commits; built the Genetic Algorithm with lexicographical fitness, unified optimizer interfaces and benchmarking, A* road-distance optimizer prioritization, ML bid-cost estimation integration inside `BiddingBehaviour`, and repository/benchmark stabilization)
- **Timeline:** May 2026 – August 2026
- **Tech Stack:** Python 3.10+, FastAPI, SPADE, Prosody XMPP, scikit-learn (`MiniBatchKMeans`, `LogisticRegression`, `RandomForestRegressor`), SQLAlchemy, SQLite / PostgreSQL, Redis 7, Prometheus, PyJWT, React 19, TypeScript, Vite, MapLibre GL JS (OpenFreeMap), WebSockets, Docker Compose, pytest
- **GitHub Repository:** https://github.com/COS30018-2026-MinhHA10-Summer26/Group7_ThemeA_VehicleRoutingSystem

## Problem Statement
Solving the NP-hard Capacitated Vehicle Routing Problem (CVRP) for urban last-mile delivery requires assigning parcels across capacity- and distance-constrained vehicles using real street networks rather than straight-line Euclidean approximations, while supporting dynamic fleet coordination, fault tolerance, and real-time operational visibility.

## Multi-Agent Auction Architecture
Built on **SPADE** over a containerized **Prosody XMPP** broker (`xmpp/`) using structured FIPA ACL messages (`Performative.INFORM`, `Performative.CFP`, `Performative.PROPOSE`):
- **DispatcherAgent (`backend/agents/DispatcherAgent/`):** Receives run requests from FastAPI (`/api/run`, `/api/run/file`, `/api/run/manual`) and forwards parcel batches to the MRA.
- **Marketplace Resource Allocator — MRA (`backend/agents/MRA/`):** Persistent central coordinator that broadcasts parcel lists (`ITEM_BROADCAST`), collects vehicle capacities, runs competitive auction rounds (`auction_manager/`), evaluates bids, and assigns final routes.
- **20 DeliveryAgents — DAs (`backend/agents/DeliveryAgent/`):** Autonomous driver agents (`driver1`–`driver20`) that compute load-penalized bids (`current_load * 0.50`, rejecting parcels when at capacity or exceeding `max_distance`), blend optional ML bid-cost estimates, and receive optimized delivery routes.
- **MonitorAgent & LoggerAgent:** Persistent watchdog pinging DAs to detect offline agents and stalled auctions, plus centralized logging into SQLite/PostgreSQL (`auction_round_log` and audit trails).

## Route Optimization & ML Bid Advisor
- **4 Routing Optimizers (`backend/optimizer/`):**
  - **A* Search + 2-opt (`astar_optimizer.py`):** Preferred real-road optimizer on Ho Chi Minh City OpenStreetMap (OSM) graphs (`depot = (10.8231, 106.6297)`). Runs exact bitmask A* search for `<= 10` parcels and greedy nearest-neighbor with 2-opt local search (`max_iterations = 1000`) for larger stops, backed by precomputed OSM road distance matrices (`road_distance.py`).
  - **Dijkstra (`dijkstra_optimizer.py`):** Secondary real OSM road-distance optimizer.
  - **Genetic Algorithm (`ga_optimizer.py`):** Evolutionary routing solver (`pop_size = 50`, `generations = 100`) with lexicographical fitness optimization.
  - **Greedy Nearest-Neighbor (`greedy_optimizer.py`):** Fast Euclidean baseline.
  - **Cached Benchmark Selection (`/api/benchmark`):** Pre-warms the OSM road distance matrix outside timers, prioritizes A* and Dijkstra road-distance optimizers over Euclidean fallbacks, and caches optimizer selection by parcel count.
- **4-Model Scikit-Learn ML Bid Advisor (`backend/ml/ml_predictor.py`):** Combines `MiniBatchKMeans`, two `LogisticRegression` classifiers (primary and enriched features for `should_bid`), and a `GridSearchCV`-tuned `RandomForestRegressor` (predicting `bid_cost`).

## Key Design Decisions
- **Real-Data-Only ML Training Policy:** `MLBidPredictor.retrain_on_real_data()` trains exclusively on real auction records from the database once `MIN_REAL_SAMPLES = 50` is reached; below that threshold, models remain untrained and `BiddingBehaviour` falls back deterministically to the heuristic bid cost.
- **Sanity-Bounded Advisory Blending:** In `bidding_behaviour.py`, ML bid estimates are strictly advisory (`LLM_HINT_WEIGHT = 0.2` in Docker Compose; `0.0` disables blending) and are accepted only within `[0.2x, 5.0x]` of the heuristic bid cost with a timeout guard (`LLM_TIMEOUT`), preventing anomalous model predictions from destabilizing auctions.
- **Real Road Geometry vs Euclidean Fallbacks:** Automatically uses OSM road distances via A* or Dijkstra when the local OSM graph is available, gracefully falling back to Euclidean GA/Greedy if unavailable.
- **Production Security & Observability:** Enforces JWT access/refresh rotation, forced first-login driver password changes, login rate limiting (5 failed attempts -> 5-minute lockout), security headers (CSP, HSTS, X-Frame-Options), RBAC (Admin vs Driver dashboards), Redis caching, Prometheus `/metrics`, `/health` & `/health/readiness` probes, and 15 `pytest` test modules (`backend/tests/`).

## Deployment
Orchestrated via `docker-compose.yml` across five services: **Redis 7** (`vrp-redis`), **Prosody XMPP** (`vrp-xmpp`, port `5222`, `DA_COUNT=20`), **FastAPI + SPADE Backend** (`vrp-backend`, port `8000`, WebSocket `/ws?token=<jwt>`), **React + TypeScript + MapLibre GL Frontend** served by Nginx (`vrp-frontend`, port `3000`), and an optional **Certbot** manual profile for Let's Encrypt SSL renewal.
