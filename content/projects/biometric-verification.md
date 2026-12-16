# Biometric Face Recognition & Anti-Spoofing Attendance System

## Overview
End-to-end biometric attendance pipeline supporting user enrollment and live webcam inference with presentation-attack defense.

## Identity Verification & Liveness
- Real-time face detection and alignment using **OpenCV**.
- Identity verification engine combining **OpenCV**, **Softmax**, and **ArcFace** embeddings.
- Presentation-attack anti-spoofing trained and evaluated on **MSU-MFSD** to detect replay and print spoofing attempts.

## Security Fusion
- Designed an adaptive security fusion mechanism combining identity confidence and liveness scores before recording attendance, rejecting replay and print spoofing attempts.
