import React, { useState, useEffect, useCallback } from 'react';
import {
  Database,
  Upload,
  FileCheck,
  Search,
  ShieldCheck,
  ShieldAlert,
  Trash2,
  Lock,
  Unlock,
  Loader2,
  RefreshCw,
  Fingerprint,
  Layers,
  CheckCircle2,
  Copy,
  Check,
} from 'lucide-react';
import { WebGradient, WEB_GRADIENTS } from '../engine/webGradients';
import {
  decodeImageBlobLossless,
  type FinalizedStudioAsset,
} from '../engine/stegoEngine';
import {
  computePdqFromImageData,
  computeImageDataSha256Hex,
  type PdqFingerprintResult,
} from '../engine/pdqHashEngine';
import {
  registerPerceptualHash,
  searchPerceptualHashBank,
  listOwnHashBankRecords,
  updateHashBankRecordStatus,
  deleteHashBankRecord,
  type PerceptualHashRecord,
  type PerceptualBankMatch,
  type HashRegistryMode,
} from '../engine/perceptualHashBankService';
import { useAuth } from '../contexts/AuthContext';
import { soundEngine } from '../engine/soundEngine';

interface PerceptualHashBankPanelProps {
  onGetFinalizedStudioAsset?: () => Promise<FinalizedStudioAsset | null>;
  activeGradient?: WebGradient;
}

export const PerceptualHashBankPanel: React.FC<PerceptualHashBankPanelProps> = ({
  onGetFinalizedStudioAsset,
  activeGradient = WEB_GRADIENTS[0],
}) => {
  const { user, profile } = useAuth();

  // Left workbench state (100% browser-local image hashing)
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [localImageData, setLocalImageData] = useState<ImageData | null>(null);
  const [localPdq, setLocalPdq] = useState<PdqFingerprintResult | null>(null);
  const [localSha256, setLocalSha256] = useState<string>('');
  const [assetLabel, setAssetLabel] = useState<string>('Protected Institutional Credential');
  const [certIdInput, setCertIdInput] = useState<string>(`MKSEC-PDQ-${Date.now().toString().slice(-5)}`);
  const [registryMode, setRegistryMode] = useState<HashRegistryMode>('certificate_provenance');

  const [isHashing, setIsHashing] = useState(false);
  const [isIndexing, setIsIndexing] = useState(false);
  const [isScreening, setIsScreening] = useState(false);
  const [screenMatch, setScreenMatch] = useState<PerceptualBankMatch | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);

  // Right vault list state
  const [records, setRecords] = useState<PerceptualHashRecord[]>([]);
  const [isLoadingVault, setIsLoadingVault] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | HashRegistryMode>('all');

  const refreshVault = useCallback(async () => {
    if (!user?.uid) return;
    setIsLoadingVault(true);
    try {
      const list = await listOwnHashBankRecords(user.uid);
      setRecords(list);
    } finally {
      setIsLoadingVault(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    void refreshVault();
  }, [refreshVault]);

  const processLocalImageData = async (imgData: ImageData, previewUrl: string, defaultLabel: string) => {
    setIsHashing(true);
    setScreenMatch(null);
    setStatusNotice(null);
    try {
      const [sha, pdq] = await Promise.all([
        computeImageDataSha256Hex(imgData),
        Promise.resolve(computePdqFromImageData(imgData)),
      ]);
      setLocalPreviewUrl(previewUrl);
      setLocalImageData(imgData);
      setLocalSha256(sha);
      setLocalPdq(pdq);
      setAssetLabel(defaultLabel);
      setCertIdInput(`MKSEC-PDQ-${Date.now().toString().slice(-5)}`);
    } finally {
      setIsHashing(false);
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const { imageData } = await decodeImageBlobLossless(file);
      await processLocalImageData(imageData, url, file.name.replace(/\.[^.]+$/, ''));
    } finally {
      e.target.value = '';
    }
  };

  const handleLoadActiveStudio = async () => {
    if (!onGetFinalizedStudioAsset) return;
    setIsHashing(true);
    try {
      const finalized = await onGetFinalizedStudioAsset();
      if (!finalized) {
        setStatusNotice('No active image loaded in Image Studio yet. Upload a file directly below.');
        return;
      }
      const blob = await new Promise<Blob | null>((r) =>
        finalized.canvas.toBlob((b) => r(b), 'image/png')
      );
      const url = blob ? URL.createObjectURL(blob) : finalized.canvas.toDataURL('image/png');
      await processLocalImageData(finalized.imageData, url, 'Active MarkSecure Studio Asset');
    } finally {
      setIsHashing(false);
    }
  };

  const handleIndexFingerprint = async () => {
    if (!localImageData) return;
    soundEngine.warmUp();
    setIsIndexing(true);
    setStatusNotice(null);
    try {
      const res = await registerPerceptualHash({
        user,
        imageData: localImageData,
        certId: certIdInput,
        assetLabel,
        issuerOrg:
          profile?.organization ||
          profile?.displayName ||
          'MarkSecure Authenticity Authority',
        registryMode,
      });
      if (res?.cloudSynced) {
        setStatusNotice(
          `Fingerprint indexed! ${res.bucketsIndexed}/16 MIH buckets updated in Firestore. Raw image never left your browser.`
        );
        soundEngine.playPassSound();
        await refreshVault();
      } else {
        setStatusNotice('Sign in with a verified Google/GitHub account to persist hashes to the cloud bank.');
      }
    } finally {
      setIsIndexing(false);
    }
  };

  const handleScreenAgainstBank = async () => {
    if (!localImageData) return;
    soundEngine.warmUp();
    setIsScreening(true);
    setStatusNotice(null);
    try {
      const match = await searchPerceptualHashBank(user, localImageData);
      setScreenMatch(match);
      if (match.matched) {
        soundEngine.playAuthenticTune2s();
      } else {
        soundEngine.playLockClick();
      }
    } finally {
      setIsScreening(false);
    }
  };

  const handleToggleStatus = async (rec: PerceptualHashRecord) => {
    const nextStatus = rec.status === 'active' ? 'revoked' : 'active';
    const nextMode: HashRegistryMode =
      nextStatus === 'revoked' ? 'revoked_blocklist' : rec.registryMode === 'revoked_blocklist' ? 'certificate_provenance' : rec.registryMode;
    await updateHashBankRecordStatus(rec.hashDocId, nextStatus, nextMode);
    await refreshVault();
  };

  const handleDeleteRecord = async (hashDocId: string) => {
    await deleteHashBankRecord(hashDocId);
    await refreshVault();
  };

  const handleCopyPdq = () => {
    if (!localPdq) return;
    navigator.clipboard?.writeText(localPdq.pdqHash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 1800);
  };

  const filteredRecords =
    filterMode === 'all' ? records : records.filter((r) => r.registryMode === filterMode);

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full overflow-hidden bg-black/30">
      {/* Left: Zero-Upload Local PDQ Generator & Live MIH Screener */}
      <div className="lg:w-[46%] flex flex-col border-b lg:border-b-0 lg:border-r border-white/10 overflow-y-auto p-4 sm:p-5 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Fingerprint className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white font-display">
                Zero-Upload PDQ-256 Hash Generator & MIH Screener
              </h2>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-500/30">
              100% Local Hashing
            </span>
          </div>
          <p className="text-[11px] text-neutral-400 leading-relaxed">
            Uses open-standard 256-bit DCT PDQ perceptual hashing with 8 D4 dihedral symmetries and 16×16-bit Multi-Index Hashing (MIH) buckets. Raw images are never uploaded.
          </p>
        </div>

        {/* Upload / Load Source Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-100 border border-white/10 text-xs font-semibold cursor-pointer transition-all">
            <Upload className="w-3.5 h-3.5 text-cyan-400" />
            <span>Select Image to Hash</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleUploadImage}
            />
          </label>

          {onGetFinalizedStudioAsset && (
            <button
              type="button"
              onClick={handleLoadActiveStudio}
              disabled={isHashing}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-950/60 hover:bg-cyan-900/70 text-cyan-200 border border-cyan-500/40 text-xs font-semibold cursor-pointer transition-all"
            >
              <FileCheck className="w-3.5 h-3.5 text-cyan-400" />
              <span>Hash Studio Active Asset</span>
            </button>
          )}
        </div>

        {isHashing && (
          <div className="p-4 rounded-xl bg-black/50 border border-white/10 flex items-center gap-2.5 text-xs text-cyan-300 font-mono">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Computing 64×64 Jarosz luminance → 16×16 2D DCT-II → 8 dihedral hashes...</span>
          </div>
        )}

        {localPdq && (
          <div className="space-y-4">
            {/* Computed Fingerprint Card */}
            <div className="p-3.5 rounded-2xl bg-[#140812]/90 border border-white/10 space-y-3">
              <div className="flex gap-3 items-center">
                {localPreviewUrl && (
                  <img
                    src={localPreviewUrl}
                    alt="Hashed Asset"
                    className="w-16 h-16 rounded-lg object-cover border border-white/15 bg-black shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold">
                      256-Bit PDQ Perceptual Hash
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyPdq}
                      className="text-[10px] font-mono text-neutral-400 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      {copiedHash ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedHash ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="font-mono text-[10px] text-emerald-200 bg-black/70 p-1.5 rounded border border-emerald-500/25 break-all">
                    {localPdq.pdqHash}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono text-neutral-400">
                    <span>Quality: <strong className="text-white">{localPdq.quality}/100</strong></span>
                    <span>D4 Symmetries: <strong className="text-cyan-300">8</strong></span>
                    <span>Time: <strong className="text-amber-300">{localPdq.computeTimeMs}ms</strong></span>
                  </div>
                </div>
              </div>

              <div className="text-[10px] font-mono text-neutral-400 space-y-1">
                <div>
                  SHA-256 Digest:{' '}
                  <span className="text-cyan-300 break-all">{localSha256}</span>
                </div>
                <div>
                  16 MIH Buckets:{' '}
                  <span className="text-neutral-300">
                    {localPdq.mihBuckets.slice(0, 6).join(', ')} … ({localPdq.mihBuckets.length} total)
                  </span>
                </div>
              </div>
            </div>

            {/* Live MIH Screening Action */}
            <button
              type="button"
              onClick={handleScreenAgainstBank}
              disabled={isScreening}
              className="w-full py-2.5 px-4 rounded-xl bg-cyan-950/70 hover:bg-cyan-900/80 text-cyan-100 border border-cyan-500/45 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              {isScreening ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4 text-cyan-400" />
              )}
              <span>Screen Image Against PDQ Hash Bank (MIH Lookup)</span>
            </button>

            {/* Screening Result Box */}
            {screenMatch && (
              <div
                className={`p-3.5 rounded-2xl border space-y-2 ${
                  screenMatch.matched
                    ? screenMatch.record?.status === 'revoked' ||
                      screenMatch.record?.registryMode === 'revoked_blocklist'
                      ? 'bg-rose-950/40 border-rose-500/50 text-rose-200'
                      : 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                    : 'bg-neutral-950/80 border-white/10 text-neutral-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    {screenMatch.matched ? (
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-neutral-400" />
                    )}
                    <span>
                      {screenMatch.matched
                        ? screenMatch.matchType === 'exact_sha256'
                          ? 'EXACT SHA-256 + PDQ BANK MATCH'
                          : `PDQ-256 PERCEPTUAL MATCH (${screenMatch.orientation})`
                        : 'NO MATCH IN PERCEPTUAL HASH BANK'}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/60 border border-white/15">
                    {screenMatch.hammingDistance}/256 bits ({screenMatch.similarityPct}%)
                  </span>
                </div>

                {screenMatch.matched && screenMatch.record ? (
                  <div className="text-[11px] font-mono space-y-1 bg-black/50 p-2.5 rounded-xl border border-white/10">
                    <div className="flex justify-between">
                      <span className="text-neutral-400">Matched Asset:</span>
                      <span className="text-white font-bold">{screenMatch.record.assetLabel}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-400">Cert / Asset ID:</span>
                      <span className="text-cyan-300">{screenMatch.record.certId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-400">Issuing Org:</span>
                      <span className="text-neutral-200">{screenMatch.record.issuerOrg}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-400">Classification:</span>
                      <span className="text-amber-300">{screenMatch.record.registryMode}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-400">MIH Buckets Probed:</span>
                      <span className="text-neutral-300">
                        {screenMatch.mihBucketsChecked} buckets · {screenMatch.candidatesEvaluated} records
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-neutral-400 font-mono">
                    Probed {screenMatch.mihBucketsChecked} MIH buckets and {screenMatch.candidatesEvaluated} vault entries. Closest distance: {screenMatch.hammingDistance < 256 ? `${screenMatch.hammingDistance}/256 bits` : 'N/A'}.
                  </p>
                )}
              </div>
            )}

            {/* Index New Fingerprint Form */}
            <div className="p-4 rounded-2xl bg-[#140812]/90 border border-white/10 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                <span>Index This Fingerprint into MarkSecure Hash Bank</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-neutral-400 uppercase">
                    Asset / Credential Label (Non-PII)
                  </label>
                  <input
                    type="text"
                    value={assetLabel}
                    onChange={(e) => setAssetLabel(e.target.value)}
                    maxLength={120}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-black/60 border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-neutral-400 uppercase">
                    Certificate / Asset ID
                  </label>
                  <input
                    type="text"
                    value={certIdInput}
                    onChange={(e) => setCertIdInput(e.target.value)}
                    maxLength={80}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-black/60 border border-white/15 text-xs text-cyan-300 font-mono focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono text-neutral-400 uppercase">
                  Hash Bank Classification
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'certificate_provenance', label: 'Cert Provenance' },
                      { id: 'protected_media', label: 'Protected Media' },
                      { id: 'revoked_blocklist', label: 'Revoked Blocklist' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRegistryMode(opt.id)}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer transition-all ${
                        registryMode === opt.id
                          ? 'bg-white/15 text-white border-white/40'
                          : 'bg-black/40 text-neutral-400 border-white/10 hover:text-neutral-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleIndexFingerprint}
                disabled={isIndexing}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.01] active:scale-95 disabled:opacity-50 shadow-lg"
                style={{ backgroundImage: activeGradient.css }}
              >
                {isIndexing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Database className="w-4 h-4" />
                )}
                <span>Index Non-PII PDQ Hash + 16 MIH Buckets</span>
              </button>
            </div>

            {statusNotice && (
              <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2 font-mono">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{statusNotice}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Registered Perceptual Hash Bank Vault */}
      <div className="flex-1 flex flex-col overflow-hidden p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white font-display flex items-center gap-2">
              <Database className="w-4 h-4 text-cyan-400" />
              <span>Your Indexed Perceptual Hash Bank ({records.length})</span>
            </h3>
            <p className="text-[11px] text-neutral-400">
              Every exported studio certificate is auto-indexed here so compressed or AI-altered copies remain traceable.
            </p>
          </div>
          <button
            type="button"
            onClick={refreshVault}
            disabled={isLoadingVault}
            className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-white/10 text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingVault ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All Entries' },
              { id: 'certificate_provenance', label: 'Cert Provenance' },
              { id: 'protected_media', label: 'Protected Media' },
              { id: 'revoked_blocklist', label: 'Revoked Blocklist' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-all ${
                filterMode === tab.id
                  ? 'bg-cyan-950/70 text-cyan-200 border-cyan-500/50'
                  : 'bg-black/40 text-neutral-400 border-white/10 hover:text-neutral-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Vault List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {isLoadingVault && records.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-400 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
              <span>Loading Perceptual Hash Bank...</span>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="p-8 rounded-2xl border border-white/10 bg-[#140812]/70 text-center space-y-2">
              <Database className="w-8 h-8 text-neutral-600 mx-auto" />
              <p className="text-xs text-neutral-400">
                No fingerprints indexed in this filter yet. Export any certificate from Image Studio or index an image on the left.
              </p>
            </div>
          ) : (
            filteredRecords.map((rec) => (
              <div
                key={rec.hashDocId}
                className={`p-3.5 rounded-xl border transition-colors space-y-2 ${
                  rec.status === 'revoked'
                    ? 'bg-rose-950/20 border-rose-500/35'
                    : 'bg-[#140812]/90 border-white/10 hover:border-white/20'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-white truncate">
                        {rec.assetLabel}
                      </span>
                      <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/70 px-1.5 py-0.5 rounded border border-cyan-500/30">
                        {rec.certId}
                      </span>
                      <span
                        className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border font-bold ${
                          rec.status === 'revoked'
                            ? 'bg-rose-950 text-rose-300 border-rose-500/40'
                            : 'bg-emerald-950 text-emerald-300 border-emerald-500/40'
                        }`}
                      >
                        {rec.status}
                      </span>
                    </div>
                    <div className="text-[10px] text-neutral-400 font-mono mt-0.5">
                      {rec.issuerOrg} · {rec.registryMode} · Quality {rec.pdqQuality}/100
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(rec)}
                      title={rec.status === 'active' ? 'Revoke / Blocklist Fingerprint' : 'Reinstate Active'}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-300 hover:text-white border border-white/10 cursor-pointer"
                    >
                      {rec.status === 'active' ? (
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRecord(rec.hashDocId)}
                      title="Delete Fingerprint Record"
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-600/80 text-neutral-400 hover:text-white border border-white/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="font-mono text-[10px] text-emerald-300/90 bg-black/50 px-2 py-1 rounded border border-white/5 truncate">
                  PDQ: {rec.pdqHash}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
