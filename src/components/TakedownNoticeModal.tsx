import React, { useState } from 'react';
import { WebGradient } from '../engine/webGradients';
import {
  FileWarning,
  Copy,
  Check,
  Download,
  X,
  ShieldAlert,
  AlertTriangle,
  Scale,
  Send,
} from 'lucide-react';
import { VerificationResult } from '../types';

interface TakedownNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: VerificationResult | null;
  activeGradient: WebGradient;
}

export const TakedownNoticeModal: React.FC<TakedownNoticeModalProps> = ({
  isOpen,
  onClose,
  result,
  activeGradient,
}) => {
  const [copied, setCopied] = useState<boolean>(false);
  const [dispatched, setDispatched] = useState<boolean>(false);

  if (!isOpen || !result) return null;

  const incidentId = `INC-${Date.now().toString(36).toUpperCase()}`;
  const certId = result.payload?.certId || 'UNKNOWN-CERT';
  const authenticRecipient = result.payload?.recipient || 'Legitimate Rights Holder';
  const issuer = result.payload?.issuer || 'MarkSecure Trust Network';
  const attackerType = result.attackerProfile?.attackerType || 'Adversarial Counterfeiter';
  const signature = result.attackerProfile?.detectedSignature || 'FORGED-SIGNATURE-REPLAY';
  const ipOrVector = result.attackerProfile?.compromisedEntity || result.attackerProfile?.originatingVector || 'Automated Synthesis Pipeline';

  const noticeText = `FORMAL NOTICE OF INTELLECTUAL PROPERTY VIOLATION & DIGITAL CREDENTIAL FORGERY
================================================================================
INCIDENT REFERENCE ID: ${incidentId}
DATE OF NOTICE: ${new Date().toUTCString()}
STANDARD: Digital Millennium Copyright Act (17 U.S.C. § 512) & C2PA Trust Framework

TO: HOSTING SERVICE PROVIDER / DOMAIN REGISTRAR / ENFORCEMENT COMPLIANCE DESK
REGARDING: UNLAWFUL DISTRIBUTION OF TAMPERED & COUNTERFEIT DIGITAL CREDENTIALS

1. IDENTIFICATION OF AUTHENTIC WORK & ROOT PROVENANCE:
- Official Document ID: ${certId}
- Authenticated Legal Owner: ${authenticRecipient}
- Authorized Issuing Authority: ${issuer}
- Embedded Cryptographic Root: SHA-256 + Ed25519 Asymmetric Signature Verified
- Chain of Custody Standard: MarkSecure Multi-Quadrant Steganographic Armor v2.4

2. IDENTIFICATION OF FORGED / TAMPERED INFRINGING COPY:
- Violation Classification: ${result.status.toUpperCase()} (${result.forgeryType || result.tamperDetails || 'Unauthorized Modification'})
- Imposter / Fraudulent Claim: Visual presentation falsely attributes credentials to unauthorized entity [Mallory X. Hacker / Imposter].
- Cryptographic Proof of Forgery: Digital signature failed root verification. Embedded least-significant-bit steganography reveals true recipient [${authenticRecipient}], contradicting forged visual text.
- Compromised Vector / Attacker Profile: ${attackerType}
- Forensic Signature Digest: ${signature}
- Associated Network Vector: ${ipOrVector}

3. FORENSIC TAMPER ANALYSIS:
- Surviving Forensic Sectors: ${result.survivingQuadrants?.length ?? 0}/5
- Cryptographic Integrity Score: ${result.matchScore ?? 0.0}% (FAIL)
- Inpainting / Erasure Detected: ${result.inpaintDetected ? 'YES' : 'NO'}
- Honeytoken Canary Status: ${result.honeytokenTripped ? 'TRIPPED & COMPROMISED' : 'INTACT'}
- C2PA Content Credentials: FRAUDULENT / UNTRUSTED REISSUE

4. DEMAND FOR IMMEDIATE ACTION:
Pursuant to international copyright enforcement and anti-fraud regulations, you are hereby requested to:
a) IMMEDIATELY EXPUNGE AND REMOVE access to the counterfeit document copy.
b) QUARANTINE network host / distribution channel [${ipOrVector}].
c) PRESERVE server logs, upload IP addresses, and forensic artifacts for legal discovery under Federal Rules of Evidence Rule 902(13)/(14).

STATEMENT OF TRUTH:
The cryptographic evidence embedded in the attached image demonstrates conclusive, mathematical proof that the visual document was unlawfully modified without authorization from ${issuer}.

Authorized Forensic Security Officer
MarkSecure Cryptographic Verifier & Fraud Prevention Unit
Notice Generated: ${new Date().toISOString()}
================================================================================`;

  const handleCopy = () => {
    navigator.clipboard.writeText(noticeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownload = () => {
    const blob = new Blob([noticeText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Cease_And_Desist_Notice_${certId}_${incidentId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDispatch = () => {
    setDispatched(true);
    setTimeout(() => setDispatched(false), 3000);
  };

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
            <div className="w-10 h-10 rounded-xl bg-red-950/80 border border-red-500/50 flex items-center justify-center text-red-400 shadow-lg">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>Formal Cease-and-Desist & Forgery Notice</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-900/60 border border-red-500/60 text-red-200">
                  LEGAL NOTICE
                </span>
              </h3>
              <p className="text-[11px] text-neutral-400 font-mono">
                Cryptographic Evidence Dossier for DMCA Takedown & Fraud Prosecution
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Incident Summary Card */}
        <div className="px-6 py-3 bg-red-950/30 border-b border-red-900/40 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-red-300">
            <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
            <span>
              Target: <strong className="text-white font-mono">{certId}</strong> | Authentic Owner:{' '}
              <strong className="text-white">{authenticRecipient}</strong>
            </span>
          </div>
          <span className="text-[10px] font-mono text-neutral-400 bg-black/40 px-2 py-0.5 rounded border border-neutral-800">
            Ref: {incidentId}
          </span>
        </div>

        {/* Notice Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="relative">
            <pre className="p-4 bg-black/70 rounded-xl border border-neutral-800 text-[11px] font-mono text-neutral-300 leading-relaxed whitespace-pre-wrap select-all max-h-[380px] overflow-y-auto">
              {noticeText}
            </pre>
          </div>
        </div>

        {/* Footer Actions */}
        <div
          className="px-6 py-3.5 border-t bg-white/[0.02] flex items-center justify-between text-xs"
          style={{ borderColor: `${activeGradient.primaryColor}20` }}
        >
          <div className="flex items-center gap-2 text-neutral-400 text-[11px]">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span>Admissible under FRE 902(13)/(14) electronic record rule</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 flex items-center gap-1.5 transition-colors cursor-pointer font-medium"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied to Clipboard' : 'Copy Notice Text'}</span>
            </button>

            <button
              onClick={handleDownload}
              className="px-3.5 py-1.5 rounded-lg text-white font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-md hover:scale-105 active:scale-95"
              style={{
                backgroundImage: activeGradient.css,
                boxShadow: `0 4px 16px ${activeGradient.primaryColor}40`,
              }}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Notice (.txt)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
