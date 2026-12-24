# Metallic Surface Defect Detection System (GC10-DET)

## Project Metadata
- **Project:** Metallic Surface Defect Detection System (COS40007 — Artificial Intelligence for Engineering, Group 4, Swinburne University of Technology)
- **Team:** Nguyen Lam Minh Huy, Huyen Trang, Duy Cuong
- **Role:** Lead ML & Deployment Engineer (led ONNX export and PyTorch parity validation, CUDA runtime latency profiling, Tier 1–3 severity triage module extraction, Streamlit inspection dashboard integration, frozen test evaluation and confusion matrix tooling, pytest regression suite, and LaTeX final report)
- **Timeline:** October 2026 – December 2026
- **Tech Stack:** Python, PyTorch, Ultralytics (`YOLOv8s`, `RT-DETR-l`), ONNX, ONNX Runtime GPU (`onnxruntime-gpu`), `onnxslim`, Albumentations, OpenCV, Streamlit, DVC (`dvc.yaml`), pytest
- **GitHub Repository:** https://github.com/COS40007-2026-MinhHA10-Fall26/Group_4_Metallic_Surface_Defect_Detection

## Problem Statement
Automated optical inspection on steel strip manufacturing lines must detect and classify 10 metallic surface defect classes (`punching_hole`, `welding_line`, `crescent_gap`, `water_spot`, `oil_spot`, `silk_spot`, `inclusion`, `rolled_pit`, `crease`, and `waist_folding`) across low-contrast imagery and tiny defect footprints while meeting real-time inspection latency budgets and translating raw bounding boxes into actionable line-stoppage decisions.

## Data Pipeline & Augmentation
- **Dataset & Splits (`src/data/`):** Processed **3,570 raw GC10-DET images** across 10 defect classes through VOC XML-to-YOLO conversion (`xml_converter.py`), dataset hygiene checks (`hygiene_checker.py`), and stratified train/validation/test splits (`split_dataset.py`, including a **345-image frozen test split**).
- **CLAHE & Paired Geometric Augmentations (`src/data/augmentation.py`):** Applied **CLAHE** contrast enhancement (`clip_limit=2.0`, `tile_grid_size=(8, 8)`) alongside horizontal/vertical flips (`p=0.5`), `±15°` rotations, brightness/contrast jitter (`contrast_limit=0.2`, `p=0.5`), and blur (`3–5 px`, `p=0.2`), guarded by strict normalized bounding-box coordinate validation.
- **Reproducible Pipeline (`dvc.yaml`):** Versioned data preparation and training stages with DVC (`prepare` -> `train`) and covered splits, evaluation, loss tuning, ONNX export, and Streamlit triage with automated `pytest` tests (`tests/`).

## Model Benchmarking & Loss Ablation
- **`COS-7` — `YOLOv8s` Baseline (`src/models/train_baseline.py`):** Convolutional anchor-free baseline trained at `640×640`, achieving **0.6714 validation mAP@50**.
- **`COS-8` — `RT-DETR-l` Selected Production Model (`src/models/train_rtdetr.py`):** Transformer-based NMS-free detector at `640×640`, achieving **0.6962 validation mAP@50** (**+2.48%** absolute gain over `YOLOv8s`).
- **`COS-9` — Custom `SmallBoxLoss` Ablation (`src/models/tune_loss.py`):** Implemented a custom `SmallBoxLoss` module hooked onto the YOLO assigner (`capture_area`) to upweight positive `inclusion` boxes and hard small-box negatives (`< 24² px` training area) for `inclusion` and `rolled_pit`. This raised `inclusion` recall by **+8.47%** (to **0.3898**) at a **-0.42%** macro mAP@50 trade-off (**0.6672** val mAP@50), confirming `RT-DETR-l` as the stronger overall production model.

## Key Design Decisions
- **Selecting NMS-Free `RT-DETR-l`:** Chose `RT-DETR-l` over `YOLOv8s` and the `SmallBoxLoss` variant because it delivered the highest macro mAP@50 (`0.6962` val / `0.6875` frozen test) without hand-tuned NMS post-processing bottlenecks (`0.13 ms` postprocess latency).
- **Deterministic Tier 1–3 Severity Triage (`src/utils/triage.py`):** Separated operator alerting rules from neural inference into deterministic triage bands:
  - **Tier 1 Critical (Red — halt line, rework/scrap):** `punching_hole`, `welding_line`, `crescent_gap`
  - **Tier 2 Moderate (Amber — inspect coil, schedule roll check):** `silk_spot`, `inclusion`, `rolled_pit`, `crease`, `waist_folding`
  - **Tier 3 Cosmetic (Green/Info — log finish note, no stoppage):** `water_spot`, `oil_spot`
- **Explicit Parity & Latency Profiling:** Verified FP32 ONNX output parity against PyTorch before deployment and decomposed end-to-end latency into preprocessing, CUDA inference, and postprocessing to expose CPU preprocessing variance honestly.

## Measured Benchmark Results
All metrics below are documented in `README.md`, `reports/export/onnx_export_validation.json`, and `reports/benchmark/onnx_benchmark_report.json`:

### Validation & Ablation (`COS-7` – `COS-9`)
- **`YOLOv8s` Baseline (`COS-7`):** **0.6714** validation mAP@50
- **`RT-DETR-l` Selected (`COS-8`):** **0.6962** validation mAP@50 (`+2.48%` over `YOLOv8s`)
- **`SmallBoxLoss` Ablation (`COS-9`):** **0.6672** validation mAP@50 (`+8.47%` `inclusion` recall to `0.3898`, `-0.42%` macro mAP@50)

### Frozen Test Evaluation (`COS-10` — `RT-DETR-l` on 345 Test Images)
- **mAP@50:** **0.6875**
- **mAP@50:95:** **0.3296**
- **Precision:** **0.6866**
- **Recall:** **0.7000**
- **Mean F1:** **0.6785**

### ONNX Export & CUDA Runtime (`COS-12` / `COS-13`, 640×640 FP32, 100 Images)
- **ONNX Numerical Parity (`max_abs_diff` across 5 images):** **2.47e-04** (PASSED `< 1e-3` target; dynamic batch enabled)
- **CUDA Model Inference Latency:** **21.50 ms** mean / **20.71 ms** P50 / **25.84 ms** P95 (`0.13 ms` mean postprocessing)
- **CUDA End-to-End Latency:** **29.92 ms P50 (33.4 FPS)** (meets the `<= 33.3 ms` / `>= 30 FPS` real-time target at median) and **46.78 ms mean (21.38 FPS)** (P95 `121.76 ms` due to CPU preprocessing spikes averaging `25.15 ms` / `8.81 ms` P50; process RAM `1718.3 MB`)

## Deployment & Triage Interface
Deployed as an interactive **Streamlit** optical inspection dashboard (`app/dashboard.py` + `app/inference.py`) that warms up the ONNX detector on startup via `@st.cache_resource`, renders annotated bounding boxes and confidence tables, and displays color-coded Tier 1–3 severity banners with actionable line recommendations.
