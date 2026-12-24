# Biometric Face Recognition & Anti-Spoofing Attendance System (COS30082)

## Project Metadata
- **Project:** Smart Biometric Attendance & Workplace Emotion Recognition System (COS30082 — Computer Vision / Applied Machine Learning, Swinburne University of Technology)
- **Role:** Anti-Spoofing, Unified Pipeline & Individual Innovation Lead (owned `AntiSpoofNet` liveness gatekeeper with `2.2×` context cropping and `110 px` proximity gate, unified `FaceAnalysisPipeline` with CUDA warmup, OpenCV Desktop HUD, and the `AdaptiveSecurityFusion` individual innovation unified across HUD and FastAPI)
- **Team Contributions:** Nguyen Lam Minh Huy (Anti-Spoofing, Unified Pipeline, OpenCV HUD, `AdaptiveSecurityFusion`); Bui Hoang Nguyen Khang (Softmax/ArcFace Embedders, FastAPI Backend, Web Dashboard); Nguyen Huyen Trang (Emotion Recognition ConvNeXt-Tiny Teacher & ResNet18 Knowledge Distillation); Cung Duy Cuong (Triplet `MetricFaceNet` Verification Pipeline)
- **Timeline:** October 2026 – December 2026
- **Tech Stack:** Python, PyTorch, Torchvision, OpenCV (Haar Cascade & Desktop HUD), FastAPI, Uvicorn, scikit-learn, HTML/CSS/JS Web Dashboard, pytest, httpx, LaTeX
- **GitHub Repository:** https://github.com/Wonderboi693/COS30082

## Problem Statement
Real-time webcam attendance systems must defend against presentation attacks (phone screen replays and printed photos), impostor false accepts under unconstrained ambient lighting, frame-to-frame jitter in liveness and emotion readouts, and gallery poisoning when spoof frames corrupt enrolled biometric templates.

## Fail-Closed Pipeline Architecture
Every incoming webcam frame or uploaded image passes through the sequential, fail-closed `FaceAnalysisPipeline` (`src/pipeline.py`, pre-warmed on startup to eliminate frame-1 CUDA/cuDNN cold-start latency):
1. **Face Detection & Proximity Gate (`min(w, h) >= 110 px`):** Uses OpenCV Haar Cascade detection and rejects far-field faces (`FACE_TOO_FAR`) where optical low-pass anti-aliasing attenuates OLED pixel grids on phone screen replays.
2. **Anti-Spoofing Gatekeeper (`AntiSpoofNet`, 11.23M params, MSU-MFSD):** Evaluates a `2.2×` per-face context crop (or full scene frame in the HUD) to preserve phone bezels, paper edges, and screen moiré. Short-circuits immediately with `SPOOF_ATTACK_DETECTED` if liveness falls below the calibrated live threshold (`FACE_LIVENESS_THRESHOLD = 0.25`).
3. **Hot-Swappable Identity Verification (`src/verification/`):** Supports 1:N gallery lookup and 1:1 verification across three trained checkpoints: **Triplet (`MetricFaceNet`, 256-d, 11.30M params)**, **Softmax (`FaceEmbedder`, 512-d, 11.44M params)**, and **ArcFace (`FaceEmbedder`, 512-d, 11.44M params)**. Switching models in the Web UI automatically re-embeds saved face crops without re-enrollment.
4. **Distilled Emotion Recognition (`src/emotion/`):** Classifies 7 workplace facial expressions (RAF-DB) using a **ResNet18** student distilled from a **ConvNeXt-Tiny** teacher.
5. **Individual Innovation — `AdaptiveSecurityFusion` (`src/innovations/`):** Unified identically across the OpenCV HUD (`frontend/app.py`) and FastAPI backend (`src/api/engine.py`), providing 5-frame sliding-window liveness smoothing, EMA emotion stabilization (`alpha = 0.6`), automatic session resets when zero or multiple faces appear, and confidence-gated online template adaptation (`beta = 0.05`).

## Key Design Decisions
- **Live Verification Threshold Tightening (`0.62` vs `0.3333` EER):** On unconstrained webcam captures, genuine Triplet matches score `0.90–0.97`, whereas impostors sharing similar ambient lighting or eyewear can score `~0.51` and bypass the raw `0.3333` validation EER threshold. Raising the operational threshold to `0.62` (configurable via UI slider or `FACE_THRESHOLD`) rejects `~0.51` impostors as `UNKNOWN`.
- **Live Anti-Spoofing Calibration (`tau = 0.25` + `2.2×` Context Crop + `110 px` Proximity Gate):** Compensates for MSU-MFSD-to-webcam domain shift, separating close-up phone replays (`~0.23`) from bona fide webcam frames with glasses glare (`0.27–0.34`) while blocking far-field screen replays that appear smoother due to camera anti-aliasing.
- **Anti-Poisoning Online Template Gate:** `AdaptiveSecurityFusion.should_update_template()` requires both `liveness >= 0.70` and `similarity >= 0.75` before performing `beta = 0.05` L2-normalized EMA centroid updates, blocking same-environment screen replays (`~0.54` liveness) from poisoning enrolled templates.
- **Knowledge Distillation for Real-Time Emotion Inference:** Distilling `ConvNeXt-Tiny` into `ResNet18` cut parameters by `2.48×` and latency by `1.61×` while improving both accuracy and macro-F1.

## Measured Benchmark Results
All metrics below are verified in `README.md`, `docs/sections/03_results.tex`, and `docs/innovation_sections/03_integration_evaluation.tex`:

### Face Verification (CMU 11-785 Validation — 8,805 Pairs)
- **Triplet (`MetricFaceNet`, 256-d, 11.30M params):** **96.52% ROC-AUC**, **9.46% EER** (`tau_EER = 0.3333`; live operational threshold `0.62`)
- **Softmax (`FaceEmbedder`, 512-d, 11.44M params):** **89.94% ROC-AUC**, **17.57% EER** (`tau_EER = 0.2008`)
- **ArcFace (`FaceEmbedder`, 512-d, 11.44M params):** **87.29% ROC-AUC**, **20.66% EER** (`tau_EER = 0.2392`)

### Anti-Spoofing (MSU-MFSD Validation — 24 Samples: 6 Live, 18 Spoof; 11.23M Params)
- **Validation ROC-AUC:** **100.0%** (**0.00% APCER**, **0.00% BPCER**, **0.00% ACER**, **100.00% Accuracy** at `tau = 0.65`)
- **Score Separation:** Bona fide mean **0.9583** (min `0.8965`) vs spoof mean **0.3627** (max `0.5843`)
- **Live Calibration (`tau = 0.25`):** Blocks near-field phone screen replays (`~0.23`) while passing live webcam frames with glasses glare (`0.27–0.34`)

### Facial Emotion Recognition (RAF-DB Test — 7,178 Images; RTX 4060 Latency)
- **ConvNeXt-Tiny (Teacher, 27.91M params):** **69.35%** Test Accuracy, **68.27%** Macro-F1, **1.69 ms** latency
- **ResNet18 (Distilled Student, 11.24M params):** **69.94%** Test Accuracy, **68.59%** Macro-F1, **1.05 ms** latency (**2.48×** parameter reduction, **1.61×** speedup)

### `AdaptiveSecurityFusion` Ablation & Overhead
- **Drift Compensation:** Single gated update (`beta = 0.05`) raised drifted probe–template cosine similarity from **0.7819** to **0.8011** (`+0.0192`) while preserving unit L2 norm (`1.000000`).
- **Zero-Poisoning Gatekeeping:** Deterministically blocked updates when `s_live = 0.54 < 0.70` and when `sim = 0.40 < 0.75`.
- **CPU Latency Overhead:** **8.78 µs / frame** (1,000-iteration average; `< 0.05%` overhead relative to `1.05–20.67 ms` neural inference).

## Deployment & Dual Frontends
- **FastAPI Backend & 6-Tab Web Dashboard (`src/api/`, `frontend/web/`):** Supports Live check-in (1:N recognition, `SPOOF?` alerts, emotion readout, threshold slider, cooldown-gated attendance CSV logging), Enroll, Verify 1:1, People management, Attendance logs, and hot-swappable Models, covered by `tests/test_api.py`.
- **OpenCV Desktop HUD (`frontend/app.py`):** Real-time webcam HUD with `[E]` enroll, `[R]` reset temporal fusion buffers, and `[Q]` quit controls, automatically setting `QT_QPA_PLATFORM=xcb` on Wayland Linux desktops.
