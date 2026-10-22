import React, { useState } from 'react';
import { MediaMode } from '../types';
import { WebGradient } from '../engine/webGradients';
import { soundEngine } from '../engine/soundEngine';
import {
  ShieldCheck,
  Image as ImageIcon,
  Video,
  FileSearch,
  Layers,
  Code,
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
  atmosphere,
  onSelectAtmosphere,
  onLoadSampleCert,
  onLoadSamplePhoto,
  onOpenShowcase,
}) => {
  const [soundEnabled, setSoundEnabled] = useState<boolean>(soundEngine.getSoundEnabled());

  const handleToggleSound = () => {
    const next = soundEngine.toggleSound();
    setSoundEnabled(next);
  };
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

      <header className="h-14 border-b border-[#cf556c]/20 bg-[#160a13]/85 backdrop-blur-xl px-2 sm:px-4 lg:px-6 flex items-center justify-between gap-1.5 sm:gap-3 overflow-x-auto w-full transition-all">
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
            <a href="#" className="text-xs sm:text-sm lg:text-base font-bold tracking-tight text-white font-display leading-none whitespace-nowrap">
              MarkSecure <span className="theme-gradient-text font-black">Studio</span>
            </a>
          </div>
        </div>

        {/* Zone 2: Navigation modes - responsive sizing so it fits gracefully */}
        <nav className="flex items-center gap-0.5 sm:gap-1 bg-[#120710]/75 border border-white/10 p-1 rounded-xl shadow-inner shadow-black/40 overflow-x-auto shrink-0">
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
            title="Image Studio"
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
            title="100 Certificate Templates"
          >
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden lg:inline">100 Templates</span>
            <span className="lg:hidden">Templates</span>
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
            title="Video Watermark"
          >
            <Video className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Video Watermark</span>
            <span className="lg:hidden">Video</span>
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
            title="Verify Forensics & Provenance"
          >
            <FileSearch className="w-3.5 h-3.5" />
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
            title="Batch check student certificates for scholarships or mass stamp watermarks"
          >
            <GraduationCap className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden lg:inline">Batch Auditor</span>
            <span className="lg:hidden">Batch</span>
            <span className="hidden 2xl:inline text-[9px] px-1 py-0.2 rounded bg-amber-400/20 text-amber-200 border border-amber-400/30 font-mono">
              Scholarship
            </span>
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
            title="Gemini AI Assistant & Suggestions"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden lg:inline">Gemini AI Hub</span>
            <span className="lg:hidden">AI Hub</span>
          </button>
        </nav>

        {/* Zone 3: Actions & Controls - shrink-0 ensures Export and Guide are NEVER pushed off screen */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 z-20">
          {/* WebGradients Palette Studio Trigger Button */}
          <button
            onClick={onOpenPaletteModal}
            className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 text-xs text-white bg-[#220d1c]/80 hover:bg-[#341428] rounded-xl border border-white/15 hover:border-white/30 transition-all cursor-pointer shadow-sm group shrink-0"
            title="Browse & Choose WebGradients Background Palettes"
          >
            <span
              className="w-3.5 h-3.5 rounded-full shadow-sm shrink-0 border border-white/30"
              style={{ backgroundImage: activeGradient.css }}
            />
            <span className="font-semibold text-xs tracking-tight hidden md:inline">{activeGradient.name}</span>
            <span className="hidden xl:inline text-[10px] px-1 py-0.2 rounded bg-white/10 font-mono text-neutral-300">
              #{activeGradient.number}
            </span>
            <Palette className="w-3.5 h-3.5 text-neutral-400 group-hover:text-white transition-colors" />
          </button>

          {/* Quick Samples - Responsive display */}
          <div className="hidden 2xl:flex items-center gap-1 text-xs shrink-0">
            <button
              onClick={onLoadSampleCert}
              className="px-2 py-1.5 text-neutral-200 hover:text-white bg-[#220d1c]/80 hover:bg-[#311328] rounded-lg border border-white/10 transition-all cursor-pointer whitespace-nowrap text-[11px]"
              title="Load Sample Certificate"
            >
              Cert Sample
            </button>
            <button
              onClick={onLoadSamplePhoto}
              className="px-2 py-1.5 text-neutral-200 hover:text-white bg-[#220d1c]/80 hover:bg-[#311328] rounded-lg border border-white/10 transition-all cursor-pointer whitespace-nowrap text-[11px]"
              title="Load Sample Photograph"
            >
              Photo Sample
            </button>
          </div>

          {/* Presentation Showcase Mode Trigger */}
          {onOpenShowcase && (
            <button
              onClick={onOpenShowcase}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs text-white bg-[#220d1c]/80 hover:bg-[#341428] rounded-xl border border-white/15 hover:border-white/30 transition-all cursor-pointer shadow-sm group shrink-0"
              title="Open Ambient Studio Presentation Mode: Mockups in picture frames, diploma binders, and devices"
            >
              <Laptop className="w-3.5 h-3.5 text-amber-300 group-hover:scale-110 transition-transform" />
              <span className="hidden md:inline font-semibold">Showcase</span>
            </button>
          )}

          {/* Sound Design & Micro-Haptics Toggle */}
          <button
            onClick={handleToggleSound}
            className={`p-2 rounded-lg border transition-all cursor-pointer shadow-sm shrink-0 ${
              soundEnabled
                ? 'bg-amber-500/15 border-amber-400/35 text-amber-300 hover:bg-amber-500/25'
                : 'bg-white/5 border-white/10 text-neutral-400 hover:text-white hover:bg-white/10'
            }`}
            title={soundEnabled ? 'Sound Design & Micro-Haptics: Enabled' : 'Sound Design & Micro-Haptics: Muted'}
            aria-label="Toggle sound design"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-amber-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-neutral-500" />
            )}
          </button>

          {/* Export Media Button - Always Visible & Prioritized */}
          <button
            onClick={onOpenExport}
            style={{
              backgroundImage: activeGradient.css,
              boxShadow: `0 4px 16px ${activeGradient.primaryColor}55`,
            }}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold text-white rounded-lg transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer shadow-md shrink-0 whitespace-nowrap"
            title="Export high-resolution watermarked media"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export Media</span>
            <span className="sm:hidden">Export</span>
          </button>

          {/* Top Pop-up Help / Guide Button - Always Visible */}
          <button
            onClick={onOpenGuide}
            className="relative p-2 rounded-lg text-neutral-300 hover:text-white hover:bg-[#2b1021] transition-all border border-white/15 hover:border-white/30 cursor-pointer shadow-sm shrink-0"
            title="Quick Guide & Information"
            aria-label="Open Guide Modal"
          >
            <HelpCircle className="w-4 h-4" style={{ color: activeGradient.secondaryColor }} />
            <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
              <span
                className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                style={{ backgroundColor: activeGradient.secondaryColor }}
              />
              <span
                className="relative inline-flex rounded-full h-2 w-2"
                style={{ backgroundColor: activeGradient.primaryColor }}
              />
            </span>
          </button>
        </div>
      </header>
    </div>
  );
};
