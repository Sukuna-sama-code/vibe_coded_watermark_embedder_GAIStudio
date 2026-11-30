import React, { useState, useEffect } from 'react';
import JSZip from 'jszip';
import {
  TextWatermarkConfig,
  LogoWatermarkConfig,
  PositionConfig,
  ForensicSecurityConfig,
  WatermarkType,
  VerificationResult,
  BatchEngineTab,
} from '../types';
import { renderWatermarkOnCanvas } from '../engine/watermarkEngine';
import { decodeSteganography } from '../engine/stegoEngine';
import { WebGradient, WEB_GRADIENTS } from '../engine/webGradients';
import {
  SCHOLARSHIP_DEMO_APPLICANTS,
  generateApplicantCertificateDataUrl,
} from '../engine/batchScholarshipDemo';
import {
  Layers,
  Download,
  Upload,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  AlertTriangle,
  GraduationCap,
  FileText,
  Search,
  ExternalLink,
  Trash2,
  RefreshCw,
  Award,
  Eye,
  X,
  Check,
  FileSpreadsheet,
  Zap,
  Images,
  Camera,
} from 'lucide-react';
import {
  generateDemo500StudentRecords,
  generateCsvTemplateText,
  parseUploadedCsv,
  generateWatermarkedZipFromCsv,
  BatchGenerationProgress,
} from '../engine/batchCsvGenerator';
import { SAMPLE_CERTIFICATE_URL, SAMPLE_PHOTOGRAPH_URL } from '../assets/sampleAssets';
import { DEFAULT_IMAGE_SAMPLES, DEFAULT_4K_SAMPLES } from '../assets/defaultImageSamples';
import { generateProceduralPhotograph } from '../engine/sampleGenerators';
import { soundEngine } from '../engine/soundEngine';
import { BatchCsvRecord } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { reportForensicAlert } from '../engine/forensicsAuditService';


interface BatchProcessorProps {
  watermarkType: WatermarkType;
  textConfig: TextWatermarkConfig;
  logoConfig: LogoWatermarkConfig;
  positionConfig: PositionConfig;
  forensics: ForensicSecurityConfig;
  customLogoImage: HTMLImageElement | null;
  activeGradient?: WebGradient;
  onNavigateToVerifier?: (dataUrl: string) => void;
  onSendToStudio?: (imageEl: HTMLImageElement, title: string, category?: string) => void;
  initialEngineTab?: BatchEngineTab;
  onEngineTabChange?: (tab: BatchEngineTab) => void;
}

export interface StudentBatchAuditItem {
  id: string;
  studentName: string;
  filename: string;
  dataUrl: string;
  source: 'demo' | 'upload';
  status: 'pending' | 'scanning' | 'completed' | 'error';
  // Verification details
  verdict?: 'authentic' | 'tampered' | 'forged' | 'not_found';
  matchScore?: number;
  certId?: string;
  issuerOrg?: string;
  issueDate?: string;
  tamperedSectors?: number[];
  tamperDetails?: string;
  attackerType?: string;
  threatLevel?: 'LOW' | 'ELEVATED' | 'HIGH' | 'CRITICAL';
  c2paVerified?: boolean;
  honeytokenTripped?: boolean;
  scholarshipRecommendation?: 'APPROVE' | 'FLAG_FOR_REVIEW' | 'REJECT_FRAUD' | 'MANUAL_VERIFICATION_REQUIRED';
}

async function loadBatchImageSafe(
  src: string,
  _fallbackLabel = 'MarkSecure Asset',
  timeoutMs = 7000
): Promise<HTMLImageElement> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let settled = false;

    const resolveFallback = () => {
      if (settled) return;
      settled = true;
      const fb = new Image();
      fb.onload = () => resolve(fb);
      fb.onerror = () => resolve(fb);
      fb.src = generateProceduralPhotograph();
    };

    const timer = setTimeout(resolveFallback, timeoutMs);

    img.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve(img);
      } else {
        resolveFallback();
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolveFallback();
    };
    img.src = src;
  });
}

export const BatchProcessor: React.FC<BatchProcessorProps> = ({
  watermarkType,
  textConfig,
  logoConfig,
  positionConfig,
  forensics,
  customLogoImage,
  activeGradient = WEB_GRADIENTS[4],
  onNavigateToVerifier,
  onSendToStudio,
  initialEngineTab = 'scholarship_audit',
  onEngineTabChange,
}) => {
  const { user } = useAuth();
  const [internalEngineTab, setInternalEngineTab] = useState<BatchEngineTab>(initialEngineTab);
  useEffect(() => {
    if (initialEngineTab) {
      setInternalEngineTab(initialEngineTab);
    }
  }, [initialEngineTab]);

  const engineTab = internalEngineTab;
  const setEngineTab = (tab: BatchEngineTab) => {
    setInternalEngineTab(tab);
    onEngineTabChange?.(tab);
  };

  // --- IMAGE SAMPLES BATCH (100 WEB IMAGES) STATE ---
  const [imgBatchCategory, setImgBatchCategory] = useState<string>('All');
  const [imgBatchSearch, setImgBatchSearch] = useState<string>('');
  const [selectedImgSampleIds, setSelectedImgSampleIds] = useState<string[]>(() =>
    DEFAULT_IMAGE_SAMPLES.slice(0, 12).map((s) => s.id)
  );
  const [imgBatchWatermarkLabel, setImgBatchWatermarkLabel] = useState<string>('MARKSECURE PROTECTED • {name}');
  const [isImgBatchExporting, setIsImgBatchExporting] = useState<boolean>(false);
  const [imgBatchProgress, setImgBatchProgress] = useState<{ current: number; total: number; label: string } | null>(null);

  // --- 4K IMAGES BATCH (100 UHD SAMPLES) STATE ---
  const [uhdBatchCategory, setUhdBatchCategory] = useState<string>('All');
  const [uhdBatchSearch, setUhdBatchSearch] = useState<string>('');
  const [selectedUhdSampleIds, setSelectedUhdSampleIds] = useState<string[]>(() =>
    DEFAULT_4K_SAMPLES.slice(0, 8).map((s) => s.id)
  );
  const [uhdResolutionMode, setUhdResolutionMode] = useState<'studio_hd' | 'native_4k'>('studio_hd');
  const [isUhdBatchExporting, setIsUhdBatchExporting] = useState<boolean>(false);
  const [uhdBatchProgress, setUhdBatchProgress] = useState<{ current: number; total: number; label: string } | null>(null);

  // --- SMART CSV 500 BATCH GENERATOR STATE ---
  const [csvRecords, setCsvRecords] = useState<BatchCsvRecord[]>(() => generateDemo500StudentRecords(500));
  const [csvProgress, setCsvProgress] = useState<BatchGenerationProgress | null>(null);
  const [isCsvGenerating, setIsCsvGenerating] = useState<boolean>(false);
  const [csvTemplateChoice, setCsvTemplateChoice] = useState<'official_cert' | 'photograph' | 'image_sample' | 'photo_4k' | 'custom'>('official_cert');
  const [csvCustomImageUrl, setCsvCustomImageUrl] = useState<string | null>(null);
  const [csvCustomImageObj, setCsvCustomImageObj] = useState<HTMLImageElement | null>(null);
  const [csvNotification, setCsvNotification] = useState<string | null>(null);
  const [csvSearchTerm, setCsvSearchTerm] = useState<string>('');
  const abortCsvRef = React.useRef<boolean>(false);

  // --- SCHOLARSHIP AUDITOR STATE ---
  const [auditItems, setAuditItems] = useState<StudentBatchAuditItem[]>([]);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [auditProgress, setAuditProgress] = useState<number>(0);
  const [currentScanningIndex, setCurrentScanningIndex] = useState<number>(-1);
  const [filterVerdict, setFilterVerdict] = useState<'all' | 'approved' | 'flagged' | 'unmarked'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPreviewItem, setSelectedPreviewItem] = useState<StudentBatchAuditItem | null>(null);


  // Load initial demo scholarship batch on mount if auditItems is empty
  useEffect(() => {
    handleLoadDemoScholarshipBatch();
  }, []);

  // 1. Load Pre-configured Sample Scholarship Applicant Batch (5 Applicants)
  const handleLoadDemoScholarshipBatch = async () => {
    setIsAuditing(true);
    setAuditProgress(10);
    const newItems: StudentBatchAuditItem[] = [];

    for (let i = 0; i < SCHOLARSHIP_DEMO_APPLICANTS.length; i++) {
      const applicant = SCHOLARSHIP_DEMO_APPLICANTS[i];
      const dataUrl = await generateApplicantCertificateDataUrl(applicant);
      newItems.push({
        id: `demo-${applicant.id}-${Date.now()}`,
        studentName: applicant.studentName,
        filename: applicant.filename,
        dataUrl,
        source: 'demo',
        status: 'pending',
      });
      setAuditProgress(10 + Math.round(((i + 1) / SCHOLARSHIP_DEMO_APPLICANTS.length) * 40));
    }

    setAuditItems(newItems);
    setIsAuditing(false);
    setAuditProgress(0);

    // Automatically trigger scan across the newly loaded batch
    setTimeout(() => {
      runBatchAuditScan(newItems);
    }, 150);
  };

  // 2. Upload Student Certificates in Bulk (Multi-file)
  const handleUploadStudentCertificates = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      const newItems: StudentBatchAuditItem[] = files.map((file, idx) => {
        const cleanName = file.name
          .replace(/\.[^/.]+$/, '')
          .replace(/[-_]/g, ' ')
          .replace(/certificate/gi, '')
          .replace(/cert/gi, '')
          .trim();

        return {
          id: `upload-${Date.now()}-${idx}`,
          studentName: cleanName || `Student ${idx + 1}`,
          filename: file.name,
          dataUrl: URL.createObjectURL(file),
          source: 'upload',
          status: 'pending',
        };
      });

      setAuditItems((prev) => [...prev, ...newItems]);
      // Trigger scan on the newly uploaded items
      setTimeout(() => {
        runBatchAuditScan(newItems);
      }, 100);
    }
  };

  // 3. Run Cryptographic Batch Audit Scan
  const runBatchAuditScan = async (itemsToScan?: StudentBatchAuditItem[]) => {
    const targetItems = itemsToScan || auditItems;
    if (targetItems.length === 0) return;

    setIsAuditing(true);
    setAuditProgress(0);

    const updated = [...auditItems];

    for (let i = 0; i < targetItems.length; i++) {
      const current = targetItems[i];
      setCurrentScanningIndex(i);

      // Set status to scanning
      setAuditItems((prev) =>
        prev.map((item) => (item.id === current.id ? { ...item, status: 'scanning' } : item))
      );

      // Perform offscreen decode
      const res = await scanSingleCertificate(current.dataUrl);

      // Determine recommendation
      let recommendation: StudentBatchAuditItem['scholarshipRecommendation'] = 'MANUAL_VERIFICATION_REQUIRED';
      if (res.status === 'authentic') {
        recommendation = 'APPROVE';
      } else if (res.status === 'tampered') {
        recommendation = 'REJECT_FRAUD';
      } else if (res.status === 'forged') {
        recommendation = 'REJECT_FRAUD';
      } else {
        recommendation = 'MANUAL_VERIFICATION_REQUIRED';
      }

      const completedItem: StudentBatchAuditItem = {
        ...current,
        status: 'completed',
        verdict: res.status,
        matchScore: res.matchScore,
        certId: res.payload?.certId || 'UNVERIFIED',
        issuerOrg: res.payload?.issuer || 'Unknown Authority',
        issueDate: res.payload?.timestamp ? new Date(res.payload.timestamp).toLocaleDateString() : 'N/A',
        tamperedSectors: res.tamperedSectors,
        tamperDetails: res.tamperDetails,
        attackerType: res.attackerProfile?.attackerType,
        threatLevel: res.attackerProfile?.threatLevel,
        c2paVerified: res.c2paVerified,
        honeytokenTripped: res.honeytokenTripped,
        scholarshipRecommendation: recommendation,
      };

      // Update state
      setAuditItems((prev) =>
        prev.map((item) => (item.id === current.id ? completedItem : item))
      );

      // Report tampered or forged scholarship certificates to the Real-Time Admin Monitor
      if (res.status === 'tampered' || res.status === 'forged' || res.honeytokenTripped) {
        void reportForensicAlert({
          user,
          certId: res.payload?.certId || 'UNVERIFIED',
          verdict: res.status === 'authentic' ? 'tampered' : res.status,
          sourceModule: 'batch_audit',
          matchScore: res.matchScore ?? 0,
          tamperedSectors: res.tamperedSectors || [],
          tamperSummary:
            res.forgeryDetails ||
            res.tamperDetails ||
            `Batch audit flagged "${current.filename}" (${current.studentName}) as ${res.status.toUpperCase()}.`,
          honeytokenCanaryId: res.honeytokenTripped
            ? res.payload?.honeytokenCanary || 'CANARY-BATCH'
            : '',
          originalIssuerOrg: res.payload?.issuer || '',
          threatLevel: res.attackerProfile?.threatLevel,
        });
      }

      const progressPercent = Math.round(((i + 1) / targetItems.length) * 100);
      setAuditProgress(progressPercent);
    }

    setIsAuditing(false);
    setCurrentScanningIndex(-1);
  };

  // Helper: Decode a single certificate dataUrl via offscreen canvas
  const scanSingleCertificate = async (dataUrl: string): Promise<VerificationResult> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = async () => {
        try {
          const offCanvas = document.createElement('canvas');
          offCanvas.width = img.naturalWidth || 1200;
          offCanvas.height = img.naturalHeight || 850;
          const ctx = offCanvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) {
            resolve({
              status: 'not_found',
              matchScore: 0,
              attackResistanceLog: [],
            });
            return;
          }

          ctx.drawImage(img, 0, 0);
          const imgData = ctx.getImageData(0, 0, offCanvas.width, offCanvas.height);
          const verification = await decodeSteganography(imgData);
          resolve(verification);
        } catch {
          resolve({
            status: 'not_found',
            matchScore: 0,
            attackResistanceLog: [],
          });
        }
      };
      img.onerror = () => {
        resolve({
          status: 'not_found',
          matchScore: 0,
          attackResistanceLog: [],
        });
      };
      img.src = dataUrl;
    });
  };

  // 4. Export Scholarship Audit Report as CSV
  const handleExportCsvReport = () => {
    if (auditItems.length === 0) return;

    const headers = [
      'Student Name',
      'Original File',
      'Certificate ID',
      'Issuing Authority',
      'Cryptographic Verdict',
      'Integrity Score (%)',
      'Tampered Sectors',
      'Tamper / Forgery Notes',
      'Adversary Attribution',
      'Scholarship Committee Recommendation',
      'Audit Timestamp',
    ];

    const rows = auditItems.map((item) => [
      `"${item.studentName.replace(/"/g, '""')}"`,
      `"${item.filename.replace(/"/g, '""')}"`,
      `"${item.certId || 'N/A'}"`,
      `"${(item.issuerOrg || 'N/A').replace(/"/g, '""')}"`,
      `"${(item.verdict || 'PENDING').toUpperCase()}"`,
      `"${item.matchScore !== undefined ? item.matchScore.toFixed(1) + '%' : 'N/A'}"`,
      `"${item.tamperedSectors && item.tamperedSectors.length > 0 ? item.tamperedSectors.join('; ') : 'None (100% Intact)'}"`,
      `"${(item.tamperDetails || 'No tampering detected. Cryptographic provenance verified.').replace(/"/g, '""')}"`,
      `"${(item.attackerType || 'None').replace(/"/g, '""')}"`,
      `"${item.scholarshipRecommendation || 'PENDING_REVIEW'}"`,
      `"${new Date().toISOString()}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `MarkSecure_Scholarship_Audit_Report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 5. Export Cryptographic JSON Dossier
  const handleExportJsonDossier = () => {
    const dossier = {
      auditTitle: 'MarkSecure Scholarship Credential Batch Forensic Audit',
      auditTimestamp: new Date().toISOString(),
      auditor: 'MarkSecure Digital Registrar & Forensics Verifier',
      totalApplicants: auditItems.length,
      metrics: {
        approvedAuthentic: auditItems.filter((i) => i.verdict === 'authentic').length,
        tamperedFlagged: auditItems.filter((i) => i.verdict === 'tampered').length,
        forgedCounterfeit: auditItems.filter((i) => i.verdict === 'forged').length,
        unmarkedPending: auditItems.filter((i) => i.verdict === 'not_found' || !i.verdict).length,
      },
      applicants: auditItems.map((item) => ({
        id: item.id,
        studentName: item.studentName,
        filename: item.filename,
        certificateId: item.certId,
        issuingAuthority: item.issuerOrg,
        verdict: item.verdict,
        matchScore: item.matchScore,
        tamperedSectors: item.tamperedSectors,
        tamperDetails: item.tamperDetails,
        threatLevel: item.threatLevel,
        attackerType: item.attackerType,
        c2paVerified: item.c2paVerified,
        scholarshipDecision: item.scholarshipRecommendation,
      })),
    };

    const blob = new Blob([JSON.stringify(dossier, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Scholarship_Forensic_Dossier_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Deep-dive inspection: Jump to Forensics Verifier with this exact certificate
  const handleInspectInVerifier = (item: StudentBatchAuditItem) => {
    if (onNavigateToVerifier) {
      onNavigateToVerifier(item.dataUrl);
    }
  };

  // Filtered and Searched Audit Items
  const filteredAuditItems = auditItems.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      item.studentName.toLowerCase().includes(q) ||
      item.filename.toLowerCase().includes(q) ||
      (item.certId && item.certId.toLowerCase().includes(q));

    if (!matchesSearch) return false;

    if (filterVerdict === 'approved') return item.verdict === 'authentic';
    if (filterVerdict === 'flagged') return item.verdict === 'tampered' || item.verdict === 'forged';
    if (filterVerdict === 'unmarked') return item.verdict === 'not_found';
    return true;
  });

  // KPI Calculations
  const totalCount = auditItems.length;
  const approvedCount = auditItems.filter((i) => i.verdict === 'authentic').length;
  const tamperedCount = auditItems.filter((i) => i.verdict === 'tampered').length;
  const forgedCount = auditItems.filter((i) => i.verdict === 'forged').length;
  const unmarkedCount = auditItems.filter((i) => i.verdict === 'not_found' || !i.verdict).length;
  const authenticityRate = totalCount > 0 ? Math.round((approvedCount / totalCount) * 100) : 0;

  // --- IMAGE SAMPLES BATCH EXPORT & NAVIGATION ---
  const filteredImageBatchSamples = DEFAULT_IMAGE_SAMPLES.filter((item) => {
    const matchCat = imgBatchCategory === 'All' || item.category === imgBatchCategory;
    const q = imgBatchSearch.toLowerCase().trim();
    const matchQ =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const handleToggleImageSampleId = (id: string) => {
    soundEngine.playLockClick();
    setSelectedImgSampleIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExportImageSamplesBatchZip = async () => {
    const items = DEFAULT_IMAGE_SAMPLES.filter((s) => selectedImgSampleIds.includes(s.id));
    if (items.length === 0) return;

    setIsImgBatchExporting(true);
    setImgBatchProgress({ current: 0, total: items.length, label: 'Initializing ZIP Engine...' });
    soundEngine.warmUp();

    try {
      const zip = new JSZip();
      const folder = zip.folder('marksecure_image_samples_batch')!;
      const manifest: string[] = ['ID,Title,Category,Resolution,Status'];

      for (let i = 0; i < items.length; i++) {
        const sample = items[i];
        setImgBatchProgress({ current: i + 1, total: items.length, label: sample.title });
        const img = await loadBatchImageSafe(sample.url, sample.title);

        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 1600;
        canvas.height = img.naturalHeight || 1067;

        await renderWatermarkOnCanvas({
          canvas,
          baseImage: img,
          type: watermarkType,
          textConfig: {
            ...textConfig,
            text: imgBatchWatermarkLabel.replace('{name}', sample.title),
          },
          logoConfig,
          positionConfig,
          forensics: {
            ...forensics,
            recipientName: sample.title,
            certificateId: `IMG-${sample.id.toUpperCase()}`,
          },
          customLogoImage,
        });

        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.93)
        );
        const safeTitle = sample.title.replace(/[^a-zA-Z0-9_-]/g, '_');
        if (blob) {
          folder.file(`${sample.id}_${safeTitle}.jpg`, blob);
          manifest.push(`"${sample.id}","${sample.title}","${sample.category}","${canvas.width}x${canvas.height}","WATERMARKED"`);
        }

        if (i % 3 === 0) await new Promise((r) => setTimeout(r, 0));
      }

      zip.file('image_samples_batch_manifest.csv', manifest.join('\n'));
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(zipBlob);
      a.download = `MarkSecure_Image_Samples_Batch_${items.length}_${Date.now()}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      soundEngine.playAuthenticTune2s();
    } finally {
      setIsImgBatchExporting(false);
      setImgBatchProgress(null);
    }
  };

  // --- 4K IMAGES BATCH EXPORT & NAVIGATION ---
  const filtered4kBatchSamples = DEFAULT_4K_SAMPLES.filter((item) => {
    const matchCat = uhdBatchCategory === 'All' || item.category === uhdBatchCategory;
    const q = uhdBatchSearch.toLowerCase().trim();
    const matchQ =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const handleToggle4kSampleId = (id: string) => {
    soundEngine.playLockClick();
    setSelectedUhdSampleIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExport4kBatchZip = async () => {
    const items = DEFAULT_4K_SAMPLES.filter((s) => selectedUhdSampleIds.includes(s.id));
    if (items.length === 0) return;

    setIsUhdBatchExporting(true);
    setUhdBatchProgress({ current: 0, total: items.length, label: 'Preparing 4K Render Pipeline...' });
    soundEngine.warmUp();

    try {
      const zip = new JSZip();
      const folder = zip.folder('marksecure_4k_samples_batch')!;
      const manifest: string[] = ['ID,Title,Category,Dimensions,SecurityLevel,Status'];

      for (let i = 0; i < items.length; i++) {
        const sample = items[i];
        setUhdBatchProgress({ current: i + 1, total: items.length, label: sample.title });
        const sourceUrl =
          uhdResolutionMode === 'native_4k'
            ? sample.url
            : sample.url.replace('w=3840', 'w=1920');
        const img = await loadBatchImageSafe(sourceUrl, sample.title);

        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || (uhdResolutionMode === 'native_4k' ? 3840 : 1920);
        canvas.height = img.naturalHeight || (uhdResolutionMode === 'native_4k' ? 2160 : 1080);

        await renderWatermarkOnCanvas({
          canvas,
          baseImage: img,
          type: watermarkType,
          textConfig: {
            ...textConfig,
            text: `${sample.title} • 4K MASTER PROTECTED`,
          },
          logoConfig,
          positionConfig,
          forensics: {
            ...forensics,
            recipientName: sample.title,
            certificateId: `4K-${sample.id.toUpperCase()}`,
          },
          customLogoImage,
        });

        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.94)
        );
        const safeTitle = sample.title.replace(/[^a-zA-Z0-9_-]/g, '_');
        if (blob) {
          folder.file(`${sample.id}_${safeTitle}.jpg`, blob);
          manifest.push(
            `"${sample.id}","${sample.title}","${sample.category}","${canvas.width}x${canvas.height}","${forensics.securityLevel}","PROTECTED"`
          );
        }

        if (i % 2 === 0) await new Promise((r) => setTimeout(r, 0));
      }

      zip.file('batch_4k_manifest.csv', manifest.join('\n'));
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(zipBlob);
      a.download = `MarkSecure_4K_Batch_${items.length}_${Date.now()}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      soundEngine.playAuthenticTune2s();
    } finally {
      setIsUhdBatchExporting(false);
      setUhdBatchProgress(null);
    }
  };

  // --- SMART CSV 500 BATCH GENERATOR HANDLERS ---
  const handleLoad500DemoRecords = () => {
    soundEngine.playLockClick();
    const demoRecords = generateDemo500StudentRecords(500);
    setCsvRecords(demoRecords);
    setCsvNotification(`✓ Successfully loaded 500 demo students with IDs and DD/MM/YYYY dates`);
    setTimeout(() => setCsvNotification(null), 3500);
  };

  const handleDownloadCsvTemplate = () => {
    soundEngine.playLockClick();
    const csvContent = generateCsvTemplateText();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students_batch_template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleUploadCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (evt) => {
        const text = evt.target?.result as string;
        if (text) {
          const parsed = parseUploadedCsv(text);
          if (parsed.length > 0) {
            soundEngine.playShutterClick();
            setCsvRecords(parsed);
            setCsvNotification(`✓ Successfully imported ${parsed.length} student records from CSV!`);
            setTimeout(() => setCsvNotification(null), 3500);
          } else {
            setCsvNotification('⚠️ Could not find valid records in uploaded CSV. Please check formatting.');
            setTimeout(() => setCsvNotification(null), 4000);
          }
        }
      };
      reader.readAsText(file);
    }
  };

  const handleUploadCustomTemplateImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        setCsvCustomImageUrl(url);
        setCsvCustomImageObj(img);
        setCsvTemplateChoice('custom');
        soundEngine.playShutterClick();
      };
      img.src = url;
    }
  };

  const handleStartCsvZipBatch = async () => {
    if (csvRecords.length === 0) return;
    setIsCsvGenerating(true);
    abortCsvRef.current = false;
    soundEngine.warmUp();

    try {
      // Determine template image source safely
      let targetSrc = SAMPLE_CERTIFICATE_URL;
      let label = 'Certificate Sample';
      if (csvTemplateChoice === 'photograph') {
        targetSrc = SAMPLE_PHOTOGRAPH_URL;
        label = 'Portrait Sample';
      } else if (csvTemplateChoice === 'image_sample') {
        targetSrc = DEFAULT_IMAGE_SAMPLES[0].url;
        label = DEFAULT_IMAGE_SAMPLES[0].title;
      } else if (csvTemplateChoice === 'photo_4k') {
        targetSrc = DEFAULT_4K_SAMPLES[0].url.replace('w=3840', 'w=1920');
        label = DEFAULT_4K_SAMPLES[0].title;
      } else if (csvTemplateChoice === 'custom' && csvCustomImageUrl) {
        targetSrc = csvCustomImageUrl;
        label = 'Custom Base';
      }

      const baseImg = await loadBatchImageSafe(targetSrc, label);

      const zipBlob = await generateWatermarkedZipFromCsv(csvRecords, baseImg, {
        watermarkType,
        textConfig,
        logoConfig,
        positionConfig,
        forensics,
        customLogoImage,
        format: 'jpeg',
        quality: 0.92,
        onProgress: (p) => {
          setCsvProgress(p);
        },
        shouldAbort: () => abortCsvRef.current,
      });

      // Trigger automatic one-click download
      const a = document.createElement('a');
      a.href = URL.createObjectURL(zipBlob);
      a.download = `MarkSecure_Batch_${csvRecords.length}_Certificates_${Date.now()}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      soundEngine.playAuthenticTune2s();
      setCsvNotification(`🎉 Done! Downloaded all ${csvRecords.length} certificates in a single ZIP file.`);
      setTimeout(() => setCsvNotification(null), 5000);
    } catch (err: any) {
      if (err.message?.includes('cancelled')) {
        soundEngine.playLockClick();
        setCsvNotification('Batch generation cancelled.');
      } else {
        console.error('Batch generation failed', err);
        setCsvNotification('Batch generation failed. Please try again.');
      }
      setTimeout(() => setCsvNotification(null), 4000);
    } finally {
      setIsCsvGenerating(false);
      setCsvProgress(null);
    }
  };

  const handleCancelCsvBatch = () => {
    abortCsvRef.current = true;
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#11070e] overflow-hidden select-none">
      {/* Top Engine Navigation Bar — wraps cleanly across desktop & tablet widths without horizontal scrollbars */}
      <div className="border-b border-white/10 bg-[#160a15]/90 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between shrink-0 gap-2.5">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#10050d] rounded-xl border border-white/10">
          <button
            type="button"
            onClick={() => setEngineTab('scholarship_audit')}
            style={
              engineTab === 'scholarship_audit'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 10px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              engineTab === 'scholarship_audit'
                ? 'text-white'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 text-amber-300" />
            <span>Scholarship Auditor</span>
          </button>

          <button
            type="button"
            onClick={() => setEngineTab('csv_generation')}
            style={
              engineTab === 'csv_generation'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 10px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              engineTab === 'csv_generation'
                ? 'text-white'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Smart CSV 500</span>
          </button>

          <button
            type="button"
            onClick={() => setEngineTab('image_samples_batch')}
            style={
              engineTab === 'image_samples_batch'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 10px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              engineTab === 'image_samples_batch'
                ? 'text-white'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Images className="w-3.5 h-3.5 text-amber-300" />
            <span>Image Samples Batch (100)</span>
          </button>

          <button
            type="button"
            onClick={() => setEngineTab('4k_samples_batch')}
            style={
              engineTab === '4k_samples_batch'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 10px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              engineTab === '4k_samples_batch'
                ? 'text-white'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Camera className="w-3.5 h-3.5 text-emerald-300" />
            <span>4K Images Batch (100)</span>
          </button>
        </div>

        {/* Global Privacy Indicator */}
        <div className="hidden xl:flex items-center gap-2 text-xs text-neutral-400">
          <span className="font-medium text-neutral-300">Concurrent LSB Stego Engine</span>
          <span>•</span>
          <span>100% Client-Side Privacy</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODE 1: SCHOLARSHIP CERTIFICATE BATCH AUDITOR                             */}
      {/* ========================================================================= */}
      {engineTab === 'scholarship_audit' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Action Header & Bulk Controls */}
          <div className="border-b border-white/10 bg-[#160a14]/65 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center shadow-md border border-white/20"
                style={{ backgroundImage: activeGradient.css }}
              >
                <ShieldCheck className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-white font-display flex items-center gap-2">
                  <span>Student Scholarship Credential Auditor</span>
                  <span className="text-[11px] font-mono font-medium text-neutral-400">
                    ({auditItems.length} submissions)
                  </span>
                </h2>
                <p className="text-[11px] text-neutral-400">
                  Simultaneously authenticate batches of student certificates against tamper attacks, AI inpainting & counterfeiting.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Load Sample Scholarship Batch */}
              <button
                onClick={handleLoadDemoScholarshipBatch}
                disabled={isAuditing}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-200 bg-amber-950/40 hover:bg-amber-900/60 border border-amber-600/40 rounded-xl transition-all shadow-sm cursor-pointer disabled:opacity-50"
                title="Load 5 realistic applicant certificates (Authentic, Tampered with AI Inpainting, and Forged)"
              >
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>Load Sample Applicant Batch</span>
              </button>

              {/* Upload Multiple Certificates */}
              <label
                style={{
                  borderColor: `${activeGradient.primaryColor}66`,
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border rounded-xl cursor-pointer transition-all shadow-sm"
                title="Select multiple student certificate images from your device"
              >
                <Upload className="w-3.5 h-3.5 text-neutral-200" />
                <span>Upload Student Submissions</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={handleUploadStudentCertificates}
                />
              </label>

              {/* Run Verification Scan */}
              <button
                onClick={() => runBatchAuditScan()}
                disabled={isAuditing || auditItems.length === 0}
                style={{
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white rounded-xl transition-all shadow-md cursor-pointer hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              >
                {isAuditing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Scanning ({auditProgress}%)</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Scan All Certificates</span>
                  </>
                )}
              </button>

              {/* Export CSV Report */}
              <button
                onClick={handleExportCsvReport}
                disabled={auditItems.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-neutral-200 bg-[#220c1e] hover:bg-[#32132c] border border-white/15 rounded-xl transition-all cursor-pointer disabled:opacity-40"
                title="Download complete Registrar Audit Report as CSV spreadsheet"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Audit CSV</span>
              </button>

              {/* Export JSON Dossier */}
              <button
                onClick={handleExportJsonDossier}
                disabled={auditItems.length === 0}
                className="p-2 text-neutral-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all cursor-pointer disabled:opacity-40"
                title="Export cryptographic JSON manifest for accreditation records"
              >
                <FileText className="w-3.5 h-3.5" />
              </button>

              {/* Clear Roster */}
              {auditItems.length > 0 && (
                <button
                  onClick={() => setAuditItems([])}
                  className="p-2 text-neutral-400 hover:text-rose-400 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all cursor-pointer"
                  title="Clear all submissions"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Active Scan Progress Bar */}
          {isAuditing && (
            <div className="w-full bg-[#180914] h-1.5 relative overflow-hidden shrink-0">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${auditProgress}%`,
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 0 10px ${activeGradient.primaryColor}`,
                }}
              />
            </div>
          )}

          {/* KPI Metrics Dashboard Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-5 border-b border-white/10 bg-[#140711]/90 p-3 sm:px-6 gap-2 sm:gap-4 shrink-0 text-xs">
            <div className="bg-[#1c0a18]/70 border border-white/10 rounded-xl p-2.5 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-semibold text-neutral-400 tracking-wider block">
                  Total Applicants
                </span>
                <span className="text-lg font-bold text-white font-mono tabular-nums">{totalCount}</span>
              </div>
              <Award className="w-5 h-5 text-neutral-500" />
            </div>

            <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-2.5 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-semibold text-emerald-400 tracking-wider block">
                  Approved Authentic
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-lg font-bold text-emerald-300 font-mono tabular-nums">{approvedCount}</span>
                  <span className="text-[10px] text-emerald-400/80">({authenticityRate}%)</span>
                </div>
              </div>
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>

            <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl p-2.5 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-semibold text-amber-400 tracking-wider block">
                  Tampered Flagged
                </span>
                <span className="text-lg font-bold text-amber-300 font-mono tabular-nums">{tamperedCount}</span>
              </div>
              <AlertTriangle className="w-5 h-5 text-amber-400" />
            </div>

            <div className="bg-rose-950/30 border border-rose-500/30 rounded-xl p-2.5 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-semibold text-rose-400 tracking-wider block">
                  Forged / Counterfeit
                </span>
                <span className="text-lg font-bold text-rose-300 font-mono tabular-nums">{forgedCount}</span>
              </div>
              <ShieldX className="w-5 h-5 text-rose-400" />
            </div>

            <div className="bg-neutral-900/60 border border-white/10 rounded-xl p-2.5 flex items-center justify-between col-span-2 sm:col-span-1">
              <div>
                <span className="text-[10px] uppercase font-semibold text-neutral-400 tracking-wider block">
                  Unmarked / Review
                </span>
                <span className="text-lg font-bold text-neutral-300 font-mono tabular-nums">{unmarkedCount}</span>
              </div>
              <FileText className="w-5 h-5 text-neutral-500" />
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="px-4 sm:px-6 py-2.5 border-b border-white/10 bg-[#160a14]/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 shrink-0 text-xs">
            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1">
              <button
                onClick={() => setFilterVerdict('all')}
                className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  filterVerdict === 'all'
                    ? 'bg-white/15 text-white font-semibold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                All Applicants ({totalCount})
              </button>
              <button
                onClick={() => setFilterVerdict('approved')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  filterVerdict === 'approved'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold'
                    : 'text-neutral-400 hover:text-emerald-300'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Approved ({approvedCount})</span>
              </button>
              <button
                onClick={() => setFilterVerdict('flagged')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  filterVerdict === 'flagged'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 font-semibold'
                    : 'text-neutral-400 hover:text-rose-300'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Flagged / Fraud ({tamperedCount + forgedCount})</span>
              </button>
              <button
                onClick={() => setFilterVerdict('unmarked')}
                className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  filterVerdict === 'unmarked'
                    ? 'bg-white/15 text-white font-semibold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Unmarked ({unmarkedCount})
              </button>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search applicant name or cert ID..."
                className="w-full bg-[#10050d] border border-white/15 rounded-lg pl-8 pr-3 py-1 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {/* Main Roster Table / Card Content */}
          <div className="flex-1 overflow-auto p-4 sm:p-6">
            {auditItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 shadow-xl border border-white/20"
                  style={{ backgroundImage: activeGradient.css }}
                >
                  <GraduationCap className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2 font-display">
                  No Student Certificates in Batch Roster
                </h3>
                <p className="text-xs text-neutral-400 mb-6 leading-relaxed">
                  Upload multiple student certificate files at once or click below to load a simulated scholarship applicant batch with authentic, tampered (AI inpainting), and forged submissions.
                </p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleLoadDemoScholarshipBatch}
                    style={{
                      backgroundImage: activeGradient.css,
                      boxShadow: `0 4px 16px ${activeGradient.primaryColor}55`,
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white shadow-md hover:scale-105 transition-all cursor-pointer"
                  >
                    Load Sample Scholarship Batch (5 Applicants)
                  </button>
                </div>
              </div>
            ) : filteredAuditItems.length === 0 ? (
              <div className="py-16 text-center text-xs text-neutral-400">
                No applicants match the current filter or search criteria.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAuditItems.map((item, index) => {
                  const isScanningThis = currentScanningIndex === index && isAuditing;
                  const isApproved = item.verdict === 'authentic';
                  const isTampered = item.verdict === 'tampered';
                  const isForged = item.verdict === 'forged';
                  const isUnmarked = item.verdict === 'not_found' || !item.verdict;

                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                        isApproved
                          ? 'bg-[#141b16]/75 border-emerald-500/35 hover:border-emerald-500/60 shadow-lg'
                          : isTampered
                          ? 'bg-[#1e130f]/75 border-amber-500/40 hover:border-amber-500/70 shadow-lg'
                          : isForged
                          ? 'bg-[#200d14]/75 border-rose-500/45 hover:border-rose-500/80 shadow-lg'
                          : 'bg-[#180a16]/65 border-white/10 hover:border-white/20'
                      }`}
                    >
                      <div className="p-3.5 sm:p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        {/* Column 1: Thumbnail & Student Identity */}
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {/* Image Thumbnail with zoom trigger */}
                          <div
                            onClick={() => setSelectedPreviewItem(item)}
                            className="relative w-20 h-14 sm:w-24 sm:h-16 rounded-lg bg-black/60 border border-white/15 overflow-hidden shrink-0 group cursor-pointer"
                            title="Click to preview certificate"
                          >
                            <img
                              src={item.dataUrl}
                              alt={item.studentName}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Eye className="w-4 h-4 text-white" />
                            </div>

                            {/* Corner Status Badge */}
                            <div className="absolute top-1 right-1">
                              {isApproved && (
                                <span className="p-0.5 rounded-full bg-emerald-500 text-white shadow block">
                                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                                </span>
                              )}
                              {isTampered && (
                                <span className="p-0.5 rounded-full bg-amber-500 text-white shadow block">
                                  <AlertTriangle className="w-2.5 h-2.5" />
                                </span>
                              )}
                              {isForged && (
                                <span className="p-0.5 rounded-full bg-rose-500 text-white shadow block">
                                  <ShieldX className="w-2.5 h-2.5" />
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Student Details */}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-bold text-sm sm:text-base text-white truncate font-display">
                                {item.studentName}
                              </h4>
                              {item.source === 'demo' && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/10 text-neutral-300 font-mono">
                                  Demo
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-neutral-400 truncate flex items-center gap-1.5 mt-0.5">
                              <span className="font-mono text-neutral-300">{item.certId || 'Awaiting Scan'}</span>
                              <span>·</span>
                              <span>{item.issuerOrg || item.filename}</span>
                            </div>
                          </div>
                        </div>

                        {/* Column 2: Cryptographic Verdict & Integrity Score */}
                        <div className="flex items-center gap-4 shrink-0 flex-wrap">
                          {/* Integrity Score */}
                          <div className="text-right">
                            <span className="text-[10px] text-neutral-400 block uppercase tracking-wider font-semibold">
                              Integrity
                            </span>
                            <div className="font-mono text-sm sm:text-base font-extrabold tabular-nums">
                              {item.status === 'scanning' ? (
                                <span className="text-cyan-400 animate-pulse">Scanning...</span>
                              ) : item.matchScore !== undefined ? (
                                <span
                                  className={
                                    isApproved
                                      ? 'text-emerald-400'
                                      : isTampered
                                      ? 'text-amber-400'
                                      : isForged
                                      ? 'text-rose-400'
                                      : 'text-neutral-400'
                                  }
                                >
                                  {item.matchScore.toFixed(1)}%
                                </span>
                              ) : (
                                <span className="text-neutral-500">Unscanned</span>
                              )}
                            </div>
                          </div>

                          {/* Recommendation Status Pill */}
                          <div className="min-w-[170px]">
                            {item.status === 'scanning' ? (
                              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cyan-950/40 border border-cyan-500/40 text-cyan-300 text-xs font-semibold animate-pulse">
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Verifying Sectors...</span>
                              </div>
                            ) : isApproved ? (
                              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-300 text-xs font-bold shadow-md">
                                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                                <span>SCHOLARSHIP APPROVED</span>
                              </div>
                            ) : isTampered ? (
                              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-950/60 border border-amber-500/50 text-amber-300 text-xs font-bold shadow-md">
                                <AlertTriangle className="w-4 h-4 text-amber-400" />
                                <span>TAMPERED: REJECTED</span>
                              </div>
                            ) : isForged ? (
                              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-950/70 border border-rose-500/60 text-rose-300 text-xs font-black shadow-md">
                                <ShieldX className="w-4 h-4 text-rose-400" />
                                <span>FORGED: FRAUD ALERT</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-700 text-neutral-300 text-xs font-medium">
                                <FileText className="w-3.5 h-3.5 text-neutral-400" />
                                <span>MANUAL REVIEW NEEDED</span>
                              </div>
                            )}
                          </div>

                          {/* Sector Integrity Mini-Grid */}
                          <div className="hidden lg:flex flex-col items-center">
                            <span className="text-[9px] text-neutral-400 uppercase tracking-wider mb-1 font-mono">
                              Sectors
                            </span>
                            <div className="flex items-center gap-1">
                              {[0, 1, 2, 3, 4].map((sec) => {
                                const isCompromised = item.tamperedSectors?.includes(sec);
                                return (
                                  <div
                                    key={sec}
                                    title={`Sector ${sec}: ${
                                      isCompromised ? 'Compromised / Manipulated' : isApproved ? 'Cryptographically Intact' : 'Unchecked'
                                    }`}
                                    className={`w-3.5 h-3.5 rounded-sm font-mono text-[8px] flex items-center justify-center font-bold ${
                                      isCompromised
                                        ? 'bg-rose-600 text-white'
                                        : isApproved
                                        ? 'bg-emerald-600 text-white'
                                        : isForged
                                        ? 'bg-rose-950 text-rose-400 border border-rose-500/40'
                                        : 'bg-neutral-800 text-neutral-400'
                                    }`}
                                  >
                                    {sec}
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Actions: Deep-Dive in Forensics Verifier */}
                          <div className="flex items-center gap-1.5">
                            {onNavigateToVerifier && (
                              <button
                                onClick={() => handleInspectInVerifier(item)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shadow-sm cursor-pointer ${
                                  isTampered || isForged
                                    ? 'bg-rose-600/90 hover:bg-rose-500 text-white hover:scale-105 active:scale-95'
                                    : 'bg-white/10 hover:bg-white/20 text-white'
                                }`}
                                title="Open this certificate in the Forensics Verifier for pixel-level heatmap inspection and legal cease-and-desist generation"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Deep Inspect</span>
                              </button>
                            )}

                            <button
                              onClick={() => {
                                setAuditItems((prev) => prev.filter((it) => it.id !== item.id));
                              }}
                              className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-400 hover:bg-white/5 transition-colors cursor-pointer"
                              title="Remove applicant from batch"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Forensic Detail Callout Bar (when tampered or forged) */}
                      {(isTampered || isForged) && item.tamperDetails && (
                        <div className="px-4 py-2 border-t border-rose-500/20 bg-rose-950/20 flex flex-wrap items-center justify-between text-[11px] text-neutral-300 gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-rose-400">Forensic Attribution:</span>
                            <span>{item.tamperDetails}</span>
                          </div>
                          {item.attackerType && (
                            <div className="flex items-center gap-1 text-rose-300 font-mono text-[10px]">
                              <span>Threat:</span>
                              <span className="font-bold">{item.attackerType}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Certificate Preview Modal */}
          {selectedPreviewItem && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-in fade-in duration-200">
              <div className="w-full max-w-3xl rounded-2xl bg-[#160a14] border border-white/20 shadow-2xl overflow-hidden flex flex-col">
                <div className="p-4 border-b border-white/10 flex items-center justify-between bg-[#1f0d1b]">
                  <div className="flex items-center gap-2.5">
                    <GraduationCap className="w-5 h-5 text-amber-400" />
                    <div>
                      <h3 className="font-bold text-white text-sm">{selectedPreviewItem.studentName}</h3>
                      <p className="text-[11px] text-neutral-400 font-mono">
                        {selectedPreviewItem.certId} · {selectedPreviewItem.filename}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedPreviewItem(null)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-4 bg-black/90 flex items-center justify-center max-h-[70vh] overflow-auto">
                  <img
                    src={selectedPreviewItem.dataUrl}
                    alt={selectedPreviewItem.studentName}
                    className="max-w-full max-h-[60vh] object-contain rounded-lg border border-white/10 shadow-2xl"
                  />
                </div>

                <div className="p-4 border-t border-white/10 bg-[#160a14] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-neutral-400">Verdict:</span>
                    <span
                      className={`text-xs font-bold font-mono px-2 py-0.5 rounded ${
                        selectedPreviewItem.verdict === 'authentic'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                          : selectedPreviewItem.verdict === 'tampered'
                          ? 'bg-amber-950 text-amber-300 border border-amber-500/40'
                          : 'bg-rose-950 text-rose-300 border border-rose-500/40'
                      }`}
                    >
                      {(selectedPreviewItem.verdict || 'UNSCANNED').toUpperCase()} ({selectedPreviewItem.matchScore?.toFixed(1) || '0'}%)
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {onNavigateToVerifier && (
                      <button
                        onClick={() => {
                          const item = selectedPreviewItem;
                          setSelectedPreviewItem(null);
                          handleInspectInVerifier(item);
                        }}
                        style={{ backgroundImage: activeGradient.css }}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white shadow-md cursor-pointer hover:scale-105"
                      >
                        Deep Inspect in Forensics Verifier
                      </button>
                    )}
                    <button
                      onClick={() => setSelectedPreviewItem(null)}
                      className="px-3 py-1.5 rounded-xl text-xs font-medium text-neutral-300 hover:text-white bg-white/10"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 3: SMART CSV BATCH GENERATION (1-CLICK 500 CERTIFICATES)            */}
      {/* ========================================================================= */}
      {engineTab === 'csv_generation' && (
        <div className="flex-1 flex flex-col overflow-hidden relative">
          {/* Notification Banner */}
          {csvNotification && (
            <div className="bg-emerald-950/90 border-b border-emerald-500/40 text-emerald-200 px-4 py-2 text-xs flex items-center justify-between shrink-0 animate-in fade-in duration-150">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="font-semibold">{csvNotification}</span>
              </div>
              <button
                onClick={() => setCsvNotification(null)}
                className="text-emerald-400 hover:text-white text-xs font-mono"
              >
                ✕
              </button>
            </div>
          )}

          {/* Header Controls Bar */}
          <div className="border-b border-white/10 bg-[#160a14]/80 px-4 sm:px-6 py-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shrink-0">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2 font-display">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Smart CSV Batch Generation (1-Click 500 Certificates)</span>
              </h2>
              <p className="text-xs text-neutral-300 mt-0.5">
                Upload a CSV with names, student IDs, and dates. Auto-generates individual watermarked, tamper-proof certificates in seconds, packed into a single ZIP.
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              {/* 1-Click Load 500 Demo Students */}
              <button
                type="button"
                onClick={handleLoad500DemoRecords}
                disabled={isCsvGenerating}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold transition-all cursor-pointer shadow-xs disabled:opacity-50"
                title="Populate 500 realistic student records with IDs and DD/MM/YYYY dates"
              >
                <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                <span>⚡ 1-Click Load 500 Students</span>
              </button>

              {/* Upload CSV File */}
              <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-neutral-200 text-xs font-semibold cursor-pointer transition-colors shadow-xs">
                <Upload className="w-3.5 h-3.5 text-cyan-400" />
                <span>Upload CSV</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={handleUploadCsvFile}
                  disabled={isCsvGenerating}
                />
              </label>

              {/* Download CSV Template */}
              <button
                type="button"
                onClick={handleDownloadCsvTemplate}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 hover:text-white text-xs font-medium transition-colors cursor-pointer"
                title="Download template CSV with name, student_id, and date columns"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-neutral-400" />
                <span>CSV Template</span>
              </button>

              {/* Template Base Dropdown */}
              <select
                value={csvTemplateChoice}
                onChange={(e) => setCsvTemplateChoice(e.target.value as any)}
                disabled={isCsvGenerating}
                className="bg-[#10050d] border border-white/15 rounded-xl px-2.5 py-1.5 text-xs text-neutral-200 focus:outline-none focus:border-amber-400"
              >
                <option value="official_cert">Base: Official Diploma Sample</option>
                <option value="photograph">Base: Portrait Photo Sample</option>
                <option value="image_sample">Base: Image Sample (Alpine Ridge)</option>
                <option value="photo_4k">Base: 4K Sample (Matterhorn UHD)</option>
                <option value="custom">Base: Custom Uploaded Image</option>
              </select>

              {/* Custom Base Image Uploader if selected */}
              {csvTemplateChoice === 'custom' && (
                <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 text-xs font-medium cursor-pointer">
                  <Upload className="w-3 h-3" />
                  <span>{csvCustomImageUrl ? 'Replace Base Image' : 'Upload Base Image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleUploadCustomTemplateImage}
                  />
                </label>
              )}

              {/* Primary 1-Click Generate Button */}
              <button
                type="button"
                onClick={handleStartCsvZipBatch}
                disabled={isCsvGenerating || csvRecords.length === 0}
                style={{
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 4px 16px ${activeGradient.primaryColor}55`,
                }}
                className="flex items-center gap-2 px-4 py-1.5 rounded-xl text-white font-bold text-xs shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:opacity-50 shrink-0"
              >
                {isCsvGenerating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Generating ({csvProgress?.percent || 0}%)</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Generate & Download All ZIP ({csvRecords.length})</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Live Batch Progress Overlay during generation */}
          {isCsvGenerating && csvProgress && (
            <div className="bg-[#1d0b1a] border-b border-amber-500/30 p-4 sm:px-6 shadow-xl shrink-0 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2.5">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md font-bold"
                    style={{ backgroundImage: activeGradient.css }}
                  >
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-bold text-sm">
                        Watermarking Certificate {csvProgress.currentIndex} of {csvProgress.totalCount}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400 text-neutral-950 font-bold font-mono">
                        {csvProgress.percent}%
                      </span>
                    </div>
                    <p className="text-xs text-amber-300 font-mono mt-0.5">
                      Current: {csvProgress.currentName} · Speed: ~{csvProgress.speedPerSecond} certs/sec · ETA: {csvProgress.estimatedSecondsLeft}s
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCancelCsvBatch}
                  className="self-start sm:self-auto px-3 py-1.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-300 text-xs font-semibold cursor-pointer transition-colors"
                >
                  Cancel Batch
                </button>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-[#12050e] h-2 rounded-full overflow-hidden border border-white/10">
                <div
                  className="h-full transition-all duration-150 rounded-full"
                  style={{
                    width: `${csvProgress.percent}%`,
                    backgroundImage: activeGradient.css,
                  }}
                />
              </div>
            </div>
          )}

          {/* Table Search & Meta Header */}
          <div className="px-4 sm:px-6 py-3 border-b border-white/10 bg-[#130612]/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 text-xs text-neutral-300">
              <span className="font-bold text-white font-mono">{csvRecords.length} Records Loaded</span>
              <span>•</span>
              <span className="text-neutral-400">Date Format: <strong className="text-cyan-300">DD/MM/YYYY</strong></span>
              <span>•</span>
              <span className="text-neutral-400">Security: <strong className="text-emerald-300">5-Sector LSB + QR + C2PA</strong></span>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                placeholder="Search students or IDs..."
                value={csvSearchTerm}
                onChange={(e) => setCsvSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-[#10050d] border border-white/15 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {/* Records Table */}
          <div className="flex-1 overflow-auto p-4 sm:p-6">
            <div className="bg-[#150713]/90 border border-white/10 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-neutral-300">
                  <thead className="bg-[#1d0a1b] text-neutral-400 uppercase text-[10px] tracking-wider border-b border-white/10">
                    <tr>
                      <th className="py-3 px-4 w-16">#</th>
                      <th className="py-3 px-4">Student / Recipient Name</th>
                      <th className="py-3 px-4">Student ID / Serial</th>
                      <th className="py-3 px-4">Issue Date (DD/MM/YYYY)</th>
                      <th className="py-3 px-4">Cryptographic Protection</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                    {csvRecords
                      .filter(
                        (r) =>
                          !csvSearchTerm.trim() ||
                          r.name.toLowerCase().includes(csvSearchTerm.toLowerCase()) ||
                          r.studentId.toLowerCase().includes(csvSearchTerm.toLowerCase())
                      )
                      .slice(0, 100)
                      .map((record, index) => (
                        <tr key={record.id} className="hover:bg-white/5 transition-colors">
                          <td className="py-2.5 px-4 text-neutral-500 font-bold">
                            {String(index + 1).padStart(3, '0')}
                          </td>
                          <td className="py-2.5 px-4 font-sans font-bold text-white">
                            {record.name}
                          </td>
                          <td className="py-2.5 px-4 text-cyan-300">
                            {record.studentId}
                          </td>
                          <td className="py-2.5 px-4 text-amber-300">
                            {record.date}
                          </td>
                          <td className="py-2.5 px-4">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-[10px] font-sans font-semibold">
                              ✓ 5x Stego + Canary Tripwire
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setCsvRecords((prev) => prev.filter((r) => r.id !== record.id));
                                soundEngine.playLockClick();
                              }}
                              className="text-neutral-500 hover:text-rose-400 p-1 rounded transition-colors"
                              title="Delete record from batch"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

              {csvRecords.length > 100 && (
                <div className="p-3 text-center text-xs text-neutral-400 border-t border-white/10 bg-[#12050e]">
                  Showing first 100 of {csvRecords.length} records. All {csvRecords.length} will be generated into the final ZIP.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 4: IMAGE SAMPLES BATCH (100 CURATED WEB IMAGES)                      */}
      {/* ========================================================================= */}
      {engineTab === 'image_samples_batch' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="border-b border-white/10 bg-[#160a14]/75 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2 font-display">
                <Images className="w-4 h-4 text-amber-400" />
                <span>Image Samples Batch Engine (100 Curated Web Images)</span>
              </h2>
              <p className="text-xs text-neutral-300 mt-0.5">
                Select curated Nature, Architecture, Art, Urban, or Tech images to batch-watermark &amp; embed LSB steganography into a ZIP archive.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={imgBatchWatermarkLabel}
                onChange={(e) => setImgBatchWatermarkLabel(e.target.value)}
                placeholder="Batch overlay text ({name})..."
                className="px-3 py-1.5 rounded-xl bg-[#10050d] border border-white/15 text-xs text-white w-52 focus:outline-none focus:border-amber-400"
                title="Watermark text stamped across every selected image ({name} auto-fills the image title)"
              />
              <button
                type="button"
                onClick={() => {
                  soundEngine.playLockClick();
                  setSelectedImgSampleIds(filteredImageBatchSamples.slice(0, 10).map((s) => s.id));
                }}
                className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-xs text-neutral-200 cursor-pointer whitespace-nowrap"
              >
                Select 10
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playLockClick();
                  setSelectedImgSampleIds(filteredImageBatchSamples.map((s) => s.id));
                }}
                className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-xs text-neutral-200 cursor-pointer whitespace-nowrap"
              >
                Select Filtered ({filteredImageBatchSamples.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedImgSampleIds([])}
                className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/10 text-xs text-neutral-300 cursor-pointer whitespace-nowrap"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleExportImageSamplesBatchZip}
                disabled={isImgBatchExporting || selectedImgSampleIds.length === 0}
                style={{
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                }}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold text-white shadow-md cursor-pointer hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 whitespace-nowrap"
              >
                {isImgBatchExporting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>
                      Processing {imgBatchProgress?.current || 0}/{imgBatchProgress?.total || 0}
                    </span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Process &amp; ZIP ({selectedImgSampleIds.length})</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {isImgBatchExporting && imgBatchProgress && (
            <div className="px-6 py-2 bg-[#1e0b19] border-b border-amber-400/30 flex items-center justify-between text-xs text-amber-200 shrink-0">
              <span className="truncate font-mono">
                Watermarking [{imgBatchProgress.current}/{imgBatchProgress.total}]: {imgBatchProgress.label}
              </span>
              <span className="font-mono font-bold">
                {Math.round((imgBatchProgress.current / imgBatchProgress.total) * 100)}%
              </span>
            </div>
          )}

          {/* Filter & Category Row */}
          <div className="px-4 sm:px-6 py-2.5 border-b border-white/10 bg-[#130612]/70 flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {['All', 'Nature', 'Architecture', 'Art & Abstract', 'Urban & Street', 'Technology'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setImgBatchCategory(cat)}
                  className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    imgBatchCategory === cat
                      ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40 font-semibold'
                      : 'bg-white/5 text-neutral-400 hover:text-white border border-transparent'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={imgBatchSearch}
                onChange={(e) => setImgBatchSearch(e.target.value)}
                placeholder="Search 100 image samples..."
                className="w-full pl-8 pr-3 py-1.5 bg-[#10050d] border border-white/15 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {/* Grid */}
          <div className="flex-1 overflow-auto p-4 sm:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-10">
              {filteredImageBatchSamples.map((sample) => {
                const isSelected = selectedImgSampleIds.includes(sample.id);
                return (
                  <div
                    key={sample.id}
                    onClick={() => handleToggleImageSampleId(sample.id)}
                    className={`rounded-2xl overflow-hidden border transition-all cursor-pointer flex flex-col group ${
                      isSelected
                        ? 'bg-[#210d1b]/90 border-amber-400/70 shadow-lg ring-1 ring-amber-400/40'
                        : 'bg-[#170914]/80 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="h-40 bg-black/70 relative overflow-hidden">
                      <img
                        src={sample.thumbUrl}
                        alt={sample.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 text-[10px] font-mono text-neutral-200 border border-white/15">
                        {sample.category}
                      </div>
                      <div
                        className={`absolute top-2 right-2 w-6 h-6 rounded-lg flex items-center justify-center border transition-colors ${
                          isSelected
                            ? 'bg-amber-400 border-amber-300 text-neutral-950'
                            : 'bg-black/60 border-white/25 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    </div>
                    <div className="p-3 flex-1 flex flex-col justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-white truncate">{sample.title}</div>
                        <div className="text-[11px] text-neutral-400 line-clamp-2 mt-0.5">
                          {sample.description}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 pt-2 border-t border-white/10">
                        {onSendToStudio && (
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              soundEngine.playLockClick();
                              const img = await loadBatchImageSafe(sample.url, sample.title);
                              onSendToStudio(img, sample.title, sample.category);
                            }}
                            className="flex-1 py-1.5 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Load Studio
                          </button>
                        )}
                        {onNavigateToVerifier && (
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              soundEngine.playLockClick();
                              const img = await loadBatchImageSafe(sample.url, sample.title);
                              const c = document.createElement('canvas');
                              c.width = img.naturalWidth || 1600;
                              c.height = img.naturalHeight || 1067;
                              const ctx = c.getContext('2d');
                              ctx?.drawImage(img, 0, 0);
                              onNavigateToVerifier(c.toDataURL('image/png'));
                            }}
                            className="py-1.5 px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-200 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Verify
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 5: 4K IMAGES BATCH (100 UHD 4K PHOTOGRAPHS)                          */}
      {/* ========================================================================= */}
      {engineTab === '4k_samples_batch' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="border-b border-white/10 bg-[#160a14]/75 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2 font-display">
                <Camera className="w-4 h-4 text-emerald-400" />
                <span>4K Images Batch Engine (100 Ultra-HD Photographs)</span>
              </h2>
              <p className="text-xs text-neutral-300 mt-0.5">
                Batch-apply visual watermarks, metallic folio metadata, and 5-sector anti-remover LSB protection across 4K landscape, macro, urban, and space photographs.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={uhdResolutionMode}
                onChange={(e) => setUhdResolutionMode(e.target.value as 'studio_hd' | 'native_4k')}
                className="bg-[#10050d] border border-white/15 rounded-xl px-2.5 py-1.5 text-xs text-neutral-200 focus:outline-none focus:border-emerald-400"
              >
                <option value="studio_hd">Output: Fast Studio 1920px</option>
                <option value="native_4k">Output: Native 4K UHD 3840px</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playLockClick();
                  setSelectedUhdSampleIds(filtered4kBatchSamples.slice(0, 8).map((s) => s.id));
                }}
                className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-xs text-neutral-200 cursor-pointer whitespace-nowrap"
              >
                Select 8
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playLockClick();
                  setSelectedUhdSampleIds(filtered4kBatchSamples.map((s) => s.id));
                }}
                className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-xs text-neutral-200 cursor-pointer whitespace-nowrap"
              >
                Select Filtered ({filtered4kBatchSamples.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedUhdSampleIds([])}
                className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/10 text-xs text-neutral-300 cursor-pointer whitespace-nowrap"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleExport4kBatchZip}
                disabled={isUhdBatchExporting || selectedUhdSampleIds.length === 0}
                style={{
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                }}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold text-white shadow-md cursor-pointer hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 whitespace-nowrap"
              >
                {isUhdBatchExporting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>
                      Rendering {uhdBatchProgress?.current || 0}/{uhdBatchProgress?.total || 0}
                    </span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Process 4K ZIP ({selectedUhdSampleIds.length})</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {isUhdBatchExporting && uhdBatchProgress && (
            <div className="px-6 py-2 bg-[#1e0b19] border-b border-emerald-400/30 flex items-center justify-between text-xs text-emerald-200 shrink-0">
              <span className="truncate font-mono">
                4K Watermarking [{uhdBatchProgress.current}/{uhdBatchProgress.total}]: {uhdBatchProgress.label}
              </span>
              <span className="font-mono font-bold">
                {Math.round((uhdBatchProgress.current / uhdBatchProgress.total) * 100)}%
              </span>
            </div>
          )}

          {/* Filter & Search Row */}
          <div className="px-4 sm:px-6 py-2.5 border-b border-white/10 bg-[#130612]/70 flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {['All', 'Landscape 4K', 'Urban 4K', 'Macro 4K', 'Space 4K', 'Architecture 4K'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setUhdBatchCategory(cat)}
                  className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    uhdBatchCategory === cat
                      ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 font-semibold'
                      : 'bg-white/5 text-neutral-400 hover:text-white border border-transparent'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={uhdBatchSearch}
                onChange={(e) => setUhdBatchSearch(e.target.value)}
                placeholder="Search 100 4K photographs..."
                className="w-full pl-8 pr-3 py-1.5 bg-[#10050d] border border-white/15 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>

          {/* 4K Grid */}
          <div className="flex-1 overflow-auto p-4 sm:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-10">
              {filtered4kBatchSamples.map((sample) => {
                const isSelected = selectedUhdSampleIds.includes(sample.id);
                return (
                  <div
                    key={sample.id}
                    onClick={() => handleToggle4kSampleId(sample.id)}
                    className={`rounded-2xl overflow-hidden border transition-all cursor-pointer flex flex-col group ${
                      isSelected
                        ? 'bg-[#10201b]/90 border-emerald-400/70 shadow-lg ring-1 ring-emerald-400/40'
                        : 'bg-[#170914]/80 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="h-40 bg-black/70 relative overflow-hidden">
                      <img
                        src={sample.thumbUrl}
                        alt={sample.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 text-[10px] font-mono text-emerald-300 border border-emerald-400/30">
                        {sample.resolution}
                      </div>
                      <div
                        className={`absolute top-2 right-2 w-6 h-6 rounded-lg flex items-center justify-center border transition-colors ${
                          isSelected
                            ? 'bg-emerald-400 border-emerald-300 text-neutral-950'
                            : 'bg-black/60 border-white/25 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    </div>
                    <div className="p-3 flex-1 flex flex-col justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-white truncate">{sample.title}</div>
                        <div className="text-[11px] text-neutral-400 line-clamp-2 mt-0.5">
                          {sample.description}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 pt-2 border-t border-white/10">
                        {onSendToStudio && (
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              soundEngine.playLockClick();
                              const img = await loadBatchImageSafe(
                                uhdResolutionMode === 'native_4k' ? sample.url : sample.url.replace('w=3840', 'w=1920'),
                                sample.title
                              );
                              onSendToStudio(img, sample.title, sample.category);
                            }}
                            className="flex-1 py-1.5 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Load Studio
                          </button>
                        )}
                        {onNavigateToVerifier && (
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              soundEngine.playLockClick();
                              const img = await loadBatchImageSafe(sample.url.replace('w=3840', 'w=1920'), sample.title);
                              const c = document.createElement('canvas');
                              c.width = img.naturalWidth || 1920;
                              c.height = img.naturalHeight || 1080;
                              const ctx = c.getContext('2d');
                              ctx?.drawImage(img, 0, 0);
                              onNavigateToVerifier(c.toDataURL('image/png'));
                            }}
                            className="py-1.5 px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-200 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Verify
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

