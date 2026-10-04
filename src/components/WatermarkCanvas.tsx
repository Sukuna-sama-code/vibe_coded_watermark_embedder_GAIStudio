import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  TextWatermarkConfig,
  LogoWatermarkConfig,
  PositionConfig,
  ForensicSecurityConfig,
  WatermarkType,
} from '../types';
import { renderWatermarkOnCanvas } from '../engine/watermarkEngine';
import { ZoomIn, ZoomOut, Maximize2, Move, Grid, Upload } from 'lucide-react';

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
  exportCanvasRef?: React.RefObject<HTMLCanvasElement | null>;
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
  exportCanvasRef,
}) => {
  const internalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [initialOffsets, setInitialOffsets] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const canvasRef = exportCanvasRef || internalCanvasRef;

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
    });
  }, [
    baseImage,
    watermarkType,
    textConfig,
    logoConfig,
    positionConfig,
    forensics,
    customLogoImage,
    canvasRef,
  ]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  // Drag interaction to position watermark interactively on canvas
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (positionConfig.tiled) return; // Not draggable in tiled mode
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    setInitialOffsets({ x: positionConfig.offsetX, y: positionConfig.offsetY });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const deltaX = ((e.clientX - dragStart.x) / rect.width) * 100;
    const deltaY = ((e.clientY - dragStart.y) / rect.height) * 100;

    const newOffsetX = Math.max(-50, Math.min(50, initialOffsets.x + deltaX));
    const newOffsetY = Math.max(-50, Math.min(50, initialOffsets.y + deltaY));

    onUpdatePosition({
      anchor: 'custom',
      offsetX: Math.round(newOffsetX * 10) / 10,
      offsetY: Math.round(newOffsetY * 10) / 10,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onUploadImage(e.target.files[0]);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-neutral-950 overflow-hidden relative">
      {/* Top canvas toolbar */}
      <div className="h-10 border-b border-neutral-800 bg-neutral-900/60 px-4 flex items-center justify-between text-xs text-neutral-400 select-none">
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 px-2 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-cyan-400" />
            <span>Upload Image</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileInput}
            />
          </label>

          <span className="text-neutral-600">|</span>

          {baseImage && (
            <div className="flex items-center gap-2 font-mono tabular-nums text-neutral-300">
              <span>{baseImage.naturalWidth} × {baseImage.naturalHeight} px</span>
              <span className="text-neutral-600">·</span>
              <span>{(baseImage.naturalWidth / baseImage.naturalHeight).toFixed(2)}:1</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Grid overlay toggle */}
          <button
            onClick={() => setShowGrid(!showGrid)}
            title="Toggle alignment grid"
            className={`p-1.5 rounded transition-colors ${
              showGrid ? 'bg-cyan-500/20 text-cyan-400' : 'hover:bg-neutral-800 text-neutral-400'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
          </button>

          {/* Zoom controls */}
          <button
            onClick={() => setZoomLevel((z) => Math.max(0.5, z - 0.25))}
            title="Zoom Out"
            className="p-1.5 hover:bg-neutral-800 rounded text-neutral-400 hover:text-white"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono tabular-nums text-neutral-300 w-12 text-center">
            {Math.round(zoomLevel * 100)}%
          </span>
          <button
            onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.25))}
            title="Zoom In"
            className="p-1.5 hover:bg-neutral-800 rounded text-neutral-400 hover:text-white"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoomLevel(1)}
            title="Reset Zoom (Fit)"
            className="p-1.5 hover:bg-neutral-800 rounded text-neutral-400 hover:text-white"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Canvas Viewport Area */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto flex items-center justify-center p-6 bg-radial from-neutral-900 to-neutral-950 relative"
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

        <div
          className="relative transition-transform duration-75 ease-out shadow-2xl rounded-sm border border-neutral-800 bg-neutral-900"
          style={{
            transform: `scale(${zoomLevel})`,
            transformOrigin: 'center center',
          }}
        >
          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            className={`max-w-full max-h-[75vh] object-contain block select-none ${
              positionConfig.tiled ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
            }`}
          />

          {/* Floating hint for drag & drop */}
          {!positionConfig.tiled && (
            <div className="absolute bottom-2 left-2 bg-neutral-900/80 backdrop-blur-sm border border-neutral-700 px-2 py-1 rounded text-[11px] text-neutral-300 flex items-center gap-1.5 pointer-events-none opacity-80">
              <Move className="w-3 h-3 text-cyan-400" />
              <span>Drag to reposition watermark</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
