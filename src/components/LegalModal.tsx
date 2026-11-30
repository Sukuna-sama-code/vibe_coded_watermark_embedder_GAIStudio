import React, { useState, useEffect } from 'react';
import { X, Scale, ShieldCheck, FileText, Copyright } from 'lucide-react';
import { WebGradient } from '../engine/webGradients';

export type LegalTab = 'license' | 'privacy' | 'terms';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: LegalTab;
  activeGradient: WebGradient;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'license',
  activeGradient,
}) => {
  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Copyright, License, Privacy Policy, and Terms of Service"
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] rounded-2xl bg-neutral-950/95 border shadow-2xl overflow-hidden flex flex-col"
        style={{ borderColor: `${activeGradient.primaryColor}55` }}
      >
        <div className="h-[3px] w-full shrink-0" style={{ backgroundImage: activeGradient.css }} />

        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-neutral-900/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <Scale className="w-4 h-4" style={{ color: activeGradient.secondaryColor }} />
            <h2 className="font-bold text-sm sm:text-base text-white font-display">
              MarkSecure Studio — Legal, Copyright &amp; Licensing
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close legal modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="px-5 pt-3.5 pb-2 border-b border-white/10 flex items-center gap-2 overflow-x-auto shrink-0 bg-black/30">
          {(
            [
              { id: 'license', label: 'Copyright & License', icon: Copyright },
              { id: 'privacy', label: 'Privacy Policy', icon: ShieldCheck },
              { id: 'terms', label: 'Terms of Service', icon: FileText },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={active ? { backgroundImage: activeGradient.css } : undefined}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-white shadow-sm'
                    : 'text-neutral-400 hover:text-white bg-white/5 hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-xs sm:text-[13px] text-neutral-300 leading-relaxed">
          {activeTab === 'license' && (
            <>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white">Proprietary Software Copyright Notice</h3>
                <p className="text-neutral-400 font-mono text-[11px]">
                  Copyright © 2026 Vikram Swaroop Reddy · MarkSecure Studio. All rights reserved.
                </p>
              </div>
              <p>
                MarkSecure Studio, including its user interface design, watermarking pipelines,
                steganographic verification workflows, certificate templates, branding, and custom
                source code, is proprietary software owned by the copyright holder.
              </p>
              <p>
                Unauthorized reproduction, redistribution, reverse engineering, public resale, or
                re-branding of this software without prior written consent from the copyright holder
                is strictly prohibited.
              </p>
              <div className="pt-3 border-t border-white/10 space-y-2">
                <h4 className="text-xs font-bold text-white">Third-Party Open-Source Attributions</h4>
                <p className="text-neutral-400">
                  MarkSecure Studio incorporates open-source packages licensed under their respective
                  permissive licenses (MIT / Apache-2.0): React, Vite, Tailwind CSS, Express,
                  Firebase JavaScript SDK, JSZip, Lucide Icons, QRCode, and Motion. All third-party
                  trademarks and copyrights remain the property of their respective owners.
                </p>
              </div>
            </>
          )}

          {activeTab === 'privacy' && (
            <>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white">Privacy Policy</h3>
                <p className="text-neutral-400 text-[11px]">Effective Date: November 2026</p>
              </div>
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-white">1. Local-First Image &amp; Media Processing</h4>
                <p>
                  All image uploads, watermarking, steganographic LSB encoding, C2PA inspection, and
                  batch certificate exports execute locally inside your browser using HTML5 Canvas and
                  Web Workers. Your uploaded media files are not uploaded to or stored on MarkSecure
                  Studio servers.
                </p>

                <h4 className="text-xs font-bold text-white">2. Account &amp; Authentication Data</h4>
                <p>
                  When you sign in or register using Google (Gmail) or GitHub via Firebase
                  Authentication, we store only your account identifier (UID), display name, email
                  address, profile avatar URL, sign-in provider, optional organization name, and
                  selected background theme in a private Firestore document strictly accessible only
                  to your authenticated account.
                </p>

                <h4 className="text-xs font-bold text-white">3. Data Control &amp; Deletion</h4>
                <p>
                  We do not sell, rent, or share user data with third-party advertisers. You may
                  sign out at any time, clear local preferences in your browser, or contact the
                  developer to request permanent deletion of your account profile.
                </p>
              </div>
            </>
          )}

          {activeTab === 'terms' && (
            <>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white">Terms of Service</h3>
                <p className="text-neutral-400 text-[11px]">Effective Date: November 2026</p>
              </div>
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-white">1. Permitted Use</h4>
                <p>
                  MarkSecure Studio grants registered users a limited, revocable, non-exclusive
                  license to use the application for legitimate media attribution, certificate
                  issuance, and authenticity verification.
                </p>

                <h4 className="text-xs font-bold text-white">2. User Content Responsibility</h4>
                <p>
                  You retain full ownership of all original images, logos, and documents you process
                  with MarkSecure Studio. You agree not to use this application to forge official
                  credentials, infringe third-party copyrights, or distribute unlawful content.
                </p>

                <h4 className="text-xs font-bold text-white">3. Warranty Disclaimer</h4>
                <p>
                  MarkSecure Studio is provided &ldquo;as is&rdquo; without warranties of any kind.
                  Forensic verification metrics and steganographic checks are engineering aids and
                  do not constitute formal legal certification.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-neutral-900/60 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-neutral-500">
            marksecurestudio.ai.studio
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white text-neutral-950 font-semibold text-xs hover:bg-neutral-200 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
