import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  TextWatermarkConfig,
  LogoWatermarkConfig,
  PositionConfig,
  ForensicSecurityConfig,
  WatermarkType,
} from '../types';
import { renderWatermarkOnCanvas } from '../engine/watermarkEngine';
import { WebGradient } from '../engine/webGradients';
import {
  FoilType,
  renderFoilSheenOverlay,
} from '../engine/foilShaderEngine';
import { soundEngine } from '../engine/soundEngine';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Move,
  Grid,
  Upload,
  Trash2,
  Columns,
  Sparkles,
  Search,
  Laptop,
  Copy,
  Check,
  Keyboard,
  Download,
  Undo2,
  Redo2,
  X,
  Stamp,
  HelpCircle,
  Award,
  FileSpreadsheet,
  FileSearch,
  Camera,
  Cpu,
  ArrowRight,
  ShieldCheck,
  Tv,
  Images,
} from 'lucide-react';
import { FloatingSecondaryStamp, AnchorPosition, MediaMode } from '../types';

interface WatermarkCanvasProps {
  baseImage: HTMLImageElement | null;
  watermarkType: WatermarkType;
  textConfig: TextWatermarkConfig;
  logoConfig: LogoWatermarkConfig;
  positionConfig: PositionConfig;
  forensics: ForensicSecurityConfig;
  customLogoImage: HTMLImageElement | null;
  onUpdatePosition: (newPos: Partial<PositionConfig>) => void;
  onUploadImage: (file: File) => void;
  onClearImage?: () => void;
  exportCanvasRef?: React.RefObject<HTMLCanvasElement | null>;
  activeGradient: WebGradient;
  onOpenC2paInspector?: () => void;
  onOpenShowcase?: () => void;
  onQuickExport?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onLoadSampleCert?: () => void;
  onLoadSamplePhoto?: () => void;
  onOpenDefaultImage?: (tab?: 'image' | 'certificate' | 'photo') => void;
  uiLayout?: 'modern' | 'classic';
  onNavigateToMode?: (mode: MediaMode) => void;
  activeFoil?: FoilType;
  onChangeActiveFoil?: (foil: FoilType) => void;
  foilIntensity?: number;
  onChangeFoilIntensity?: (intensity: number) => void;
}

export const WatermarkCanvas: React.FC<WatermarkCanvasProps> = ({
  baseImage,
  watermarkType,
  textConfig,
  logoConfig,
  positionConfig,
  forensics,
  customLogoImage,
  onUpdatePosition,
  onUploadImage,
  onClearImage,
  exportCanvasRef,
  activeGradient,
  onOpenC2paInspector,
  onOpenShowcase,
  onQuickExport,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  onLoadSampleCert,
  onLoadSamplePhoto,
  onOpenDefaultImage,
  uiLayout = 'modern',
  onNavigateToMode,
  activeFoil: propActiveFoil,
  onChangeActiveFoil,
  foilIntensity: propFoilIntensity,
  onChangeFoilIntensity,
}) => {
  const internalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rawBaseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cachedWatermarkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Direct DOM Refs for zero-lag 120 FPS Loupe HUD
  const loupeHUDRef = useRef<HTMLDivElement | null>(null);
  const loupeCoordsRef = useRef<HTMLSpanElement | null>(null);
  const loupeColorSwatchRef = useRef<HTMLSpanElement | null>(null);
  const loupeColorTextRef = useRef<HTMLSpanElement | null>(null);
  const mouseRafRef = useRef<number | null>(null);

  // Latest loupe sampled pixel data stored in ref for zero-lag instant copying
  const lastLoupeDataRef = useRef<{ x: number; y: number; hex: string; rgb: string }>({
    x: 0,
    y: 0,
    hex: '#000000',
    rgb: 'rgb(0,0,0)',
  });
  const [copyNotification, setCopyNotification] = useState<string | null>(null);

  // View & Inspection Controls
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [initialOffsets, setInitialOffsets] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Space-to-Pan state
  const [isSpaceHeld, setIsSpaceHeld] = useState<boolean>(false);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Floating Micro-Stamps dropped via double-click
  const [floatingStamps, setFloatingStamps] = useState<FloatingSecondaryStamp[]>([]);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState<boolean>(false);

  // Inspection Tools: 400% Loupe & Before/After Split Slider
  const [activeTool, setActiveTool] = useState<'none' | 'loupe' | 'split'>('none');
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);

  // Metallic Foil Shader Simulation
  const [internalActiveFoil, setInternalActiveFoil] = useState<FoilType>('none');
  const [internalFoilIntensity, setInternalFoilIntensity] = useState<number>(0.85);

  const activeFoil = propActiveFoil !== undefined ? propActiveFoil : internalActiveFoil;
  const setActiveFoil = (foil: FoilType | ((prev: FoilType) => FoilType)) => {
    const nextVal = typeof foil === 'function' ? foil(activeFoil) : foil;
    if (onChangeActiveFoil) onChangeActiveFoil(nextVal);
    else setInternalActiveFoil(nextVal);
  };

  const foilIntensity = propFoilIntensity !== undefined ? propFoilIntensity : internalFoilIntensity;
  const setFoilIntensity = (intensity: number | ((prev: number) => number)) => {
    const nextVal = typeof intensity === 'function' ? intensity(foilIntensity) : intensity;
    if (onChangeFoilIntensity) onChangeFoilIntensity(nextVal);
    else setInternalFoilIntensity(nextVal);
  };

  const canvasRef = exportCanvasRef || internalCanvasRef;

  // Copy current 400% Loupe pixel coordinates and color values to clipboard
  const handleCopyLoupeValues = () => {
    const data = lastLoupeDataRef.current;
    const textToCopy = `Coordinates: X=${data.x}, Y=${data.y} | Color: ${data.hex} (${data.rgb})`;
    navigator.clipboard.writeText(textToCopy);
    soundEngine.playLockClick();
    setCopyNotification(`✓ Copied: X:${data.x} Y:${data.y} • ${data.hex}`);
    setTimeout(() => setCopyNotification(null), 2500);
  };

  const handleInternalQuickExport = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    soundEngine.playShutterClick();
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `MarkSecure_${forensics.recipientName?.replace(/\s+/g, '_') || 'Protected'}_${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isInput =
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        activeEl instanceof HTMLSelectElement;

      if (e.code === 'Space' && !isInput) {
        e.preventDefault();
        setIsSpaceHeld(true);
        return;
      }

      if (isInput) return;

      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const modifier = isMac ? e.metaKey : e.ctrlKey;

      // Cmd/Ctrl + Z: Undo / Redo
      if (modifier && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        if (e.shiftKey) {
          onRedo?.();
        } else {
          onUndo?.();
        }
        return;
      }

      // Cmd/Ctrl + Y: Redo
      if (modifier && (e.key === 'y' || e.key === 'Y')) {
        e.preventDefault();
        onRedo?.();
        return;
      }

      // Cmd/Ctrl + E: Instant Quick Export
      if (modifier && (e.key === 'e' || e.key === 'E')) {
        e.preventDefault();
        if (onQuickExport) {
          onQuickExport();
        } else {
          handleInternalQuickExport();
        }
        return;
      }

      // 1-9 Quadrant Snap Positions
      const quadrantMap: Record<string, AnchorPosition> = {
        '1': 'top-left',
        '2': 'top-center',
        '3': 'top-right',
        '4': 'middle-left',
        '5': 'center',
        '6': 'middle-right',
        '7': 'bottom-left',
        '8': 'bottom-center',
        '9': 'bottom-right',
      };

      if (quadrantMap[e.key]) {
        e.preventDefault();
        soundEngine.playLockClick();
        onUpdatePosition({ anchor: quadrantMap[e.key], offsetX: 0, offsetY: 0 });
        return;
      }

      // 0: Reset Zoom & Pan
      if (e.key === '0') {
        e.preventDefault();
        setZoomLevel(1);
        setPanOffset({ x: 0, y: 0 });
        soundEngine.playLockClick();
        return;
      }

      // + / =: Zoom In
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoomLevel((z) => Math.min(3, z + 0.25));
        soundEngine.playLoupeTick();
        return;
      }

      // -: Zoom Out
      if (e.key === '-') {
        e.preventDefault();
        setZoomLevel((z) => Math.max(0.4, z - 0.25));
        soundEngine.playLoupeTick();
        return;
      }

      // L: 400% Loupe toggle
      if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        setActiveTool((t) => (t === 'loupe' ? 'none' : 'loupe'));
        soundEngine.playLockClick();
        return;
      }

      // S: Split screen toggle
      if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setActiveTool((t) => (t === 'split' ? 'none' : 'split'));
        soundEngine.playLockClick();
        return;
      }

      // F: Cycle metallic foil shader
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        const foils: FoilType[] = ['none', 'gold', 'rose-gold', 'hologram', 'obsidian'];
        setActiveFoil((prev) => {
          const nextIdx = (foils.indexOf(prev) + 1) % foils.length;
          soundEngine.playFoilSheen();
          return foils[nextIdx];
        });
        return;
      }

      // ?: Toggle keyboard shortcuts cheat sheet
      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setIsShortcutsOpen((o) => !o);
        soundEngine.playLockClick();
        return;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpaceHeld(false);
        setIsPanning(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [onUndo, onRedo, onQuickExport, onUpdatePosition]);

  // Redraw canvas whenever any state or image changes
  const redraw = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || !baseImage) return;

    // Use intrinsic image dimensions for crisp 1:1 render
    if (canvas.width !== baseImage.naturalWidth || canvas.height !== baseImage.naturalHeight) {
      canvas.width = baseImage.naturalWidth || 1200;
      canvas.height = baseImage.naturalHeight || 900;
    }

    await renderWatermarkOnCanvas({
      canvas,
      baseImage,
      type: watermarkType,
      textConfig,
      logoConfig,
      positionConfig,
      forensics,
      customLogoImage,
      interactiveFastPass: isDragging,
    });

    // Cache the pristine rendered watermark canvas for zero-lag foil sheen & loupe sampling
    if (!cachedWatermarkCanvasRef.current) {
      cachedWatermarkCanvasRef.current = document.createElement('canvas');
    }
    const cached = cachedWatermarkCanvasRef.current;
    cached.width = canvas.width;
    cached.height = canvas.height;
    const cachedCtx = cached.getContext('2d');
    if (cachedCtx) {
      cachedCtx.clearRect(0, 0, cached.width, cached.height);
      cachedCtx.drawImage(canvas, 0, 0);
    }

    // Also sync the raw base image canvas for the Before/After split inspection slider
    const rawCanvas = rawBaseCanvasRef.current;
    if (rawCanvas) {
      rawCanvas.width = canvas.width;
      rawCanvas.height = canvas.height;
      const rawCtx = rawCanvas.getContext('2d');
      if (rawCtx) {
        rawCtx.clearRect(0, 0, rawCanvas.width, rawCanvas.height);
        rawCtx.drawImage(baseImage, 0, 0);
      }
    }

    // If active foil is chosen, render resting sheen at center
    if (activeFoil !== 'none') {
      renderFoilSheenOverlay(canvas, activeFoil, { x: 0.5, y: 0.5 }, foilIntensity);
    }
  }, [
    baseImage,
    watermarkType,
    textConfig,
    logoConfig,
    positionConfig,
    forensics,
    customLogoImage,
    canvasRef,
    isDragging,
    activeFoil,
    foilIntensity,
  ]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  // Drag interaction to position watermark interactively on canvas
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeTool === 'split') return;
    if (activeTool === 'loupe') {
      handleCopyLoupeValues();
      return;
    }
    if (positionConfig.tiled) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    setInitialOffsets({ x: positionConfig.offsetX, y: positionConfig.offsetY });
  };

  // High-performance, zero-lag mousemove processor running on hardware requestAnimationFrame
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const relY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

    const imgX = Math.floor(relX * canvas.width);
    const imgY = Math.floor(relY * canvas.height);

    // 1. Watermark repositioning drag
    if (isDragging) {
      const deltaX = ((e.clientX - dragStart.x) / rect.width) * 100;
      const deltaY = ((e.clientY - dragStart.y) / rect.height) * 100;

      const newOffsetX = Math.max(-50, Math.min(50, initialOffsets.x + deltaX));
      const newOffsetY = Math.max(-50, Math.min(50, initialOffsets.y + deltaY));

      onUpdatePosition({
        anchor: 'custom',
        offsetX: Math.round(newOffsetX * 10) / 10,
        offsetY: Math.round(newOffsetY * 10) / 10,
      });
      return;
    }

    const clientX = e.clientX;
    const clientY = e.clientY;

    if (mouseRafRef.current) cancelAnimationFrame(mouseRafRef.current);

    mouseRafRef.current = requestAnimationFrame(() => {
      // 2. Interactive Foil Shader gleam update (0.2ms GPU blit, zero async lag)
      if (activeFoil !== 'none' && cachedWatermarkCanvasRef.current) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(cachedWatermarkCanvasRef.current, 0, 0);
          renderFoilSheenOverlay(canvas, activeFoil, { x: relX, y: relY }, foilIntensity);
        }
      }

      // 3. 400% Inspection Loupe update (zero state re-renders, zero toDataURL lag)
      if (activeTool === 'loupe') {
        const loupeCanvas = loupeCanvasRef.current;
        if (loupeCanvas) {
          const loupeCtx = loupeCanvas.getContext('2d');
          if (loupeCtx) {
            loupeCtx.imageSmoothingEnabled = false; // Nearest-neighbor crisp pixel zoom
            loupeCtx.clearRect(0, 0, 192, 192);

            // Sample 48x48 window centered around cursor for 400% magnification
            const sampleSize = 48;
            loupeCtx.drawImage(
              canvas,
              imgX - sampleSize / 2,
              imgY - sampleSize / 2,
              sampleSize,
              sampleSize,
              0,
              0,
              192,
              192
            );
          }
        }

        // Direct DOM update for 120 FPS position tracking
        if (loupeHUDRef.current) {
          loupeHUDRef.current.style.display = 'block';
          loupeHUDRef.current.style.left = `${clientX}px`;
          loupeHUDRef.current.style.top = `${clientY}px`;
        }

        if (loupeCoordsRef.current) {
          loupeCoordsRef.current.textContent = `X:${imgX} Y:${imgY}`;
        }

        // Color sample update directly on DOM
        const ctx = canvas.getContext('2d');
        if (ctx) {
          try {
            const pixel = ctx.getImageData(imgX, imgY, 1, 1).data;
            const r = pixel[0];
            const g = pixel[1];
            const b = pixel[2];
            const hex = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`;
            lastLoupeDataRef.current = { x: imgX, y: imgY, hex, rgb: `rgb(${r}, ${g}, ${b})` };
            if (loupeColorSwatchRef.current) {
              loupeColorSwatchRef.current.style.backgroundColor = hex;
            }
            if (loupeColorTextRef.current) {
              loupeColorTextRef.current.textContent = hex;
            }
          } catch {
            // cross-origin safe
          }
        }
      }
    });
  };

  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLElement>) => {
    if (activeTool !== 'none' || !baseImage) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const xPercent = Math.max(2, Math.min(98, (clickX / rect.width) * 100));
    const yPercent = Math.max(2, Math.min(98, (clickY / rect.height) * 100));

    // DDMMYYYY format: DD/MM/YYYY
    const d = new Date();
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const formattedDate = `${dd}/${mm}/${yyyy}`;

    const newStamp: FloatingSecondaryStamp = {
      id: `stamp-${Date.now()}`,
      xPercent,
      yPercent,
      text: `VERIFIED · ${formattedDate}`,
      badgeType: 'date-badge',
      color: '#ffffff',
      bgOpacity: 0.9,
    };

    setFloatingStamps((prev) => [...prev, newStamp]);
    soundEngine.playStampSound();
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setIsDraggingSplit(false);
    setIsPanning(false);
  };

  const handleMouseLeave = () => {
    if (loupeHUDRef.current) {
      loupeHUDRef.current.style.display = 'none';
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      soundEngine.playShutterClick();
      onUploadImage(e.target.files[0]);
    }
  };

  // Split slider mouse tracking
  const handleSplitMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingSplit || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percent = Math.max(5, Math.min(95, (x / rect.width) * 100));
    setSplitPercent(percent);
    soundEngine.playLoupeTick();
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-transparent overflow-hidden relative">
      {/* Top canvas toolbar */}
      <div
        className="h-11 border-b bg-black/60 backdrop-blur-xl px-2 sm:px-3 flex items-center justify-between text-xs text-neutral-300 select-none transition-colors duration-500 shrink-0 w-full overflow-x-auto overflow-y-hidden no-scrollbar gap-2"
        style={{ borderColor: `${activeGradient.primaryColor}25` }}
      >
        {/* Left: Upload and File Info */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <label
            className="flex items-center gap-1.5 px-2.5 py-1 bg-white/5 hover:bg-white/10 text-white rounded-lg border border-white/15 cursor-pointer transition-all shadow-sm shrink-0 whitespace-nowrap"
            style={{ borderColor: `${activeGradient.primaryColor}40` }}
          >
            <Upload className="w-3.5 h-3.5" style={{ color: activeGradient.secondaryColor }} />
            <span className="font-medium">Upload Image</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileInput}
            />
          </label>

          <span className="text-white/20">|</span>

          {baseImage ? (
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-2 font-mono tabular-nums text-neutral-300">
                <span className="text-white font-medium">{baseImage.naturalWidth} × {baseImage.naturalHeight} px</span>
                <span className="text-white/30">·</span>
                <span className="text-neutral-400">{(baseImage.naturalWidth / baseImage.naturalHeight).toFixed(2)}:1</span>
              </div>
              {onClearImage && (
                <button
                  onClick={() => {
                    soundEngine.playStampSound();
                    onClearImage();
                  }}
                  title="Remove current image"
                  className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 hover:text-rose-200 border border-rose-500/30 transition-all cursor-pointer text-xs"
                >
                  <Trash2 className="w-3 h-3 text-rose-400" />
                  <span className="hidden sm:inline">Remove</span>
                </button>
              )}
            </div>
          ) : (
            <span className="text-neutral-400 text-xs italic">No image loaded</span>
          )}
        </div>

        {/* Right: Inspection, Shaders & Zoom Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* 1. Live 400% Loupe Inspector */}
          <button
            onClick={() => {
              const next = activeTool === 'loupe' ? 'none' : 'loupe';
              setActiveTool(next);
              soundEngine.playLockClick();
              if (loupeHUDRef.current) {
                loupeHUDRef.current.style.display = next === 'loupe' ? 'block' : 'none';
              }
            }}
            title="Inspect text crispness & pixel details with 400% Zoom Loupe (Lag-free 120 FPS)"
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium transition-all cursor-pointer shrink-0 ${
              activeTool === 'loupe'
                ? 'bg-amber-500/20 text-amber-300 border-amber-400/40 shadow-sm'
                : 'bg-white/5 border-white/10 text-neutral-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <Search className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">400% Loupe</span>
          </button>

          {/* 2. Before / After Split-Screen Slider */}
          <button
            onClick={() => {
              const next = activeTool === 'split' ? 'none' : 'split';
              setActiveTool(next);
              soundEngine.playLockClick();
              if (loupeHUDRef.current) loupeHUDRef.current.style.display = 'none';
            }}
            title="Compare raw original image against watermarked asset side-by-side"
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium transition-all cursor-pointer shrink-0 ${
              activeTool === 'split'
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40 shadow-sm'
                : 'bg-white/5 border-white/10 text-neutral-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <Columns className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden md:inline">Before/After Split</span>
          </button>

          {/* 3. Interactive Foil Shader Simulation Dropdown */}
          <div className="flex items-center gap-1.5 bg-black/60 border border-white/15 rounded-lg px-2 py-0.5 text-xs shrink-0 shadow-xs hover:border-white/30 transition-colors">
            <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
            <select
              value={activeFoil}
              onChange={(e) => {
                const foil = e.target.value as FoilType;
                setActiveFoil(foil);
                soundEngine.playFoilSheen();
              }}
              title="Simulate hot-stamped reflective metallic foil reacting to cursor movement"
              className="bg-transparent text-white font-medium focus:outline-none cursor-pointer text-xs pr-1"
            >
              <option value="none" className="bg-neutral-900 text-neutral-300">Foil: None</option>
              <option value="gold" className="bg-neutral-900 text-amber-300">24K Gold</option>
              <option value="rose-gold" className="bg-neutral-900 text-rose-300">Rose Gold</option>
              <option value="hologram" className="bg-neutral-900 text-cyan-300">Hologram</option>
              <option value="obsidian" className="bg-neutral-900 text-slate-300">Obsidian</option>
            </select>
          </div>

          {/* 4. Ambient Studio Presentation Mode Trigger */}
          {onOpenShowcase && (
            <button
              onClick={() => {
                soundEngine.playStampSound();
                onOpenShowcase();
              }}
              title="Showcase Mode: Render realistic picture frames, diploma binders, and studio mockups"
              style={{
                borderColor: `${activeGradient.primaryColor}55`,
              }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#240b20] hover:bg-[#34112e] text-white border transition-all text-xs font-semibold cursor-pointer shadow-xs shrink-0"
            >
              <Laptop className="w-3.5 h-3.5" style={{ color: activeGradient.secondaryColor }} />
              <span className="hidden lg:inline">Showcase</span>
            </button>
          )}

          <span className="text-white/20">|</span>

          {/* Grid overlay toggle */}
          <button
            onClick={() => {
              setShowGrid(!showGrid);
              soundEngine.playLoupeTick();
            }}
            title="Toggle alignment grid"
            style={
              showGrid
                ? {
                    backgroundColor: `${activeGradient.primaryColor}30`,
                    color: activeGradient.secondaryColor,
                    borderColor: `${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
              showGrid
                ? 'shadow-sm'
                : 'border-transparent hover:bg-white/5 text-neutral-400 hover:text-white'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
          </button>

          {/* Zoom controls */}
          <button
            onClick={() => {
              setZoomLevel((z) => Math.max(0.5, z - 0.25));
              soundEngine.playLoupeTick();
            }}
            title="Zoom Out"
            className="p-1.5 hover:bg-white/5 rounded-lg text-neutral-400 hover:text-white transition-colors cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono tabular-nums text-neutral-200 w-11 text-center font-medium">
            {Math.round(zoomLevel * 100)}%
          </span>
          <button
            onClick={() => {
              setZoomLevel((z) => Math.min(2.5, z + 0.25));
              soundEngine.playLoupeTick();
            }}
            title="Zoom In"
            className="p-1.5 hover:bg-white/5 rounded-lg text-neutral-400 hover:text-white transition-colors cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              setZoomLevel(1);
              setPanOffset({ x: 0, y: 0 });
              soundEngine.playLockClick();
            }}
            title="Reset Zoom & Pan (Fit, 0 Key)"
            className="p-1.5 hover:bg-white/5 rounded-lg text-neutral-400 hover:text-white transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          <span className="text-white/20">|</span>

          {/* Undo / Redo controls */}
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => {
                onUndo?.();
                soundEngine.playLockClick();
              }}
              disabled={!canUndo}
              title="Undo (Cmd/Ctrl + Z)"
              className="p-1.5 hover:bg-white/5 rounded-lg text-neutral-400 hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                onRedo?.();
                soundEngine.playLockClick();
              }}
              disabled={!canRedo}
              title="Redo (Cmd/Ctrl + Y or Shift+Cmd+Z)"
              className="p-1.5 hover:bg-white/5 rounded-lg text-neutral-400 hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <span className="text-white/20">|</span>

          {/* Keyboard Shortcuts Trigger */}
          <button
            onClick={() => {
              setIsShortcutsOpen(true);
              soundEngine.playLockClick();
            }}
            title="Keyboard Power Shortcuts (?)"
            className="flex items-center gap-1 p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white border border-white/10 transition-colors cursor-pointer"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span className="text-[10px] font-mono font-bold hidden xl:inline">?</span>
          </button>
        </div>
      </div>

      {/* Main Canvas Viewport Area */}
      <div
        ref={containerRef}
        className={`flex-1 overflow-auto flex items-center justify-center p-4 sm:p-6 bg-transparent relative select-none ${
          isSpaceHeld ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : ''
        }`}
        onMouseDown={(e) => {
          if (isSpaceHeld) {
            setIsPanning(true);
            setPanStart({ x: e.clientX, y: e.clientY });
          }
        }}
        onMouseMove={(e) => {
          if (isSpaceHeld && isPanning) {
            const dx = e.clientX - panStart.x;
            const dy = e.clientY - panStart.y;
            setPanOffset((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
            setPanStart({ x: e.clientX, y: e.clientY });
          }
        }}
        onMouseUp={handleMouseUp}
      >
        {/* Alignment Grid Overlay */}
        {showGrid && (
          <div
            className="absolute inset-0 pointer-events-none opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.2) 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
          />
        )}

        {!baseImage ? (
          uiLayout === 'classic' ? (
            <div
              onClick={(e) => {
                if (e.target === e.currentTarget || !(e.target as HTMLElement).closest('button, label, input')) {
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  soundEngine.playShutterClick();
                  onUploadImage(e.dataTransfer.files[0]);
                }
              }}
              className="flex flex-col items-center justify-center p-8 sm:p-12 max-w-lg w-full text-center border-2 border-dashed rounded-2xl bg-neutral-950/80 backdrop-blur-xl transition-all shadow-2xl group animate-in fade-in zoom-in-95 duration-200 cursor-pointer"
              style={{
                borderColor: `${activeGradient.primaryColor}55`,
                boxShadow: `0 20px 60px -15px ${activeGradient.primaryColor}30`,
              }}
            >
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-105 shadow-lg"
                style={{
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 8px 24px ${activeGradient.primaryColor}50`,
                }}
              >
                <Upload className="w-8 h-8 text-white" />
              </div>

              <h3 className="text-lg sm:text-xl font-bold text-white font-display mb-2">
                Upload Your Image or Document
              </h3>
              <p className="text-xs text-neutral-300 max-w-sm mb-6 leading-relaxed">
                Click anywhere to open files, or drag and drop any image or certificate to embed tamper-evident watermarks and steganography.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  style={{
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 4px 16px ${activeGradient.primaryColor}55`,
                  }}
                  className="px-4 py-2 rounded-xl font-semibold text-xs text-white hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-md inline-flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Select from Computer</span>
                </button>

                {onOpenDefaultImage && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      soundEngine.playLockClick();
                      onOpenDefaultImage('image');
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-xs font-semibold text-amber-200 hover:text-white transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
                  >
                    <Images className="w-3.5 h-3.5 text-amber-400" />
                    <span>Image Samples</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundEngine.playStampSound();
                    if (onOpenDefaultImage) {
                      onOpenDefaultImage('certificate');
                    } else if (onLoadSampleCert) {
                      onLoadSampleCert();
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-medium text-amber-200 hover:text-white transition-all cursor-pointer"
                >
                  Certificate Sample
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundEngine.playStampSound();
                    if (onOpenDefaultImage) {
                      onOpenDefaultImage('photo');
                    } else if (onLoadSamplePhoto) {
                      onLoadSamplePhoto();
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-medium text-cyan-200 hover:text-white transition-all cursor-pointer"
                >
                  4K Photo Sample
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileInput}
              />

              <div className="flex items-center gap-3 mt-5 text-[11px] text-neutral-400">
                <span>Supports PNG, JPG, WEBP, AVIF, SVG</span>
                <span>•</span>
                <span>Web Worker 60fps Engine</span>
              </div>
            </div>
          ) : (
            <div
              onClick={(e) => {
                if (e.target === e.currentTarget || !(e.target as HTMLElement).closest('button, label, input')) {
                  fileInputRef.current?.click();
                }
              }}
              className="w-full max-w-4xl mx-auto flex flex-col items-center gap-5 my-auto px-2 sm:px-6 py-4 animate-in fade-in duration-200 cursor-pointer"
            >
              {/* Primary Drag & Drop Upload Zone */}
              <div
                onClick={(e) => {
                  if (e.target === e.currentTarget || !(e.target as HTMLElement).closest('button, label, input')) {
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    soundEngine.playShutterClick();
                    onUploadImage(e.dataTransfer.files[0]);
                  }
                }}
                className="w-full flex flex-col items-center justify-center p-6 sm:p-8 text-center border-2 border-dashed rounded-2xl bg-neutral-950/80 backdrop-blur-xl transition-all shadow-2xl group cursor-pointer"
                style={{
                  borderColor: `${activeGradient.primaryColor}55`,
                  boxShadow: `0 20px 60px -15px ${activeGradient.primaryColor}30`,
                }}
              >
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3 transition-transform group-hover:scale-105 shadow-lg"
                  style={{
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 8px 24px ${activeGradient.primaryColor}50`,
                  }}
                >
                  <Upload className="w-7 h-7 text-white" />
                </div>

                <h3 className="text-base sm:text-xl font-bold text-white font-display mb-1.5">
                  Upload Image or Document to Secure
                </h3>
                <p className="text-xs text-neutral-300 max-w-md mb-4 leading-relaxed">
                  Click anywhere in this space to choose from system files, or drag & drop certificates and photographs.
                </p>

                {/* Separate direct buttons for Computer, Default Image, Certificate, and 4K Photo */}
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    style={{
                      backgroundImage: activeGradient.css,
                      boxShadow: `0 4px 16px ${activeGradient.primaryColor}55`,
                    }}
                    className="px-4 py-2.5 rounded-xl font-semibold text-xs text-white hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-md inline-flex items-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Select Image from Computer</span>
                  </button>

                  {onOpenDefaultImage && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        soundEngine.playLockClick();
                        onOpenDefaultImage('image');
                      }}
                      className="px-4 py-2.5 rounded-xl font-semibold text-xs text-amber-200 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-md inline-flex items-center gap-2"
                    >
                      <Images className="w-4 h-4 text-amber-400" />
                      <span>Image Samples (100 Web)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      soundEngine.playStampSound();
                      if (onOpenDefaultImage) {
                        onOpenDefaultImage('certificate');
                      } else if (onLoadSampleCert) {
                        onLoadSampleCert();
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl font-semibold text-xs text-amber-200 bg-white/10 hover:bg-white/20 border border-amber-400/25 hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-md inline-flex items-center gap-1.5"
                  >
                    <Award className="w-4 h-4 text-amber-400" />
                    <span>Certificate Samples (100)</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      soundEngine.playStampSound();
                      if (onOpenDefaultImage) {
                        onOpenDefaultImage('photo');
                      } else if (onLoadSamplePhoto) {
                        onLoadSamplePhoto();
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl font-semibold text-xs text-cyan-200 bg-white/10 hover:bg-white/20 border border-cyan-400/25 hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-md inline-flex items-center gap-1.5"
                  >
                    <Camera className="w-4 h-4 text-cyan-400" />
                    <span>4K Photo Samples (100)</span>
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileInput}
                />

                <div className="flex items-center gap-3 mt-4 text-[11px] text-neutral-400">
                  <span>PNG, JPG, WEBP, AVIF, SVG up to 50MB</span>
                  <span>•</span>
                  <span>Background Web Worker Engine</span>
                </div>
              </div>

              {/* Workflow Quick-Starters Grid (Utilizing empty space around upload box) */}
              <div className="w-full">
                <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2.5 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span>Or explore with 1-click test assets & workflow hubs:</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {/* 0. Default Image Library */}
                  {onOpenDefaultImage && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playLockClick();
                        onOpenDefaultImage('image');
                      }}
                      className="text-left p-3 rounded-xl bg-neutral-900/60 hover:bg-neutral-800/80 border border-amber-400/35 hover:border-amber-400/70 transition-all cursor-pointer group shadow-sm flex flex-col justify-between backdrop-blur-sm"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1.5 font-bold text-xs text-amber-200 group-hover:text-amber-100">
                            <Images className="w-4 h-4 text-amber-400" />
                            <span>Default Image</span>
                          </div>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-mono font-medium">
                            3 Tabs Library
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-400 leading-snug">
                          Browse Image Samples (100), Certificate Samples (100), and 4K Photos (100) in 3 organized tabs.
                        </p>
                      </div>
                      <span className="text-[10px] text-amber-400/90 font-medium mt-2 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                        Explore Default Image Hub →
                      </span>
                    </button>
                  )}

                  {/* 1. Sample Official Certificate */}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playStampSound();
                      if (onOpenDefaultImage) {
                        onOpenDefaultImage('certificate');
                      } else if (onLoadSampleCert) {
                        onLoadSampleCert();
                      }
                    }}
                    className="text-left p-3 rounded-xl bg-neutral-900/60 hover:bg-neutral-800/80 border border-amber-400/25 hover:border-amber-400/60 transition-all cursor-pointer group shadow-sm flex flex-col justify-between backdrop-blur-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-amber-200 group-hover:text-amber-100">
                          <Award className="w-4 h-4 text-amber-400" />
                          <span>Certificate Samples</span>
                        </div>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300 font-mono font-medium">
                          100 Templates
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 leading-snug">
                        University degree, cybersecurity accreditation, executive leadership, and luxury gold filigree.
                      </p>
                    </div>
                    <span className="text-[10px] text-amber-400/80 font-medium mt-2 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      View Certificate Samples →
                    </span>
                  </button>

                  {/* 2. Sample 4K Photograph */}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playStampSound();
                      if (onOpenDefaultImage) {
                        onOpenDefaultImage('photo');
                      } else if (onLoadSamplePhoto) {
                        onLoadSamplePhoto();
                      }
                    }}
                    className="text-left p-3 rounded-xl bg-neutral-900/60 hover:bg-neutral-800/80 border border-cyan-400/25 hover:border-cyan-400/60 transition-all cursor-pointer group shadow-sm flex flex-col justify-between backdrop-blur-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-cyan-200 group-hover:text-cyan-100">
                          <Camera className="w-4 h-4 text-cyan-400" />
                          <span>4K Photo Samples</span>
                        </div>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-400/15 text-cyan-300 font-mono font-medium">
                          100 UHD Photos
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 leading-snug">
                        Urban skylines, Swiss Alps, cosmic nebulas, macro nature, and modern architecture.
                      </p>
                    </div>
                    <span className="text-[10px] text-cyan-400/80 font-medium mt-2 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      View 4K Photo Samples →
                    </span>
                  </button>

                  {/* 3. 100 Institutional Templates */}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playLockClick();
                      if (onOpenDefaultImage) {
                        onOpenDefaultImage('certificate');
                      } else {
                        onNavigateToMode?.('image');
                      }
                    }}
                    className="text-left p-3 rounded-xl bg-neutral-900/60 hover:bg-neutral-800/80 border border-white/10 hover:border-white/30 transition-all cursor-pointer group shadow-sm flex flex-col justify-between backdrop-blur-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-white group-hover:text-neutral-100">
                          <ShieldCheck className="w-4 h-4 text-rose-400" />
                          <span>100 Templates</span>
                        </div>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-400/15 text-rose-300 font-mono font-medium">
                          Catalog
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 leading-snug">
                        Luxury gold filigree, Swiss modern, academic, executive and cyberpunk certificate shells.
                      </p>
                    </div>
                    <span className="text-[10px] text-rose-400/80 font-medium mt-2 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      Browse 100 Templates →
                    </span>
                  </button>

                  {/* 4. Forensic Steganography Verifier */}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playLockClick();
                      onNavigateToMode?.('verify');
                    }}
                    className="text-left p-3 rounded-xl bg-neutral-900/60 hover:bg-neutral-800/80 border border-emerald-400/25 hover:border-emerald-400/60 transition-all cursor-pointer group shadow-sm flex flex-col justify-between backdrop-blur-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-emerald-200 group-hover:text-emerald-100">
                          <FileSearch className="w-4 h-4 text-emerald-400" />
                          <span>Forensic Verifier</span>
                        </div>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-400/15 text-emerald-300 font-mono font-medium">
                          Auditor
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 leading-snug">
                        Extract 5-sector MKSEC2 LSB bitstreams, test attack resistance, and view ELA heatmaps.
                      </p>
                    </div>
                    <span className="text-[10px] text-emerald-400/80 font-medium mt-2 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      Launch Forensic Verifier →
                    </span>
                  </button>

                  {/* 5. Batch CSV & Scholarship Auditor */}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playLockClick();
                      onNavigateToMode?.('batch');
                    }}
                    className="text-left p-3 rounded-xl bg-neutral-900/60 hover:bg-neutral-800/80 border border-purple-400/25 hover:border-purple-400/60 transition-all cursor-pointer group shadow-sm flex flex-col justify-between backdrop-blur-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-purple-200 group-hover:text-purple-100">
                          <FileSpreadsheet className="w-4 h-4 text-purple-400" />
                          <span>CSV Batch Auditor</span>
                        </div>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-400/15 text-purple-300 font-mono font-medium">
                          Mass Engine
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 leading-snug">
                        Generate hundreds of signed student certificates from CSV or mass-audit scholarship claims.
                      </p>
                    </div>
                    <span className="text-[10px] text-purple-400/80 font-medium mt-2 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      Open Batch Workspace →
                    </span>
                  </button>

                  {/* 6. Hardware Acceleration Status */}
                  <div className="p-3 rounded-xl bg-[#150713]/60 border border-white/5 flex flex-col justify-between text-[11px] text-neutral-400">
                    <div className="flex items-center gap-1.5 font-mono text-emerald-300 font-semibold mb-1">
                      <Cpu className="w-4 h-4 text-emerald-400" />
                      <span>Engine Acceleration</span>
                    </div>
                    <div className="space-y-0.5 font-mono text-[10px]">
                      <div className="flex items-center justify-between text-neutral-300">
                        <span>Web Worker Stego</span>
                        <span className="text-emerald-400">Active</span>
                      </div>
                      <div className="flex items-center justify-between text-neutral-300">
                        <span>Offscreen Matrix Cache</span>
                        <span className="text-amber-400">60 FPS</span>
                      </div>
                      <div className="flex items-center justify-between text-neutral-300">
                        <span>Adversarial AI Shield</span>
                        <span className="text-cyan-400">Armed</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )
        ) : (
          <div
            className="relative transition-transform duration-75 ease-out rounded-xl border bg-[#160913]/90 overflow-hidden shadow-2xl"
            style={{
              transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel})`,
              transformOrigin: 'center center',
              borderColor: `${activeGradient.primaryColor}40`,
              boxShadow: `0 20px 60px -15px ${activeGradient.primaryColor}35`,
            }}
            onDoubleClick={handleCanvasDoubleClick}
            onMouseMove={handleSplitMouseMove}
          >
            {/* Primary Watermarked Canvas */}
            <canvas
              ref={canvasRef}
              data-studio-canvas="true"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              onDoubleClick={handleCanvasDoubleClick}
              className={`max-w-full max-h-[75vh] object-contain block select-none ${
                isSpaceHeld
                  ? isPanning
                    ? 'cursor-grabbing'
                    : 'cursor-grab'
                  : activeTool === 'split'
                  ? 'cursor-ew-resize'
                  : activeTool === 'loupe'
                  ? 'cursor-crosshair'
                  : positionConfig.tiled
                  ? 'cursor-default'
                  : 'cursor-grab active:cursor-grabbing'
              }`}
            />

            {/* Hidden Raw Base Image Canvas for Split Comparison */}
            <canvas ref={rawBaseCanvasRef} className="hidden" />

            {/* Before / After Split-Screen Interactive Overlay */}
            {activeTool === 'split' && (
              <>
                {/* 1. Left Pinned Badge: ORIGINAL (RAW) */}
                <div className="absolute top-3 left-3 z-30 bg-blue-950/90 text-cyan-300 border border-cyan-400/40 px-2.5 py-1 rounded-md text-[11px] font-mono font-bold flex items-center gap-1.5 shadow-xl backdrop-blur-md pointer-events-none">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                  <span>LEFT: ORIGINAL (RAW UNTOUCHED)</span>
                </div>

                {/* 2. Right Pinned Badge: WATERMARKED (PROTECTED) */}
                <div className="absolute top-3 right-3 z-30 bg-amber-950/90 text-amber-300 border border-amber-400/40 px-2.5 py-1 rounded-md text-[11px] font-mono font-bold flex items-center gap-1.5 shadow-xl backdrop-blur-md pointer-events-none">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  <span>RIGHT: PROTECTED (WATERMARKED)</span>
                </div>

                {/* 3. Pristine Raw Image Layer Clipped from 0 to splitPercent */}
                <div
                  className="absolute inset-0 pointer-events-none overflow-hidden"
                  style={{
                    clipPath: `polygon(0 0, ${splitPercent}% 0, ${splitPercent}% 100%, 0 100%)`,
                  }}
                >
                  <img
                    src={baseImage.src}
                    alt="Original Raw Base"
                    className="w-full h-full object-contain block"
                  />
                </div>

                {/* 4. Draggable Center Split Dividing Bar */}
                <div
                  className="absolute top-0 bottom-0 z-30 cursor-ew-resize flex items-center justify-center pointer-events-auto"
                  style={{ left: `${splitPercent}%`, transform: 'translateX(-50%)' }}
                  onMouseDown={() => setIsDraggingSplit(true)}
                >
                  {/* Vertical Divider Line */}
                  <div className="w-0.5 h-full bg-white shadow-2xl" />

                  {/* Tactical Divider Badge */}
                  <div
                    className="absolute px-2.5 py-1 rounded-full bg-neutral-950/95 border-2 border-white flex items-center gap-1.5 text-white shadow-2xl whitespace-nowrap transition-transform hover:scale-110 active:scale-95"
                    style={{ boxShadow: '0 0 18px rgba(255, 255, 255, 0.7)' }}
                  >
                    <span className="text-[10px] font-black text-cyan-400">RAW</span>
                    <span className="text-[9px] font-mono font-bold text-neutral-400">|</span>
                    <span className="text-[9px] font-mono font-bold text-neutral-200">
                      {Math.round(splitPercent)}%
                    </span>
                    <span className="text-[9px] font-mono font-bold text-neutral-400">|</span>
                    <span className="text-[10px] font-black text-amber-400">PROTECTED</span>
                  </div>
                </div>
              </>
            )}

            {/* Corner Remove Image Trash Button */}
            {onClearImage && (
              <button
                onClick={() => {
                  soundEngine.playStampSound();
                  onClearImage();
                }}
                title="Remove image and return to upload screen"
                className="absolute top-2.5 right-2.5 p-2 bg-black/75 hover:bg-rose-600/90 text-neutral-300 hover:text-white rounded-lg border border-white/20 backdrop-blur-md transition-all shadow-xl cursor-pointer z-20 group"
              >
                <Trash2 className="w-4 h-4 transition-transform group-hover:scale-110" />
              </button>
            )}

            {/* Interactive C2PA "CR" Credentials Button */}
            {(forensics?.showC2paBadge || forensics?.enableC2paCredentials) && onOpenC2paInspector && (
              <button
                onClick={() => {
                  soundEngine.playLockClick();
                  onOpenC2paInspector();
                }}
                title="Inspect C2PA Content Credentials Manifest & Digital Signatures"
                className={`absolute top-2.5 z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#140813]/90 hover:bg-[#200c1e] text-white border backdrop-blur-md transition-all shadow-xl cursor-pointer hover:scale-105 active:scale-95 ${
                  onClearImage ? 'right-12' : 'right-2.5'
                }`}
                style={{
                  borderColor: `${activeGradient.primaryColor}55`,
                  boxShadow: `0 8px 24px -4px ${activeGradient.primaryColor}40`,
                }}
              >
                <div
                  className="w-4 h-4 rounded font-black text-[9px] flex items-center justify-center font-mono text-white shadow-xs"
                  style={{ backgroundImage: activeGradient.css }}
                >
                  CR
                </div>
                <span
                  className="text-[11px] font-semibold tracking-tight"
                  style={{ color: activeGradient.secondaryColor }}
                >
                  Credentials
                </span>
              </button>
            )}

            {/* Floating hint for drag & drop repositioning */}
            {!positionConfig.tiled && activeTool === 'none' && (
              <div
                className="absolute bottom-2 left-2 bg-[#1c0a16]/90 backdrop-blur-md border px-2.5 py-1 rounded-lg text-[11px] flex items-center gap-1.5 pointer-events-none shadow-lg"
                style={{
                  borderColor: `${activeGradient.primaryColor}40`,
                  color: activeGradient.secondaryColor,
                }}
              >
                <Move className="w-3 h-3" style={{ color: activeGradient.secondaryColor }} />
                <span className="font-medium">Drag to reposition watermark</span>
              </div>
            )}

            {/* Secondary Floating Stamped Micro-Badges & Date Badges (Double-click to drop) */}
            {floatingStamps.map((stamp) => (
              <div
                key={stamp.id}
                className="absolute z-20 group cursor-move select-none animate-in fade-in zoom-in-95 duration-150"
                style={{
                  left: `${stamp.xPercent}%`,
                  top: `${stamp.yPercent}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <div
                  className="px-2.5 py-1 rounded-full border shadow-xl flex items-center gap-1.5 backdrop-blur-md transition-transform group-hover:scale-105"
                  style={{
                    backgroundColor: `rgba(18, 7, 16, ${stamp.bgOpacity})`,
                    borderColor: `${activeGradient.primaryColor}80`,
                    color: stamp.color,
                  }}
                >
                  <Stamp className="w-3 h-3 text-amber-400" />
                  <span className="text-[10px] font-mono font-bold tracking-tight">
                    {stamp.text}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFloatingStamps((prev) => prev.filter((s) => s.id !== stamp.id));
                      soundEngine.playLockClick();
                    }}
                    className="ml-1 opacity-60 hover:opacity-100 hover:text-rose-400 p-0.5 rounded cursor-pointer transition-opacity"
                    title="Remove secondary stamp"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Floating 400% Zoom Loupe HUD Lens - Zero lag 120 FPS hardware accelerated */}
      <div
        ref={loupeHUDRef}
        className="fixed pointer-events-none z-50 -translate-x-1/2 -translate-y-1/2"
        style={{
          display: 'none',
          left: 0,
          top: 0,
          willChange: 'transform, left, top',
        }}
      >
        {/* Tactical Metadata HUD Tag floating beside lens */}
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-black/95 border border-amber-400/80 backdrop-blur-xl text-[10px] font-mono text-amber-300 flex items-center gap-2 shadow-2xl whitespace-nowrap">
          <span className="font-bold text-amber-400">400% LOUPE</span>
          <span>·</span>
          <span ref={loupeCoordsRef} className="text-white font-bold">X:0 Y:0</span>
          <span>·</span>
          <div className="flex items-center gap-1.5">
            <span
              ref={loupeColorSwatchRef}
              className="w-2.5 h-2.5 rounded-full border border-white/60 shadow-xs"
              style={{ backgroundColor: '#000000' }}
            />
            <span ref={loupeColorTextRef} className="text-white font-mono font-bold">
              #000000
            </span>
          </div>
          <span>·</span>
          <span className="text-[9px] bg-amber-400 text-neutral-950 px-1.5 py-0.5 rounded font-sans font-bold shadow-xs">
            1-Click Copy
          </span>
        </div>

        {/* Floating Copied Toast confirmation right beside lens */}
        {copyNotification && (
          <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-emerald-500 text-neutral-950 font-bold text-xs shadow-2xl flex items-center gap-1.5 whitespace-nowrap animate-in fade-in zoom-in-95 duration-150">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
            <span>{copyNotification}</span>
          </div>
        )}

        {/* Circular Glass Loupe Lens Container */}
        <div
          className="w-48 h-48 rounded-full border-4 border-amber-400/80 bg-neutral-950 overflow-hidden relative shadow-2xl"
          style={{
            boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.9), 0 0 25px rgba(245, 158, 11, 0.45)',
          }}
        >
          {/* Direct Canvas Blit - Zero toDataURL lag */}
          <canvas
            ref={loupeCanvasRef}
            width={192}
            height={192}
            className="w-full h-full block"
            style={{ imageRendering: 'pixelated' }}
          />

          {/* Tactical Crosshairs & Alignment Reticle */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            {/* Horizontal line */}
            <div className="w-full h-px bg-amber-400/50" />
            {/* Vertical line */}
            <div className="h-full w-px bg-amber-400/50 absolute" />
            {/* Center target circle */}
            <div className="w-4 h-4 rounded-full border border-amber-300/80 absolute shadow-xs" />
          </div>

          {/* Glass Curvature Specular Sheen */}
          <div
            className="absolute inset-0 pointer-events-none rounded-full"
            style={{
              background:
                'radial-gradient(circle at 35% 30%, rgba(255, 255, 255, 0.3) 0%, transparent 60%)',
            }}
          />
        </div>
      </div>

      {/* Keyboard Shortcuts Reference Modal */}
      {isShortcutsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
          <div className="bg-[#140813] border border-white/20 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
              <div className="flex items-center gap-2.5">
                <Keyboard className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-base text-white font-display">Keyboard Power Shortcuts</h3>
              </div>
              <button
                onClick={() => setIsShortcutsOpen(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                <span className="text-neutral-300">Pan Canvas</span>
                <span className="px-2 py-0.5 rounded bg-black/60 font-mono text-amber-300 border border-white/20 font-bold">Space + Drag</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                <span className="text-neutral-300">Drop Stamp / Date</span>
                <span className="px-2 py-0.5 rounded bg-black/60 font-mono text-amber-300 border border-white/20 font-bold">Double-Click</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                <span className="text-neutral-300">Quadrant Snapping</span>
                <span className="px-2 py-0.5 rounded bg-black/60 font-mono text-amber-300 border border-white/20 font-bold">1 - 9 Keys</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                <span className="text-neutral-300">Instant Quick-Export</span>
                <span className="px-2 py-0.5 rounded bg-black/60 font-mono text-amber-300 border border-white/20 font-bold">Cmd/Ctrl + E</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                <span className="text-neutral-300">Undo / Redo</span>
                <span className="px-2 py-0.5 rounded bg-black/60 font-mono text-amber-300 border border-white/20 font-bold">Cmd/Ctrl + Z / Y</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                <span className="text-neutral-300">400% Loupe Tool</span>
                <span className="px-2 py-0.5 rounded bg-black/60 font-mono text-amber-300 border border-white/20 font-bold">L Key</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                <span className="text-neutral-300">Before/After Split</span>
                <span className="px-2 py-0.5 rounded bg-black/60 font-mono text-amber-300 border border-white/20 font-bold">S Key</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                <span className="text-neutral-300">Cycle Metallic Foil</span>
                <span className="px-2 py-0.5 rounded bg-black/60 font-mono text-amber-300 border border-white/20 font-bold">F Key</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                <span className="text-neutral-300">Reset View Fit</span>
                <span className="px-2 py-0.5 rounded bg-black/60 font-mono text-amber-300 border border-white/20 font-bold">0 Key</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                <span className="text-neutral-300">Zoom In / Out</span>
                <span className="px-2 py-0.5 rounded bg-black/60 font-mono text-amber-300 border border-white/20 font-bold">+ / - Keys</span>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-white/10 flex justify-end">
              <button
                onClick={() => setIsShortcutsOpen(false)}
                className="px-4 py-1.5 rounded-xl bg-white text-neutral-950 font-semibold text-xs cursor-pointer hover:bg-neutral-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
