import React from 'react';
import {
  X,
  ShieldCheck,
  Sparkles,
  QrCode,
  FileCheck,
  Layers,
  Video,
  Code,
  ArrowRight,
  Bot,
  Award,
} from 'lucide-react';
import { MediaMode } from '../types';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToMode: (mode: MediaMode) => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({
  isOpen,
  onClose,
  onNavigateToMode,
}) => {
  if (!isOpen) return null;

  const handleNavigate = (mode: MediaMode) => {
    onNavigateToMode(mode);
    onClose();
  };

  const featureCards: {
    mode: MediaMode;
    title: string;
    icon: React.ReactNode;
    color: string;
    badgeColor: string;
    description: string;
    buttonText: string;
  }[] = [
    {
      mode: 'image',
      title: 'Certificate & Image Studio',
      icon: <FileCheck className="w-4 h-4 text-cyan-400" />,
      color: 'border-cyan-500/30 hover:border-cyan-400 hover:bg-cyan-950/20',
      badgeColor: 'text-cyan-400 group-hover:text-cyan-300',
      description:
        'Upload your certificate or photo. Customize dynamic tags {name}, {cert_id}, {date}, font, opacity, rotation, and logos with drag-and-drop.',
      buttonText: 'Open Image Studio',
    },
    {
      mode: 'templates',
      title: '100 Certificate Templates',
      icon: <Award className="w-4 h-4 text-amber-400" />,
      color: 'border-amber-500/30 hover:border-amber-400 hover:bg-amber-950/20',
      badgeColor: 'text-amber-400 group-hover:text-amber-300',
      description:
        'Choose from 100 diverse professional certificate templates. Edit recipient, credentials & signatures freely while keeping authentic borders and frames locked.',
      buttonText: 'Browse 100 Templates',
    },
    {
      mode: 'verify',
      title: 'QR & Forensic Steganography',
      icon: <QrCode className="w-4 h-4 text-emerald-400" />,
      color: 'border-emerald-500/30 hover:border-emerald-400 hover:bg-emerald-950/20',
      badgeColor: 'text-emerald-400 group-hover:text-emerald-300',
      description:
        'Scan pixel bitstreams for invisible LSB signatures, verify cryptographic hashes, and test the anti-remover attack simulators with live audit scores.',
      buttonText: 'Open Forensic Verifier',
    },
    {
      mode: 'video',
      title: 'Video Studio & Animation',
      icon: <Video className="w-4 h-4 text-purple-400" />,
      color: 'border-purple-500/30 hover:border-purple-400 hover:bg-purple-950/20',
      badgeColor: 'text-purple-400 group-hover:text-purple-300',
      description:
        'Overlay dynamic watermarks onto MP4/WebM videos with bouncing floating trajectories, dynamic tags {date}, {org}, and instant video recording.',
      buttonText: 'Open Video Studio',
    },
    {
      mode: 'batch',
      title: 'Scholarship Batch Auditor & Mass Engine',
      icon: <Layers className="w-4 h-4 text-amber-400" />,
      color: 'border-amber-500/30 hover:border-amber-400 hover:bg-amber-950/20',
      badgeColor: 'text-amber-400 group-hover:text-amber-300',
      description:
        'Audit batches of student certificates simultaneously for scholarships against tampering, AI inpainting, and counterfeit forgeries with CSV export, or mass stamp watermarks with ZIP download.',
      buttonText: 'Open Batch Auditor',
    },
    {
      mode: 'ai',
      title: 'Gemini AI Intelligence Hub',
      icon: <Sparkles className="w-4 h-4 text-rose-400" />,
      color: 'border-rose-500/30 hover:border-rose-400 hover:bg-rose-950/20',
      badgeColor: 'text-rose-400 group-hover:text-rose-300',
      description:
        'Consult Gemini 3.5 AI on forensic legal compliance, search grounding for C2PA provenance laws, or converse using neural voice synthesis.',
      buttonText: 'Launch Gemini AI Hub',
    },
    {
      mode: 'code',
      title: 'Streamlit & Python Exporter',
      icon: <Code className="w-4 h-4 text-blue-400" />,
      color: 'border-blue-500/30 hover:border-blue-400 hover:bg-blue-950/20',
      badgeColor: 'text-blue-400 group-hover:text-blue-300',
      description:
        'Generate and copy production-ready Python code with OpenCV, PIL, and MoviePy to run batch watermarking directly in your Streamlit backends.',
      buttonText: 'View Python Code',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center pt-12 sm:pt-16 p-4">
      <div
        className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in slide-in-from-top-4 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-white font-display">
                MarkSecure Studio — Interactive Feature Navigator
              </h2>
              <p className="text-[11px] text-neutral-400">
                Click any feature below to immediately jump to its dedicated tab
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
            title="Close popup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content: Interactive Feature Buttons */}
        <div className="p-6 space-y-3.5 max-h-[75vh] overflow-y-auto text-xs text-neutral-300">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {featureCards.map((card) => (
              <button
                key={card.mode}
                onClick={() => handleNavigate(card.mode)}
                className={`p-3.5 rounded-xl bg-neutral-950/70 border text-left transition-all duration-200 flex flex-col justify-between group cursor-pointer shadow-sm hover:scale-[1.02] active:scale-[0.98] ${card.color}`}
              >
                <div className="space-y-1.5 mb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold text-xs text-white">
                      {card.icon}
                      <span>{card.title}</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-neutral-400 leading-relaxed group-hover:text-neutral-300 transition-colors">
                    {card.description}
                  </p>
                </div>

                <div
                  className={`flex items-center justify-between pt-2 border-t border-white/5 text-[11px] font-semibold ${card.badgeColor}`}
                >
                  <span>{card.buttonText}</span>
                  <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            ))}
          </div>

          {/* Advanced Uniqueness Suite Notice */}
          <div className="p-3.5 rounded-xl bg-gradient-to-br from-indigo-950/40 via-purple-950/20 to-black/60 border border-indigo-500/30 space-y-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-400 shrink-0" />
              <span className="font-bold text-xs text-indigo-200">
                Cutting-Edge Uniqueness & Academic Defense Suite
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] text-neutral-300">
              <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-1">
                <span className="font-bold text-cyan-300 block">1. AI Inpainting Placement</span>
                <p className="text-neutral-400 leading-relaxed">
                  Calculates Sobel gradients & Shannon entropy to auto-anchor marks over complex texture zones where AI inpainters cause catastrophic distortion.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-1">
                <span className="font-bold text-amber-300 block">2. Forensic Honeytokens</span>
                <p className="text-neutral-400 leading-relaxed">
                  Deploys zero-width Unicode canaries and decoy tripwires that alert you when certificates are scraped or metadata is stripped.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-1">
                <span className="font-bold text-emerald-300 block">3. C2PA v1.3 Provenance</span>
                <p className="text-neutral-400 leading-relaxed">
                  Coalition for Content Provenance standards with digital signatures, assertion manifests, and interactive &ldquo;CR&rdquo; credentials badge.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-1">
                <span className="font-bold text-rose-300 block">4. Dual-Layer Poisoning (NeurIPS &apos;24)</span>
                <p className="text-neutral-400 leading-relaxed">
                  Direct algorithmic defense against generative diffusion erasure with bounded ℓ∞ phase perturbations that disrupt diffusion score functions.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-neutral-950/80 border-t border-neutral-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-white bg-neutral-800 hover:bg-neutral-700 rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
