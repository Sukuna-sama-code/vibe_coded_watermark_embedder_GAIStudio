import React, { useState } from 'react';
import { X, Download, ShieldCheck, FileImage } from 'lucide-react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  recipientName: string;
  certId: string;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  canvasRef,
  recipientName,
  certId,
}) => {
  const [format, setFormat] = useState<'png' | 'jpeg' | 'webp'>('png');
  const [quality, setQuality] = useState<number>(0.95);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setIsExporting(true);
    const mime = format === 'png' ? 'image/png' : format === 'jpeg' ? 'image/jpeg' : 'image/webp';
    const dataUrl = canvas.toDataURL(mime, quality);

    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `MarkSecure_${certId || 'Watermarked'}.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setIsExporting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileImage className="w-4 h-4 text-cyan-400" />
            <span className="font-bold text-sm text-white font-display">Export Watermarked Media</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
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
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold uppercase transition-colors ${
                    format === fmt
                      ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                      : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:border-neutral-700'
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

          <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 space-y-1.5 font-mono text-[11px]">
            <div className="flex justify-between">
              <span className="text-neutral-500">Target ID:</span>
              <span className="text-cyan-400">{certId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Recipient:</span>
              <span className="text-neutral-200">{recipientName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Integrity:</span>
              <span className="text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Forensic Header Ready
              </span>
            </div>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-neutral-800 bg-neutral-950/60 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-neutral-400 hover:text-white rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleDownload}
            disabled={isExporting}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-500 rounded-lg transition-colors shadow-sm disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download High-Res File</span>
          </button>
        </div>
      </div>
    </div>
  );
};
