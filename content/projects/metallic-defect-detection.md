# Metallic Surface Defect Detection System

## Overview
Automated industrial optical inspection system for detecting and triaging fine-grained metallic surface defects.

## Model Benchmarking & Training
- Benchmarked **YOLOv8s** and **RT-DETR-L** object detectors on the **GC10-DET** dataset across **10 industrial metallic surface defect classes**.
- Applied **CLAHE** contrast enhancement and geometric data augmentations to improve visibility on low-contrast surface defects.
- Paired augmentations with custom small-box loss tuning to improve localization on fine-grained defect regions.

## Deployment & Triage
- Exported trained models to **ONNX** for portable inference.
- Built an interactive **Streamlit** triage dashboard for real-time defect inspection and operator review.
