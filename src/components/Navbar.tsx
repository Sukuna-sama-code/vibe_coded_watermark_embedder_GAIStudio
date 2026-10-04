import React from 'react';
import { MediaMode } from '../types';
import { ShieldCheck, Image as ImageIcon, Video, FileSearch, Layers, Code, Download } from 'lucide-react';

interface NavbarProps {
  currentMode: MediaMode;
  onSelectMode: (mode: MediaMode) => void;
  onOpenExport: () => void;
  onLoadSampleCert: () => void;
  onLoadSamplePhoto: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentMode,
  onSelectMode,
  onOpenExport,
  onLoadSampleCert,
  onLoadSamplePhoto,
}) => {
  return (
    <header className="h-14 border-b border-neutral-800 bg-neutral-900/90 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between z-30 sticky top-0 shrink-0">
      {/* Zone 1: Single text element wordmark */}
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <a href="#" className="text-base font-bold tracking-tight text-white font-display">
          MarkSecure Studio
        </a>
      </div>

      {/* Zone 2: Navigation modes */}
      <nav className="hidden md:flex items-center gap-1 bg-neutral-950/60 border border-neutral-800 p-1 rounded-xl">
        <button
          onClick={() => onSelectMode('image')}
          className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            currentMode === 'image'
              ? 'bg-neutral-800 text-cyan-400 shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          Image Studio
        </button>

        <button
          onClick={() => onSelectMode('video')}
          className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            currentMode === 'video'
              ? 'bg-neutral-800 text-cyan-400 shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Video className="w-3.5 h-3.5" />
          Video Watermark
        </button>

        <button
          onClick={() => onSelectMode('verify')}
          className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            currentMode === 'verify'
              ? 'bg-neutral-800 text-cyan-400 shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <FileSearch className="w-3.5 h-3.5" />
          Verify Forensics
        </button>

        <button
          onClick={() => onSelectMode('batch')}
          className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            currentMode === 'batch'
              ? 'bg-neutral-800 text-cyan-400 shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Batch Engine
        </button>

        <button
          onClick={() => onSelectMode('code')}
          className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            currentMode === 'code'
              ? 'bg-neutral-800 text-cyan-400 shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Code className="w-3.5 h-3.5" />
          Streamlit Code
        </button>
      </nav>

      {/* Zone 3: 1-2 primary actions */}
      <div className="flex items-center gap-2">
        <div className="hidden lg:flex items-center gap-1.5 text-xs">
          <button
            onClick={onLoadSampleCert}
            className="px-2.5 py-1.5 text-neutral-300 hover:text-white bg-neutral-800/80 hover:bg-neutral-800 rounded-lg border border-neutral-700/60 transition-colors"
          >
            Certificate Sample
          </button>
          <button
            onClick={onLoadSamplePhoto}
            className="px-2.5 py-1.5 text-neutral-300 hover:text-white bg-neutral-800/80 hover:bg-neutral-800 rounded-lg border border-neutral-700/60 transition-colors"
          >
            Photo Sample
          </button>
        </div>

        <button
          onClick={onOpenExport}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-500 rounded-lg transition-colors shadow-sm"
        >
          <Download className="w-3.5 h-3.5" />
          Export Media
        </button>
      </div>
    </header>
  );
};
