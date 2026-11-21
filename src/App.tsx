/**
 * Copyright (c) 2026 MarkSecure Studio. All rights reserved.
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
  ControlPanelTab,
  BatchEngineTab,
} from './types';
import { FoilType } from './engine/foilShaderEngine';
import { DEFAULT_PRESETS } from './engine/presets';
import {
  SAMPLE_CERTIFICATE_URL,
  SAMPLE_PHOTOGRAPH_URL,
  SAMPLE_BRAND_LOGO_URL,
} from './assets/sampleAssets';
import { Navbar } from './components/Navbar';
import { WatermarkCanvas } from './components/WatermarkCanvas';
import { ControlPanel } from './components/ControlPanel';
import { ForensicsVerifier } from './components/ForensicsVerifier';
import { BatchProcessor } from './components/BatchProcessor';
import { ExportModal } from './components/ExportModal';
import { GuideModal } from './components/GuideModal';
import { BrandLogoModal } from './components/BrandLogoModal';
import { AtmospherePaletteModal } from './components/AtmospherePaletteModal';
import { FeedbackModal } from './components/FeedbackModal';
import { C2paInspectorModal } from './components/C2paInspectorModal';
import { ShowcaseModal } from './components/ShowcaseModal';
import { DefaultImageModal, DefaultUnifiedSampleItem } from './components/DefaultImageModal';
import { exportStudioCheckpointZip } from './engine/checkpointExporter';
import {
  generateProceduralCertificate,
  generateProceduralPhotograph,
} from './engine/sampleGenerators';
import { createC2paManifest } from './engine/c2paEngine';
import { analyzeImageSaliency } from './engine/contentAwarePlacement';
import { C2paManifestData } from './types';
import { WebGradient, getSavedWebGradient, WEB_GRADIENTS } from './engine/webGradients';
import { soundEngine } from './engine/soundEngine';
import { MessageSquareHeart, Loader2 } from 'lucide-react';
import {
  initBrandFavicon,
  saveCustomBrandLogo,
  resetBrandLogo,
} from './engine/faviconUtils';
import { useAuth } from './contexts/AuthContext';
import { AuthScreen } from './components/AuthScreen';

export default function App() {
  const { user, profile, authReady, signOutUser, updateUserPreferences } = useAuth();
  const [currentMode, setCurrentMode] = useState<MediaMode>('image');
  const [activeControlTab, setActiveControlTab] = useState<ControlPanelTab>('text');
  const [batchTab, setBatchTab] = useState<BatchEngineTab>('scholarship_audit');
  const [watermarkType, setWatermarkType] = useState<WatermarkType>('both');
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [isLogoModalOpen, setIsLogoModalOpen] = useState<boolean>(false);
  const [isPaletteModalOpen, setIsPaletteModalOpen] = useState<boolean>(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState<boolean>(false);
  const [isShowcaseOpen, setIsShowcaseOpen] = useState<boolean>(false);
  const [isDefaultImageModalOpen, setIsDefaultImageModalOpen] = useState<boolean>(false);
  const [defaultImageTab, setDefaultImageTab] = useState<'image' | 'certificate' | 'photo'>('image');
  const [customBrandLogo, setCustomBrandLogo] = useState<string | null>(null);
  const [activeGradient, setActiveGradient] = useState<WebGradient>(getSavedWebGradient);
  const [atmosphere, setAtmosphere] = useState<'radiant' | 'velvet' | 'sunset'>('radiant');

  // Reversible UI Layout Management (No horizontal scrollbars & streamlined workspace)
  const [uiLayout, setUiLayout] = useState<'modern' | 'classic'>(() => {
    return (localStorage.getItem('marksecure_ui_layout') as 'modern' | 'classic') || 'modern';
  });
  const [showRestoreNotice, setShowRestoreNotice] = useState<boolean>(() => {
    return localStorage.getItem('marksecure_layout_banner_dismissed') !== 'true';
  });
  const [revertToast, setRevertToast] = useState<string | null>(null);

  const handleRevertToClassic = () => {
    setUiLayout('classic');
    localStorage.setItem('marksecure_ui_layout', 'classic');
    setShowRestoreNotice(false);
    localStorage.setItem('marksecure_layout_banner_dismissed', 'true');
    soundEngine.playLockClick();
    setRevertToast('Restored to Classic Layout. Revert option has been automatically removed.');
    setTimeout(() => setRevertToast(null), 4500);
  };

  const handleKeepModern = () => {
    setShowRestoreNotice(false);
    localStorage.setItem('marksecure_layout_banner_dismissed', 'true');
    soundEngine.playPassSound();
  };

  const handleToggleLayout = () => {
    const next = uiLayout === 'modern' ? 'classic' : 'modern';
    setUiLayout(next);
    localStorage.setItem('marksecure_ui_layout', next);
    soundEngine.playLockClick();
  };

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

  // Metallic Foil Shader Simulation
  const [activeFoil, setActiveFoil] = useState<FoilType>('none');
  const [foilIntensity, setFoilIntensity] = useState<number>(0.85);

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

  // Sync user's saved theme & organization from Firestore profile once signed in
  const syncedProfileUidRef = useRef<string | null>(null);
  useEffect(() => {
    if (!profile) {
      syncedProfileUidRef.current = null;
      return;
    }
    if (syncedProfileUidRef.current === profile.uid) return;
    syncedProfileUidRef.current = profile.uid;

    if (profile.preferredGradientId) {
      const saved = WEB_GRADIENTS.find((g) => g.id === profile.preferredGradientId);
      if (saved) setActiveGradient(saved);
    }
    if (profile.organization) {
      setForensics((prev) => ({
        ...prev,
        issuingAuthority: profile.organization || prev.issuingAuthority,
        c2paSignerName: profile.organization || prev.c2paSignerName,
      }));
    }
  }, [profile]);

  const handleSelectGradient = (gradient: WebGradient) => {
    setActiveGradient(gradient);
    if (user) {
      updateUserPreferences({ preferredGradientId: gradient.id }).catch(() => {
        // Structured error logged in AuthContext
      });
    }
  };

  const handleUpdateOrganization = async (orgName: string) => {
    const trimmed = orgName.trim().slice(0, 120);
    if (trimmed) {
      setForensics((prev) => ({
        ...prev,
        issuingAuthority: trimmed,
        c2paSignerName: trimmed,
      }));
    }
    await updateUserPreferences({ organization: trimmed });
  };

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
    soundEngine.playLockClick();
    setCurrentMode('image');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setBaseImage(img);
      handleApplyPreset('cert-seal-qr');
      soundEngine.playPassSound();
    };
    img.onerror = () => {
      const fallbackData = generateProceduralCertificate();
      const fallbackImg = new Image();
      fallbackImg.onload = () => {
        setBaseImage(fallbackImg);
        handleApplyPreset('cert-seal-qr');
        soundEngine.playPassSound();
      };
      fallbackImg.src = fallbackData;
    };
    img.src = SAMPLE_CERTIFICATE_URL;
  };

  const handleLoadSamplePhoto = () => {
    soundEngine.playLockClick();
    setCurrentMode('image');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setBaseImage(img);
      handleApplyPreset('photo-signature');
      soundEngine.playPassSound();
    };
    img.onerror = () => {
      const fallbackData = generateProceduralPhotograph();
      const fallbackImg = new Image();
      fallbackImg.onload = () => {
        setBaseImage(fallbackImg);
        handleApplyPreset('photo-signature');
        soundEngine.playPassSound();
      };
      fallbackImg.src = fallbackData;
    };
    img.src = SAMPLE_PHOTOGRAPH_URL;
  };

  const handleOpenDefaultImage = (tab: 'image' | 'certificate' | 'photo' = 'image') => {
    setDefaultImageTab(tab);
    setIsDefaultImageModalOpen(true);
  };

  const handleLoadAssetToStudio = (imageEl: HTMLImageElement, title: string, category?: string) => {
    setBaseImage(imageEl);
    setCurrentMode('image');
    setWatermarkType('both');
    setTextConfig((prev) => ({
      ...prev,
      text: `${title.toUpperCase()} • MARKSECURE PROTECTED`,
      fontSize: 22,
      opacity: 0.75,
    }));
    const slug = title
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 12)
      .toUpperCase();
    setForensics((prev) => ({
      ...prev,
      recipientName: title,
      certificateId: `MKSEC-${slug || 'ASSET'}`,
      issuingAuthority: category ? `MarkSecure • ${category}` : 'MarkSecure Authenticity Authority',
      enableC2paCredentials: true,
      showC2paBadge: true,
    }));
    soundEngine.playPassSound();
  };

  const handleSelectDefaultImageForStudio = (imageEl: HTMLImageElement, sample: DefaultUnifiedSampleItem) => {
    setBaseImage(imageEl);
    setCurrentMode('image');
    setWatermarkType('both');
    setTextConfig((prev) => ({
      ...prev,
      text: `${sample.title.toUpperCase()} • MARKSECURE PROTECTED`,
      fontSize: 22,
      opacity: 0.75,
    }));
    setForensics((prev) => ({
      ...prev,
      recipientName: sample.title,
      certificateId: `MKSEC-${sample.id.toUpperCase()}`,
      issuingAuthority: 'MarkSecure Authenticity Authority',
      enableC2paCredentials: true,
      showC2paBadge: true,
    }));
    soundEngine.playPassSound();
  };

  const handleSelectDefaultImageForForensics = (dataUrl: string, _sample: DefaultUnifiedSampleItem) => {
    setVerifierInitialImage(dataUrl);
    setCurrentMode('verify');
    soundEngine.playPassSound();
  };

  const handleSaveCheckpoint = async () => {
    const watermarkConfig = {
      text: textConfig,
      logo: logoConfig,
      position: positionConfig,
      forensics,
      watermarkType,
    };
    await exportStudioCheckpointZip({
      config: watermarkConfig as any,
      activeGradient,
      activeAtmosphereId: atmosphere,
      currentImage: baseImage
        ? {
            name: 'studio-active-image.png',
            width: baseImage.naturalWidth || baseImage.width,
            height: baseImage.naturalHeight || baseImage.height,
            dataUrl: baseImage.src,
          }
        : null,
      canvasElement: studioCanvasRef.current,
    });
    soundEngine.playPassSound();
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

  // Auth boot loading screen (matched to active studio background)
  if (!authReady) {
    return (
      <div
        className="flex flex-col items-center justify-center h-screen w-screen bg-[#11070e] text-neutral-100 font-sans relative overflow-hidden"
        style={{ backgroundImage: activeGradient.css }}
      >
        <div className="absolute inset-0 bg-black/75 backdrop-blur-2xl" />
        <div className="relative z-10 flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl overflow-hidden border border-white/20 shadow-xl">
            <img
              src={customBrandLogo || '/favicon.png?v=logo2'}
              alt="MarkSecure Studio"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex items-center gap-2 text-sm font-medium text-neutral-200">
            <Loader2 className="w-4 h-4 animate-spin" style={{ color: activeGradient.secondaryColor }} />
            <span>Initializing MarkSecure Studio...</span>
          </div>
        </div>
      </div>
    );
  }

  // Gate application behind stylish Google (Gmail) & GitHub Register / Sign-In screen
  if (!user) {
    return (
      <AuthScreen
        activeGradient={activeGradient}
        onSelectGradient={handleSelectGradient}
        atmosphere={atmosphere}
        customBrandLogo={customBrandLogo}
      />
    );
  }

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
                ? 'radial-gradient(circle at 50% 30%, rgba(10, 10, 14, 0.45) 0%, rgba(5, 5, 8, 0.88) 100%)'
                : 'radial-gradient(circle at 50% 30%, rgba(8, 8, 12, 0.6) 0%, rgba(4, 4, 6, 0.94) 100%)',
          }}
        />
      </div>

      {/* 3-Zone Top Navigation Contract */}
      <Navbar
        currentMode={currentMode}
        onSelectMode={setCurrentMode}
        onSelectControlTab={setActiveControlTab}
        onNavigateToBatchTab={(tab) => {
          setBatchTab(tab);
          setCurrentMode('batch');
        }}
        onApplyPreset={(id) => {
          pushHistory({ watermarkType, textConfig, positionConfig, forensics });
          handleApplyPreset(id);
        }}
        onLoadAssetToStudio={handleLoadAssetToStudio}
        onOpenExport={() => setIsExportOpen(true)}
        onSaveCheckpoint={handleSaveCheckpoint}
        onOpenGuide={() => setIsGuideOpen(true)}
        onOpenLogoModal={() => setIsLogoModalOpen(true)}
        onOpenPaletteModal={() => setIsPaletteModalOpen(true)}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
        onOpenDefaultImage={handleOpenDefaultImage}
        activeGradient={activeGradient}
        customBrandLogo={customBrandLogo}
        atmosphere={atmosphere}
        onSelectAtmosphere={setAtmosphere}
        onLoadSampleCert={handleLoadSampleCert}
        onLoadSamplePhoto={handleLoadSamplePhoto}
        onOpenShowcase={() => setIsShowcaseOpen(true)}
        onOpenC2paInspector={handleOpenC2paInspector}
        uiLayout={uiLayout}
        onToggleLayout={handleToggleLayout}
        userProfile={profile}
        onSignOut={signOutUser}
        onUpdateOrganization={handleUpdateOrganization}
      />

      {/* Reversible Layout Restore Banner (Auto-removed once reverted or dismissed) */}
      {showRestoreNotice && uiLayout === 'modern' && (
        <div className="bg-gradient-to-r from-[#20091b] via-[#2c0e25] to-[#1a0717] border-b border-amber-400/40 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-200 z-30 shrink-0 shadow-lg">
          <div className="flex items-center gap-2">
            <span className="font-bold text-amber-300">Layout Refreshed:</span>
            <span className="text-neutral-300 text-[11px] sm:text-xs">
              Horizontal scrollbars removed and studio modules organized around the upload box.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRevertToClassic}
              className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/40 font-semibold cursor-pointer transition-all hover:scale-105 active:scale-95 text-[11px]"
              title="Revert back to the classic layout"
            >
              ↩ Revert to Classic Layout
            </button>
            <button
              type="button"
              onClick={handleKeepModern}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium cursor-pointer transition-all text-[11px]"
              title="Keep this streamlined layout"
            >
              Keep & Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Temporary Reverted Notification Toast */}
      {revertToast && (
        <div className="bg-emerald-950/90 border-b border-emerald-500/40 px-4 py-2 text-xs text-emerald-200 flex items-center justify-between z-30 shrink-0 animate-in fade-in duration-150">
          <span className="font-medium">{revertToast}</span>
          <button
            onClick={() => setRevertToast(null)}
            className="text-emerald-300 hover:text-white text-xs px-2 py-0.5 rounded cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Workspace Frame */}
      <main className="flex-1 flex overflow-hidden relative z-10">
        {/* Image Studio 3-Column Workspace: Left Controls (Text, Logo, Presets) | Center Upload/Canvas | Right Controls (Layout, Forensics) */}
        <div className={`flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden ${currentMode === 'image' ? '' : 'hidden'}`}>
          <ControlPanel
            side="left"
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
            onSelectGradient={handleSelectGradient}
            onExportMarkpack={handleExportMarkpack}
            onImportMarkpack={handleImportMarkpack}
            onOpenPaletteModal={() => setIsPaletteModalOpen(true)}
            activeFoil={activeFoil}
            onChangeActiveFoil={setActiveFoil}
            foilIntensity={foilIntensity}
            onChangeFoilIntensity={setFoilIntensity}
            activeTab={activeControlTab}
            onChangeActiveTab={setActiveControlTab}
          />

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
            onOpenDefaultImage={handleOpenDefaultImage}
            uiLayout={uiLayout}
            onNavigateToMode={(mode) => setCurrentMode(mode)}
            activeFoil={activeFoil}
            onChangeActiveFoil={setActiveFoil}
            foilIntensity={foilIntensity}
            onChangeFoilIntensity={setFoilIntensity}
          />

          <ControlPanel
            side="right"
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
            onSelectGradient={handleSelectGradient}
            onExportMarkpack={handleExportMarkpack}
            onImportMarkpack={handleImportMarkpack}
            onOpenPaletteModal={() => setIsPaletteModalOpen(true)}
            activeFoil={activeFoil}
            onChangeActiveFoil={setActiveFoil}
            foilIntensity={foilIntensity}
            onChangeFoilIntensity={setFoilIntensity}
            activeTab={activeControlTab}
            onChangeActiveTab={setActiveControlTab}
          />
        </div>

        {currentMode === 'verify' && (
          <ForensicsVerifier
            currentCanvasRef={studioCanvasRef}
            activeGradient={activeGradient}
            initialImageSrc={verifierInitialImage}
            onClearInitialImage={() => setVerifierInitialImage(null)}
            onNavigateToBatch={() => setCurrentMode('batch')}
            onOpenDefaultImage={handleOpenDefaultImage}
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
            onSendToStudio={handleLoadAssetToStudio}
            initialEngineTab={batchTab}
            onEngineTabChange={setBatchTab}
          />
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
        onOpenDefaultImage={handleOpenDefaultImage}
        onNavigateToBatchTab={(tab) => {
          setBatchTab(tab);
          setCurrentMode('batch');
        }}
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
        onSelectGradient={handleSelectGradient}
        atmosphere={atmosphere}
        onSelectAtmosphere={setAtmosphere}
      />

      {/* Floating Feedback Trigger: Safe floating position away from canvas controls and control panel */}
      <button
        onClick={() => {
          soundEngine.playLockClick();
          setIsFeedbackOpen(true);
        }}
        className={`fixed z-30 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-200 hover:text-white bg-[#1a0815]/90 hover:bg-[#2b0e23] border border-rose-400/35 hover:border-rose-400/70 shadow-lg backdrop-blur-md transition-all cursor-pointer hover:scale-105 active:scale-95 ${
          currentMode === 'image'
            ? 'bottom-3 left-1/2 -translate-x-1/2'
            : 'bottom-3 right-4 sm:right-6'
        }`}
        title="Share Feedback & Report Issues"
        aria-label="Open Feedback modal"
      >
        <MessageSquareHeart className="w-3.5 h-3.5 text-rose-400" />
        <span>Feedback</span>
      </button>

      {/* Feedback Modal */}
      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        activeGradient={activeGradient}
      />

      {/* Unified Default Image Library Modal (Image Samples, Certificate Samples, 4K Photo Samples) */}
      <DefaultImageModal
        isOpen={isDefaultImageModalOpen}
        onClose={() => setIsDefaultImageModalOpen(false)}
        onSelectImageForStudio={handleSelectDefaultImageForStudio}
        onSelectImageForForensics={handleSelectDefaultImageForForensics}
        activeGradient={activeGradient}
        initialTab={defaultImageTab}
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
