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
import { renderWatermarkOnCanvas } from './engine/watermarkEngine';
import type { FinalizedStudioAsset } from './engine/stegoEngine';
import { registerPerceptualHash } from './engine/perceptualHashBankService';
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
import { WebGradient, getSavedWebGradient, saveWebGradient, WEB_GRADIENTS } from './engine/webGradients';
import { soundEngine } from './engine/soundEngine';
import { MessageSquareHeart, Loader2, ShieldAlert, Ban, X, LogOut } from 'lucide-react';
import {
  initBrandFavicon,
  saveCustomBrandLogo,
  resetBrandLogo,
} from './engine/faviconUtils';
import { useAuth, UserProfileData } from './contexts/AuthContext';
import { AuthScreen } from './components/AuthScreen';
import { LegalModal, LegalTab } from './components/LegalModal';
import { AdminMonitor } from './components/AdminMonitor';
import {
  ForensicAlertRecord,
  IssuedCertificateRecord,
  UserControlRecord,
  registerIssuedCertificate,
  subscribeToForensicAlerts,
  subscribeToIssuedCertificates,
  subscribeToRegisteredUsers,
  subscribeToUserControls,
} from './engine/forensicsAuditService';

export default function App() {
  const {
    user,
    profile,
    isAdmin,
    isSuspended,
    suspensionReason,
    authReady,
    signOutUser,
    updateUserPreferences,
  } = useAuth();

  // Live Admin Forgery Monitor state (subscriptions strictly gated by isAdmin)
  const [adminAlerts, setAdminAlerts] = useState<ForensicAlertRecord[]>([]);
  const [adminCertificates, setAdminCertificates] = useState<IssuedCertificateRecord[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfileData[]>([]);
  const [adminUserControls, setAdminUserControls] = useState<Record<string, UserControlRecord>>({});
  const [liveAlertToast, setLiveAlertToast] = useState<ForensicAlertRecord | null>(null);
  const alertsHydratedRef = useRef<boolean>(false);
  const seenAlertIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setAdminAlerts([]);
      setAdminCertificates([]);
      setAdminUsers([]);
      setAdminUserControls({});
      setLiveAlertToast(null);
      alertsHydratedRef.current = false;
      seenAlertIdsRef.current.clear();
      return;
    }

    const unsubAlerts = subscribeToForensicAlerts((rows) => {
      if (!alertsHydratedRef.current) {
        rows.forEach((r) => seenAlertIdsRef.current.add(r.alertId));
        alertsHydratedRef.current = true;
      } else {
        const newestFresh = rows.find(
          (r) => !seenAlertIdsRef.current.has(r.alertId) && r.status === 'open'
        );
        rows.forEach((r) => seenAlertIdsRef.current.add(r.alertId));
        if (newestFresh) {
          setLiveAlertToast(newestFresh);
          soundEngine.playLockClick();
        }
      }
      setAdminAlerts(rows);
    });

    const unsubCerts = subscribeToIssuedCertificates(setAdminCertificates);
    const unsubUsers = subscribeToRegisteredUsers(setAdminUsers);
    const unsubControls = subscribeToUserControls(setAdminUserControls);

    return () => {
      unsubAlerts();
      unsubCerts();
      unsubUsers();
      unsubControls();
    };
  }, [authReady, user, isAdmin]);

  const openAlertCount = adminAlerts.filter(
    (a) => a.status === 'open' || a.status === 'investigating'
  ).length;
  const [isLegalOpen, setIsLegalOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const param = new URLSearchParams(window.location.search).get('legal');
    return param === 'license' || param === 'privacy' || param === 'terms';
  });
  const [legalTab, setLegalTab] = useState<LegalTab>(() => {
    if (typeof window === 'undefined') return 'license';
    const param = new URLSearchParams(window.location.search).get('legal');
    if (param === 'privacy' || param === 'terms' || param === 'license') return param;
    return 'license';
  });

  const handleOpenLegal = (tab: LegalTab = 'license') => {
    setLegalTab(tab);
    setIsLegalOpen(true);
  };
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
  const [savedDefaultGradient, setSavedDefaultGradient] = useState<WebGradient>(getSavedWebGradient);
  const [activeGradient, setActiveGradient] = useState<WebGradient>(getSavedWebGradient);
  const [atmosphere, setAtmosphere] = useState<'radiant' | 'velvet' | 'sunset'>('radiant');
  const [autoCyclePalette, setAutoCyclePalette] = useState<boolean>(() => {
    try {
      return localStorage.getItem('marksecure_auto_cycle_palette') === 'true';
    } catch {
      return false;
    }
  });
  const MIN_AUTO_CYCLE_SEC = 5;
  const MAX_AUTO_CYCLE_SEC = 3600; // 1 hour max threshold
  const clampAutoCycleSec = (val: number): number => {
    if (!Number.isFinite(val)) return 10;
    return Math.max(MIN_AUTO_CYCLE_SEC, Math.min(MAX_AUTO_CYCLE_SEC, Math.round(val)));
  };

  const [autoCycleIntervalSec, setAutoCycleIntervalSec] = useState<number>(() => {
    try {
      const raw = Number(localStorage.getItem('marksecure_auto_cycle_interval'));
      if (Number.isFinite(raw) && raw >= MIN_AUTO_CYCLE_SEC && raw <= MAX_AUTO_CYCLE_SEC) {
        return Math.round(raw);
      }
    } catch {
      // ignore
    }
    return 10;
  });

  const pickRandomDistinctGradient = (currentId: string): WebGradient => {
    if (WEB_GRADIENTS.length <= 1) return WEB_GRADIENTS[0];
    let candidate = WEB_GRADIENTS[Math.floor(Math.random() * WEB_GRADIENTS.length)];
    for (let i = 0; i < 6 && candidate.id === currentId; i++) {
      candidate = WEB_GRADIENTS[Math.floor(Math.random() * WEB_GRADIENTS.length)];
    }
    return candidate;
  };

  // Live continuous random color palette cycling (pure client-side state; never overwrites saved default or spams Firestore)
  useEffect(() => {
    if (!autoCyclePalette) return;
    const timer = window.setInterval(() => {
      setActiveGradient((prev) => pickRandomDistinctGradient(prev.id));
    }, autoCycleIntervalSec * 1000);
    return () => window.clearInterval(timer);
  }, [autoCyclePalette, autoCycleIntervalSec]);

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
      if (saved) {
        setSavedDefaultGradient(saved);
        if (!autoCyclePalette) {
          setActiveGradient(saved);
        }
      }
    }
    if (profile.organization) {
      setForensics((prev) => ({
        ...prev,
        issuingAuthority: profile.organization || prev.issuingAuthority,
        c2paSignerName: profile.organization || prev.c2paSignerName,
      }));
    }
  }, [profile, autoCyclePalette]);

  const handleToggleAutoCycle = (enabled: boolean) => {
    setAutoCyclePalette(enabled);
    try {
      localStorage.setItem('marksecure_auto_cycle_palette', String(enabled));
    } catch {
      // ignore
    }
    soundEngine.playLockClick();
    if (enabled) {
      // Immediately shift to a random palette so the user sees live cycling start right away
      setActiveGradient((prev) => pickRandomDistinctGradient(prev.id));
    } else {
      // Restore user's fixed default palette cleanly
      setActiveGradient(savedDefaultGradient);
    }
  };

  const handleChangeAutoCycleInterval = (seconds: number) => {
    const clamped = clampAutoCycleSec(seconds);
    setAutoCycleIntervalSec(clamped);
    try {
      localStorage.setItem('marksecure_auto_cycle_interval', String(clamped));
    } catch {
      // ignore
    }
    soundEngine.playLockClick();
  };

  const handleCycleRandomNow = () => {
    setActiveGradient((prev) => pickRandomDistinctGradient(prev.id));
    soundEngine.playLockClick();
  };

  const handleSelectGradient = (gradient: WebGradient) => {
    // Manual selection sets a fixed default palette and stops live auto-cycling
    if (autoCyclePalette) {
      setAutoCyclePalette(false);
      try {
        localStorage.setItem('marksecure_auto_cycle_palette', 'false');
      } catch {
        // ignore
      }
    }
    setSavedDefaultGradient(gradient);
    setActiveGradient(gradient);
    saveWebGradient(gradient);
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

  const lastHistoryPushRef = useRef<number>(0);

  const pushHistory = (snapshot: {
    watermarkType: WatermarkType;
    textConfig: TextWatermarkConfig;
    positionConfig: PositionConfig;
    forensics: ForensicSecurityConfig;
  }) => {
    // Coalesce rapid drag/slider updates within 450ms to prevent 60fps state-cloning lag
    const now = performance.now();
    if (now - lastHistoryPushRef.current < 450) return;
    lastHistoryPushRef.current = now;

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

  // Authoritative full-resolution post-LSB asset generator for Verify Studio Active & Lossless PNG Export.
  // Guarantees strict render order (branding -> foil -> Anti-AI poison -> alpha=255 -> 5-sector LSB -> putImageData)
  // without relying on a debounced Phase-1 preview canvas or mouse-hovered foil state.
  const getFinalizedStudioAsset = async (): Promise<FinalizedStudioAsset | null> => {
    if (!baseImage) return null;

    const targetW = baseImage.naturalWidth || studioCanvasRef.current?.width || 1200;
    const targetH = baseImage.naturalHeight || studioCanvasRef.current?.height || 900;

    const offCanvas = document.createElement('canvas');
    offCanvas.width = targetW;
    offCanvas.height = targetH;

    const renderRes = await renderWatermarkOnCanvas({
      canvas: offCanvas,
      baseImage,
      type: watermarkType,
      textConfig,
      logoConfig,
      positionConfig,
      forensics,
      customLogoImage,
      interactiveFastPass: false,
      activeFoil,
      foilIntensity,
      foilPointerPos: { x: 0.5, y: 0.5 },
      includePreviewOverlays: false,
    });

    const ctx = offCanvas.getContext('2d', { willReadFrequently: true });
    const finalImageData =
      renderRes.imageData || (ctx ? ctx.getImageData(0, 0, targetW, targetH) : null);

    if (!finalImageData) return null;

    // Also synchronize the visible studio canvas with the exact post-LSB buffer via putImageData
    const visibleCanvas = studioCanvasRef.current;
    if (visibleCanvas && visibleCanvas.width === targetW && visibleCanvas.height === targetH) {
      const visibleCtx = visibleCanvas.getContext('2d');
      if (visibleCtx) {
        visibleCtx.putImageData(finalImageData, 0, 0);
      }
    }

    return {
      canvas: offCanvas,
      imageData: finalImageData,
      width: targetW,
      height: targetH,
      sectorsEmbedded: renderRes.sectorsEmbedded,
    };
  };

  const handleQuickExport = async () => {
    soundEngine.playShutterClick();
    const finalized = await getFinalizedStudioAsset();
    const exportCanvas = finalized?.canvas || studioCanvasRef.current;
    if (!exportCanvas) return;

    exportCanvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MarkSecure_${forensics.recipientName.replace(/\s+/g, '_') || 'Protected'}_${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    }, 'image/png');

    const exportCertId = forensics.certificateId || `MKSEC-${Date.now()}`;
    const exportOrg =
      forensics.issuingAuthority ||
      profile?.organization ||
      profile?.displayName ||
      'MarkSecure Authenticity Authority';

    void registerIssuedCertificate({
      user,
      certId: exportCertId,
      recipientName: forensics.recipientName || 'Protected Asset',
      issuerOrg: exportOrg,
      securityLevel: forensics.securityLevel,
      format: 'png',
      honeytokenCanaryId: forensics.honeytokenCanaryId,
    });

    const exportImgData =
      finalized?.imageData ||
      exportCanvas.getContext('2d', { willReadFrequently: true })?.getImageData(
        0,
        0,
        exportCanvas.width,
        exportCanvas.height
      );
    if (exportImgData) {
      void registerPerceptualHash({
        user,
        imageData: exportImgData,
        certId: exportCertId,
        assetLabel: forensics.recipientName || 'Protected Studio Asset',
        issuerOrg: exportOrg,
        registryMode: 'certificate_provenance',
      });
    }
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
        <div className="absolute inset-0 bg-[#0d050c]/88" />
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
      <>
        <AuthScreen
          activeGradient={activeGradient}
          onSelectGradient={handleSelectGradient}
          atmosphere={atmosphere}
          customBrandLogo={customBrandLogo}
          onOpenLegal={handleOpenLegal}
        />
        <LegalModal
          isOpen={isLegalOpen}
          onClose={() => setIsLegalOpen(false)}
          initialTab={legalTab}
          activeGradient={activeGradient}
        />
      </>
    );
  }

  // Real-time Suspension Lock Screen (enforced when Admin suspends a user in /user_controls/{uid})
  if (isSuspended && !isAdmin) {
    return (
      <div
        className="flex flex-col items-center justify-center h-screen w-screen bg-[#11070e] text-neutral-100 font-sans relative overflow-hidden p-4"
        style={{ backgroundImage: activeGradient.css }}
      >
        <div className="absolute inset-0 bg-[#0d050c]/90" />
        <div className="relative z-10 w-full max-w-md rounded-2xl bg-[#140812]/95 border border-rose-500/40 shadow-2xl overflow-hidden">
          <div className="h-[3px] w-full bg-rose-500" />
          <div className="p-6 space-y-4 text-center">
            <div className="w-12 h-12 rounded-xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center mx-auto">
              <Ban className="w-6 h-6 text-rose-400" />
            </div>
            <div className="space-y-1">
              <h1 className="text-lg font-bold text-white font-display">Account Access Suspended</h1>
              <p className="text-xs text-neutral-400 font-mono">{user.email}</p>
            </div>
            <div className="rounded-xl bg-black/50 border border-white/10 p-3.5 text-xs text-neutral-300 leading-relaxed text-left">
              {suspensionReason}
            </div>
            <button
              type="button"
              onClick={signOutUser}
              className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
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
      {/* Dynamic WebGradients Ambient Layers — Zero-blur GPU-fast radial aurora */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {/* Layer 1: Selected WebGradients Linear Gradient */}
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            backgroundImage: activeGradient.css,
            opacity: atmosphere === 'radiant' ? 0.34 : atmosphere === 'sunset' ? 0.46 : 0.20,
          }}
        />

        {/* Layer 2: Radiant Warm Aurora Orbs rendered as zero-cost radial gradients */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: [
              `radial-gradient(560px circle at 8% 8%, ${activeGradient.secondaryColor}40 0%, transparent 65%)`,
              `radial-gradient(640px circle at 92% 38%, ${activeGradient.primaryColor}45 0%, transparent 65%)`,
              `radial-gradient(620px circle at 48% 96%, ${activeGradient.primaryColor}35 0%, transparent 65%)`,
            ].join(', '),
          }}
        />

        {/* Layer 3: Subtle Atmospheric Depth Vignette (no expensive full-screen backdrop-blur) */}
        <div
          className="absolute inset-0"
          style={{
            background:
              atmosphere === 'radiant'
                ? 'radial-gradient(circle at 50% 30%, rgba(10, 10, 14, 0.40) 0%, rgba(5, 5, 8, 0.88) 100%)'
                : 'radial-gradient(circle at 50% 30%, rgba(8, 8, 12, 0.56) 0%, rgba(4, 4, 6, 0.93) 100%)',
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
        autoCyclePalette={autoCyclePalette}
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
        isAdmin={isAdmin}
        openAlertCount={openAlertCount}
        onSignOut={signOutUser}
        onUpdateOrganization={handleUpdateOrganization}
        onOpenLegal={handleOpenLegal}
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

      {/* Temporary Reverted Notification Toast (Floating, zero layout shift) */}
      {revertToast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[90] pointer-events-none max-w-[calc(100vw-2rem)]">
          <div className="pointer-events-auto bg-emerald-950/95 border border-emerald-500/40 rounded-xl px-4 py-2 text-xs text-emerald-200 flex items-center gap-3 shadow-2xl animate-in fade-in duration-150">
            <span className="font-medium">{revertToast}</span>
            <button
              onClick={() => setRevertToast(null)}
              className="text-emerald-300 hover:text-white text-xs px-1.5 py-0.5 rounded cursor-pointer"
              aria-label="Dismiss layout toast"
            >
              ✕
            </button>
          </div>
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
            onGetFinalizedStudioAsset={getFinalizedStudioAsset}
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

        {currentMode === 'admin' && isAdmin && (
          <AdminMonitor
            activeGradient={activeGradient}
            alerts={adminAlerts}
            certificates={adminCertificates}
            users={adminUsers}
            userControls={adminUserControls}
            adminEmail={user.email || 'nsmxa45vikram@gmail.com'}
            onOpenLegal={handleOpenLegal}
            onNavigateToVerify={() => setCurrentMode('verify')}
          />
        )}
      </main>

      {/* Real-Time Admin Forgery Notification Toast (Floating bottom-right, zero UI interference) */}
      {isAdmin && liveAlertToast && (
        <div className="fixed bottom-4 right-4 z-[95] pointer-events-none max-w-[calc(100vw-2rem)]">
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto w-[348px] max-w-full rounded-2xl bg-[#160812]/96 border border-rose-500/50 shadow-2xl overflow-hidden animate-in fade-in duration-150"
          >
            <div className="h-[3px] w-full bg-rose-500" />
            <div className="p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="text-xs font-bold uppercase tracking-wide text-rose-300">
                    Real-Time {liveAlertToast.verdict.toUpperCase()} Alert
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLiveAlertToast(null)}
                  className="p-0.5 rounded text-neutral-400 hover:text-white cursor-pointer"
                  aria-label="Dismiss alert notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-xs text-white font-semibold">
                Suspect / Actor: {liveAlertToast.actorDisplayName}{' '}
                <span className="font-mono text-neutral-300 font-normal">
                  ({liveAlertToast.actorEmail})
                </span>
              </div>
              <p className="text-[11px] text-neutral-300 line-clamp-2 leading-relaxed">
                {liveAlertToast.tamperSummary}
              </p>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[10px] font-mono text-neutral-400 truncate">
                  Cert: {liveAlertToast.certId}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentMode('admin');
                    setLiveAlertToast(null);
                  }}
                  style={{ backgroundImage: activeGradient.css }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-white cursor-pointer shrink-0"
                >
                  Inspect in Monitor
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Export & Resolution Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        canvasRef={studioCanvasRef}
        onGetFinalizedStudioAsset={getFinalizedStudioAsset}
        forensics={forensics}
        recipientName={forensics.recipientName}
        certId={forensics.certificateId}
        issuingAuthority={forensics.issuingAuthority}
        securityLevel={forensics.securityLevel}
        honeytokenCanaryId={forensics.honeytokenCanaryId}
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
        savedDefaultGradient={savedDefaultGradient}
        onSelectGradient={handleSelectGradient}
        atmosphere={atmosphere}
        onSelectAtmosphere={setAtmosphere}
        autoCyclePalette={autoCyclePalette}
        onToggleAutoCycle={handleToggleAutoCycle}
        autoCycleIntervalSec={autoCycleIntervalSec}
        onChangeAutoCycleInterval={handleChangeAutoCycleInterval}
        onCycleRandomNow={handleCycleRandomNow}
      />

      {/* Floating Feedback Trigger: Safe floating position away from canvas controls and control panel */}
      <button
        onClick={() => {
          soundEngine.playLockClick();
          setIsFeedbackOpen(true);
        }}
        className={`fixed z-30 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-200 hover:text-white bg-[#1a0815]/95 hover:bg-[#2b0e23] border border-rose-400/35 hover:border-rose-400/70 shadow-lg transition-all cursor-pointer hover:scale-105 active:scale-95 ${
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

      {/* Copyright, License, Privacy Policy & Terms of Service Modal */}
      <LegalModal
        isOpen={isLegalOpen}
        onClose={() => setIsLegalOpen(false)}
        initialTab={legalTab}
        activeGradient={activeGradient}
      />
    </div>
  );
}
