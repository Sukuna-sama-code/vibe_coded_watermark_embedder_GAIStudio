import React from 'react';
import { C2paManifestData } from '../types';
import { downloadC2paManifestFile } from '../engine/c2paEngine';
import { WebGradient } from '../engine/webGradients';
import {
  ShieldCheck,
  Award,
  Fingerprint,
  Download,
  X,
  FileCode,
  Calendar,
  Lock,
  ExternalLink,
  Cpu,
  Clock,
  Layers,
} from 'lucide-react';

interface C2paInspectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  manifest: C2paManifestData | null;
  activeGradient: WebGradient;
}

export const C2paInspectorModal: React.FC<C2paInspectorModalProps> = ({
  isOpen,
  onClose,
  manifest,
  activeGradient,
}) => {
  if (!isOpen || !manifest) return null;

  const actionsAssertion = manifest.assertions.find((a) => a.label === 'c2pa.actions');
  const actionsList: Array<{
    action: string;
    when: string;
    softwareAgent: string;
    parameters?: Record<string, string>;
  }> = actionsAssertion?.data?.actions || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl bg-[#140813] border rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
        style={{
          borderColor: `${activeGradient.primaryColor}55`,
          boxShadow: `0 25px 70px -15px ${activeGradient.primaryColor}40`,
        }}
      >
        {/* Header */}
        <div
          className="px-6 py-4 border-b flex items-center justify-between bg-white/[0.03]"
          style={{ borderColor: `${activeGradient.primaryColor}30` }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm tracking-tighter text-white shadow-lg"
              style={{
                backgroundImage: activeGradient.css,
                boxShadow: `0 4px 15px ${activeGradient.primaryColor}55`,
              }}
            >
              CR
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white font-display">
                  C2PA Content Credentials
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  Cryptographically Verified
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Coalition for Content Provenance and Authenticity (C2PA v1.3 Standard)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-neutral-300">
          {/* Identity & Signer Banner */}
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-[11px] uppercase tracking-wider text-neutral-400 font-semibold flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                Signing Authority
              </div>
              <div className="text-sm font-semibold text-white">
                {manifest.signature.issuer}
              </div>
              <div className="font-mono text-[11px] text-neutral-400 truncate max-w-sm">
                Fingerprint: {manifest.signature.publicKeyFingerprint}
              </div>
            </div>

            <div className="text-left sm:text-right space-y-1 border-t sm:border-t-0 pt-2 sm:pt-0 border-white/10">
              <div className="text-[11px] uppercase tracking-wider text-neutral-400 font-semibold flex items-center sm:justify-end gap-1.5">
                <Lock className="w-3.5 h-3.5 text-cyan-400" />
                Algorithm
              </div>
              <div className="font-mono text-xs text-cyan-300 font-bold">
                {manifest.signature.algorithm}
              </div>
              <div className="text-[10px] text-neutral-500">
                {new Date(manifest.signature.signedAt).toLocaleString()}
              </div>
            </div>
          </div>

          {/* Media Hash & JUMBF Manifest Data */}
          <div className="p-4 rounded-xl bg-[#0e050e] border border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-neutral-300 flex items-center gap-1.5">
                <Fingerprint className="w-3.5 h-3.5 text-pink-400" />
                SHA-256 Media Asset Digest (Binary Proof)
              </span>
              <span className="text-[10px] text-neutral-500 font-mono">Immutable</span>
            </div>
            <div className="p-2.5 rounded-lg bg-black/60 font-mono text-[11px] text-emerald-400 break-all border border-emerald-500/20">
              {manifest.assetHashSha256}
            </div>
          </div>

          {/* Provenance Assertion Timeline */}
          <div className="space-y-3">
            <h3 className="text-xs uppercase tracking-wider text-neutral-400 font-semibold flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" style={{ color: activeGradient.secondaryColor }} />
              Certified Editing History & Assertions ({actionsList.length})
            </h3>

            <div className="space-y-2 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-[1.5px] before:bg-white/15">
              {actionsList.map((item, idx) => (
                <div key={idx} className="relative pl-7 group">
                  <div
                    className="absolute left-[7px] top-1.5 w-2.5 h-2.5 rounded-full border border-black transition-transform group-hover:scale-125 shadow-sm"
                    style={{ backgroundImage: activeGradient.css }}
                  />
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-white/10 hover:border-white/20 transition-all">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-white text-xs">
                        {item.action.replace('c2pa.', '').replace(/_/g, ' ').toUpperCase()}
                      </span>
                      <span className="text-[10px] text-neutral-500 font-mono">
                        {new Date(item.when).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-400 mb-1">
                      {item.softwareAgent}
                    </p>
                    {item.parameters && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {Object.entries(item.parameters).map(([k, v]) => (
                          <span
                            key={k}
                            className="px-2 py-0.5 rounded bg-black/40 border border-white/10 text-[10px] text-neutral-300 font-mono"
                          >
                            <span className="text-neutral-500">{k}:</span> {v}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Explanation Box */}
          <div className="p-3.5 rounded-xl bg-cyan-950/20 border border-cyan-800/30 text-[11px] text-cyan-200/90 leading-relaxed">
            <strong className="text-white">Why C2PA matters:</strong> C2PA attaches cryptographically signed provenance metadata to media files. Even if bad actors attempt to fabricate credentials or scrape signatures, any pixel tampering breaks the cryptographic SHA-256 seal and alerts viewers immediately.
          </div>
        </div>

        {/* Footer Actions */}
        <div
          className="px-6 py-3.5 border-t bg-white/[0.02] flex items-center justify-between"
          style={{ borderColor: `${activeGradient.primaryColor}25` }}
        >
          <div className="text-[11px] text-neutral-500 font-mono">
            Instance: {manifest.instanceId.slice(0, 24)}...
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => downloadC2paManifestFile(manifest, 'manifest')}
              style={{
                backgroundImage: activeGradient.css,
                boxShadow: `0 4px 14px ${activeGradient.primaryColor}55`,
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white flex items-center gap-2 hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-md"
            >
              <Download className="w-3.5 h-3.5" />
              Download .c2pa.json Manifest
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs text-neutral-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
