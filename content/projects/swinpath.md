# SwinPath — Citation-Grounded Syllabus QA & Prerequisite-Aware Course Advising System

## Overview
SwinPath is a full-stack academic advising platform combining citation-grounded syllabus question answering with prerequisite-aware course recommendations.

## Retrieval & Verification Architecture
- Hybrid retrieval over `all-MiniLM-L6-v2` syllabus embeddings stored in PostgreSQL (`pgvector`).
- Local `Ollama` (`qwen2.5:3b`) verifier checks every answer against retrieved syllabus chunks before returning citations.
- Measured QA performance: **95.65% Hit Rate@1**, **100% Citation Validity Rate**, and **100% Abstention F1**.

## Prerequisite Graph & Ranking
- Models `AND`, `OR`, and `ASSUMED` course prerequisite rules as a NetworkX Directed Acyclic Graph (DAG).
- Ranks eligible electives using a 200-tree Random Forest model over TF-IDF syllabus features.
- Measured advising performance: **89.0% cold-start NDCG@3** with **0.0% prerequisite violations**.

## Deployment
Containerized with FastAPI backend, React/Vite frontend, and PostgreSQL (`pgvector`) via Docker Compose for reproducible local deployment.
