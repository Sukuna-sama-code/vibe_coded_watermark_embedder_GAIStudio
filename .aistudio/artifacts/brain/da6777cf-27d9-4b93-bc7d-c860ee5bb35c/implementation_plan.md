# Default Image Hub, Certificate Unification & Background Color Harmonies

Complete architectural blueprint to eliminate the Aether voice bot, remove all 100 anime templates, curate 100 diverse web images and 100 4K photographic samples into the unified **Default Image** library (featuring Image Samples, 100 Certificate Templates, and 4K Image Samples), harmonize all interface elements with the user's selected background palette, and add a one-click studio project backup ZIP download.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> All three interactive decisions confirmed in Phase 1 are integrated as foundational requirements:

- **Confirmed Decision 1 (Certificate Unification & Top Navigation)**: The standalone `100 Templates` top navigation tab is retired. All 100 institutional certificate templates are moved directly into the **Default Image** modal under the `Certificate Samples` sub-tab, streamlining top-level navigation to core workspaces (`Image Studio`, `Verify Forensics`, `Batch & CSV`, `AI Hub`).
- **Confirmed Decision 2 (Image Curation Scope)**: 100 diverse web images and 100 4K ultra-high-resolution images spanning nature, architecture, fine art, and urban landscapes will be curated with reliable CDN URLs, category filters, and instant 1-click loading onto the canvas.
- **Confirmed Decision 3 (Project Checkpoint Saving)**: A dedicated one-click **Download Studio Checkpoint ZIP** feature will package the application state, active watermarks, configurations, and forensic manifests into a single backup archive.

---

### 1. Overview & Core Concept

MarkSecure Studio focuses on enterprise-grade cryptographic watermarking, forensic tamper verification, and digital asset authentication. This update strips out extraneous chatbot/assistant elements (`Aether` / `PetAnimeAssistant`) and anime-only templates, replacing them with a comprehensive, professional media library (**Default Image**) containing:
1. **100 Image Samples**: Diverse high-definition images covering architecture, landscapes, wildlife, abstract art, street photography, and industrial textures.
2. **100 Certificate Samples**: The complete repository of 100 institutional diplomas, cybersecurity credentials, and academic certificates directly selectable from the library.
3. **100 4K Image Samples**: 4K ultra-high-resolution photography for testing anti-AI poison perturbations, frequency masking, and fine-grain steganography.

Additionally, all interface surfaces (navbar, toolbars, upload dropzone, modal backgrounds, and card containers) will dynamically derive their ambient backgrounds and border accents from the user's active `WebGradient` atmosphere, eliminating jarring contrast clashes.

---

### 2. User Experience & Visual Design

#### A. Key User Flows
1. **Zero-State / Canvas Dropzone**:
   - The dropzone prominently presents three clear actions: `Select from Computer`, `Default Image (3 Libraries)`, and direct sample shortcuts.
   - Clicking anywhere in empty dropzone space opens the system file picker.
   - All surrounding buttons match the active theme's primary and secondary tonal values.
2. **Default Image Modal**:
   - Opens via the top navigation bar or canvas dropzone.
   - Features 3 tabs:
     - `Image Samples (100)`
     - `Certificate Samples (100)`
     - `4K Image Samples (100)`
   - Each tab includes real-time category filtering, search, resolution indicators, and dual action buttons: `[Load Studio]` and `[Verify]`.
3. **Studio Checkpoint & Backup**:
   - A new `Save Project Checkpoint` button in the top navigation and export tray triggers an immediate client-side ZIP bundle packaging project configurations, preset state, and active canvas assets.

#### B. Visual Identity & Background Color Harmony
- **Adaptive Atmosphere Tokens**: Replace static hardcoded dark hex codes (`#140812`, `#160a13`, `#190b17`) with dynamic rgba opacity overlays derived from `activeGradient.primaryColor` and `activeGradient.secondaryColor`.
- **Contrast Discipline**: Maintain WCAG AA text legibility against all gradient themes using semi-transparent neutral backplates (`bg-black/60` and `backdrop-blur-md`).
- **Clean Toolbars**: Remove lingering legacy badges (e.g. `100 Anime` in the canvas toolbar and quick-start bar).

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1: Complete Removal of Aether Assistant**
  - *Chosen Approach*: Fully remove `PetAnimeAssistant.tsx`, speech synthesis listeners, audio recognition refs, floating avatar rendering, and state hooks from `App.tsx`.
  - *Why*: Eliminates conversational clutter and intrusive floating overlays, restoring a distraction-free professional workspace.
- **Decision 2: Consolidating 100 Certificate Templates into Default Image**
  - *Chosen Approach*: Import `CERTIFICATE_TEMPLATES` directly into the `Certificate Samples` tab of `DefaultImageModal`, and remove the `100 Templates` mode tab from `Navbar.tsx` and `App.tsx`.
  - *Why*: Streamlines navigation to 4 focused modes (`Image Studio`, `Verify Forensics`, `Batch & CSV`, `AI Hub`) while keeping all 100 certificate shells easily accessible in the asset library.
- **Decision 3: Reliable 100 Web Images & 100 4K Samples Data Layer**
  - *Chosen Approach*: Construct a structured dataset of 100 web images and 100 4K photographic samples with diverse themes, tags, high-speed CDN URLs, and automatic procedural fallback generators to prevent CORS or network timeouts.
  - *Why*: Guarantees instant 60fps card rendering, searchability, and 100% reliable canvas loading.

---

### 4. Technical Architecture & Data Strategy

```
┌────────────────────────────────────────────────────────────────────────┐
│                          MarkSecure Studio UI                          │
├────────────────────────────────────────────────────────────────────────┤
│  Top Navigation (Adaptive WebGradient Theme Accent)                   │
│  [Logo Box]  [Image Studio] [Verify Forensics] [Batch & CSV] [AI Hub]  │
│              [Default Image] [Find] [Share] [Palette] [Save ZIP]       │
└────────────────────────────────────┬───────────────────────────────────┘
                                     │
           ┌─────────────────────────┴─────────────────────────┐
           ▼                                                   ▼
┌──────────────────────────────┐              ┌──────────────────────────────┐
│     WatermarkCanvas.tsx      │              │    DefaultImageModal.tsx     │
│ - Click-anywhere file picker │              │ - Tab 1: 100 Image Samples   │
│ - Harmonic gradient dropzone │              │ - Tab 2: 100 Cert Templates  │
│ - No Aether / No Anime tags  │              │ - Tab 3: 100 4K Photo Samples│
└──────────────┬───────────────┘              └──────────────┬───────────────┘
               │                                             │
               └──────────────────────┬──────────────────────┘
                                      ▼
                      ┌────────────────────────────────┐
                      │    Project Checkpoint Saver    │
                      │ - JSZip Studio Backup Exporter │
                      │ - JSON Presets + PNG Manifests │
                      └────────────────────────────────┘
```

#### Verification & Quality Gates
- **Syntax & Type Check**: Execute `lint_applet` (`tsc --noEmit`) to ensure zero broken imports or orphan references.
- **Applet Compilation**: Run `compile_applet` to generate a pristine production build.
- **Dev Server Refresh**: Execute `restart_dev_server` to verify seamless client loading.
