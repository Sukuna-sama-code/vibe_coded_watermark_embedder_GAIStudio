import React, { useState } from 'react';
import { X, Download, ShieldCheck, FileImage } from 'lucide-react';
import { WebGradient } from '../engine/webGradients';
import { soundEngine } from '../engine/soundEngine';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  recipientName: string;
  certId: string;
  activeGradient: WebGradient;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  canvasRef,
  recipientName,
  certId,
  activeGradient,
}) => {
  const [format, setFormat] = useState<'png' | 'jpeg' | 'webp'>('png');
  const [quality, setQuality] = useState<number>(0.95);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    soundEngine.playShutterClick();
    setIsExporting(true);
    const mime = format === 'png' ? 'image/png' : format === 'jpeg' ? 'image/jpeg' : 'image/webp';
    const dataUrl = canvas.toDataURL(mime, quality);

    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `MarkSecure_${certId || 'Watermarked'}.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    soundEngine.playPassSound();
    setIsExporting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className="bg-[#140812] border rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150"
        style={{
          borderColor: `${activeGradient.primaryColor}35`,
          boxShadow: `0 20px 60px -15px ${activeGradient.primaryColor}35`,
        }}
      >
        {/* Dynamic Theme Ribbon */}
        <div className="h-[2.5px] w-full" style={{ backgroundImage: activeGradient.css }} />

        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileImage className="w-4 h-4" style={{ color: activeGradient.secondaryColor }} />
            <span className="font-bold text-sm text-white font-display">Export Watermarked Media</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs text-neutral-300">
          <div>
            <label className="block text-neutral-400 font-medium mb-1.5">File Format</label>
            <div className="grid grid-cols-3 gap-2">
              {(['png', 'jpeg', 'webp'] as const).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setFormat(fmt)}
                  style={
                    format === fmt
                      ? {
                          backgroundImage: activeGradient.css,
                          color: '#fff',
                          boxShadow: `0 2px 10px ${activeGradient.primaryColor}40`,
                        }
                      : {}
                  }
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold uppercase transition-all cursor-pointer ${
                    format === fmt
                      ? 'shadow-sm border-transparent'
                      : 'bg-white/5 border-white/10 text-neutral-400 hover:border-white/20 hover:text-white'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
            {format === 'png' && (
              <p className="text-[11px] text-neutral-500 mt-1">
                PNG format preserves lossless LSB steganographic bits completely.
              </p>
            )}
          </div>

          {format !== 'png' && (
            <div>
              <div className="flex justify-between text-neutral-400 mb-1">
                <span>Compression Quality</span>
                <span className="font-mono tabular-nums">{Math.round(quality * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.6"
                max="1.0"
                step="0.05"
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full"
              />
            </div>
          )}

          <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-1.5 font-mono text-[11px]">
            <div className="flex justify-between">
              <span className="text-neutral-500">Target ID:</span>
              <span className="text-white font-medium">{certId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Recipient:</span>
              <span className="text-neutral-200">{recipientName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Integrity:</span>
              <span className="flex items-center gap-1 font-medium" style={{ color: activeGradient.secondaryColor }}>
                <ShieldCheck className="w-3 h-3" />
                Forensic Header Ready
              </span>
            </div>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-white/10 bg-[#10050d] flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleDownload}
            disabled={isExporting}
            style={{
              backgroundImage: activeGradient.css,
              boxShadow: `0 4px 16px ${activeGradient.primaryColor}55`,
            }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg transition-all hover:scale-[1.02] active:scale-[0.98] shadow-md disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download High-Res File</span>
          </button>
        </div>
      </div>
    </div>
  );
};
