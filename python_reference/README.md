# MarkSecure Python & Streamlit Reference Codebase

This directory securely archives the complete Python/Streamlit implementation of MarkSecure Studio, separated from the client-facing web app interface.

## Archived Files:
- `streamlit_app.py`: Full interactive Streamlit multi-tab app (Image & Certificate, Video Watermarking, Authenticity Forensics).
- `video_engine.py`: Multi-threaded MoviePy and OpenCV video watermarking pipeline with audio stream preservation and harmonic anti-crop bounce.
- `watermark_core.py`: Diagonal tiling engine, 9-point anchor calculations, and guilloche certificate generator.
- `stego_forensics.py`: Direct bitstream LSB encoder and tamper verifier with magic header checking.
- `requirements.txt`: Python dependencies (`streamlit`, `moviepy`, `opencv-python-headless`, `pillow`, `numpy`, `qrcode`, `cryptography`).

## Usage:
```bash
pip install -r requirements.txt
streamlit run streamlit_app.py
```
