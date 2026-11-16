# MarkSecure Studio — Media Watermarking & Forensic Authenticity Suite

MarkSecure Studio("https://marksecurestudio.ai.studio/") is a client-side image and certificate watermarking, steganographic authenticity, and forensic verification web application built with **React 19**, **TypeScript**, **Vite**, **Tailwind CSS**, and **Express**, accompanied by a standalone **Python / Streamlit** reference implementation in `python_backend/`.

---

## Core Capabilities

### 1. Image Studio (3-Column Workspace)
- **Left Control Panel (`src/components/ControlPanel.tsx`, `side="left"`)**:
  - **Text Watermark**: Custom text, dynamic credential tokens (`{cert_id}`, `{recipient}`, `{issuer}`, `{date}`), typography, color, opacity, and rotation.
  - **Logo & Brand Seal**: Built-in or custom brand logo overlays (`BrandLogoModal.tsx`) with scale, opacity, rotation, and blend modes (`source-over`, `multiply`, `screen`, `overlay`, `soft-light`).
  - **Studio Presets**: Instant preset application (`src/engine/presets.ts`) plus `.markpack` preset import/export.
- **Center Canvas & Inspection Stage (`src/components/WatermarkCanvas.tsx`)**:
  - Centered upload dropzone when empty (`PNG`, `JPG`, `WEBP`, `AVIF`, `SVG`) and real-time HTML5 Canvas preview when an image is loaded.
  - **400% Magnifier Loupe**, **Before/After Split**, **Grid Overlay**, **Zoom Controls**, **Undo/Redo** history stack, **Metallic Foil Shaders** (`foilShaderEngine.ts`: 24K Gold, Rose Gold, Hologram, Obsidian), **Showcase** ambient presentation mode (`ShowcaseModal.tsx`), and multi-resolution export (`ExportModal.tsx`).
- **Right Control Panel (`src/components/ControlPanel.tsx`, `side="right"`)**:
  - **Layout & Anti-Inpaint**: 9-point anchor positioning, diagonal matrix tiling, and Sobel-edge/entropy saliency auto-snap (`contentAwarePlacement.ts`).
  - **Forensics & Foil**: Certificate metadata fields, QR verification seal, multi-sector LSB steganography toggle, C2PA badge controls, canary honeytoken IDs, and anti-AI adversarial perturbation controls (`antiAiPoisonEngine.ts`).

### 2. Default Image Library (300 Curated Assets)
- **Unified Asset Modal (`src/components/DefaultImageModal.tsx`, `src/assets/defaultImageSamples.ts`)**:
  - **Image Samples (100 Web)**: Diverse curated web photography with procedural fallbacks.
  - **Certificate Samples (100)**: Procedural high-resolution certificate shells (`certificateTemplates.ts`, `certificateRenderer.ts`).
  - **4K Photo Samples (100)**: High-resolution photography samples ready for one-click loading into Image Studio or Verify Forensics.

### 3. Verify Forensics (`src/components/ForensicsVerifier.tsx`)
- **Multi-Sector LSB Extraction**: Extracts and validates `MKSEC1`, `MKSEC2`, and `MKSEC3` bitstreams across 5 redundant spatial quadrants (`stegoEngine.ts`, `stegoWorker.ts`).
- **Tamper & Error Level Analysis (ELA)**: Inspects pixel manipulation heatmaps and quadrant survival rates.
- **Adversarial Attack Simulators**: Tests watermark survivability against cropping, compression, AI remover passes, and NeurIPS 2024 regeneration attacks.
- **C2PA Credentials & DMCA Takedown**: Inspects generated provenance manifests (`c2paEngine.ts`, `C2paInspectorModal.tsx`) and drafts legal DMCA notices (`TakedownNoticeModal.tsx`).

### 4. Batch & CSV Engine (`src/components/BatchProcessor.tsx`)
- **Scholarship Auditor**: Automated multi-claim verification audit (`batchScholarshipDemo.ts`).
- **Smart CSV 500**: High-throughput credential generation from CSV rosters with packaged `.zip` export via JSZip (`batchCsvGenerator.ts`).
- **Image Samples Batch (100)** & **4K Images Batch (100)**: One-click batch watermarking and verification across 100-asset libraries.

### 5. Navigation, Universal Search & Studio Utilities (`src/components/Navbar.tsx`)
- **Universal Search (`⌘K` / `Ctrl+K`)**: Indexes studio tabs, control sections, presets, forensic tools, and all 300 sample assets.
- **Atmosphere & Branding**: 102 WebGradients themes (`webGradients.ts`, `AtmospherePaletteModal.tsx`), custom header/tab favicon uploader (`faviconUtils.ts`), synthesized UI sound effects (`soundEngine.ts`), interactive guide (`GuideModal.tsx`), and full **Save Project** studio checkpoint ZIP export (`checkpointExporter.ts`).

### 6. Standalone Python / Streamlit Reference (`python_backend/`)
- Independent Python implementation using Pillow, OpenCV, MoviePy, NumPy, QRCode, and `cryptography` for desktop/server certificate watermarking, video frame watermarking with harmonic anti-crop trajectories, and bitstream-compatible LSB forensic decoding.

---

## Repository Architecture

```text
.
├── index.html                        # HTML entry point
├── metadata.json                     # Applet metadata
├── package.json                      # Dependencies & npm scripts
├── server.ts                         # Express server (serves Vite middleware in dev, dist/ in prod)
├── tsconfig.json                     # TypeScript configuration
├── vite.config.ts                    # Vite + Tailwind CSS v4 configuration
├── .env.example                      # Environment variable template (APP_URL, PORT)
├── .gitignore                        # Git ignore rules (node_modules/, dist/, .env*, etc.)
├── public/                           # Static brand & favicon assets
│   ├── brand_logo.jpg
│   ├── favicon.png
│   └── favicon.svg
├── src/
│   ├── App.tsx                       # Root application & workspace state
│   ├── main.tsx                      # React DOM entry point
│   ├── index.css                     # Global Tailwind styles
│   ├── types/
│   │   └── index.ts                  # Shared TypeScript types & interfaces
│   ├── assets/
│   │   ├── defaultImageSamples.ts    # 300-item sample catalog (Web, Certificates, 4K)
│   │   ├── sampleAssets.ts           # Default asset URL exports
│   │   └── images/                   # Local bundled sample & brand images
│   ├── components/
│   │   ├── AtmospherePaletteModal.tsx
│   │   ├── BatchProcessor.tsx
│   │   ├── BrandLogoModal.tsx
│   │   ├── C2paInspectorModal.tsx
│   │   ├── ControlPanel.tsx
│   │   ├── DefaultImageModal.tsx
│   │   ├── ExportModal.tsx
│   │   ├── FeedbackModal.tsx
│   │   ├── ForensicsVerifier.tsx
│   │   ├── GuideModal.tsx
│   │   ├── Navbar.tsx
│   │   ├── ShowcaseModal.tsx
│   │   ├── TakedownNoticeModal.tsx
│   │   └── WatermarkCanvas.tsx
│   └── engine/
│       ├── antiAiPoisonEngine.ts     # Adversarial perturbation engine
│       ├── batchCsvGenerator.ts      # CSV roster to ZIP generator
│       ├── batchScholarshipDemo.ts   # Scholarship batch audit presets
│       ├── c2paEngine.ts             # C2PA manifest builder
│       ├── certificateRenderer.ts    # Procedural certificate canvas renderer
│       ├── certificateTemplates.ts   # 100 certificate template definitions
│       ├── checkpointExporter.ts     # Full studio checkpoint ZIP exporter
│       ├── contentAwarePlacement.ts  # Saliency & entropy placement analysis
│       ├── cryptoUtils.ts            # Hashing & cryptographic helpers
│       ├── faviconUtils.ts           # Dynamic favicon/brand persistence
│       ├── foilShaderEngine.ts       # Metallic foil specular shader
│       ├── honeytokenEngine.ts       # Canary honeytoken encoding
│       ├── presets.ts                # Built-in watermark presets
│       ├── sampleGenerators.ts       # Procedural fallback asset generators
│       ├── soundEngine.ts            # Web Audio feedback synthesizer
│       ├── stegoEngine.ts            # 5-sector LSB steganography encoder/decoder
│       ├── stegoWorker.ts            # Web Worker stego offload
│       ├── watermarkEngine.ts        # Core visible watermark & QR renderer
│       ├── webGradients.ts           # 102 gradient themes
│       └── workerClient.ts           # Typed Web Worker client
├── python_backend/                   # Standalone Python / Streamlit implementation
│   ├── README.md
│   ├── requirements.txt
│   ├── stego_forensics.py
│   ├── streamlit_app.py
│   ├── video_engine.py
│   └── watermark_core.py
└── python_reference/                 # Mirrored archive of the Python/Streamlit scripts
```

---

## Getting Started

### Web Application (Node.js 22+)
```bash
npm install
npm run dev
```
The development server runs at `http://localhost:3000`.

### Production Build & Check
```bash
npm run lint      # TypeScript check (tsc --noEmit)
npm run build     # Build frontend bundle to dist/
npm run start     # Serve production app via server.ts
```

### Python / Streamlit Reference (Optional)
```bash
cd python_backend
pip install -r requirements.txt
streamlit run streamlit_app.py
```
