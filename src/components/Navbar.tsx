import React, { useState, useEffect } from 'react';
import { MediaMode } from '../types';
import { WebGradient } from '../engine/webGradients';
import { soundEngine } from '../engine/soundEngine';
import {
  Image as ImageIcon,
  Video,
  FileSearch,
  Download,
  HelpCircle,
  Camera,
  Palette,
  Sparkles,
  Award,
  GraduationCap,
  Volume2,
  VolumeX,
  Laptop,
  Search,
  Share2,
  Copy,
  Check,
  ExternalLink,
  X,
  Cpu,
  Compass,
  ShieldAlert,
  FileSpreadsheet,
  Sliders,
} from 'lucide-react';

interface NavbarProps {
  currentMode: MediaMode;
  onSelectMode: (mode: MediaMode) => void;
  onOpenExport: () => void;
  onOpenGuide: () => void;
  onOpenLogoModal: () => void;
  onOpenPaletteModal: () => void;
  activeGradient: WebGradient;
  customBrandLogo: string | null;
  atmosphere: 'radiant' | 'velvet' | 'sunset';
  onSelectAtmosphere: (atm: 'radiant' | 'velvet' | 'sunset') => void;
  onLoadSampleCert: () => void;
  onLoadSamplePhoto: () => void;
  onOpenShowcase?: () => void;
  onOpenC2paInspector?: () => void;
}

interface QuickFeatureItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'Workspace' | 'Forensics' | 'Performance' | 'Samples';
  badge: string;
  action: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentMode,
  onSelectMode,
  onOpenExport,
  onOpenGuide,
  onOpenLogoModal,
  onOpenPaletteModal,
  activeGradient,
  customBrandLogo,
  onLoadSampleCert,
  onLoadSamplePhoto,
  onOpenShowcase,
  onOpenC2paInspector,
}) => {
  const [soundEnabled, setSoundEnabled] = useState<boolean>(soundEngine.getSoundEnabled());
  const [isFinderOpen, setIsFinderOpen] = useState<boolean>(false);
  const [isShareOpen, setIsShareOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);

  // Compute the public shared URL (converting ais-dev- to ais-pre- automatically)
  const getPublicShareUrl = (): string => {
    if (typeof window === 'undefined') {
      return 'https://ais-pre-nuyrsyxjtk4cx3motpjla3-940712205512.asia-southeast1.run.app/';
    }
    const origin = window.location.origin;
    if (origin.includes('ais-dev-')) {
      return origin.replace('ais-dev-', 'ais-pre-') + '/';
    }
    if (origin.includes('ais-pre-')) {
      return origin + '/';
    }
    return 'https://ais-pre-nuyrsyxjtk4cx3motpjla3-940712205512.asia-southeast1.run.app/';
  };

  const publicShareUrl = getPublicShareUrl();

  const handleCopyShareUrl = () => {
    navigator.clipboard.writeText(publicShareUrl);
    soundEngine.playPassSound();
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  const handleToggleSound = () => {
    const next = soundEngine.toggleSound();
    setSoundEnabled(next);
  };

  // Global Ctrl+K / Cmd+K shortcut for Quick Feature Finder
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setIsFinderOpen((prev) => !prev);
        soundEngine.playLockClick();
      } else if (e.key === 'Escape') {
        setIsFinderOpen(false);
        setIsShareOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const quickFeatures: QuickFeatureItem[] = [
    {
      id: 'feat-image-studio',
      title: 'Image Watermark & Steganography Studio',
      subtitle: 'Interactive 60fps canvas with 400% pixel loupe, split comparison, and metallic foil shaders',
      category: 'Workspace',
      badge: 'Image Studio',
      action: () => onSelectMode('image'),
    },
    {
      id: 'feat-templates',
      title: '100 Locked Institutional Certificate Templates',
      subtitle: 'OffscreenCanvas cached guilloché waves, baroque filigree borders, and 3D heraldic seals',
      category: 'Workspace',
      badge: '100 Templates',
      action: () => onSelectMode('templates'),
    },
    {
      id: 'feat-verify',
      title: 'Forensic Steganography & Tamper Verifier',
      subtitle: 'Extract 5-sector MKSEC2 LSB bitstreams, ELA heatmaps, and verify cryptographic signatures',
      category: 'Forensics',
      badge: 'Verify Tab',
      action: () => onSelectMode('verify'),
    },
    {
      id: 'feat-batch',
      title: 'Batch CSV Certificate Generator & Scholarship Auditor',
      subtitle: 'Mass-issue or audit up to 500 student credentials with tamper simulation & PDF reports',
      category: 'Workspace',
      badge: 'Batch Tab',
      action: () => onSelectMode('batch'),
    },
    {
      id: 'feat-export-codec',
      title: 'WebP / AVIF / JPEG / PNG Codec Benchmark & Export',
      subtitle: 'Side-by-side file size vs. quality split preview and 4K resolution upscaling',
      category: 'Performance',
      badge: 'Export Modal',
      action: () => onOpenExport(),
    },
    {
      id: 'feat-c2pa',
      title: 'C2PA Content Credentials Manifest Inspector',
      subtitle: 'Inspect SHA-256 cryptographic assertions, Anti-AI poison status, and honeytoken tripwires',
      category: 'Forensics',
      badge: 'C2PA Inspector',
      action: () => {
        onSelectMode('image');
        onOpenC2paInspector?.();
      },
    },
    {
      id: 'feat-video',
      title: 'Video Frame Watermark & Burn-In Studio',
      subtitle: 'Real-time canvas stream recording with dynamic forensic overlays',
      category: 'Workspace',
      badge: 'Video Tab',
      action: () => onSelectMode('video'),
    },
    {
      id: 'feat-ai',
      title: 'Gemini AI Document & Security Assistant',
      subtitle: 'Generate institutional credential copy and analyze document security posture',
      category: 'Workspace',
      badge: 'AI Hub',
      action: () => onSelectMode('ai'),
    },
    {
      id: 'feat-sample-cert',
      title: 'Load Sample Official Certificate',
      subtitle: 'Instantly load a ready-to-test academic certificate onto the Image Studio canvas',
      category: 'Samples',
      badge: '1-Click Load',
      action: () => {
        onSelectMode('image');
        onLoadSampleCert();
      },
    },
    {
      id: 'feat-sample-photo',
      title: 'Load Sample High-Res Photograph',
      subtitle: 'Test Anti-AI poisoning perturbations and invisible steganography on a sample photo',
      category: 'Samples',
      badge: '1-Click Load',
      action: () => {
        onSelectMode('image');
        onLoadSamplePhoto();
      },
    },
  ];

  const filteredFeatures = quickFeatures.filter(
    (item) =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col z-30 sticky top-0 shrink-0">
      {/* Dynamic Active WebGradients Accent Bar */}
      <div
        className="h-[2.5px] w-full transition-all duration-500 shadow-md"
        style={{
          backgroundImage: activeGradient.css,
          boxShadow: `0 0 14px ${activeGradient.primaryColor}80`,
        }}
      />

      <header className="h-14 border-b border-[#cf556c]/20 bg-[#160a13]/90 backdrop-blur-xl px-2 sm:px-4 lg:px-5 flex items-center justify-between gap-1.5 sm:gap-2.5 overflow-x-auto w-full transition-all">
        {/* Zone 1: Interactive Brand Logo & Wordmark */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onOpenLogoModal}
            className="group relative w-8 h-8 rounded-lg bg-[#220d1c] border border-white/20 hover:border-white/40 flex items-center justify-center text-white transition-all overflow-hidden shrink-0 cursor-pointer shadow-md"
            style={{ borderColor: `${activeGradient.primaryColor}55` }}
            title="Click to view or change official logo"
            aria-label="Official app logo"
          >
            <img
              src={customBrandLogo || '/favicon.png'}
              alt="Official App Logo"
              className="w-full h-full object-cover rounded-md"
            />
            <div className="absolute inset-0 bg-[#180814]/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <Camera className="w-3.5 h-3.5 text-white" />
            </div>
          </button>

          <div className="flex flex-col justify-center">
            <a
              href="#"
              className="text-xs sm:text-sm lg:text-base font-bold tracking-tight text-white font-display leading-none whitespace-nowrap"
            >
              MarkSecure <span className="theme-gradient-text font-black">Studio</span>
            </a>
          </div>
        </div>

        {/* Zone 2: Primary Workspace Modes */}
        <nav className="flex items-center gap-0.5 sm:gap-1 bg-[#120710]/80 border border-white/10 p-1 rounded-xl shadow-inner shadow-black/40 overflow-x-auto shrink-0">
          <button
            onClick={() => onSelectMode('image')}
            style={
              currentMode === 'image'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              currentMode === 'image'
                ? 'text-white font-semibold'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
            title="Image Watermark & Steganography Studio"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Image Studio</span>
            <span className="lg:hidden">Studio</span>
          </button>

          <button
            onClick={() => onSelectMode('templates')}
            style={
              currentMode === 'templates'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              currentMode === 'templates'
                ? 'text-white font-semibold'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
            title="100 Institutional Certificate Templates"
          >
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden lg:inline">100 Templates</span>
            <span className="lg:hidden">Templates</span>
          </button>

          <button
            onClick={() => onSelectMode('verify')}
            style={
              currentMode === 'verify'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              currentMode === 'verify'
                ? 'text-white font-semibold'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
            title="Verify Forensics & Extract Steganography"
          >
            <FileSearch className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline">Verify Forensics</span>
            <span className="lg:hidden">Verify</span>
          </button>

          <button
            onClick={() => onSelectMode('batch')}
            style={
              currentMode === 'batch'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              currentMode === 'batch'
                ? 'text-white font-semibold'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
            title="Batch CSV Generator & Scholarship Auditor"
          >
            <GraduationCap className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden lg:inline">Batch & CSV</span>
            <span className="lg:hidden">Batch</span>
          </button>

          <button
            onClick={() => onSelectMode('video')}
            style={
              currentMode === 'video'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              currentMode === 'video'
                ? 'text-white font-semibold'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
            title="Video Watermark Studio"
          >
            <Video className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Video</span>
          </button>

          <button
            onClick={() => onSelectMode('ai')}
            style={
              currentMode === 'ai'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-1 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              currentMode === 'ai'
                ? 'text-white font-semibold'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
            title="Gemini AI Security Hub"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden xl:inline">AI Hub</span>
          </button>
        </nav>

        {/* Zone 3: Finder, Share Link, Theme, Export & Guide */}
        <div className="flex items-center gap-1.5 shrink-0 z-20">
          {/* Quick Feature Finder Button (Ctrl+K) */}
          <button
            onClick={() => {
              soundEngine.playLockClick();
              setIsFinderOpen(true);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-neutral-200 hover:text-white bg-[#220d1c]/85 hover:bg-[#341428] rounded-xl border border-white/15 hover:border-white/30 transition-all cursor-pointer shadow-sm shrink-0"
            title="Quick Feature Finder (Ctrl+K)"
          >
            <Search className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden md:inline font-medium">Find Feature</span>
            <kbd className="hidden xl:inline text-[10px] px-1.5 py-0.2 rounded bg-black/50 text-neutral-300 font-mono border border-white/15">
              ⌘K
            </kbd>
          </button>

          {/* Share Public Link with Friends Button */}
          <button
            onClick={() => {
              soundEngine.playLockClick();
              setIsShareOpen(true);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-emerald-200 hover:text-white bg-emerald-500/15 hover:bg-emerald-500/25 rounded-xl border border-emerald-400/35 transition-all cursor-pointer shadow-sm shrink-0"
            title="Get Public Shareable Link for Friends"
          >
            <Share2 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline font-semibold">Share App</span>
          </button>

          {/* WebGradients Palette Trigger */}
          <button
            onClick={onOpenPaletteModal}
            className="flex items-center gap-1 px-2 py-1.5 text-xs text-white bg-[#220d1c]/80 hover:bg-[#341428] rounded-xl border border-white/15 hover:border-white/30 transition-all cursor-pointer shadow-sm group shrink-0"
            title="Change Studio Theme & Background Palette"
          >
            <span
              className="w-3.5 h-3.5 rounded-full shadow-sm shrink-0 border border-white/30"
              style={{ backgroundImage: activeGradient.css }}
            />
            <Palette className="w-3.5 h-3.5 text-neutral-300 group-hover:text-white transition-colors" />
          </button>

          {/* Showcase Mode Trigger */}
          {onOpenShowcase && (
            <button
              onClick={onOpenShowcase}
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-white bg-[#220d1c]/80 hover:bg-[#341428] rounded-xl border border-white/15 hover:border-white/30 transition-all cursor-pointer shadow-sm group shrink-0"
              title="Open 3D Frame & Diploma Mockup Showcase"
            >
              <Laptop className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden 2xl:inline font-semibold">Showcase</span>
            </button>
          )}

          {/* Sound Toggle */}
          <button
            onClick={handleToggleSound}
            className={`p-2 rounded-lg border transition-all cursor-pointer shadow-sm shrink-0 ${
              soundEnabled
                ? 'bg-amber-500/15 border-amber-400/35 text-amber-300 hover:bg-amber-500/25'
                : 'bg-white/5 border-white/10 text-neutral-400 hover:text-white hover:bg-white/10'
            }`}
            title={soundEnabled ? 'Sound Effects: On' : 'Sound Effects: Muted'}
            aria-label="Toggle sound design"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-amber-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-neutral-500" />
            )}
          </button>

          {/* Export Media Button */}
          <button
            onClick={onOpenExport}
            style={{
              backgroundImage: activeGradient.css,
              boxShadow: `0 4px 16px ${activeGradient.primaryColor}55`,
            }}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold text-white rounded-lg transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer shadow-md shrink-0 whitespace-nowrap"
            title="Export with WebP/AVIF/JPEG/PNG Side-by-Side Quality Comparison"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export Studio</span>
            <span className="sm:hidden">Export</span>
          </button>

          {/* Guide Button */}
          <button
            onClick={onOpenGuide}
            className="relative p-2 rounded-lg text-neutral-300 hover:text-white hover:bg-[#2b1021] transition-all border border-white/15 hover:border-white/30 cursor-pointer shadow-sm shrink-0"
            title="Interactive Guide & Feature Walkthrough"
            aria-label="Open Guide Modal"
          >
            <HelpCircle className="w-4 h-4" style={{ color: activeGradient.secondaryColor }} />
          </button>
        </div>
      </header>

      {/* Sub-Header Quick-Access Workflow & Engine Status Bar for Effortless Discoverability */}
      <div className="h-8 bg-[#11060e]/90 border-b border-white/10 px-3 sm:px-5 flex items-center justify-between gap-2 overflow-x-auto text-[11px] text-neutral-300 select-none">
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-neutral-400 font-medium flex items-center gap-1">
            <Compass className="w-3 h-3 text-amber-400" />
            <span>Quick Start:</span>
          </span>
          <button
            type="button"
            onClick={() => {
              onSelectMode('image');
              onLoadSampleCert();
            }}
            className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-amber-200 hover:text-white border border-white/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            1. Load Sample Certificate
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectMode('image');
              onLoadSamplePhoto();
            }}
            className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-cyan-200 hover:text-white border border-white/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            2. Load Sample 4K Photo
          </button>
          <button
            type="button"
            onClick={() => onSelectMode('templates')}
            className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-neutral-200 hover:text-white border border-white/10 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1"
          >
            <Award className="w-3 h-3 text-amber-400" />
            <span>Browse 100 Templates</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectMode('batch')}
            className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-neutral-200 hover:text-white border border-white/10 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1"
          >
            <FileSpreadsheet className="w-3 h-3 text-emerald-400" />
            <span>CSV Batch & Scholarship Audit</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectMode('verify')}
            className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-neutral-200 hover:text-white border border-white/10 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1"
          >
            <ShieldAlert className="w-3 h-3 text-rose-400" />
            <span>Test Tamper Detector</span>
          </button>
        </div>

        <div className="hidden xl:flex items-center gap-3 shrink-0 font-mono text-[10px] text-neutral-400">
          <span className="flex items-center gap-1 text-emerald-300">
            <Cpu className="w-3 h-3 text-emerald-400" />
            <span>Web Worker Stego: Active</span>
          </span>
          <span>•</span>
          <span className="text-amber-300">OffscreenCanvas Cache: 60 FPS</span>
        </div>
      </div>

      {/* Quick Feature Finder Modal (Ctrl+K) */}
      {isFinderOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-start justify-center pt-16 p-4 animate-in fade-in duration-150">
          <div
            className="bg-[#160914] border rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl"
            style={{ borderColor: `${activeGradient.primaryColor}55` }}
          >
            <div className="p-3.5 border-b border-white/10 flex items-center gap-2.5 bg-[#1c0b19]">
              <Search className="w-4 h-4 text-amber-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any tool (e.g., 'CSV batch', 'AVIF export', 'verify', '100 templates', 'C2PA')..."
                className="w-full bg-transparent text-xs sm:text-sm text-white placeholder-neutral-400 focus:outline-none"
              />
              <button
                onClick={() => setIsFinderOpen(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-3 space-y-1.5">
              {filteredFeatures.map((feat) => (
                <button
                  key={feat.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playLockClick();
                    feat.action();
                    setIsFinderOpen(false);
                  }}
                  className="w-full text-left p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-amber-400/40 flex items-center justify-between gap-3 transition-all cursor-pointer group"
                >
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-amber-300 transition-colors flex items-center gap-2">
                      <span>{feat.title}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-neutral-300 font-mono">
                        {feat.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-400 mt-0.5">{feat.subtitle}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[10px] font-mono font-semibold shrink-0">
                    {feat.badge} →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Share App with Friends Modal (Solves ais-dev vs ais-pre URL issue) */}
      {isShareOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div
            className="bg-[#160914] border rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl"
            style={{ borderColor: `${activeGradient.primaryColor}55` }}
          >
            <div className="h-[3px] w-full" style={{ backgroundImage: activeGradient.css }} />
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-sm sm:text-base text-white font-display">
                  Share MarkSecure Studio with Friends
                </h3>
              </div>
              <button
                onClick={() => setIsShareOpen(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-neutral-300">
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 space-y-1.5">
                <div className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Why couldn&apos;t your friends open your previous link?</span>
                </div>
                <p className="text-[11px] text-neutral-200 leading-relaxed">
                  Links starting with <code className="text-rose-300 font-mono">ais-dev-...</code> are private{' '}
                  <strong>Developer Sandbox URLs</strong> locked to your Google session. For friends to open the app, share the{' '}
                  <code className="text-emerald-300 font-mono">ais-pre-...</code> <strong>Public Preview URL</strong> below (or share the AI Studio App link from the top-right Share menu).
                </p>
              </div>

              <div>
                <label className="block text-neutral-300 font-semibold mb-1.5">
                  Public Friend-Accessible App URL (<code className="text-emerald-400">ais-pre</code>):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={publicShareUrl}
                    className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 font-mono text-[11px] text-emerald-300 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyShareUrl}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer transition-all"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1 text-[11px] text-neutral-300">
                <div className="font-semibold text-white">Checklist for Friends Access:</div>
                <div>1. Keep AI Studio sharing set to <strong>Public (Anyone with the link)</strong> in the top-right AI Studio bar.</div>
                <div>2. Send your friends the <strong><code className="text-emerald-300">ais-pre-...</code></strong> URL above (not <code className="text-rose-300">ais-dev-...</code>), or click <strong>Deploy to Cloud Run</strong> in AI Studio for a permanent production domain.</div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-white/10 bg-[#10050d] flex justify-end gap-2">
              <a
                href={publicShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-medium flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Test Public Link</span>
              </a>
              <button
                onClick={() => setIsShareOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-white text-neutral-950 font-semibold text-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

