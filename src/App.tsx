/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  MediaMode,
  WatermarkType,
  TextWatermarkConfig,
  LogoWatermarkConfig,
  PositionConfig,
  ForensicSecurityConfig,
  MarkpackPreset,
} from './types';
import { DEFAULT_PRESETS } from './engine/presets';
import {
  SAMPLE_CERTIFICATE_URL,
  SAMPLE_PHOTOGRAPH_URL,
  SAMPLE_BRAND_LOGO_URL,
} from './assets/sampleAssets';
import { Navbar } from './components/Navbar';
import { WatermarkCanvas } from './components/WatermarkCanvas';
import { ControlPanel } from './components/ControlPanel';
import { CertificateTemplatesTab } from './components/CertificateTemplatesTab';
import { VideoStudio } from './components/VideoStudio';
import { ForensicsVerifier } from './components/ForensicsVerifier';
import { StreamlitCodeExporter } from './components/StreamlitCodeExporter';
import { BatchProcessor } from './components/BatchProcessor';
import { ExportModal } from './components/ExportModal';
import { GuideModal } from './components/GuideModal';
import { BrandLogoModal } from './components/BrandLogoModal';
import { AtmospherePaletteModal } from './components/AtmospherePaletteModal';
import { FeedbackModal } from './components/FeedbackModal';
import { GeminiAiHub } from './components/GeminiAiHub';
import { C2paInspectorModal } from './components/C2paInspectorModal';
import { ShowcaseModal } from './components/ShowcaseModal';
import { createC2paManifest } from './engine/c2paEngine';
import { analyzeImageSaliency } from './engine/contentAwarePlacement';
import { C2paManifestData } from './types';
import { WebGradient, getSavedWebGradient, WEB_GRADIENTS } from './engine/webGradients';
import { soundEngine } from './engine/soundEngine';
import { MessageSquareHeart } from 'lucide-react';
import {
  initBrandFavicon,
  saveCustomBrandLogo,
  resetBrandLogo,
} from './engine/faviconUtils';

export default function App() {
  const [currentMode, setCurrentMode] = useState<MediaMode>('image');
  const [watermarkType, setWatermarkType] = useState<WatermarkType>('both');
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [isLogoModalOpen, setIsLogoModalOpen] = useState<boolean>(false);
  const [isPaletteModalOpen, setIsPaletteModalOpen] = useState<boolean>(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState<boolean>(false);
  const [isShowcaseOpen, setIsShowcaseOpen] = useState<boolean>(false);
  const [customBrandLogo, setCustomBrandLogo] = useState<string | null>(null);
  const [activeGradient, setActiveGradient] = useState<WebGradient>(getSavedWebGradient);
  const [atmosphere, setAtmosphere] = useState<'radiant' | 'velvet' | 'sunset'>('radiant');

  // Text watermark state initialized from first preset
  const [textConfig, setTextConfig] = useState<TextWatermarkConfig>(
    DEFAULT_PRESETS[0].textConfig
  );

  // Logo overlay state
  const [logoConfig, setLogoConfig] = useState<LogoWatermarkConfig>({
    imageUrl: SAMPLE_BRAND_LOGO_URL,
    scale: 0.22,
    opacity: 0.85,
    rotation: 0,
    blendMode: 'source-over',
    aspectRatio: 1,
  });

  // Positioning & Tiling state
  const [positionConfig, setPositionConfig] = useState<PositionConfig>(
    DEFAULT_PRESETS[0].positionConfig
  );

  // Forensics state
  const [forensics, setForensics] = useState<ForensicSecurityConfig>(
    DEFAULT_PRESETS[0].forensics
  );

  // Loaded HTML Image objects
  const [baseImage, setBaseImage] = useState<HTMLImageElement | null>(null);
  const [customLogoImage, setCustomLogoImage] = useState<HTMLImageElement | null>(null);

  // Export modal state
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);
  const studioCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Load initial brand logo and custom saved tab/header logo
  useEffect(() => {
    const logoImg = new Image();
    logoImg.crossOrigin = 'anonymous';
    logoImg.onload = () => setCustomLogoImage(logoImg);
    logoImg.src = SAMPLE_BRAND_LOGO_URL;

    // Load custom logo from localStorage for header & tab favicon
    const savedBrandLogo = initBrandFavicon();
    if (savedBrandLogo) {
      setCustomBrandLogo(savedBrandLogo);
    }
  }, []);

  const handleSaveBrandLogo = (dataUrl: string, applyToWatermark: boolean) => {
    saveCustomBrandLogo(dataUrl);
    setCustomBrandLogo(dataUrl);

    if (applyToWatermark) {
      const img = new Image();
      img.onload = () => {
        setCustomLogoImage(img);
        setLogoConfig((prev) => ({
          ...prev,
          imageUrl: dataUrl,
          aspectRatio: img.naturalWidth / (img.naturalHeight || 1),
        }));
      };
      img.src = dataUrl;
    }
  };

  const handleResetBrandLogo = () => {
    resetBrandLogo();
    setCustomBrandLogo(null);
  };

  const handleLoadSampleCert = () => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setBaseImage(img);
      handleApplyPreset('cert-seal-qr');
    };
    img.src = SAMPLE_CERTIFICATE_URL;
  };

  const handleLoadSamplePhoto = () => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setBaseImage(img);
      handleApplyPreset('photo-signature');
    };
    img.src = SAMPLE_PHOTOGRAPH_URL;
  };

  const handleUploadUserImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        const img = new Image();
        img.onload = () => setBaseImage(img);
        img.src = e.target.result as string;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setBaseImage(null);
  };

  const handleUploadUserLogo = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        const img = new Image();
        img.onload = () => {
          setCustomLogoImage(img);
          setLogoConfig((prev) => ({
            ...prev,
            aspectRatio: img.naturalWidth / (img.naturalHeight || 1),
          }));
        };
        img.src = e.target.result as string;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = DEFAULT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setWatermarkType(preset.type);
    setTextConfig({ ...preset.textConfig });
    setPositionConfig({ ...preset.positionConfig });
    setForensics({ ...preset.forensics });
  };

  // Undo / Redo history stack
  const [historyStack, setHistoryStack] = useState<Array<{
    watermarkType: WatermarkType;
    textConfig: TextWatermarkConfig;
    positionConfig: PositionConfig;
    forensics: ForensicSecurityConfig;
  }>>([]);
  const [historyPointer, setHistoryPointer] = useState<number>(-1);

  const pushHistory = (snapshot: {
    watermarkType: WatermarkType;
    textConfig: TextWatermarkConfig;
    positionConfig: PositionConfig;
    forensics: ForensicSecurityConfig;
  }) => {
    setHistoryStack((prev) => {
      const next = prev.slice(0, historyPointer + 1);
      return [...next, snapshot].slice(-30);
    });
    setHistoryPointer((prev) => Math.min(prev + 1, 29));
  };

  const handleUndo = () => {
    if (historyPointer > 0 && historyStack.length > 0) {
      const prevIdx = historyPointer - 1;
      const state = historyStack[prevIdx];
      if (state) {
        setWatermarkType(state.watermarkType);
        setTextConfig(state.textConfig);
        setPositionConfig(state.positionConfig);
        setForensics(state.forensics);
        setHistoryPointer(prevIdx);
        soundEngine.playLockClick();
      }
    }
  };

  const handleRedo = () => {
    if (historyPointer < historyStack.length - 1) {
      const nextIdx = historyPointer + 1;
      const state = historyStack[nextIdx];
      if (state) {
        setWatermarkType(state.watermarkType);
        setTextConfig(state.textConfig);
        setPositionConfig(state.positionConfig);
        setForensics(state.forensics);
        setHistoryPointer(nextIdx);
        soundEngine.playLockClick();
      }
    }
  };

  const handleQuickExport = () => {
    const canvas = studioCanvasRef.current;
    if (!canvas) return;
    soundEngine.playShutterClick();
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `MarkSecure_${forensics.recipientName.replace(/\s+/g, '_') || 'Protected'}_${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleExportMarkpack = (presetName = 'MarkSecure_Preset') => {
    const pack: MarkpackPreset = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      presetName,
      author: 'MarkSecure User',
      watermarkType,
      textConfig,
      logoConfig,
      positionConfig,
      forensics,
      activeGradientId: activeGradient.id,
    };
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${presetName.replace(/\s+/g, '_')}.markpack`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    soundEngine.playStampSound();
  };

  const handleImportMarkpack = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string) as MarkpackPreset;
        if (data.watermarkType) setWatermarkType(data.watermarkType);
        if (data.textConfig) setTextConfig(data.textConfig);
        if (data.logoConfig) setLogoConfig((prev) => ({ ...prev, ...data.logoConfig }));
        if (data.positionConfig) setPositionConfig(data.positionConfig);
        if (data.forensics) setForensics(data.forensics);
        if (data.activeGradientId) {
          const match = WEB_GRADIENTS.find((g) => g.id === data.activeGradientId);
          if (match) setActiveGradient(match);
        }
        soundEngine.playStampSound();
      } catch (err) {
        console.error('Failed to import .markpack preset', err);
      }
    };
    reader.readAsText(file);
  };

  const [isC2paInspectorOpen, setIsC2paInspectorOpen] = useState<boolean>(false);
  const [c2paManifest, setC2paManifest] = useState<C2paManifestData | null>(null);
  const [verifierInitialImage, setVerifierInitialImage] = useState<string | null>(null);

  const handleOpenC2paInspector = async () => {
    const canvas = studioCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    const manifest = await createC2paManifest({
      title: 'Digital Credential & Certificate Asset',
      recipientName: forensics.recipientName,
      certId: forensics.certificateId,
      issuingAuthority: forensics.c2paSignerName || forensics.issuingAuthority,
      hasSteganography: forensics.embedSteganography,
      hasHoneytoken: Boolean(forensics.enableHoneytokens),
      honeytokenId: forensics.honeytokenCanaryId,
      hasAntiAiPoison: Boolean(forensics.enableAntiAiPoisoning),
      imageData: imgData,
    });
    setC2paManifest(manifest);
    setIsC2paInspectorOpen(true);
  };

  const handleAutoSnapAntiInpaint = () => {
    const canvas = studioCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const analysis = analyzeImageSaliency(ctx, canvas.width, canvas.height);
    setPositionConfig((prev) => ({
      ...prev,
      offsetX: analysis.optimalZone.percentX,
      offsetY: analysis.optimalZone.percentY,
    }));
  };

  return (
    <div
      className="flex flex-col h-screen w-screen bg-[#11070e] text-neutral-100 font-sans overflow-hidden relative selection:bg-[#cf556c] selection:text-white"
      style={
        {
          '--theme-gradient': activeGradient.css,
          '--theme-primary': activeGradient.primaryColor,
          '--theme-secondary': activeGradient.secondaryColor,
        } as React.CSSProperties
      }
    >
      {/* Dynamic WebGradients Ambient Layers */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {/* Layer 1: Selected WebGradients Linear Gradient */}
        <div
          className="absolute inset-0 transition-all duration-700"
          style={{
            backgroundImage: activeGradient.css,
            opacity: atmosphere === 'radiant' ? 0.38 : atmosphere === 'sunset' ? 0.52 : 0.22,
          }}
        />

        {/* Layer 2: Radiant Warm Aurora Orbs */}
        <div
          className="absolute -top-32 -left-20 w-[32rem] h-[32rem] rounded-full blur-[100px] pointer-events-none animate-pulse transition-colors duration-700"
          style={{
            backgroundColor: activeGradient.secondaryColor,
            opacity: 0.25,
            animationDuration: '7s',
          }}
        />
        <div
          className="absolute top-1/4 -right-24 w-[38rem] h-[38rem] rounded-full blur-[120px] pointer-events-none animate-pulse transition-colors duration-700"
          style={{
            backgroundColor: activeGradient.primaryColor,
            opacity: 0.28,
            animationDuration: '9s',
          }}
        />
        <div
          className="absolute -bottom-24 left-1/3 w-[42rem] h-[30rem] rounded-full blur-[110px] pointer-events-none transition-colors duration-700"
          style={{
            backgroundColor: activeGradient.primaryColor,
            opacity: 0.22,
          }}
        />

        {/* Layer 3: Subtle Fine Grain / Glass Depth Mask */}
        <div
          className="absolute inset-0 backdrop-blur-[60px]"
          style={{
            background:
              atmosphere === 'radiant'
                ? 'radial-gradient(circle at 50% 30%, rgba(18, 8, 15, 0.45) 0%, rgba(14, 5, 11, 0.85) 100%)'
                : 'radial-gradient(circle at 50% 30%, rgba(16, 7, 13, 0.6) 0%, rgba(10, 4, 8, 0.92) 100%)',
          }}
        />
      </div>

      {/* 3-Zone Top Navigation Contract */}
      <Navbar
        currentMode={currentMode}
        onSelectMode={setCurrentMode}
        onOpenExport={() => setIsExportOpen(true)}
        onOpenGuide={() => setIsGuideOpen(true)}
        onOpenLogoModal={() => setIsLogoModalOpen(true)}
        onOpenPaletteModal={() => setIsPaletteModalOpen(true)}
        activeGradient={activeGradient}
        customBrandLogo={customBrandLogo}
        atmosphere={atmosphere}
        onSelectAtmosphere={setAtmosphere}
        onLoadSampleCert={handleLoadSampleCert}
        onLoadSamplePhoto={handleLoadSamplePhoto}
        onOpenShowcase={() => setIsShowcaseOpen(true)}
        onOpenC2paInspector={handleOpenC2paInspector}
      />

      {/* Main Workspace Frame */}
      <main className="flex-1 flex overflow-hidden relative z-10">
        {/* Image Studio Canvas & Control Panel: kept mounted so studioCanvasRef is always populated */}
        <div className={`flex-1 flex overflow-hidden ${currentMode === 'image' ? '' : 'hidden'}`}>
          <WatermarkCanvas
            baseImage={baseImage}
            watermarkType={watermarkType}
            textConfig={textConfig}
            logoConfig={logoConfig}
            positionConfig={positionConfig}
            forensics={forensics}
            customLogoImage={customLogoImage}
            onUpdatePosition={(newPos) => {
              pushHistory({ watermarkType, textConfig, positionConfig, forensics });
              setPositionConfig((p) => ({ ...p, ...newPos }));
            }}
            onUploadImage={handleUploadUserImage}
            onClearImage={handleClearImage}
            exportCanvasRef={studioCanvasRef}
            activeGradient={activeGradient}
            onOpenC2paInspector={handleOpenC2paInspector}
            onOpenShowcase={() => setIsShowcaseOpen(true)}
            onQuickExport={handleQuickExport}
            onUndo={handleUndo}
            onRedo={handleRedo}
            canUndo={historyPointer > 0}
            canRedo={historyPointer < historyStack.length - 1}
            onLoadSampleCert={handleLoadSampleCert}
            onLoadSamplePhoto={handleLoadSamplePhoto}
          />
          <ControlPanel
            watermarkType={watermarkType}
            onChangeWatermarkType={(type) => {
              pushHistory({ watermarkType, textConfig, positionConfig, forensics });
              setWatermarkType(type);
            }}
            textConfig={textConfig}
            onChangeTextConfig={(cfg) => {
              pushHistory({ watermarkType, textConfig, positionConfig, forensics });
              setTextConfig((t) => ({ ...t, ...cfg }));
            }}
            logoConfig={logoConfig}
            onChangeLogoConfig={(cfg) => setLogoConfig((l) => ({ ...l, ...cfg }))}
            positionConfig={positionConfig}
            onChangePositionConfig={(cfg) => {
              pushHistory({ watermarkType, textConfig, positionConfig, forensics });
              setPositionConfig((p) => ({ ...p, ...cfg }));
            }}
            forensics={forensics}
            onChangeForensics={(cfg) => {
              pushHistory({ watermarkType, textConfig, positionConfig, forensics });
              setForensics((f) => ({ ...f, ...cfg }));
            }}
            onApplyPreset={(id) => {
              pushHistory({ watermarkType, textConfig, positionConfig, forensics });
              handleApplyPreset(id);
            }}
            onUploadLogo={handleUploadUserLogo}
            activeGradient={activeGradient}
            onOpenC2paInspector={handleOpenC2paInspector}
            onAutoSnapAntiInpaint={handleAutoSnapAntiInpaint}
            onSelectGradient={setActiveGradient}
            onExportMarkpack={handleExportMarkpack}
            onImportMarkpack={handleImportMarkpack}
            onOpenPaletteModal={() => setIsPaletteModalOpen(true)}
          />
        </div>

        {currentMode === 'templates' && (
          <CertificateTemplatesTab
            onSendToStudio={(dataUrl) => {
              const img = new Image();
              img.crossOrigin = 'anonymous';
              img.onload = () => {
                setBaseImage(img);
                setCurrentMode('image');
              };
              img.src = dataUrl;
            }}
            onSendToVerifier={(dataUrl) => {
              setVerifierInitialImage(dataUrl);
              setCurrentMode('verify');
            }}
            activeGradient={activeGradient}
            forensics={forensics}
          />
        )}

        {currentMode === 'video' && (
          <VideoStudio
            watermarkType={watermarkType}
            onChangeWatermarkType={setWatermarkType}
            textConfig={textConfig}
            onChangeTextConfig={(cfg) => setTextConfig((t) => ({ ...t, ...cfg }))}
            logoConfig={logoConfig}
            onChangeLogoConfig={(cfg) => setLogoConfig((l) => ({ ...l, ...cfg }))}
            forensics={forensics}
            customLogoImage={customLogoImage}
          />
        )}

        {currentMode === 'verify' && (
          <ForensicsVerifier
            currentCanvasRef={studioCanvasRef}
            activeGradient={activeGradient}
            initialImageSrc={verifierInitialImage}
            onClearInitialImage={() => setVerifierInitialImage(null)}
            onNavigateToBatch={() => setCurrentMode('batch')}
          />
        )}

        {currentMode === 'batch' && (
          <BatchProcessor
            watermarkType={watermarkType}
            textConfig={textConfig}
            logoConfig={logoConfig}
            positionConfig={positionConfig}
            forensics={forensics}
            customLogoImage={customLogoImage}
            activeGradient={activeGradient}
            onNavigateToVerifier={(dataUrl) => {
              setVerifierInitialImage(dataUrl);
              setCurrentMode('verify');
            }}
          />
        )}

        {currentMode === 'ai' && (
          <GeminiAiHub activeGradient={activeGradient} />
        )}
      </main>

      {/* Export & Resolution Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        canvasRef={studioCanvasRef}
        recipientName={forensics.recipientName}
        certId={forensics.certificateId}
        activeGradient={activeGradient}
      />

      {/* Top Header Pop-up Guide Modal with Direct Tab Navigation */}
      <GuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        onNavigateToMode={(mode) => setCurrentMode(mode)}
      />

      {/* Brand & Tab Favicon Logo Upload Modal */}
      <BrandLogoModal
        isOpen={isLogoModalOpen}
        onClose={() => setIsLogoModalOpen(false)}
        currentCustomLogo={customBrandLogo}
        onSaveLogo={handleSaveBrandLogo}
        onResetLogo={handleResetBrandLogo}
      />

      {/* WebGradients Atmosphere Studio Modal */}
      <AtmospherePaletteModal
        isOpen={isPaletteModalOpen}
        onClose={() => setIsPaletteModalOpen(false)}
        activeGradient={activeGradient}
        onSelectGradient={setActiveGradient}
        atmosphere={atmosphere}
        onSelectAtmosphere={setAtmosphere}
      />

      {/* Floating Feedback Button moved horizontally to the border of the Text/Logo control tabs */}
      <button
        onClick={() => setIsFeedbackOpen(true)}
        style={{
          borderColor: `${activeGradient.primaryColor}55`,
          boxShadow: `0 8px 24px -4px ${activeGradient.primaryColor}40`,
        }}
        className={`fixed bottom-4 z-40 flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#180816]/90 hover:bg-[#250d22] backdrop-blur-xl border text-neutral-200 hover:text-white transition-all duration-300 hover:scale-105 active:scale-95 shadow-xl cursor-pointer group ${
          currentMode === 'image' || currentMode === 'video' || currentMode === 'templates'
            ? 'right-4 sm:right-[326px] lg:right-[390px]'
            : 'right-4'
        }`}
        title="Send feedback about MarkSecure Studio"
        aria-label="Send feedback"
      >
        <div
          className="w-2 h-2 rounded-full animate-pulse"
          style={{ backgroundColor: activeGradient.secondaryColor }}
        />
        <MessageSquareHeart
          className="w-4 h-4 transition-transform group-hover:scale-110"
          style={{ color: activeGradient.secondaryColor }}
        />
        <span className="text-xs font-semibold tracking-wide">Feedback</span>
      </button>

      {/* Feedback Modal */}
      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        activeGradient={activeGradient}
      />

      {/* C2PA Content Credentials Inspector Modal */}
      <C2paInspectorModal
        isOpen={isC2paInspectorOpen}
        onClose={() => setIsC2paInspectorOpen(false)}
        manifest={c2paManifest}
        activeGradient={activeGradient}
      />

      {/* Ambient Studio Presentation Mode Showcase Modal */}
      <ShowcaseModal
        isOpen={isShowcaseOpen}
        onClose={() => setIsShowcaseOpen(false)}
        canvasRef={studioCanvasRef}
        activeGradient={activeGradient}
        title={forensics.recipientName ? `${forensics.recipientName} - Protected Certificate` : 'MarkSecure Studio Showcase'}
      />
    </div>
  );
}
