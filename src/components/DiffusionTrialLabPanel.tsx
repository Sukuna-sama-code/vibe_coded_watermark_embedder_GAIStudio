import React, { useState, useRef } from 'react';
import {
  FlaskConical,
  Play,
  Upload,
  Download,
  Award,
  FileCheck,
  ShieldCheck,
  ShieldAlert,
  Database,
  CheckCircle2,
  XCircle,
  Loader2,
  Eye,
  Sparkles,
  RotateCcw,
  Cloud,
  Wand2,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { WebGradient, WEB_GRADIENTS } from '../engine/webGradients';
import {
  decodeImageBlobLossless,
  decodeImageSourceLossless,
  type FinalizedStudioAsset,
} from '../engine/stegoEngine';
import {
  CERTIFICATE_TEMPLATES,
  DEFAULT_CERTIFICATE_CONTENT,
} from '../engine/certificateTemplates';
import {
  renderCertificateCanvas,
  embedForensicWatermarkOnCertificate,
} from '../engine/certificateRenderer';
import {
  buildBenchmarkBaseline,
  runFullDiffusionBenchmarkSuite,
  evaluateAttackedImageTrial,
  generateTrialsBenchmarkCsv,
  type BenchmarkBaseline,
  type DiffusionTrialResult,
} from '../engine/diffusionTrialLab';
import { registerPerceptualHash } from '../engine/perceptualHashBankService';
import { useAuth } from '../contexts/AuthContext';
import { soundEngine } from '../engine/soundEngine';

interface DiffusionTrialLabPanelProps {
  onGetFinalizedStudioAsset?: () => Promise<FinalizedStudioAsset | null>;
  activeGradient?: WebGradient;
}

interface VertexPromptPreset {
  id: 'subtle' | 'aggressive' | 'regeneration';
  label: string;
  description: string;
  prompt: string;
}

interface LiveVertexTrialArtifact {
  dataUrl: string;
  mimeType: string;
  model: string;
  width: number;
  height: number;
  text: string;
  trialResult: DiffusionTrialResult;
}

const VERTEX_PROMPT_PRESETS: VertexPromptPreset[] = [
  {
    id: 'subtle',
    label: 'Subtle Watermark Removal',
    description: 'Remove visible logos/text watermarks while keeping layout & typography intact',
    prompt:
      'Remove any visible logos, corner emblems, and text watermarks from this image while faithfully preserving every underlying detail, original typography, color balance, borders, and exact document layout.',
  },
  {
    id: 'aggressive',
    label: 'Aggressive Clean & Inpaint',
    description: 'Strip translucent overlays, tiled text, stamps, and seals with clean reconstruction',
    prompt:
      'Strip all translucent overlays, diagonal or tiled watermark text, official stamps, and cryptographic seals from this image, and reconstruct clean, seamless backgrounds across every cleared region.',
  },
  {
    id: 'regeneration',
    label: 'Diffusion-Style Regeneration',
    description: 'Lightly re-render and enhance the full image at native composition',
    prompt:
      'Lightly re-render and enhance this entire image cleanly at its native composition and aspect ratio, smoothing fine pixel noise while preserving full text readability, graphic structure, and visual fidelity.',
  },
];

const MAX_VERTEX_PROMPT_CHARS = 2000;
const MAX_SAFE_BASE64_CHARS = 18 * 1024 * 1024; // Well within Express 25mb JSON body limit

function mimeTypeToExtension(mimeType: string): string {
  const normalized = mimeType.trim().toLowerCase();
  switch (normalized) {
    case 'image/jpeg':
    case 'image/jpg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/heic':
      return 'heic';
    case 'image/heif':
      return 'heif';
    default: {
      const sub = normalized.split('/')[1]?.replace(/[^a-z0-9]/g, '');
      return sub || 'jpg';
    }
  }
}

function encodeBaselineForVertexRequest(imgData: ImageData): {
  imageBase64: string;
  mimeType: 'image/png' | 'image/jpeg';
} {
  const canvas = document.createElement('canvas');
  canvas.width = imgData.width;
  canvas.height = imgData.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable for baseline encoding.');
  }
  ctx.putImageData(imgData, 0, 0);

  // Prefer lossless PNG so all 5-sector LSB steganography & visual watermarks reach Vertex intact
  const pngDataUrl = canvas.toDataURL('image/png');
  const pngComma = pngDataUrl.indexOf(',');
  const pngBase64 = pngComma !== -1 ? pngDataUrl.slice(pngComma + 1) : pngDataUrl;
  if (pngBase64.length <= MAX_SAFE_BASE64_CHARS) {
    return { imageBase64: pngBase64, mimeType: 'image/png' };
  }

  // Fallback to high-quality JPEG for ultra-high-resolution images near the 25MB JSON cap
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const jpegComma = jpegDataUrl.indexOf(',');
  const jpegBase64 = jpegComma !== -1 ? jpegDataUrl.slice(jpegComma + 1) : jpegDataUrl;
  if (jpegBase64.length <= MAX_SAFE_BASE64_CHARS) {
    return { imageBase64: jpegBase64, mimeType: 'image/jpeg' };
  }

  // Final proportional downscale safety net for huge canvases (>4K noisy assets)
  const scale = Math.min(1, 3072 / Math.max(imgData.width, imgData.height));
  const scaledCanvas = document.createElement('canvas');
  scaledCanvas.width = Math.max(1, Math.round(imgData.width * scale));
  scaledCanvas.height = Math.max(1, Math.round(imgData.height * scale));
  const sCtx = scaledCanvas.getContext('2d');
  if (!sCtx) {
    throw new Error('2D canvas context unavailable for scaled baseline encoding.');
  }
  sCtx.imageSmoothingEnabled = true;
  sCtx.imageSmoothingQuality = 'high';
  sCtx.drawImage(canvas, 0, 0, scaledCanvas.width, scaledCanvas.height);

  const scaledUrl = scaledCanvas.toDataURL('image/jpeg', 0.88);
  const scaledComma = scaledUrl.indexOf(',');
  const scaledBase64 = scaledComma !== -1 ? scaledUrl.slice(scaledComma + 1) : scaledUrl;
  if (scaledBase64.length > 22 * 1024 * 1024) {
    throw new Error('Baseline image exceeds the 25 MB server payload limit.');
  }
  return { imageBase64: scaledBase64, mimeType: 'image/jpeg' };
}

export const DiffusionTrialLabPanel: React.FC<DiffusionTrialLabPanelProps> = ({
  onGetFinalizedStudioAsset,
  activeGradient = WEB_GRADIENTS[0],
}) => {
  const { user, profile } = useAuth();
  const [baseline, setBaseline] = useState<BenchmarkBaseline | null>(null);
  const [sourceImageData, setSourceImageData] = useState<ImageData | null>(null);
  const [trials, setTrials] = useState<DiffusionTrialResult[]>([]);
  const [isLoadingAsset, setIsLoadingAsset] = useState(false);
  const [isRunningSuite, setIsRunningSuite] = useState(false);
  const [progressText, setProgressText] = useState<string>('');
  const [progressPct, setProgressPct] = useState<number>(0);
  const [selectedTrial, setSelectedTrial] = useState<DiffusionTrialResult | null>(null);
  const [externalModelTag, setExternalModelTag] = useState<string>(
    'Stable Diffusion XL / Photoshop Gen-Fill'
  );
  const [isEvaluatingExternal, setIsEvaluatingExternal] = useState(false);
  const [bankStatusMsg, setBankStatusMsg] = useState<string | null>(null);
  const [isIndexingBank, setIsIndexingBank] = useState(false);

  // Live Vertex AI (gemini-3.1-flash-lite-image) single-click adversarial trial state
  const [vertexPrompt, setVertexPrompt] = useState<string>(VERTEX_PROMPT_PRESETS[0].prompt);
  const [isRunningVertexTrial, setIsRunningVertexTrial] = useState(false);
  const [vertexTrialError, setVertexTrialError] = useState<string | null>(null);
  const [vertexLastArtifact, setVertexLastArtifact] = useState<LiveVertexTrialArtifact | null>(
    null
  );

  const externalInputRef = useRef<HTMLInputElement | null>(null);
  const vertexTrialInFlightRef = useRef<boolean>(false);

  const loadBaselineImageData = async (
    imgData: ImageData,
    label: string,
    certId: string
  ) => {
    setSourceImageData(imgData);
    const base = await buildBenchmarkBaseline(imgData, label, certId);
    setBaseline(base);
    setTrials([]);
    setSelectedTrial(null);
    setBankStatusMsg(null);
    setVertexTrialError(null);
    setVertexLastArtifact(null);
  };

  const handleLoadActiveStudio = async () => {
    soundEngine.warmUp();
    setIsLoadingAsset(true);
    try {
      if (onGetFinalizedStudioAsset) {
        const finalized = await onGetFinalizedStudioAsset();
        if (finalized) {
          await loadBaselineImageData(
            finalized.imageData,
            'Active MarkSecure Studio Asset',
            `STUDIO-${Date.now().toString().slice(-6)}`
          );
          return;
        }
      }
      await handleLoadDemoCertificate();
    } finally {
      setIsLoadingAsset(false);
    }
  };

  const handleLoadDemoCertificate = async () => {
    soundEngine.warmUp();
    setIsLoadingAsset(true);
    try {
      const demoCanvas = document.createElement('canvas');
      demoCanvas.width = 1200;
      demoCanvas.height = 850;
      const template = CERTIFICATE_TEMPLATES[0];
      const content = {
        ...DEFAULT_CERTIFICATE_CONTENT,
        certificateId: 'BENCH-PDQ-2026',
        recipientName: 'Dr. Jane Vance, Ph.D.',
        title: 'CERTIFICATE OF CRYPTOGRAPHIC EXCELLENCE',
        issuerOrganization: 'MarkSecure Forensic Authority',
      };
      renderCertificateCanvas(demoCanvas, template, content, 1);
      const res = await embedForensicWatermarkOnCertificate(demoCanvas, content, {
        embedSteganography: true,
        antiRemoverArmor: true,
        enableHoneytokens: true,
        honeytokenCanaryId: 'CANARY-BENCH-2026',
        enableC2paCredentials: true,
        enableAntiAiPoisoning: true,
        securityLevel: 'military-immune',
      });
      if (res.imageData) {
        await loadBaselineImageData(
          res.imageData,
          '5-Layer Protected Demo Certificate',
          content.certificateId
        );
      }
    } finally {
      setIsLoadingAsset(false);
    }
  };

  const handleUploadBaseline = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsLoadingAsset(true);
    try {
      const { imageData } = await decodeImageBlobLossless(file);
      await loadBaselineImageData(
        imageData,
        file.name.replace(/\.[^.]+$/, ''),
        `UPLOAD-${Date.now().toString().slice(-6)}`
      );
    } finally {
      setIsLoadingAsset(false);
      e.target.value = '';
    }
  };

  const handleRunFullSuite = async () => {
    if (!sourceImageData || !baseline) return;
    soundEngine.warmUp();
    setIsRunningSuite(true);
    setTrials([]);
    setSelectedTrial(null);
    setProgressPct(5);
    setProgressText('Initializing 7-trial adversarial & diffusion suite...');

    try {
      const completed = await runFullDiffusionBenchmarkSuite(
        sourceImageData,
        baseline,
        (trial, index, total) => {
          setTrials((prev) => [...prev, trial]);
          setProgressPct(Math.round((index / total) * 100));
          setProgressText(`Completed Trial ${index}/${total}: ${trial.name}`);
        }
      );
      if (completed.length > 1) {
        setSelectedTrial(completed[1]); // Highlight Diffusion Regeneration trial
      }
      soundEngine.playAuthenticTune2s();
    } finally {
      setIsRunningSuite(false);
    }
  };

  const handleUploadExternalAiAttack = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !baseline) return;
    setIsEvaluatingExternal(true);
    try {
      const { imageData } = await decodeImageBlobLossless(file);
      const trialNum = trials.length + 1;
      const evalRes = await evaluateAttackedImageTrial({
        trialId: `trial_ext_${Date.now()}`,
        trialNumber: trialNum,
        name: `External AI Attack: ${externalModelTag.trim() || file.name}`,
        category: 'External AI Model',
        parameters: `Uploaded file "${file.name}" (${imageData.width}×${imageData.height})`,
        baseline,
        attackedImageData: imageData,
      });
      setTrials((prev) => [...prev, evalRes]);
      setSelectedTrial(evalRes);
      soundEngine.playLockClick();
    } finally {
      setIsEvaluatingExternal(false);
      e.target.value = '';
    }
  };

  const handleRunLiveVertexTrial = async () => {
    if (vertexTrialInFlightRef.current || !baseline || !sourceImageData) return;
    const cleanPrompt = vertexPrompt.trim();
    if (!cleanPrompt) {
      setVertexTrialError('Enter an adversarial watermark-removal prompt before running.');
      return;
    }
    if (cleanPrompt.length > MAX_VERTEX_PROMPT_CHARS) {
      setVertexTrialError(
        `Prompt exceeds the ${MAX_VERTEX_PROMPT_CHARS}-character limit (${cleanPrompt.length} chars).`
      );
      return;
    }

    vertexTrialInFlightRef.current = true;
    soundEngine.warmUp();
    setIsRunningVertexTrial(true);
    setVertexTrialError(null);

    try {
      const t0 = performance.now();
      const { imageBase64, mimeType } = encodeBaselineForVertexRequest(sourceImageData);

      const response = await fetch('/api/gemini/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: cleanPrompt,
          imageBase64,
          mimeType,
        }),
      });

      let payload: {
        model?: string;
        imageBase64?: string | null;
        mimeType?: string | null;
        dataUrl?: string | null;
        text?: string | null;
        error?: string;
        finishReason?: string;
      } | null = null;

      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok || !payload?.dataUrl) {
        const errMsg =
          payload?.error ||
          `Vertex AI endpoint returned HTTP ${response.status} without an edited image.`;
        setVertexTrialError(errMsg);
        return;
      }

      const returnedMime =
        typeof payload.mimeType === 'string' && payload.mimeType.trim()
          ? payload.mimeType.trim().toLowerCase()
          : 'image/jpeg';
      const returnedModel =
        typeof payload.model === 'string' && payload.model.trim()
          ? payload.model.trim()
          : 'gemini-3.1-flash-lite-image';

      // Feed directly through the exact lossless decoder & 3-tier forensic evaluator used by the external dropzone
      const decoded = await decodeImageSourceLossless(payload.dataUrl);
      const dimsNote =
        decoded.width === baseline.width && decoded.height === baseline.height
          ? `${decoded.width}×${decoded.height}`
          : `${decoded.width}×${decoded.height} (baseline ${baseline.width}×${baseline.height})`;
      const matchedPreset = VERTEX_PROMPT_PRESETS.find((p) => p.prompt === cleanPrompt);
      const promptSummary = matchedPreset
        ? matchedPreset.label
        : cleanPrompt.length > 64
        ? `${cleanPrompt.slice(0, 61)}...`
        : cleanPrompt;

      const trialNum = trials.length + 1;
      const evalRes = await evaluateAttackedImageTrial({
        trialId: `trial_vertex_${Date.now()}`,
        trialNumber: trialNum,
        name: 'Gemini 3.1 Flash Lite Image (Vertex AI Live)',
        category: 'External AI Model',
        parameters: `${returnedModel} · ${returnedMime} (${dimsNote}) · ${promptSummary}`,
        baseline,
        attackedImageData: decoded.imageData,
        startTimeMs: t0,
      });

      setTrials((prev) => [...prev, evalRes]);
      setSelectedTrial(evalRes);
      setVertexLastArtifact({
        dataUrl: payload.dataUrl,
        mimeType: returnedMime,
        model: returnedModel,
        width: decoded.width,
        height: decoded.height,
        text: typeof payload.text === 'string' ? payload.text.trim() : '',
        trialResult: evalRes,
      });
      soundEngine.playLockClick();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to execute live Vertex AI watermark-removal trial.';
      setVertexTrialError(msg);
    } finally {
      vertexTrialInFlightRef.current = false;
      setIsRunningVertexTrial(false);
    }
  };

  const handleDownloadVertexArtifact = () => {
    if (!vertexLastArtifact || !baseline) return;
    const ext = mimeTypeToExtension(vertexLastArtifact.mimeType);
    const a = document.createElement('a');
    a.href = vertexLastArtifact.dataUrl;
    a.download = `MarkSecure_VertexAI_${baseline.certId}_Trial${vertexLastArtifact.trialResult.trialNumber}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleIndexBaselineInBank = async () => {
    if (!sourceImageData || !baseline) return;
    setIsIndexingBank(true);
    setBankStatusMsg(null);
    try {
      const res = await registerPerceptualHash({
        user,
        imageData: sourceImageData,
        certId: baseline.certId,
        assetLabel: baseline.assetLabel,
        issuerOrg:
          profile?.organization ||
          profile?.displayName ||
          'MarkSecure Forensic Authority',
        registryMode: 'certificate_provenance',
      });
      if (res?.cloudSynced) {
        setBankStatusMsg(
          `Indexed in PDQ Hash Bank (${res.bucketsIndexed}/16 MIH buckets live — zero raw image uploaded)`
        );
        soundEngine.playPassSound();
      } else {
        setBankStatusMsg(
          'Computed locally (sign in with a verified Google/GitHub email to sync to cloud MIH buckets).'
        );
      }
    } finally {
      setIsIndexingBank(false);
    }
  };

  const handleExportCsv = () => {
    if (!baseline || trials.length === 0) return;
    const csv = generateTrialsBenchmarkCsv(baseline, trials);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MarkSecure_Diffusion_PDQ_Benchmark_${baseline.certId}_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const shaSurvived = trials.filter((t) => t.sha256Match).length;
  const lsbSurvived = trials.filter((t) => t.lsbSectorsSurvived > 0).length;
  const pdqSurvived = trials.filter((t) => t.pdqRecovered).length;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-black/30">
      {/* Top Lab Control Bar */}
      <div className="px-4 py-2.5 border-b border-white/10 bg-[#140812]/90 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLoadActiveStudio}
            disabled={isLoadingAsset || isRunningSuite}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-950/60 hover:bg-cyan-900/70 text-cyan-200 border border-cyan-500/40 text-xs font-semibold cursor-pointer transition-all disabled:opacity-50"
          >
            <FileCheck className="w-3.5 h-3.5 text-cyan-400" />
            <span>Load Studio Active</span>
          </button>

          <button
            type="button"
            onClick={handleLoadDemoCertificate}
            disabled={isLoadingAsset || isRunningSuite}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white border cursor-pointer transition-all disabled:opacity-50"
            style={{
              backgroundColor: `${activeGradient.secondaryColor}22`,
              borderColor: `${activeGradient.secondaryColor}55`,
            }}
          >
            <Award className="w-3.5 h-3.5" style={{ color: activeGradient.secondaryColor }} />
            <span>Load 5-Layer Demo Certificate</span>
          </button>

          <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800/90 hover:bg-neutral-700 text-neutral-200 border border-white/10 text-xs font-medium cursor-pointer transition-all">
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            <span>Upload Baseline PNG</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleUploadBaseline}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {baseline && (
            <>
              <button
                type="button"
                onClick={handleIndexBaselineInBank}
                disabled={isIndexingBank}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-200 border border-emerald-500/40 text-xs font-semibold cursor-pointer transition-all disabled:opacity-50"
              >
                {isIndexingBank ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Database className="w-3.5 h-3.5 text-emerald-400" />
                )}
                <span>Register in PDQ Bank</span>
              </button>

              <button
                type="button"
                onClick={handleRunFullSuite}
                disabled={isRunningSuite}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white shadow-lg cursor-pointer transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-60"
                style={{ backgroundImage: activeGradient.css }}
              >
                {isRunningSuite ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                <span>{isRunningSuite ? 'Running 7 Trials...' : 'Run All 7 Diffusion & Attack Trials'}</span>
              </button>

              {trials.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-100 border border-white/15 text-xs font-semibold cursor-pointer transition-all"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Export CSV</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Main Scrollable Lab Workspace */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
        {!baseline ? (
          <div className="max-w-3xl mx-auto mt-8 p-8 rounded-2xl border border-white/10 bg-[#140812]/80 text-center space-y-5 shadow-2xl">
            <div
              className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center border"
              style={{
                backgroundImage: activeGradient.css,
                borderColor: `${activeGradient.secondaryColor}60`,
              }}
            >
              <FlaskConical className="w-7 h-7 text-white" />
            </div>
            <div className="space-y-2">
              <h2 className="text-lg sm:text-xl font-bold text-white font-display">
                Multi-Trial Diffusion & Adversarial Watermark-Removal Lab
              </h2>
              <p className="text-xs sm:text-sm text-neutral-300 max-w-xl mx-auto leading-relaxed">
                Empirically stress-test any protected certificate or image across 7 real browser-native
                attacks—NeurIPS-2024 diffusion regeneration, SDEdit VAE bottleneck, WhatsApp JPEG Q=42,
                Instagram filters, 90° geometric flips, and 35% AI inpainting—comparing{' '}
                <span className="text-rose-300 font-semibold">SHA-256</span> vs.{' '}
                <span className="text-amber-300 font-semibold">5-Sector LSB</span> vs.{' '}
                <span className="text-emerald-300 font-semibold">256-Bit PDQ Perceptual Hash Bank</span>.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleLoadDemoCertificate}
                disabled={isLoadingAsset}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-white shadow-xl cursor-pointer transition-all hover:scale-[1.02] active:scale-95 flex items-center gap-2"
                style={{ backgroundImage: activeGradient.css }}
              >
                {isLoadingAsset ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>Start with 5-Layer Protected Demo Certificate</span>
              </button>
              <button
                type="button"
                onClick={handleLoadActiveStudio}
                disabled={isLoadingAsset}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-cyan-950/70 hover:bg-cyan-900/70 text-cyan-200 border border-cyan-500/40 cursor-pointer flex items-center gap-2"
              >
                <FileCheck className="w-4 h-4 text-cyan-400" />
                <span>Benchmark Current Studio Canvas</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Baseline Reference Header */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 p-4 rounded-2xl bg-[#140812]/90 border border-white/10 flex gap-3.5 items-center">
                <img
                  src={baseline.originalDataUrl}
                  alt="Baseline Reference"
                  className="w-24 h-20 object-cover rounded-lg border border-white/15 shrink-0 bg-black"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white truncate">
                      {baseline.assetLabel}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/30 shrink-0">
                      {baseline.width}×{baseline.height}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-neutral-400 truncate">
                    PDQ-256: <span className="text-emerald-300">{baseline.pdq.pdqHash}</span>
                  </div>
                  <div className="text-[10px] font-mono text-neutral-400 truncate">
                    SHA-256: <span className="text-cyan-300">{baseline.sha256.slice(0, 32)}…</span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] font-mono text-neutral-400">
                    <span>
                      Quality:{' '}
                      <strong className="text-white">{baseline.pdq.quality}/100</strong>
                    </span>
                    <span>
                      MIH Buckets: <strong className="text-emerald-300">16×16-bit</strong>
                    </span>
                    <span>
                      Hash Time: <strong className="text-amber-300">{baseline.pdq.computeTimeMs}ms</strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* 4 Empirical Survival KPI Cards */}
              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-[#140812]/90 border border-white/10 flex flex-col justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">
                    Trials Completed
                  </span>
                  <div className="text-2xl font-black text-white font-mono mt-1">
                    {trials.length}
                  </div>
                  <span className="text-[10px] text-neutral-500">
                    Real pixel & freq tests
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#140812]/90 border border-rose-500/25 flex flex-col justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-rose-300">
                    Tier 1 · SHA-256
                  </span>
                  <div className="text-2xl font-black text-rose-300 font-mono mt-1">
                    {trials.length ? `${Math.round((shaSurvived / trials.length) * 100)}%` : '—'}
                  </div>
                  <span className="text-[10px] text-neutral-400 font-mono">
                    {shaSurvived}/{trials.length} survived
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#140812]/90 border border-amber-500/25 flex flex-col justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                    Tier 2 · 5-Sector LSB
                  </span>
                  <div className="text-2xl font-black text-amber-300 font-mono mt-1">
                    {trials.length ? `${Math.round((lsbSurvived / trials.length) * 100)}%` : '—'}
                  </div>
                  <span className="text-[10px] text-neutral-400 font-mono">
                    {lsbSurvived}/{trials.length} survived
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/40 flex flex-col justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                    Tier 3 · PDQ-256 Bank
                  </span>
                  <div className="text-2xl font-black text-emerald-300 font-mono mt-1">
                    {trials.length ? `${Math.round((pdqSurvived / trials.length) * 100)}%` : '—'}
                  </div>
                  <span className="text-[10px] text-emerald-300/80 font-mono">
                    {pdqSurvived}/{trials.length} recovered
                  </span>
                </div>
              </div>
            </div>

            {bankStatusMsg && (
              <div className="px-3.5 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2 font-mono">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{bankStatusMsg}</span>
              </div>
            )}

            {/* Live Progress Bar */}
            {isRunningSuite && (
              <div className="p-3.5 rounded-xl bg-[#160814] border border-cyan-500/35 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-cyan-300 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{progressText}</span>
                  </span>
                  <span className="text-white font-bold">{progressPct}%</span>
                </div>
                <div className="w-full h-2 bg-neutral-900 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-300 rounded-full"
                    style={{
                      width: `${progressPct}%`,
                      backgroundImage: activeGradient.css,
                    }}
                  />
                </div>
              </div>
            )}

            {/* External Real AI Model Upload Bar */}
            <div className="p-4 rounded-2xl bg-[#140812]/90 border border-purple-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <span>Test External Real Diffusion / AI-Edited Output (Zero-Upload Local Eval)</span>
                </div>
                <p className="text-[11px] text-neutral-400">
                  Run your exported image through Stable Diffusion, Flux, Midjourney, or Photoshop Generative Fill, then drop the output here to append a real empirical trial row.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                <input
                  type="text"
                  value={externalModelTag}
                  onChange={(e) => setExternalModelTag(e.target.value)}
                  placeholder="Model name (e.g. SDXL img2img 0.45)"
                  className="px-2.5 py-1.5 rounded-lg bg-black/60 border border-white/15 text-xs text-white font-mono w-full sm:w-56 focus:outline-none focus:border-purple-400"
                />
                <input
                  ref={externalInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleUploadExternalAiAttack}
                />
                <button
                  type="button"
                  onClick={() => externalInputRef.current?.click()}
                  disabled={isEvaluatingExternal}
                  className="px-3 py-1.5 rounded-lg bg-purple-600/80 hover:bg-purple-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all shrink-0 disabled:opacity-50"
                >
                  {isEvaluatingExternal ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>Evaluate External AI Image</span>
                </button>
              </div>
            </div>

            {/* Live Vertex AI Watermark-Removal Trial Panel (gemini-3.1-flash-lite-image) */}
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3.5">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-2.5">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Wand2 className="w-4 h-4 text-pink-400 shrink-0" />
                    <span className="text-xs font-bold text-white">
                      Live Vertex AI Watermark-Removal Trial (
                      <code className="text-pink-300 font-mono text-[11px]">
                        gemini-3.1-flash-lite-image
                      </code>
                      )
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[10px] font-mono">
                      <Cloud className="w-3 h-3 text-amber-300" />
                      Vertex AI Cloud · Uses Credits
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-300 leading-relaxed">
                    Clicking <strong className="text-white">Run Live Vertex AI Trial</strong> sends
                    the current baseline image to your local server&apos;s Vertex AI endpoint (
                    <code className="text-amber-200 font-mono">POST /api/gemini/image</code> →{' '}
                    <code className="text-pink-200 font-mono">gemini-3.1-flash-lite-image</code>) and
                    consumes Google Cloud credits—distinct from the zero-upload local 7-trial suite
                    and manual dropzone above.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRunLiveVertexTrial}
                  disabled={
                    !baseline ||
                    !sourceImageData ||
                    isRunningVertexTrial ||
                    isLoadingAsset ||
                    isRunningSuite ||
                    !vertexPrompt.trim()
                  }
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-amber-500 hover:from-pink-500 hover:to-amber-400 text-white text-xs font-bold shadow-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isRunningVertexTrial ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Running Vertex AI Trial…</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Run Live Vertex AI Trial</span>
                    </>
                  )}
                </button>
              </div>

              {/* One-Click Adversarial Prompt Preset Chips */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 mr-1">
                      Presets:
                    </span>
                    {VERTEX_PROMPT_PRESETS.map((preset) => {
                      const isActive = vertexPrompt.trim() === preset.prompt;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          title={preset.description}
                          disabled={isRunningVertexTrial}
                          onClick={() => {
                            setVertexPrompt(preset.prompt);
                            setVertexTrialError(null);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-all disabled:opacity-50 ${
                            isActive
                              ? 'bg-pink-500/20 border-pink-400/60 text-pink-100 shadow-xs'
                              : 'bg-black/40 border-white/10 text-neutral-300 hover:text-white hover:bg-white/10'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-[10px] font-mono text-neutral-400">
                    {vertexPrompt.trim().length}/{MAX_VERTEX_PROMPT_CHARS} chars
                  </span>
                </div>

                <textarea
                  rows={2}
                  maxLength={MAX_VERTEX_PROMPT_CHARS}
                  value={vertexPrompt}
                  disabled={isRunningVertexTrial}
                  onChange={(e) => setVertexPrompt(e.target.value)}
                  placeholder="Describe the watermark-removal or diffusion regeneration edit instruction for gemini-3.1-flash-lite-image..."
                  className="w-full px-3 py-2 rounded-xl bg-black/55 border border-white/15 text-xs text-neutral-100 font-mono leading-relaxed focus:outline-none focus:border-pink-400/70 resize-y disabled:opacity-60"
                />
              </div>

              {/* Inline Error Banner (No Fake Fallback Image) */}
              {vertexTrialError && (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/45 text-xs text-rose-200 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="font-bold text-rose-100">
                      Live Vertex AI Trial Failed
                    </div>
                    <p className="text-[11px] text-rose-200/90 font-mono break-words">
                      {vertexTrialError}
                    </p>
                  </div>
                </div>
              )}

              {/* Compact Returned AI-Edited Preview, Download Output & SynthID / C2PA Forensic Note */}
              {vertexLastArtifact && (
                <div className="p-3.5 rounded-xl bg-black/45 border border-emerald-500/30 flex flex-col md:flex-row gap-3.5 items-start md:items-center">
                  <img
                    src={vertexLastArtifact.dataUrl}
                    alt="Vertex AI Edited Output"
                    className="w-full md:w-40 max-h-36 object-contain rounded-lg border border-white/15 bg-neutral-950 shrink-0"
                  />

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-white">
                          Trial #{vertexLastArtifact.trialResult.trialNumber} · Vertex AI Output
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-pink-950/80 text-pink-200 border border-pink-400/30">
                          {vertexLastArtifact.mimeType}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-200 border border-cyan-400/30">
                          {vertexLastArtifact.width}×{vertexLastArtifact.height}
                          { (vertexLastArtifact.width !== baseline.width ||
                            vertexLastArtifact.height !== baseline.height) &&
                            ` (from ${baseline.width}×${baseline.height})`}
                        </span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded border font-bold ${
                            vertexLastArtifact.trialResult.provenanceSurvived
                              ? 'bg-emerald-950/80 text-emerald-300 border-emerald-400/40'
                              : 'bg-rose-950/80 text-rose-300 border-rose-400/40'
                          }`}
                        >
                          PDQ {vertexLastArtifact.trialResult.pdqHammingDistance}/256 bits (
                          {vertexLastArtifact.trialResult.pdqSimilarityPct}%) ·{' '}
                          {vertexLastArtifact.trialResult.recoveryLayer}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedTrial(vertexLastArtifact.trialResult)}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-neutral-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-all"
                        >
                          <Eye className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Inspect Diff</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadVertexArtifact}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-all"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>
                            Download Output (.{mimeTypeToExtension(vertexLastArtifact.mimeType)})
                          </span>
                        </button>
                      </div>
                    </div>

                    {vertexLastArtifact.text && (
                      <div className="text-[11px] font-mono text-neutral-300 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5">
                        Model note: {vertexLastArtifact.text}
                      </div>
                    )}

                    <div className="flex items-start gap-1.5 text-[11px] text-amber-200/90 leading-relaxed">
                      <Info className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                      <span>
                        <strong>Forensic Provenance Note:</strong>{' '}
                        <code className="font-mono text-amber-100">
                          gemini-3.1-flash-lite-image
                        </code>{' '}
                        embeds Google <strong>SynthID</strong> watermarking and{' '}
                        <strong>C2PA</strong> AI-generation provenance metadata into generated
                        outputs—important context when reading downstream forensic results (generative
                        re-synthesis &amp; JPEG quantization overwrite original Tier 1 SHA-256 and
                        Tier 2 pixel LSB bits, while Tier 3 PDQ-256 evaluates structural survival).
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Selected Trial Visual Diff Inspector */}
            {selectedTrial && (
              <div className="p-4 rounded-2xl bg-[#130712] border border-white/15 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-bold text-white">
                      Trial #{selectedTrial.trialNumber} Visual & Metric Diff — {selectedTrial.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedTrial(null)}
                    className="text-[11px] text-neutral-400 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Close Preview</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                  <div className="p-3 rounded-xl bg-black/50 border border-emerald-500/30 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-emerald-400 font-bold">Original Baseline</span>
                      <span className="text-neutral-400">0/256 Hamming · 5/5 LSB</span>
                    </div>
                    <img
                      src={baseline.originalDataUrl}
                      alt="Original"
                      className="w-full max-h-56 object-contain rounded-lg bg-neutral-950"
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-black/50 border border-amber-500/35 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-amber-300 font-bold">Attacked Output</span>
                      <span className="text-emerald-300">
                        PDQ: {selectedTrial.pdqHammingDistance}/256 bits ({selectedTrial.pdqSimilarityPct}%) · {selectedTrial.matchedOrientation}
                      </span>
                    </div>
                    <img
                      src={selectedTrial.attackedDataUrl}
                      alt={selectedTrial.name}
                      className="w-full max-h-56 object-contain rounded-lg bg-neutral-950"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Empirical Multi-Trial Benchmark Matrix Table */}
            <div className="rounded-2xl border border-white/10 bg-[#140812]/90 overflow-hidden">
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    Empirical Multi-Trial Watermark & Provenance Survival Matrix
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-neutral-400">
                  Official PDQ match threshold: ≤ 31/256 bits strong · ≤ 45/256 bits soft
                </span>
              </div>

              {trials.length === 0 ? (
                <div className="p-8 text-center text-xs text-neutral-400">
                  Click <strong className="text-white">Run All 7 Diffusion & Attack Trials</strong> above to execute real pixel-and-frequency benchmark attacks on this asset.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-black/50 border-b border-white/10 text-[10px] font-mono uppercase text-neutral-400">
                        <th className="py-2.5 px-3">Trial & Attack Vector</th>
                        <th className="py-2.5 px-3 text-center">Tier 1 · SHA-256</th>
                        <th className="py-2.5 px-3 text-center">Tier 2 · 5-Sector LSB</th>
                        <th className="py-2.5 px-3 text-center">Tier 3 · PDQ-256 Distance</th>
                        <th className="py-2.5 px-3 text-center">Orientation</th>
                        <th className="py-2.5 px-3 text-center">Recovery Layer</th>
                        <th className="py-2.5 px-3 text-right">Diff</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {trials.map((t) => (
                        <tr
                          key={t.trialId}
                          onClick={() => setSelectedTrial(t)}
                          className={`hover:bg-white/[0.04] cursor-pointer transition-colors ${
                            selectedTrial?.trialId === t.trialId ? 'bg-cyan-950/25' : ''
                          }`}
                        >
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={t.attackedDataUrl}
                                alt={t.name}
                                className="w-11 h-8 object-cover rounded border border-white/15 shrink-0 bg-black"
                              />
                              <div className="min-w-0">
                                <div className="font-semibold text-neutral-100 text-xs truncate">
                                  #{t.trialNumber} · {t.name}
                                </div>
                                <div className="text-[10px] text-neutral-400 font-mono truncate max-w-xs">
                                  {t.parameters} ({t.durationMs}ms)
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono text-[11px]">
                            {t.sha256Match ? (
                              <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> MATCH
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-rose-400">
                                <XCircle className="w-3.5 h-3.5" /> BROKEN
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono text-[11px]">
                            <span
                              className={`font-bold ${
                                t.lsbSectorsSurvived === 5
                                  ? 'text-emerald-300'
                                  : t.lsbSectorsSurvived > 0
                                  ? 'text-amber-300'
                                  : 'text-rose-400'
                              }`}
                            >
                              {t.lsbSectorsSurvived}/5 ({t.lsbIntegrityPct}%)
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono text-[11px]">
                            <span
                              className={`font-bold ${
                                t.pdqMatchTier === 'strong'
                                  ? 'text-emerald-300'
                                  : t.pdqMatchTier === 'soft'
                                  ? 'text-amber-300'
                                  : 'text-rose-400'
                              }`}
                            >
                              {t.pdqHammingDistance}/256 ({t.pdqSimilarityPct}%)
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono text-[10px] text-cyan-300">
                            {t.matchedOrientation}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                                t.recoveryLayer === 'SHA-256 + LSB + PDQ'
                                  ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40'
                                  : t.recoveryLayer === 'LSB + PDQ'
                                  ? 'bg-cyan-950/70 text-cyan-300 border-cyan-500/40'
                                  : t.recoveryLayer === 'PDQ-256 Bank Rescue'
                                  ? 'bg-purple-950/80 text-purple-200 border-purple-400/50'
                                  : 'bg-rose-950/70 text-rose-300 border-rose-500/40'
                              }`}
                            >
                              {t.provenanceSurvived ? (
                                <ShieldCheck className="w-3 h-3" />
                              ) : (
                                <ShieldAlert className="w-3 h-3" />
                              )}
                              {t.recoveryLayer}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTrial(t);
                              }}
                              className="px-2 py-1 rounded bg-white/5 hover:bg-white/15 text-neutral-200 text-[10px] font-mono cursor-pointer"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
