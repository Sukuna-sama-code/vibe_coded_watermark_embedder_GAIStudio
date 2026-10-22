import React, { useState, useRef } from 'react';
import { X, Upload, ShieldCheck, RefreshCw, Check, Globe, Layout, Sparkles } from 'lucide-react';

interface BrandLogoModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCustomLogo: string | null;
  onSaveLogo: (dataUrl: string, applyToWatermark: boolean) => void;
  onResetLogo: () => void;
}

export const BrandLogoModal: React.FC<BrandLogoModalProps> = ({
  isOpen,
  onClose,
  currentCustomLogo,
  onSaveLogo,
  onResetLogo,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentCustomLogo);
  const [applyToWatermark, setApplyToWatermark] = useState<boolean>(true);
  const [isSavedNotice, setIsSavedNotice] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setPreviewUrl(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApply = () => {
    if (previewUrl) {
      onSaveLogo(previewUrl, applyToWatermark);
      setIsSavedNotice(true);
      setTimeout(() => {
        setIsSavedNotice(false);
        onClose();
      }, 700);
    }
  };

  const handleReset = () => {
    onResetLogo();
    setPreviewUrl(null);
    setIsSavedNotice(true);
    setTimeout(() => {
      setIsSavedNotice(false);
      onClose();
    }, 500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-20 p-4">
      <div 
        className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-white font-display">Upload Website & Tab Logo</h2>
              <p className="text-[11px] text-neutral-400">Change the top header logo and browser tab favicon</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 text-xs text-neutral-300">
          {/* File Upload Box */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-neutral-700 hover:border-cyan-500/60 bg-neutral-950/60 hover:bg-neutral-950 rounded-xl p-6 text-center cursor-pointer transition-all group"
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/png,image/jpeg,image/svg+xml,image/webp,image/x-icon"
              className="hidden"
            />
            <div className="w-12 h-12 mx-auto rounded-full bg-cyan-500/10 border border-cyan-500/20 group-hover:border-cyan-500/50 flex items-center justify-center text-cyan-400 mb-3 transition-colors">
              <Upload className="w-5 h-5 group-hover:scale-110 transition-transform" />
            </div>
            <p className="font-semibold text-white text-xs mb-1">
              Click to select or drop your new logo file
            </p>
            <p className="text-[11px] text-neutral-500">
              Supports PNG, SVG, JPG, WebP, or ICO (recommended square 1:1 or transparent PNG)
            </p>
          </div>

          {/* Live Preview section */}
          <div className="space-y-3">
            <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block">
              Where this logo appears:
            </span>

            {/* Mockup 1: Chrome Browser Tab preview */}
            <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
                <Globe className="w-3.5 h-3.5 text-cyan-400" />
                <span>Browser Tab (at the top of your screen)</span>
              </div>
              <div className="bg-neutral-900 border border-neutral-800 rounded-t-lg p-2 flex items-center gap-2 max-w-xs shadow-inner">
                <div className="w-4 h-4 rounded overflow-hidden flex items-center justify-center shrink-0 bg-neutral-800">
                  <img
                    src={previewUrl || '/favicon.png'}
                    alt="Tab icon preview"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="text-[11px] text-neutral-200 truncate font-medium">
                  MarkSecure Studio — Media W...
                </span>
                <X className="w-3 h-3 text-neutral-500 ml-auto shrink-0" />
              </div>
            </div>

            {/* Mockup 2: Header Brand preview */}
            <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
                <Layout className="w-3.5 h-3.5 text-cyan-400" />
                <span>Top Website Header (top-left bar)</span>
              </div>
              <div className="flex items-center gap-2.5 bg-neutral-900/80 border border-neutral-800 px-3 py-2 rounded-lg">
                <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-cyan-500/40 flex items-center justify-center overflow-hidden shrink-0">
                  <img
                    src={previewUrl || '/favicon.png'}
                    alt="Header logo preview"
                    className="w-full h-full object-cover rounded-md"
                  />
                </div>
                <span className="text-sm font-bold text-white font-display">MarkSecure Studio</span>
              </div>
            </div>
          </div>

          {/* Options */}
          <div className="p-3.5 rounded-xl bg-neutral-950/40 border border-neutral-800/80 space-y-2.5">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={applyToWatermark}
                onChange={(e) => setApplyToWatermark(e.target.checked)}
                className="w-4 h-4 rounded border-neutral-700 bg-neutral-900 text-cyan-500 focus:ring-cyan-500 focus:ring-offset-neutral-900"
              />
              <span className="text-xs text-neutral-300">
                Also set as active watermark logo in Image Studio
              </span>
            </label>
          </div>

          {/* Developer / Project info */}
          <div className="text-[11px] text-neutral-500 bg-neutral-950/40 border border-neutral-800/50 p-2.5 rounded-lg flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
            <span>
              Your uploaded logo is saved locally and updates your browser tab instantly. To make it permanent in code, replace <code className="text-neutral-400">/public/favicon.svg</code>.
            </span>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 bg-neutral-950/90 border-t border-neutral-800 flex items-center justify-between">
          <button
            onClick={handleReset}
            disabled={!previewUrl && !currentCustomLogo}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-400 hover:text-neutral-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset to Default Shield
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium text-neutral-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleApply}
              disabled={!previewUrl}
              className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                isSavedNotice
                  ? 'bg-emerald-600 text-white'
                  : 'bg-cyan-600 hover:bg-cyan-500 text-white disabled:opacity-40 disabled:cursor-not-allowed'
              }`}
            >
              {isSavedNotice ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Applied!
                </>
              ) : (
                'Save & Apply Logo'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
