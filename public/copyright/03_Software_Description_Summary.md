# MarkSecure Studio — Software Technical Description Summary

**Work Title:** MarkSecure Studio  
**Work Category:** Literary Work — Computer Software  
**Author & Copyright Owner:** Vikram Swaroop Reddy (India)  
**Publication Year & Live URL:** 2026 — `https://marksecurestudio.ai.studio/`  
**Primary Languages:** TypeScript, React (TSX), HTML5 Canvas 2D API, CSS3, Firebase Firestore Security Rules  

---

## 1. Purpose of the Software
**MarkSecure Studio** is a forensic digital watermarking, steganographic certificate issuance, tamper-verification, and real-time forgery monitoring web application designed for educational institutions, credential issuers, photographers, and digital publishers.

## 2. Original Core Modules & Algorithms
1. **Interactive Watermark & Metallic Foil Canvas Engine (`src/engine/watermarkEngine.ts`, `src/engine/foilShaderEngine.ts`):**
   - Renders real-time composite visible watermarks (dynamic text tags, organization seals, diagonal tiled grids) and procedural metallic foil shaders (24K Gold, Rose Gold, Hologram, Obsidian) using offscreen HTML5 Canvas pipelines.
2. **Multi-Sector LSB Steganography & Anti-Remover Armor (`src/engine/stegoEngine.ts`, `src/engine/antiAiPoisonEngine.ts`):**
   - Embeds redundant cryptographic provenance payloads (`MKSEC1`/`MKSEC2`/`MKSEC3`) across 5 spatial sectors (4 quadrants + central core) so credentials remain verifiable even if an adversary crops or AI-inpaints portions of the document.
   - Generates adversarial perturbation shields and content-aware saliency anchoring (`src/engine/contentAwarePlacement.ts`).
3. **Cryptographic Provenance, Honeytokens & C2PA Manifests (`src/engine/c2paEngine.ts`):**
   - Computes SHA-256 asset digests, builds C2PA-compatible assertion manifests, and embeds zero-width canary honeytoken identifiers to detect unauthorized scraping or credential leakage.
4. **Forensic Verification & Batch Scholarship Auditor (`src/components/ForensicsVerifier.tsx`, `src/components/BatchProcessor.tsx`):**
   - Extracts hidden steganographic payloads, maps tampered quadrants visually via Error Level Analysis (ELA) heatmaps, runs multi-vector attack simulations, and audits bulk certificate submissions or generates 500-record CSV certificate ZIP archives.
5. **Cloud Identity, Certificate Registry & Real-Time Admin Forgery Monitor (`src/engine/forensicsAuditService.ts`, `src/components/AdminMonitor.tsx`, `firestore.rules`):**
   - Authenticates issuers via Google and GitHub OAuth (Firebase Authentication).
   - Persists non-PII cryptographic issuance receipts to `/issued_certificates` for revocation checks.
   - Dispatches immediate real-time tamper/forgery alerts (`/forensic_alerts`) to the verified administrator dashboard whenever a forged, tampered, or revoked certificate is scanned, attributing the submitting session and enabling instant certificate revocation or suspect account suspension (`/user_controls`).

## 3. System Requirements
- **Runtime:** Any modern web browser supporting HTML5 Canvas 2D, Web Crypto API (SHA-256), and ES2022 JavaScript (Chrome, Edge, Firefox, Safari).
- **Build Toolchain:** Node.js, Vite, TypeScript, Tailwind CSS, Firebase Web SDK.
