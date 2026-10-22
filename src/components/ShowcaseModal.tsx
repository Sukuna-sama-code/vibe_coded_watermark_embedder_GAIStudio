import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  Download,
  Copy,
  Sparkles,
  Check,
  Maximize2,
  Sliders,
  Sun,
  Laptop,
  Image as ImageIcon,
  BookOpen,
  Smartphone,
  Eye,
  Camera,
} from 'lucide-react';
import { WebGradient } from '../engine/webGradients';
import { soundEngine } from '../engine/soundEngine';

export type MockupStyle = 'frame-gallery' | 'diploma-binder' | 'studio-display' | 'mobile-screen';
export type LightingPreset = 'gallery' | 'sunset' | 'noir' | 'clean';

interface ShowcaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  activeGradient: WebGradient;
  title?: string;
}

export const ShowcaseModal: React.FC<ShowcaseModalProps> = ({
  isOpen,
  onClose,
  canvasRef,
  activeGradient,
  title = 'MarkSecure Protected Asset',
}) => {
  const [mockupStyle, setMockupStyle] = useState<MockupStyle>('frame-gallery');
  const [lighting, setLighting] = useState<LightingPreset>('gallery');
  const [showGlassSheen, setShowGlassSheen] = useState<boolean>(true);
  const [tiltAngle, setTiltAngle] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [copied, setCopied] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mockupStageRef = useRef<HTMLDivElement | null>(null);
  const rafIdRef = useRef<number | null>(null);

  // Extract current canvas data URL
  useEffect(() => {
    if (!isOpen) return;
    soundEngine.playStampSound();
    const sourceCanvas = canvasRef.current;
    if (sourceCanvas) {
      try {
        setPreviewDataUrl(sourceCanvas.toDataURL('image/png'));
      } catch {
        // Fallback
      }
    }
  }, [isOpen, canvasRef]);

  // Zero-lag 60/120fps hardware-accelerated 3D tilt tracking
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || !mockupStageRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;

    if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    rafIdRef.current = requestAnimationFrame(() => {
      if (mockupStageRef.current) {
        mockupStageRef.current.style.transition = 'none';
        mockupStageRef.current.style.transform = `perspective(1200px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg) translateZ(0)`;
      }
    });
  }, []);

  const handleMouseLeave = () => {
    if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    if (mockupStageRef.current) {
      mockupStageRef.current.style.transition = 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)';
      mockupStageRef.current.style.transform = 'perspective(1200px) rotateY(0deg) rotateX(0deg) translateZ(0)';
    }
  };

  // Lighting styling maps
  const getLightingStyles = () => {
    switch (lighting) {
      case 'sunset':
        return {
          bg: 'radial-gradient(circle at 75% 20%, #4a2113 0%, #1c0e12 60%, #0d060a 100%)',
          ambientBeam: 'linear-gradient(135deg, rgba(251, 146, 60, 0.22) 0%, transparent 65%)',
          shadowGlow: '0 30px 80px -20px rgba(251, 146, 60, 0.35)',
        };
      case 'noir':
        return {
          bg: 'radial-gradient(circle at 50% 30%, #151821 0%, #080a10 65%, #020306 100%)',
          ambientBeam: 'linear-gradient(160deg, rgba(148, 163, 184, 0.15) 0%, transparent 55%)',
          shadowGlow: '0 35px 90px -25px rgba(0, 0, 0, 0.85)',
        };
      case 'clean':
        return {
          bg: 'radial-gradient(circle at 50% 15%, #2a202c 0%, #160c18 65%, #0a050c 100%)',
          ambientBeam: 'linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, transparent 70%)',
          shadowGlow: '0 25px 70px -15px rgba(0, 0, 0, 0.65)',
        };
      case 'gallery':
      default:
        return {
          bg: 'radial-gradient(circle at 50% 15%, #2e1724 0%, #170914 60%, #0b0309 100%)',
          ambientBeam: 'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(245, 158, 11, 0.22) 0%, transparent 80%)',
          shadowGlow: '0 35px 85px -20px rgba(212, 175, 55, 0.28)',
        };
    }
  };

  const lightingTheme = getLightingStyles();

  // Export full mockup composition
  const handleExportMockup = async () => {
    if (!previewDataUrl) return;
    setIsExporting(true);
    soundEngine.playShutterClick();

    const canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setIsExporting(false);
      return;
    }

    // 1. Background studio environment
    const bgGrad = ctx.createRadialGradient(960, 200, 100, 960, 540, 1100);
    if (lighting === 'sunset') {
      bgGrad.addColorStop(0, '#4a2113');
      bgGrad.addColorStop(1, '#0d060a');
    } else if (lighting === 'noir') {
      bgGrad.addColorStop(0, '#1a1f2c');
      bgGrad.addColorStop(1, '#040508');
    } else {
      bgGrad.addColorStop(0, '#311424');
      bgGrad.addColorStop(1, '#0e040c');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1920, 1080);

    // 2. Load preview image
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = previewDataUrl;
    await new Promise((resolve) => {
      img.onload = resolve;
    });

    const aspect = img.naturalWidth / img.naturalHeight;
    let targetH = 680;
    let targetW = targetH * aspect;
    if (targetW > 1200) {
      targetW = 1200;
      targetH = targetW / aspect;
    }
    const targetX = (1920 - targetW) / 2;
    const targetY = (1080 - targetH) / 2;

    // Render mockup frames
    ctx.save();
    if (mockupStyle === 'frame-gallery') {
      // Drop shadow
      ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
      ctx.shadowBlur = 50;
      ctx.shadowOffsetY = 30;

      // Dark Wood/Obsidian Frame
      const framePadding = 48;
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(
        targetX - framePadding,
        targetY - framePadding,
        targetW + framePadding * 2,
        targetH + framePadding * 2
      );

      // Frame inner bevel
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 4;
      ctx.strokeRect(
        targetX - framePadding + 4,
        targetY - framePadding + 4,
        targetW + (framePadding - 4) * 2,
        targetH + (framePadding - 4) * 2
      );

      // Museum Matboard
      const matPadding = 24;
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(
        targetX - matPadding,
        targetY - matPadding,
        targetW + matPadding * 2,
        targetH + matPadding * 2
      );

      // Inner bevel shadow
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.strokeRect(targetX, targetY, targetW, targetH);

      // Artwork
      ctx.drawImage(img, targetX, targetY, targetW, targetH);

      // Glass reflection
      if (showGlassSheen) {
        const sheen = ctx.createLinearGradient(
          targetX,
          targetY,
          targetX + targetW,
          targetY + targetH
        );
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
        sheen.addColorStop(0.3, 'rgba(255, 255, 255, 0.05)');
        sheen.addColorStop(0.5, 'transparent');
        sheen.addColorStop(0.8, 'rgba(255, 255, 255, 0.08)');
        ctx.fillStyle = sheen;
        ctx.fillRect(targetX, targetY, targetW, targetH);
      }
    } else if (mockupStyle === 'diploma-binder') {
      // Leather binder presentation
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 60;
      ctx.shadowOffsetY = 35;

      const leatherPad = 54;
      ctx.fillStyle = '#0f172a'; // Deep executive midnight
      ctx.fillRect(
        targetX - leatherPad,
        targetY - leatherPad,
        targetW + leatherPad * 2,
        targetH + leatherPad * 2
      );

      // Gold debossed line
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(
        targetX - 20,
        targetY - 20,
        targetW + 40,
        targetH + 40
      );

      // Artwork
      ctx.drawImage(img, targetX, targetY, targetW, targetH);

      // 4 Brass Corner Brackets
      const corners = [
        [targetX, targetY],
        [targetX + targetW, targetY],
        [targetX, targetY + targetH],
        [targetX + targetW, targetY + targetH],
      ];
      ctx.fillStyle = '#eab308';
      corners.forEach(([cx, cy], i) => {
        ctx.beginPath();
        const sx = i % 2 === 0 ? 1 : -1;
        const sy = i < 2 ? 1 : -1;
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + sx * 30, cy);
        ctx.lineTo(cx, cy + sy * 30);
        ctx.closePath();
        ctx.fill();
      });
    } else {
      // Studio Display or Mobile
      ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
      ctx.shadowBlur = 45;
      ctx.shadowOffsetY = 25;

      const bezel = 18;
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.roundRect(
        targetX - bezel,
        targetY - bezel,
        targetW + bezel * 2,
        targetH + bezel * 2,
        [24]
      );
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(targetX, targetY, targetW, targetH, [12]);
      ctx.clip();
      ctx.drawImage(img, targetX, targetY, targetW, targetH);
      ctx.restore();
    }
    ctx.restore();

    // Trigger download
    const link = document.createElement('a');
    link.download = `MarkSecure-Showcase-${mockupStyle}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();

    soundEngine.playPassSound();
    setIsExporting(false);
  };

  // Copy snapshot to clipboard
  const handleCopyClipboard = async () => {
    if (!previewDataUrl) return;
    try {
      soundEngine.playLockClick();
      const res = await fetch(previewDataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ]);
      setCopied(true);
      soundEngine.playPassSound();
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-2xl animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl h-[92vh] max-h-[920px] bg-[#120711] rounded-2xl border flex flex-col overflow-hidden shadow-2xl relative"
        style={{
          borderColor: `${activeGradient.primaryColor}55`,
          boxShadow: `0 25px 70px -15px ${activeGradient.primaryColor}35`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div
          className="h-14 border-b bg-[#190918]/90 px-4 sm:px-6 flex items-center justify-between shrink-0"
          style={{ borderColor: `${activeGradient.primaryColor}30` }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center shadow-md text-white font-bold"
              style={{ backgroundImage: activeGradient.css }}
            >
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
                  Ambient Studio Presentation Mode
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 font-medium">
                  Showcase Mockups
                </span>
              </div>
              <p className="text-[11px] text-neutral-400">
                Studio-grade frame simulations with realistic lighting, shadows, and 3D depth
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyClipboard}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-200 text-xs border border-white/10 transition-all cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              onClick={handleExportMockup}
              disabled={isExporting}
              style={{
                backgroundImage: activeGradient.css,
                boxShadow: `0 4px 16px ${activeGradient.primaryColor}50`,
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-white text-xs font-semibold hover:scale-105 active:scale-95 transition-all shadow-md cursor-pointer disabled:opacity-50"
              title="Capture & download high-resolution mockup snapshot"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? 'Capturing Snapshot...' : 'Snapshot Mockup (PNG)'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Studio Body: Center Stage + Controls Bar */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Main Showcase Stage */}
          <div
            ref={containerRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="flex-1 relative flex items-center justify-center p-6 sm:p-12 overflow-hidden select-none transition-colors duration-300"
            style={{
              background: lightingTheme.bg,
            }}
          >
            {/* Ambient Lighting Overlay */}
            <div
              className="absolute inset-0 pointer-events-none transition-opacity duration-300"
              style={{ background: lightingTheme.ambientBeam }}
            />

            {/* Interactive 3D Mockup Container - Zero-lag hardware accelerated */}
            <div
              ref={mockupStageRef}
              className="relative max-w-3xl max-h-[68vh] will-change-transform flex items-center justify-center"
              style={{
                transform: 'perspective(1200px) rotateY(0deg) rotateX(0deg)',
                transformStyle: 'preserve-3d',
              }}
            >
              {previewDataUrl ? (
                <>
                  {/* STYLE 1: Minimalist Gallery Frame */}
                  {mockupStyle === 'frame-gallery' && (
                    <div
                      className="p-6 sm:p-8 rounded-lg bg-[#1a1715] border-4 border-[#2c2621] relative overflow-hidden will-change-transform"
                      style={{
                        boxShadow: `0 35px 80px -15px rgba(0, 0, 0, 0.9), ${lightingTheme.shadowGlow}`,
                      }}
                    >
                      {/* Frame Bevel Accent */}
                      <div className="absolute inset-1 border border-white/10 rounded-sm pointer-events-none" />

                      {/* Archival Museum Matboard */}
                      <div className="p-4 sm:p-6 bg-[#f8fafc] rounded-xs shadow-inner relative">
                        <img
                          src={previewDataUrl}
                          alt="Showcase Certificate"
                          className="max-h-[50vh] max-w-full object-contain shadow-md block rounded-xs"
                        />
                        {/* Museum Bevel Inner Cutout */}
                        <div className="absolute inset-4 sm:inset-6 border border-slate-300/80 pointer-events-none" />

                        {/* Fine Glass Specular Sheen */}
                        {showGlassSheen && (
                          <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              background:
                                'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 30%, transparent 60%, rgba(255,255,255,0.1) 100%)',
                            }}
                          />
                        )}
                      </div>
                    </div>
                  )}

                  {/* STYLE 2: Executive Diploma Leather Portfolio */}
                  {mockupStyle === 'diploma-binder' && (
                    <div
                      className="p-8 sm:p-10 rounded-xl bg-[#091124] border-2 border-[#1e293b] relative overflow-hidden will-change-transform"
                      style={{
                        boxShadow: `0 40px 90px -20px rgba(0, 0, 0, 0.95), ${lightingTheme.shadowGlow}`,
                        backgroundImage:
                          'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.02) 0%, transparent 100%)',
                      }}
                    >
                      {/* Debossed Gold Perimeter Border */}
                      <div className="absolute inset-3.5 border-2 border-[#d4af37]/70 rounded-lg pointer-events-none" />
                      <div className="absolute inset-4 border border-[#d4af37]/35 rounded-lg pointer-events-none" />

                      {/* Brass Corner Brackets */}
                      <div className="absolute top-2 left-2 w-7 h-7 border-t-4 border-l-4 border-amber-400 pointer-events-none" />
                      <div className="absolute top-2 right-2 w-7 h-7 border-t-4 border-r-4 border-amber-400 pointer-events-none" />
                      <div className="absolute bottom-2 left-2 w-7 h-7 border-b-4 border-l-4 border-amber-400 pointer-events-none" />
                      <div className="absolute bottom-2 right-2 w-7 h-7 border-b-4 border-r-4 border-amber-400 pointer-events-none" />

                      {/* Inner Paper Display with Ribbon Corner Hold */}
                      <div className="relative shadow-2xl overflow-hidden rounded-sm">
                        <img
                          src={previewDataUrl}
                          alt="Showcase Certificate"
                          className="max-h-[50vh] max-w-full object-contain block"
                        />
                        {/* Silk Ribbon Corner Holds */}
                        <div className="absolute top-0 left-0 w-8 h-8 bg-amber-500/80 -rotate-45 -translate-x-4 -translate-y-4 shadow-sm" />
                        <div className="absolute top-0 right-0 w-8 h-8 bg-amber-500/80 rotate-45 translate-x-4 -translate-y-4 shadow-sm" />
                        <div className="absolute bottom-0 left-0 w-8 h-8 bg-amber-500/80 rotate-45 -translate-x-4 translate-y-4 shadow-sm" />
                        <div className="absolute bottom-0 right-0 w-8 h-8 bg-amber-500/80 -rotate-45 translate-x-4 translate-y-4 shadow-sm" />
                      </div>
                    </div>
                  )}

                  {/* STYLE 3: Apple Studio Pro Display */}
                  {mockupStyle === 'studio-display' && (
                    <div className="flex flex-col items-center will-change-transform">
                      <div
                        className="p-3 sm:p-4 rounded-2xl bg-[#090a0f] border-2 border-neutral-700/80 relative shadow-2xl"
                        style={{
                          boxShadow: `0 40px 90px -20px rgba(0, 0, 0, 0.95), ${lightingTheme.shadowGlow}`,
                        }}
                      >
                        {/* Camera Sensor Pill */}
                        <div className="w-2 h-2 rounded-full bg-neutral-800 mx-auto mb-2 border border-white/20 shadow-xs" />

                        {/* Display Screen */}
                        <div className="rounded-xl overflow-hidden relative shadow-inner">
                          <img
                            src={previewDataUrl}
                            alt="Studio Display"
                            className="max-h-[48vh] max-w-full object-contain block"
                          />
                          {showGlassSheen && (
                            <div
                              className="absolute inset-0 pointer-events-none"
                              style={{
                                background:
                                  'linear-gradient(110deg, rgba(255,255,255,0.18) 0%, transparent 45%)',
                              }}
                            />
                          )}
                        </div>
                      </div>

                      {/* Aluminum Stand Base */}
                      <div className="w-20 h-9 bg-linear-to-b from-neutral-600 to-neutral-800 border-x border-neutral-500 shadow-md -mt-1" />
                      <div className="w-48 h-3.5 bg-linear-to-b from-neutral-500 to-neutral-800 rounded-b-xl border border-neutral-400 shadow-xl" />
                    </div>
                  )}

                  {/* STYLE 4: Titanium Mobile Screen */}
                  {mockupStyle === 'mobile-screen' && (
                    <div
                      className="p-3 rounded-[36px] bg-[#101217] border-4 border-neutral-700/80 relative shadow-2xl will-change-transform"
                      style={{
                        boxShadow: `0 35px 80px -15px rgba(0, 0, 0, 0.9), ${lightingTheme.shadowGlow}`,
                      }}
                    >
                      {/* Dynamic Island Sensor */}
                      <div className="absolute top-5 left-1/2 -translate-x-1/2 w-20 h-5 bg-black rounded-full z-20 flex items-center justify-between px-2.5 border border-white/10 shadow-sm">
                        <div className="w-2 h-2 rounded-full bg-neutral-900 border border-neutral-700" />
                        <div className="w-2 h-2 rounded-full bg-emerald-500/80 animate-pulse" />
                      </div>

                      {/* Edge-to-edge Screen Glass */}
                      <div className="rounded-[28px] overflow-hidden relative shadow-inner bg-black">
                        <img
                          src={previewDataUrl}
                          alt="Mobile View"
                          className="max-h-[52vh] max-w-full object-contain block"
                        />
                        {showGlassSheen && (
                          <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              background:
                                'linear-gradient(125deg, rgba(255,255,255,0.2) 0%, transparent 50%)',
                            }}
                          />
                        )}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-neutral-400 text-xs">No media loaded in studio</div>
              )}
            </div>

            {/* Hint Badge & High-Visibility Snapshot Action Bar */}
            <div className="absolute bottom-4 left-6 right-6 flex items-center justify-between gap-3 pointer-events-none">
              <div className="text-[11px] text-neutral-400 flex items-center gap-1.5 bg-black/50 px-3 py-1.5 rounded-full border border-white/10 backdrop-blur-md">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Hover and move cursor to experience interactive 3D depth</span>
              </div>

              {/* Floating Quick Snapshot Button */}
              <button
                type="button"
                onClick={handleExportMockup}
                disabled={isExporting}
                style={{
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 8px 24px -4px ${activeGradient.primaryColor}70`,
                }}
                className="pointer-events-auto flex items-center gap-2 px-4 py-2 rounded-xl text-white font-bold text-xs shadow-2xl hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:opacity-50 border border-white/20 shrink-0"
                title="Capture high-resolution 1920x1080 mockup snapshot"
              >
                <Camera className="w-4 h-4" />
                <span>{isExporting ? 'Capturing Snapshot...' : '📸 Take Snapshot (PNG)'}</span>
              </button>
            </div>
          </div>

          {/* Right Controls Panel */}
          <div
            className="w-full md:w-80 border-t md:border-t-0 md:border-l bg-[#150713]/95 p-5 flex flex-col gap-5 shrink-0 overflow-y-auto"
            style={{ borderColor: `${activeGradient.primaryColor}25` }}
          >
            {/* Mockup Frame Selection */}
            <div>
              <span className="text-[11px] font-semibold text-neutral-300 tracking-wider uppercase block mb-2.5">
                1. Presentation Mockup
              </span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  {
                    id: 'frame-gallery' as MockupStyle,
                    name: 'Gallery Frame',
                    desc: 'Beveled Wood & Matboard',
                    icon: ImageIcon,
                  },
                  {
                    id: 'diploma-binder' as MockupStyle,
                    name: 'Diploma Leather',
                    desc: 'Navy & Gold Corners',
                    icon: BookOpen,
                  },
                  {
                    id: 'studio-display' as MockupStyle,
                    name: 'Studio Display',
                    desc: 'Apple Aluminum Stand',
                    icon: Laptop,
                  },
                  {
                    id: 'mobile-screen' as MockupStyle,
                    name: 'Mobile Pro',
                    desc: 'Titanium OLED Display',
                    icon: Smartphone,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = mockupStyle === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setMockupStyle(item.id);
                        soundEngine.playStampSound();
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#290d23] text-white shadow-md'
                          : 'bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10'
                      }`}
                      style={
                        isActive
                          ? {
                              borderColor: activeGradient.primaryColor,
                              boxShadow: `0 4px 14px ${activeGradient.primaryColor}35`,
                            }
                          : {}
                      }
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <Icon
                          className="w-3.5 h-3.5"
                          style={{ color: isActive ? activeGradient.secondaryColor : undefined }}
                        />
                        <span className="text-xs font-semibold">{item.name}</span>
                      </div>
                      <span className="text-[10px] text-neutral-400 block line-clamp-1">{item.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Studio Lighting & Shadow Presets */}
            <div>
              <span className="text-[11px] font-semibold text-neutral-300 tracking-wider uppercase block mb-2.5">
                2. Lighting & Shadow Atmosphere
              </span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'gallery' as LightingPreset, name: 'Gallery Spotlight', warm: 'Warm Beam' },
                  { id: 'sunset' as LightingPreset, name: 'Golden Sunset', warm: 'Amber 45°' },
                  { id: 'noir' as LightingPreset, name: 'Moody Noir', warm: 'Deep Charcoal' },
                  { id: 'clean' as LightingPreset, name: 'Clean Softbox', warm: 'Studio White' },
                ].map((item) => {
                  const isActive = lighting === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setLighting(item.id);
                        soundEngine.playLoupeTick();
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#2a0e24] text-white shadow-md'
                          : 'bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10'
                      }`}
                      style={
                        isActive
                          ? {
                              borderColor: activeGradient.primaryColor,
                              boxShadow: `0 4px 14px ${activeGradient.primaryColor}35`,
                            }
                          : {}
                      }
                    >
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <Sun
                          className="w-3.5 h-3.5"
                          style={{ color: isActive ? activeGradient.secondaryColor : undefined }}
                        />
                        <span className="text-xs font-semibold">{item.name}</span>
                      </div>
                      <span className="text-[10px] text-neutral-400">{item.warm}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Visual Polish Toggles */}
            <div>
              <span className="text-[11px] font-semibold text-neutral-300 tracking-wider uppercase block mb-2">
                3. Surface Optics
              </span>
              <label className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span className="text-xs text-neutral-200 font-medium">Glass Specular Reflection</span>
                </div>
                <input
                  type="checkbox"
                  checked={showGlassSheen}
                  onChange={(e) => {
                    setShowGlassSheen(e.target.checked);
                    soundEngine.playLockClick();
                  }}
                  className="rounded accent-amber-500 w-4 h-4 cursor-pointer"
                />
              </label>
            </div>

            {/* Quick Action Footer */}
            <div className="mt-auto pt-4 border-t border-white/10 space-y-2">
              <button
                onClick={handleExportMockup}
                disabled={isExporting}
                style={{
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 4px 16px ${activeGradient.primaryColor}55`,
                }}
                className="w-full py-2.5 rounded-xl text-white font-semibold text-xs flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-md cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{isExporting ? 'Capturing Snapshot...' : 'Take Snapshot (High-Res PNG)'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
