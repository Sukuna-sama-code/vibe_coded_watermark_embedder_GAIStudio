import React, { useState, useEffect } from 'react';
import JSZip from 'jszip';
import {
  TextWatermarkConfig,
  LogoWatermarkConfig,
  PositionConfig,
  ForensicSecurityConfig,
  WatermarkType,
  VerificationResult,
} from '../types';
import { renderWatermarkOnCanvas } from '../engine/watermarkEngine';
import { decodeSteganography } from '../engine/stegoEngine';
import { WebGradient, WEB_GRADIENTS } from '../engine/webGradients';
import {
  ScholarshipApplicantDemo,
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
  FileCheck2,
  FileText,
  Search,
  ExternalLink,
  Trash2,
  RefreshCw,
  Sparkles,
  Award,
  Maximize2,
  Eye,
  SlidersHorizontal,
  X,
  Check,
  Clock,
  Filter,
  FileSpreadsheet,
  Zap,
} from 'lucide-react';
import {
  generateDemo500StudentRecords,
  generateCsvTemplateText,
  parseUploadedCsv,
  generateWatermarkedZipFromCsv,
  BatchGenerationProgress,
} from '../engine/batchCsvGenerator';
import { SAMPLE_CERTIFICATE_URL, SAMPLE_PHOTOGRAPH_URL } from '../assets/sampleAssets';
import { soundEngine } from '../engine/soundEngine';
import { BatchCsvRecord } from '../types';


interface BatchProcessorProps {
  watermarkType: WatermarkType;
  textConfig: TextWatermarkConfig;
  logoConfig: LogoWatermarkConfig;
  positionConfig: PositionConfig;
  forensics: ForensicSecurityConfig;
  customLogoImage: HTMLImageElement | null;
  activeGradient?: WebGradient;
  onNavigateToVerifier?: (dataUrl: string) => void;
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

interface WatermarkBatchItem {
  id: string;
  name: string;
  recipient: string;
  src: string;
  status: 'pending' | 'processing' | 'done';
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
}) => {
  // Top-level engine mode: Scholarship Auditor vs Bulk Watermarker vs Smart CSV 500 Generator
  const [engineTab, setEngineTab] = useState<'scholarship_audit' | 'bulk_watermark' | 'csv_generation'>('scholarship_audit');

  // --- SMART CSV 500 BATCH GENERATOR STATE ---
  const [csvRecords, setCsvRecords] = useState<BatchCsvRecord[]>(() => generateDemo500StudentRecords(500));
  const [csvProgress, setCsvProgress] = useState<BatchGenerationProgress | null>(null);
  const [isCsvGenerating, setIsCsvGenerating] = useState<boolean>(false);
  const [csvTemplateChoice, setCsvTemplateChoice] = useState<'official_cert' | 'photograph' | 'custom'>('official_cert');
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

  // --- WATERMARK EMBEDDER STATE ---
  const [watermarkItems, setWatermarkItems] = useState<WatermarkBatchItem[]>([
    {
      id: '1',
      name: 'Certificate_Elena_Rostova.png',
      recipient: 'Elena Rostova',
      src: 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=1200',
      status: 'pending',
    },
    {
      id: '2',
      name: 'Certificate_Marcus_Thorne.png',
      recipient: 'Marcus Thorne',
      src: 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=1200',
      status: 'pending',
    },
    {
      id: '3',
      name: 'Certificate_Dr_Sarah_Lin.png',
      recipient: 'Dr. Sarah Lin',
      src: 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=1200',
      status: 'pending',
    },
  ]);
  const [isWatermarking, setIsWatermarking] = useState<boolean>(false);
  const [watermarkProgress, setWatermarkProgress] = useState<number>(0);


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

  // --- BULK WATERMARK HANDLER ---
  const handleWatermarkUploadFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newItems: WatermarkBatchItem[] = Array.from(e.target.files).map((file, idx) => ({
        id: `upload-${Date.now()}-${idx}`,
        name: file.name,
        recipient: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
        src: URL.createObjectURL(file),
        status: 'pending',
      }));
      setWatermarkItems((prev) => [...prev, ...newItems]);
    }
  };

  const handleProcessWatermarkZip = async () => {
    setIsWatermarking(true);
    setWatermarkProgress(0);

    const zip = new JSZip();
    const folder = zip.folder('marksecure_watermarked')!;

    for (let i = 0; i < watermarkItems.length; i++) {
      const item = watermarkItems[i];
      setWatermarkItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, status: 'processing' } : it))
      );

      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = item.src;
      });

      const offCanvas = document.createElement('canvas');
      offCanvas.width = img.naturalWidth || 1200;
      offCanvas.height = img.naturalHeight || 900;

      await renderWatermarkOnCanvas({
        canvas: offCanvas,
        baseImage: img,
        type: watermarkType,
        textConfig,
        logoConfig,
        positionConfig,
        forensics: {
          ...forensics,
          recipientName: item.recipient,
          certificateId: `MKSEC-${Date.now().toString().slice(-5)}-${i + 1}`,
        },
        customLogoImage,
      });

      const blob = await new Promise<Blob | null>((resolve) => {
        offCanvas.toBlob((b) => resolve(b), 'image/jpeg', 0.95);
      });

      if (blob) {
        folder.file(`watermarked_${item.name}`, blob);
      }

      setWatermarkItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, status: 'done' } : it))
      );
      setWatermarkProgress(Math.round(((i + 1) / watermarkItems.length) * 100));
    }

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(zipBlob);
    a.download = `MarkSecure_Batch_Watermarks_${Date.now()}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setIsWatermarking(false);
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
      // Determine template image source
      let targetSrc = SAMPLE_CERTIFICATE_URL;
      if (csvTemplateChoice === 'photograph') {
        targetSrc = SAMPLE_PHOTOGRAPH_URL;
      } else if (csvTemplateChoice === 'custom' && csvCustomImageUrl) {
        targetSrc = csvCustomImageUrl;
      }

      // Pre-load base image
      const baseImg = new Image();
      baseImg.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        baseImg.onload = () => resolve();
        baseImg.onerror = () => resolve(); // fallback
        baseImg.src = targetSrc;
      });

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
      {/* Top Engine Navigation Bar */}
      <div className="h-13 border-b border-white/10 bg-[#160a15]/90 px-4 sm:px-6 flex items-center justify-between shrink-0 gap-3 overflow-x-auto">
        {/* Triple Mode Switcher Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-[#10050d] rounded-xl border border-white/10 shrink-0">
          <button
            onClick={() => setEngineTab('scholarship_audit')}
            style={
              engineTab === 'scholarship_audit'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 10px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              engineTab === 'scholarship_audit'
                ? 'text-white'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <GraduationCap className="w-4 h-4 text-amber-300" />
            <span>Scholarship Certificate Auditor</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/40 text-white font-mono">
              Batch Verify
            </span>
          </button>

          <button
            onClick={() => setEngineTab('csv_generation')}
            style={
              engineTab === 'csv_generation'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 10px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              engineTab === 'csv_generation'
                ? 'text-white'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Zap className="w-4 h-4 text-amber-400" />
            <span>Smart CSV 500 Batch Generation</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-400/20 text-amber-300 font-mono font-bold">
              1-Click 500
            </span>
          </button>

          <button
            onClick={() => setEngineTab('bulk_watermark')}
            style={
              engineTab === 'bulk_watermark'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 10px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              engineTab === 'bulk_watermark'
                ? 'text-white'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Layers className="w-4 h-4 text-cyan-400" />
            <span>Multi-Image Watermark</span>
          </button>
        </div>


        {/* Global Stats or Action indicator */}
        <div className="hidden sm:flex items-center gap-3 text-xs text-neutral-400">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-medium text-neutral-300">Concurrent LSB Stego Engine</span>
          </div>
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
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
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
      {/* MODE 2: BULK WATERMARK & EMBEDDING ENGINE                                */}
      {/* ========================================================================= */}
      {engineTab === 'bulk_watermark' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="border-b border-white/10 bg-[#160a14]/65 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 shrink-0">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2 font-display">
                <Layers className="w-4 h-4 text-cyan-400" />
                <span>Bulk Watermark & Mass Embedding</span>
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Apply military-grade forensic steganography, text overlays, and QR stamps across hundreds of certificates simultaneously.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-neutral-200 bg-white/10 hover:bg-white/15 rounded-xl border border-white/15 cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5 text-cyan-400" />
                <span>Add More Images</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={handleWatermarkUploadFiles}
                />
              </label>

              <button
                onClick={handleProcessWatermarkZip}
                disabled={isWatermarking || watermarkItems.length === 0}
                style={{
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                }}
                className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white rounded-xl transition-all shadow-md cursor-pointer hover:scale-105 active:scale-95 disabled:opacity-50"
              >
                {isWatermarking ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Processing ({watermarkProgress}%)</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Process & Download All ZIP</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Progress bar */}
          {isWatermarking && (
            <div className="w-full bg-[#180914] h-1.5 relative overflow-hidden shrink-0">
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${watermarkProgress}%`,
                  backgroundImage: activeGradient.css,
                }}
              />
            </div>
          )}

          {/* Items Grid */}
          <div className="flex-1 overflow-auto p-4 sm:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {watermarkItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#180a16]/80 border border-white/10 rounded-2xl overflow-hidden flex flex-col group hover:border-white/30 transition-all shadow-lg"
                >
                  <div className="h-44 bg-black/60 relative overflow-hidden flex items-center justify-center">
                    <img
                      src={item.src}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-2 right-2">
                      {item.status === 'done' && (
                        <span className="p-1 rounded-full bg-emerald-500 text-white shadow">
                          <CheckCircle2 className="w-4 h-4" />
                        </span>
                      )}
                      {item.status === 'processing' && (
                        <span className="p-1 rounded-full bg-cyan-500 text-white shadow animate-spin">
                          <Loader2 className="w-4 h-4" />
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-3 text-xs space-y-2">
                    <div className="truncate font-semibold text-white">{item.name}</div>
                    <div>
                      <label className="text-[10px] text-neutral-400 block mb-0.5">
                        Dynamic Recipient Name
                      </label>
                      <input
                        type="text"
                        value={item.recipient}
                        onChange={(e) => {
                          const val = e.target.value;
                          setWatermarkItems((prev) =>
                            prev.map((it) => (it.id === item.id ? { ...it, recipient: val } : it))
                          );
                        }}
                        className="w-full bg-[#10050d] border border-white/15 rounded-lg px-2.5 py-1 text-white font-mono text-[11px] focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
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
                <option value="photograph">Base: Portrait Photo</option>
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
    </div>
  );
};

