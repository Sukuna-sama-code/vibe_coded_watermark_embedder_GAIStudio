import React, { useState, useEffect, useRef } from 'react';
import {
  CertificateTemplate,
  CertificateContent,
  CertificateCategory,
  ForensicSecurityConfig,
} from '../types';
import {
  CERTIFICATE_TEMPLATES,
  CERTIFICATE_CATEGORIES,
  DEFAULT_CERTIFICATE_CONTENT,
} from '../engine/certificateTemplates';
import {
  renderCertificateCanvas,
  exportCertificateDataUrl,
  embedForensicWatermarkOnCertificate,
  CertificateRenderOptions,
} from '../engine/certificateRenderer';
import {
  SAMPLE_CERTIFICATE_URL,
  SAMPLE_PHOTOGRAPH_URL,
  SAMPLE_BRAND_LOGO_URL,
} from '../assets/sampleAssets';
import { WebGradient, WEB_GRADIENTS } from '../engine/webGradients';
import { FoilType, renderFoilSheenOverlay } from '../engine/foilShaderEngine';
import { soundEngine } from '../engine/soundEngine';
import {
  Award,
  Search,
  Shuffle,
  Download,
  ShieldCheck,
  Send,
  FileCheck2,
  Lock,
  Layers,
  Check,
  Building,
  FileText,
  RotateCcw,
  SlidersHorizontal,
  Camera,
  Image as ImageIcon,
  Stamp,
  Sparkles,
  User,
  Palette,
  Copy,
} from 'lucide-react';

interface CertificateTemplatesTabProps {
  onSendToStudio: (dataUrl: string) => void;
  onSendToVerifier: (dataUrl: string) => void;
  activeGradient: WebGradient;
  forensics: ForensicSecurityConfig;
}

export const CertificateTemplatesTab: React.FC<CertificateTemplatesTabProps> = ({
  onSendToStudio,
  onSendToVerifier,
  activeGradient,
  forensics,
}) => {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('cert-001');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sidebarTab, setSidebarTab] = useState<'content' | 'gallery' | 'palette'>('content');
  const [templatePaletteSearch, setTemplatePaletteSearch] = useState<string>('');
  const [copiedGradId, setCopiedGradId] = useState<string | null>(null);
  const [activeFoil, setActiveFoil] = useState<FoilType>('none');

  // Sample Asset Integrations
  const [useOfficialCertImage, setUseOfficialCertImage] = useState<boolean>(false);
  const [includePhotoBadge, setIncludePhotoBadge] = useState<boolean>(false);
  const [useOfficialSealLogo, setUseOfficialSealLogo] = useState<boolean>(true);

  // Pre-loaded HTMLImage elements for sample assets
  const [sampleCertImg, setSampleCertImg] = useState<HTMLImageElement | null>(null);
  const [samplePhotoImg, setSamplePhotoImg] = useState<HTMLImageElement | null>(null);
  const [sampleLogoImg, setSampleLogoImg] = useState<HTMLImageElement | null>(null);

  // User-editable certificate content (initialized with default)
  const [content, setContent] = useState<CertificateContent>({
    ...DEFAULT_CERTIFICATE_CONTENT,
  });

  const [isWatermarking, setIsWatermarking] = useState<boolean>(false);
  const [notification, setNotification] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cachedCertCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRafRef = useRef<number | null>(null);

  // Pre-load the official sample certificate, photograph, and brand logo
  useEffect(() => {
    const certImg = new Image();
    certImg.crossOrigin = 'anonymous';
    certImg.onload = () => setSampleCertImg(certImg);
    certImg.src = SAMPLE_CERTIFICATE_URL;

    const photoImg = new Image();
    photoImg.crossOrigin = 'anonymous';
    photoImg.onload = () => setSamplePhotoImg(photoImg);
    photoImg.src = SAMPLE_PHOTOGRAPH_URL;

    const logoImg = new Image();
    logoImg.crossOrigin = 'anonymous';
    logoImg.onload = () => setSampleLogoImg(logoImg);
    logoImg.src = SAMPLE_BRAND_LOGO_URL;
  }, []);

  const selectedTemplate =
    CERTIFICATE_TEMPLATES.find((t) => t.id === selectedTemplateId) || CERTIFICATE_TEMPLATES[0];

  // Render options object
  const renderOptions: CertificateRenderOptions = {
    sampleCertImage: sampleCertImg,
    samplePhotoImage: samplePhotoImg,
    sealLogoImage: useOfficialSealLogo ? sampleLogoImg : null,
    includePhotoBadge,
    useOfficialCertImage,
  };

  // Re-render canvas whenever template, content, or sample asset toggles change
  useEffect(() => {
    if (canvasRef.current) {
      renderCertificateCanvas(canvasRef.current, selectedTemplate, content, 1, renderOptions);
      if (!cachedCertCanvasRef.current) {
        cachedCertCanvasRef.current = document.createElement('canvas');
      }
      const cached = cachedCertCanvasRef.current;
      cached.width = canvasRef.current.width;
      cached.height = canvasRef.current.height;
      const ctx = cached.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, cached.width, cached.height);
        ctx.drawImage(canvasRef.current, 0, 0);
      }
    }
  }, [
    selectedTemplate,
    content,
    useOfficialCertImage,
    includePhotoBadge,
    useOfficialSealLogo,
    sampleCertImg,
    samplePhotoImg,
    sampleLogoImg,
  ]);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3800);
  };

  // Filter templates by category and search query
  const filteredTemplates = CERTIFICATE_TEMPLATES.filter((t) => {
    const matchesCat = selectedCategory === 'All' || t.category === selectedCategory;
    const matchesSearch =
      searchQuery.trim() === '' ||
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase())) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  // Pick a random template from the 100
  const handlePickRandomTemplate = () => {
    setUseOfficialCertImage(false);
    const randomIndex = Math.floor(Math.random() * CERTIFICATE_TEMPLATES.length);
    const randomTemplate = CERTIFICATE_TEMPLATES[randomIndex];
    setSelectedTemplateId(randomTemplate.id);
    showNotification(`Selected #${randomTemplate.id.slice(5)}: ${randomTemplate.name}`);
  };

  // 1-Click Fill Preset Profiles (including Official Scanned Cert Sample)
  const handleApplyPresetProfile = (
    profile: 'official' | 'academic' | 'tech' | 'executive' | 'medical' | 'sports'
  ) => {
    if (profile === 'official') {
      setUseOfficialCertImage(true);
      setIncludePhotoBadge(true);
      setUseOfficialSealLogo(true);
      setContent((prev) => ({
        ...prev,
        recipientName: 'Dr. Katherine S. Vance, Ph.D.',
        title: 'DOCTOR OF CYBER FORENSICS',
        subtitle: 'The Stanford Institute of Security Studies hereby confers upon',
        description:
          'For pioneering research in multi-quadrant spread-spectrum steganography, tamper-evident cryptographic provenance, and high-fidelity watermark survivability under adversarial compression.',
        issuerName: 'Dr. Marcus Vance',
        issuerOrganization: 'Stanford Security & Cryptography Institute',
        signatory1Name: 'Dr. Marcus Vance',
        signatory1Title: 'Chair of Cyber Forensics',
        signatory2Name: 'Prof. Arthur Pendelton',
        signatory2Title: 'Dean of Advanced Engineering',
        certificateId: `STAN-${Date.now().toString().slice(-6)}`,
        issueDate: '10/10/2026',
      }));
      showNotification('Loaded Official Diploma Sample with high-res scanned assets');
    } else if (profile === 'academic') {
      setUseOfficialCertImage(false);
      setContent((prev) => ({
        ...prev,
        recipientName: 'Victoria E. Kensington',
        title: 'DOCTOR OF PHILOSOPHY',
        subtitle: 'The Academic Syndicate of Cambridge hereby confers upon',
        description:
          'Having defended the doctoral thesis in Quantum Informatics with Summa Cum Laude distinction and faculty commendation.',
        issuerOrganization: 'Cambridge Collegiate Syndicate',
        signatory1Name: 'Prof. Arthur Pendelton',
        signatory1Title: 'Dean of Faculty of Science',
        signatory2Name: 'Dr. Genevieve Vance',
        signatory2Title: 'Chancellor of the University',
        certificateId: `PHD-${Date.now().toString().slice(-6)}`,
        issueDate: '10/10/2026',
      }));
      showNotification('Loaded Academic Honors profile');
    } else if (profile === 'tech') {
      setUseOfficialCertImage(false);
      setContent((prev) => ({
        ...prev,
        recipientName: 'Ethan Zhang, M.Sc.',
        title: 'CERTIFIED AI NEURAL ARCHITECT',
        subtitle: 'The Deep Learning Standards Board certifies that',
        description:
          'Mastery in foundation model alignment, retrieval-augmented generation architectures, and distributed cluster fine-tuning.',
        issuerOrganization: 'AI Engineering Standards Authority',
        signatory1Name: 'Dr. Nikolai Tesla',
        signatory1Title: 'Chief AI Scientist',
        signatory2Name: 'Sarah Connor',
        signatory2Title: 'Global Engineering Director',
        certificateId: `AI-${Date.now().toString().slice(-6)}`,
        issueDate: '10/10/2026',
      }));
      showNotification('Loaded AI Systems Architect profile');
    } else if (profile === 'executive') {
      setUseOfficialCertImage(false);
      setContent((prev) => ({
        ...prev,
        recipientName: 'Marcus Aurelius Vance',
        title: 'EXECUTIVE LEADERSHIP COMMENDATION',
        subtitle: 'The Board of Governors proudly honors and recognizes',
        description:
          'For historic organizational turnaround, cross-continental market expansion, and inspirational leadership of 5,000+ employees.',
        issuerOrganization: 'International Executive Consortium',
        signatory1Name: 'Helena Sterling',
        signatory1Title: 'Chairwoman of the Board',
        signatory2Name: 'David Rockefeller',
        signatory2Title: 'President & Chief Executive Officer',
        certificateId: `EXEC-${Date.now().toString().slice(-6)}`,
        issueDate: '10/10/2026',
      }));
      showNotification('Loaded Executive Leadership profile');
    } else if (profile === 'medical') {
      setUseOfficialCertImage(false);
      setContent((prev) => ({
        ...prev,
        recipientName: 'Dr. Julian Montgomery, M.D.',
        title: 'FELLOW OF CLINICAL SURGERY',
        subtitle: 'The Royal College of Surgeons officially certifies that',
        description:
          'Having mastered cardiothoracic surgical techniques and completed 500+ successful operations with zero critical mortality.',
        issuerOrganization: 'Royal College of Physicians & Surgeons',
        signatory1Name: 'Dr. Elizabeth Blackwell',
        signatory1Title: 'President of Surgical Faculty',
        signatory2Name: 'Dr. Harvey Cushing',
        signatory2Title: 'Chief Medical Examiner',
        certificateId: `MED-${Date.now().toString().slice(-6)}`,
        issueDate: '10/10/2026',
      }));
      showNotification('Loaded Medical Doctor profile');
    } else if (profile === 'sports') {
      setUseOfficialCertImage(false);
      setContent((prev) => ({
        ...prev,
        recipientName: 'Alexander J. Mercer',
        title: 'WORLD CHAMPIONSHIP GOLD MEDAL',
        subtitle: 'Awarded to the indisputable first place tournament victor',
        description:
          'For breaking the world record and demonstrating athletic supremacy, mental stamina, and sportsmanship honor.',
        issuerOrganization: 'International Olympic Tournament Committee',
        signatory1Name: 'Baron Pierre de Coubertin',
        signatory1Title: 'Tournament Committee President',
        signatory2Name: 'Avery Brundage',
        signatory2Title: 'International Commissioner of Athletics',
        certificateId: `GOLD-${Date.now().toString().slice(-6)}`,
        issueDate: '10/10/2026',
      }));
      showNotification('Loaded Athletic Championship profile');
    }
  };

  // Generate new random Certificate ID
  const handleRandomizeCertId = () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const randomLetter = letters[Math.floor(Math.random() * letters.length)];
    const num = Math.floor(1000 + Math.random() * 9000);
    const newId = `CERT-2026-${randomLetter}${num}`;
    setContent((prev) => ({
      ...prev,
      certificateId: newId,
      verificationUrl: `verify.marksecure.io/cert/${newId}`,
    }));
    showNotification(`Generated new ID: ${newId}`);
  };

  // Set today's date in DD/MM/YYYY format
  const handleSetTodayDate = () => {
    const d = new Date();
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const dateStr = `${dd}/${mm}/${yyyy}`;
    setContent((prev) => ({ ...prev, issueDate: dateStr }));
    showNotification(`Date set to ${dateStr} (DDMMYYYY)`);
  };

  // Transfer certificate into Image Studio as base image
  const handleSendToImageStudio = () => {
    if (!canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    onSendToStudio(dataUrl);
    showNotification('Transferred certificate to Image Studio canvas!');
  };

  // Download High-Res Print-Ready PNG (2400x1700)
  const handleDownloadHighRes = async () => {
    showNotification('Rendering 300 DPI high-resolution print certificate...');
    const dataUrl = await exportCertificateDataUrl(selectedTemplate, content, true, renderOptions);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `Certificate_${content.recipientName.replace(/\s+/g, '_')}_${content.certificateId}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showNotification('High-resolution print certificate downloaded!');
  };

  // Embed Forensic Invisible Watermark & Download protected certificate
  const handleEmbedForensicsAndDownload = async () => {
    if (!canvasRef.current) return;
    setIsWatermarking(true);
    showNotification('Embedding MarkSecure anti-remover multi-quadrant steganography...');

    // Render fresh canvas at 1x
    const offCanvas = document.createElement('canvas');
    renderCertificateCanvas(offCanvas, selectedTemplate, content, 1, renderOptions);

    const embedResult = await embedForensicWatermarkOnCertificate(offCanvas, content, forensics);
    setIsWatermarking(false);

    if (embedResult.success) {
      const a = document.createElement('a');
      a.href = embedResult.dataUrl;
      a.download = `Forensic_Watermarked_${content.certificateId}_${content.recipientName.replace(
        /\s+/g,
        '_'
      )}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showNotification(
        `🛡️ Watermark embedded across ${embedResult.sectors} sectors! Certificate downloaded.`
      );
    } else {
      showNotification('Error embedding watermark.');
    }
  };

  // Embed Forensics & Send directly to Forensics Verifier tab
  const handleSendToForensicsVerifier = async () => {
    if (!canvasRef.current) return;
    showNotification('Embedding steganography & routing to Forensic Verifier...');
    const offCanvas = document.createElement('canvas');
    renderCertificateCanvas(offCanvas, selectedTemplate, content, 1, renderOptions);
    const embedResult = await embedForensicWatermarkOnCertificate(offCanvas, content, forensics);
    if (embedResult.success) {
      onSendToVerifier(embedResult.dataUrl);
    }
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full overflow-hidden bg-transparent select-none relative">
      {/* Toast Notification */}
      {notification && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-neutral-900/95 border border-emerald-500/50 text-emerald-300 px-4 py-2 rounded-xl text-xs font-semibold shadow-2xl flex items-center gap-2 animate-bounce backdrop-blur-xl">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{notification}</span>
        </div>
      )}

      {/* Main Center Area: Live Canvas & Certificate Stage */}
      <div className="flex-1 flex flex-col h-full overflow-hidden border-b lg:border-b-0 lg:border-r border-white/10">
        {/* Top Control Bar - Harmonized Glassmorphism */}
        <div className="h-12 border-b border-white/10 bg-neutral-950/70 backdrop-blur-xl px-4 flex items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none min-w-0">
            <span className="font-bold text-white flex items-center gap-1.5 shrink-0">
              <Award className="w-4 h-4" style={{ color: activeGradient.primaryColor }} />
              <span className="hidden sm:inline">100 Certificate Templates</span>
              <span className="sm:hidden">Templates</span>
            </span>

            {/* Template or Scanned Status */}
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 font-mono text-neutral-300 truncate max-w-[150px] sm:max-w-none shrink-0">
              {useOfficialCertImage ? 'Official Scanned Diploma' : selectedTemplate.name}
            </span>

            {/* Locked Shell Tag */}
            <span
              className="hidden md:inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md font-mono border shrink-0 transition-colors"
              style={{
                backgroundColor: `${activeGradient.primaryColor}15`,
                borderColor: `${activeGradient.primaryColor}35`,
                color: '#ffffff',
              }}
            >
              <Lock className="w-2.5 h-2.5" style={{ color: activeGradient.primaryColor }} />
              <span>Shell Geometry Locked</span>
            </span>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Integrated Sample Assets Quick Buttons */}
            <div className="hidden xl:flex items-center gap-1.5 pr-2 border-r border-white/10">
              <button
                onClick={() => {
                  setUseOfficialCertImage(!useOfficialCertImage);
                  showNotification(
                    !useOfficialCertImage
                      ? 'Switched to Official High-Res Scanned Diploma sample'
                      : 'Switched back to Vector Template'
                  );
                }}
                className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer border ${
                  useOfficialCertImage
                    ? 'bg-white/20 text-white border-white/40 shadow-sm'
                    : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/10'
                }`}
                title="Toggle the high-resolution scanned certificate sample image"
              >
                <ImageIcon className="w-3 h-3 text-emerald-400" />
                <span>Sample Cert</span>
              </button>

              <button
                onClick={() => {
                  setIncludePhotoBadge(!includePhotoBadge);
                  showNotification(
                    !includePhotoBadge
                      ? 'Embedded official sample recipient photograph'
                      : 'Removed recipient photo badge'
                  );
                }}
                className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer border ${
                  includePhotoBadge
                    ? 'bg-white/20 text-white border-white/40 shadow-sm'
                    : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/10'
                }`}
                title="Toggle embedding the official sample photograph"
              >
                <Camera className="w-3 h-3 text-cyan-400" />
                <span>Photo Badge</span>
              </button>
            </div>

            {/* Interactive Metallic Foil Simulation Selector */}
            <div className="flex items-center gap-1 bg-[#1c0a16]/80 border border-white/15 rounded-lg px-2 py-1 text-xs shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <select
                value={activeFoil}
                onChange={(e) => {
                  const foil = e.target.value as FoilType;
                  setActiveFoil(foil);
                  soundEngine.playFoilSheen();
                  if (canvasRef.current) {
                    renderCertificateCanvas(canvasRef.current, selectedTemplate, content, 1, renderOptions);
                  }
                }}
                title="Simulate hot-stamped metallic foil and hologram shader on certificate seals & borders"
                className="bg-transparent text-white font-medium focus:outline-none cursor-pointer text-xs pr-1"
              >
                <option value="none" className="bg-[#180916] text-neutral-300">Foil: None</option>
                <option value="gold" className="bg-[#180916] text-amber-300">24K Gold Foil</option>
                <option value="rose-gold" className="bg-[#180916] text-rose-300">Rose Gold Foil</option>
                <option value="hologram" className="bg-[#180916] text-cyan-300">Hologram Rainbow</option>
                <option value="obsidian" className="bg-[#180916] text-slate-300">Obsidian Chrome</option>
              </select>
            </div>

            <button
              onClick={() => {
                soundEngine.playStampSound();
                handlePickRandomTemplate();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-200 hover:text-white border border-white/10 transition-all text-xs font-medium cursor-pointer"
              title="Pick a random certificate template from the 100 designs"
            >
              <Shuffle className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Random (100)</span>
            </button>

            <button
              onClick={() => {
                soundEngine.playLockClick();
                handleSendToImageStudio();
              }}
              style={{
                backgroundImage: activeGradient.css,
                boxShadow: `0 2px 10px ${activeGradient.primaryColor}40`,
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white font-semibold text-xs transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              title="Send to Image Studio canvas for watermarks and logos"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Load in Studio</span>
            </button>
          </div>
        </div>

        {/* Live Canvas Viewport - Translucent backdrop compatible with background webgradient */}
        <div className="flex-1 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 lg:p-6 overflow-auto relative">
          <div className="relative shadow-2xl rounded-lg overflow-hidden border border-white/20 max-w-full max-h-full transition-transform duration-300">
            <canvas
              ref={canvasRef}
              onMouseMove={(e) => {
                if (activeFoil === 'none' || !canvasRef.current || !cachedCertCanvasRef.current) return;
                const canvas = canvasRef.current;
                const rect = canvas.getBoundingClientRect();
                const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                const relY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

                if (mouseRafRef.current) cancelAnimationFrame(mouseRafRef.current);
                mouseRafRef.current = requestAnimationFrame(() => {
                  const ctx = canvas.getContext('2d');
                  if (ctx && cachedCertCanvasRef.current) {
                    ctx.drawImage(cachedCertCanvasRef.current, 0, 0);
                    renderFoilSheenOverlay(canvas, activeFoil, { x: relX, y: relY }, 0.85);
                  }
                });
              }}
              className="block max-w-full max-h-[calc(100vh-160px)] w-auto h-auto object-contain shadow-2xl cursor-pointer"
              style={{
                aspectRatio: '1200 / 850',
                boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.7)',
              }}
            />

            {/* Locked Template Security Badge Overlay */}
            <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md border border-white/15 px-2 py-1 rounded-md text-[10px] text-neutral-200 flex items-center gap-1.5 pointer-events-none shadow-md">
              <Lock className="w-2.5 h-2.5" style={{ color: activeGradient.primaryColor }} />
              <span>
                {useOfficialCertImage
                  ? 'Official Scanned Diploma Archive'
                  : `Locked Frame #${selectedTemplate.id.slice(5)}`}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Certificate Action Bar */}
        <div className="h-14 border-t border-white/10 bg-neutral-950/70 backdrop-blur-xl px-4 flex items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2 text-neutral-400 text-[11px] overflow-hidden truncate">
            <span className="text-white font-semibold truncate">{content.recipientName}</span>
            <span className="hidden md:inline text-neutral-500">•</span>
            <span className="hidden md:inline text-neutral-300 truncate">{content.title}</span>
            <span className="hidden lg:inline text-neutral-500">•</span>
            <span className="hidden lg:inline text-neutral-400 truncate">
              {content.issuerOrganization}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleSendToForensicsVerifier}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-950/40 hover:bg-cyan-900/60 text-cyan-300 border border-cyan-500/30 transition-all font-medium cursor-pointer"
              title="Embed steganography and verify in Forensics tab"
            >
              <FileCheck2 className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Verify Forensics</span>
            </button>

            <button
              onClick={handleEmbedForensicsAndDownload}
              disabled={isWatermarking}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-500/40 transition-all font-semibold cursor-pointer shadow-md disabled:opacity-50"
              title="Embed invisible anti-remover watermark and download"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isWatermarking ? 'Embedding...' : 'Forensic Protected PNG'}</span>
            </button>

            <button
              onClick={handleDownloadHighRes}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white border border-white/15 transition-all font-medium cursor-pointer"
              title="Download print-ready 300 DPI high resolution PNG"
            >
              <Download className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Print PNG (300 DPI)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Right Sidebar: Content Editor & 100 Templates Gallery */}
      <aside className="w-full lg:w-96 bg-neutral-950/80 backdrop-blur-2xl flex flex-col text-xs text-neutral-300 shrink-0 border-l border-white/10 overflow-hidden">
        {/* Tab Headers */}
        <div className="flex border-b border-white/10 bg-neutral-900/60 p-1.5 gap-1.5 shrink-0">
          <button
            onClick={() => setSidebarTab('content')}
            style={
              sidebarTab === 'content'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 10px ${activeGradient.primaryColor}40`,
                  }
                : {}
            }
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg font-semibold transition-all cursor-pointer ${
              sidebarTab === 'content'
                ? 'text-white shadow-sm'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Edit Content</span>
          </button>

          <button
            onClick={() => setSidebarTab('gallery')}
            style={
              sidebarTab === 'gallery'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 10px ${activeGradient.primaryColor}40`,
                  }
                : {}
            }
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg font-semibold transition-all cursor-pointer ${
              sidebarTab === 'gallery'
                ? 'text-white shadow-sm'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>100 Templates</span>
          </button>

          <button
            onClick={() => setSidebarTab('palette')}
            style={
              sidebarTab === 'palette'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 10px ${activeGradient.primaryColor}40`,
                  }
                : {}
            }
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg font-semibold transition-all cursor-pointer ${
              sidebarTab === 'palette'
                ? 'text-white shadow-sm'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Palette ({WEB_GRADIENTS.length})</span>
          </button>
        </div>

        {/* Tab 1: Edit Certificate Content */}
        {sidebarTab === 'content' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Template Shell Lock Notice - Soft Frosted Glass Harmonized with User WebGradient */}
            <div
              className="p-3 rounded-xl border backdrop-blur-md flex items-start gap-2.5 transition-all shadow-sm"
              style={{
                backgroundColor: `${activeGradient.primaryColor}12`,
                borderColor: `${activeGradient.primaryColor}35`,
              }}
            >
              <div
                className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 shadow-sm"
                style={{
                  backgroundColor: `${activeGradient.primaryColor}22`,
                  borderColor: `${activeGradient.primaryColor}40`,
                }}
              >
                <Lock className="w-3.5 h-3.5" style={{ color: activeGradient.primaryColor }} />
              </div>
              <div className="min-w-0 flex-1">
                <span className="font-semibold text-white block text-xs tracking-tight">
                  Template Shell Locked
                </span>
                <span className="text-neutral-300 text-[11px] leading-relaxed block mt-0.5">
                  Decorative borders, guilloche patterns, gold foil, and seal geometries are locked to
                  guarantee authentic diploma structure. Customize your text content below:
                </span>
              </div>
            </div>

            {/* Integrated Sample Assets Toolbar */}
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5">
              <span className="text-[11px] font-bold text-neutral-300 flex items-center gap-1.5 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" style={{ color: activeGradient.primaryColor }} />
                <span>Integrated Sample Assets</span>
              </span>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => {
                    setUseOfficialCertImage(!useOfficialCertImage);
                    showNotification(
                      !useOfficialCertImage
                        ? 'Loaded high-res scanned certificate sample'
                        : 'Switched back to vector certificate'
                    );
                  }}
                  className={`p-2 rounded-lg border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                    useOfficialCertImage
                      ? 'bg-white/20 text-white border-white/40 shadow-sm'
                      : 'bg-black/30 hover:bg-black/50 text-neutral-300 border-white/10'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-[10px] font-semibold">Scanned Cert</span>
                </button>

                <button
                  onClick={() => {
                    setIncludePhotoBadge(!includePhotoBadge);
                    showNotification(
                      !includePhotoBadge
                        ? 'Recipient photo badge enabled'
                        : 'Recipient photo badge disabled'
                    );
                  }}
                  className={`p-2 rounded-lg border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                    includePhotoBadge
                      ? 'bg-white/20 text-white border-white/40 shadow-sm'
                      : 'bg-black/30 hover:bg-black/50 text-neutral-300 border-white/10'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="text-[10px] font-semibold">Sample Photo</span>
                </button>

                <button
                  onClick={() => {
                    setUseOfficialSealLogo(!useOfficialSealLogo);
                    showNotification(
                      !useOfficialSealLogo
                        ? 'Official MarkSecure crest seal logo enabled'
                        : 'Standard gold star emblem seal enabled'
                    );
                  }}
                  className={`p-2 rounded-lg border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                    useOfficialSealLogo
                      ? 'bg-white/20 text-white border-white/40 shadow-sm'
                      : 'bg-black/30 hover:bg-black/50 text-neutral-300 border-white/10'
                  }`}
                >
                  <Stamp className="w-3.5 h-3.5 text-amber-300" />
                  <span className="text-[10px] font-semibold">App Seal</span>
                </button>
              </div>
            </div>

            {/* Quick-Fill Preset Profiles */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-neutral-300 block uppercase tracking-wider">
                1-Click Preset Profiles
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleApplyPresetProfile('official')}
                  className="col-span-2 px-3 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-white text-left border border-white/15 hover:border-white/30 transition-all cursor-pointer flex items-center justify-between"
                  style={{
                    boxShadow: useOfficialCertImage ? `0 2px 10px ${activeGradient.primaryColor}30` : undefined,
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base shrink-0">📜</span>
                    <div className="min-w-0 truncate">
                      <span className="font-bold text-xs block text-white truncate">
                        Official Scanned Diploma
                      </span>
                      <span className="text-[10px] text-neutral-400 block truncate">
                        Dr. Katherine Vance • Stanford Forensics
                      </span>
                    </div>
                  </div>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono shrink-0">
                    SAMPLE
                  </span>
                </button>

                <button
                  onClick={() => handleApplyPresetProfile('academic')}
                  className="px-2.5 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] text-neutral-200 text-left border border-white/10 hover:border-white/20 transition-all cursor-pointer flex items-center gap-1.5 min-w-0"
                >
                  <span className="shrink-0">🎓</span>
                  <span className="truncate">Academic PhD</span>
                </button>
                <button
                  onClick={() => handleApplyPresetProfile('tech')}
                  className="px-2.5 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] text-neutral-200 text-left border border-white/10 hover:border-white/20 transition-all cursor-pointer flex items-center gap-1.5 min-w-0"
                >
                  <span className="shrink-0">💻</span>
                  <span className="truncate">AI Architect</span>
                </button>
                <button
                  onClick={() => handleApplyPresetProfile('executive')}
                  className="px-2.5 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] text-neutral-200 text-left border border-white/10 hover:border-white/20 transition-all cursor-pointer flex items-center gap-1.5 min-w-0"
                >
                  <span className="shrink-0">👔</span>
                  <span className="truncate">Executive VP</span>
                </button>
                <button
                  onClick={() => handleApplyPresetProfile('medical')}
                  className="px-2.5 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] text-neutral-200 text-left border border-white/10 hover:border-white/20 transition-all cursor-pointer flex items-center gap-1.5 min-w-0"
                >
                  <span className="shrink-0">🏥</span>
                  <span className="truncate">Chief Surgeon</span>
                </button>
                <button
                  onClick={() => handleApplyPresetProfile('sports')}
                  className="col-span-2 px-2.5 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] text-neutral-200 text-left border border-white/10 hover:border-white/20 transition-all cursor-pointer flex items-center gap-1.5 min-w-0"
                >
                  <span className="shrink-0">🏆</span>
                  <span className="truncate">World Championship Gold Winner</span>
                </button>
              </div>
            </div>

            {/* Field: Recipient Name (Hero Display) - Optimized Harmonious Card */}
            <div className="space-y-1.5 p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.05] border border-white/10 transition-colors">
              <label className="flex items-center justify-between text-xs font-semibold text-neutral-200">
                <span className="flex items-center gap-1.5 text-white">
                  <User className="w-3.5 h-3.5" style={{ color: activeGradient.primaryColor }} />
                  Recipient Name
                </span>
                <span className="text-[10px] text-neutral-400 font-mono px-2 py-0.5 rounded-full bg-white/10">
                  Hero Display
                </span>
              </label>
              <input
                type="text"
                value={content.recipientName}
                onChange={(e) => setContent((prev) => ({ ...prev, recipientName: e.target.value }))}
                placeholder="e.g., Alexander J. Sterling"
                className="w-full bg-neutral-950/70 border border-white/15 focus:border-white/40 rounded-lg px-3 py-2 text-white font-semibold text-sm focus:outline-none transition-colors"
              />
            </div>

            {/* Field: Certificate Title */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-neutral-300 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-neutral-400" />
                Certificate Headline Title
              </label>
              <input
                type="text"
                value={content.title}
                onChange={(e) => setContent((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="e.g., CERTIFICATE OF EXCELLENCE"
                className="w-full bg-neutral-950/60 border border-white/10 focus:border-white/30 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none"
              />
            </div>

            {/* Field: Subtitle / Presentation Text */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-neutral-300">
                Presentation Subtitle
              </label>
              <input
                type="text"
                value={content.subtitle}
                onChange={(e) => setContent((prev) => ({ ...prev, subtitle: e.target.value }))}
                placeholder="e.g., This official credential is systematically awarded to"
                className="w-full bg-neutral-950/60 border border-white/10 focus:border-white/30 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none"
              />
            </div>

            {/* Field: Achievement Description */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-neutral-300">
                Reason & Achievement Description
              </label>
              <textarea
                rows={3}
                value={content.description}
                onChange={(e) => setContent((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Describe the award or certification merit..."
                className="w-full bg-neutral-950/60 border border-white/10 focus:border-white/30 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none resize-none leading-relaxed"
              />
            </div>

            {/* Field: Issuing Organization */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-neutral-300 flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-neutral-400" />
                Issuing Organization / Authority
              </label>
              <input
                type="text"
                value={content.issuerOrganization}
                onChange={(e) =>
                  setContent((prev) => ({ ...prev, issuerOrganization: e.target.value }))
                }
                placeholder="e.g., International Forensic Standards Consortium"
                className="w-full bg-neutral-950/60 border border-white/10 focus:border-white/30 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none"
              />
            </div>

            {/* Dual Signatories */}
            <div className="space-y-2 p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <span className="text-[11px] font-semibold text-white block">
                Official Signatories & Titles
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1 min-w-0">
                  <span className="text-[10px] text-neutral-400 block truncate">
                    Signatory 1 Name
                  </span>
                  <input
                    type="text"
                    value={content.signatory1Name}
                    onChange={(e) =>
                      setContent((prev) => ({ ...prev, signatory1Name: e.target.value }))
                    }
                    className="w-full bg-neutral-950/60 border border-white/10 rounded-md px-2 py-1 text-white text-xs"
                  />
                  <input
                    type="text"
                    value={content.signatory1Title}
                    onChange={(e) =>
                      setContent((prev) => ({ ...prev, signatory1Title: e.target.value }))
                    }
                    placeholder="Title"
                    className="w-full bg-neutral-950/60 border border-white/10 rounded-md px-2 py-1 text-neutral-300 text-[11px]"
                  />
                </div>

                <div className="space-y-1 min-w-0">
                  <span className="text-[10px] text-neutral-400 block truncate">
                    Signatory 2 Name
                  </span>
                  <input
                    type="text"
                    value={content.signatory2Name}
                    onChange={(e) =>
                      setContent((prev) => ({ ...prev, signatory2Name: e.target.value }))
                    }
                    className="w-full bg-neutral-950/60 border border-white/10 rounded-md px-2 py-1 text-white text-xs"
                  />
                  <input
                    type="text"
                    value={content.signatory2Title}
                    onChange={(e) =>
                      setContent((prev) => ({ ...prev, signatory2Title: e.target.value }))
                    }
                    placeholder="Title"
                    className="w-full bg-neutral-950/60 border border-white/10 rounded-md px-2 py-1 text-neutral-300 text-[11px]"
                  />
                </div>
              </div>
            </div>

            {/* Issue Date & Certificate ID */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-semibold text-neutral-400">Issue Date (DDMMYYYY)</label>
                  <button
                    onClick={handleSetTodayDate}
                    className="text-[9px] text-white hover:underline cursor-pointer"
                  >
                    Today
                  </button>
                </div>
                <input
                  type="text"
                  value={content.issueDate}
                  onChange={(e) => setContent((prev) => ({ ...prev, issueDate: e.target.value }))}
                  placeholder="DD/MM/YYYY"
                  className="w-full bg-neutral-950/60 border border-white/10 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:outline-none focus:border-white/30"
                />
              </div>

              <div className="space-y-1 min-w-0">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-semibold text-neutral-400">
                    Certificate ID
                  </label>
                  <button
                    onClick={handleRandomizeCertId}
                    className="text-[9px] text-white hover:underline cursor-pointer"
                  >
                    🎲 New ID
                  </button>
                </div>
                <input
                  type="text"
                  value={content.certificateId}
                  onChange={(e) =>
                    setContent((prev) => ({ ...prev, certificateId: e.target.value }))
                  }
                  className="w-full bg-neutral-950/60 border border-white/10 rounded-lg px-2.5 py-1 text-white font-mono text-xs"
                />
              </div>
            </div>

            {/* Verification URL */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-neutral-400">
                Online Verification URL
              </label>
              <input
                type="text"
                value={content.verificationUrl}
                onChange={(e) =>
                  setContent((prev) => ({ ...prev, verificationUrl: e.target.value }))
                }
                className="w-full bg-neutral-950/60 border border-white/10 focus:border-white/30 rounded-lg px-3 py-1.5 text-neutral-200 font-mono text-xs focus:outline-none"
              />
            </div>

            {/* Reset to Template Defaults */}
            <button
              onClick={() => {
                setContent({ ...selectedTemplate.defaultContent });
                showNotification(`Reset content to ${selectedTemplate.name} defaults`);
              }}
              className="w-full py-2 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-200 text-xs border border-white/10 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-neutral-400" />
              <span>Reset Content to Template Default</span>
            </button>
          </div>
        )}

        {/* Tab 2: 100 Templates Gallery */}
        {sidebarTab === 'gallery' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Search Input */}
            <div className="p-3 border-b border-white/10 bg-neutral-900/60 space-y-2 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search 100 templates (e.g., ivy, doctor, gold)..."
                  className="w-full bg-neutral-950/80 border border-white/15 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-neutral-500 focus:border-white/30 focus:outline-none"
                />
              </div>

              {/* Category Pills Slider - Clean & Smooth */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px] min-w-0">
                <button
                  onClick={() => setSelectedCategory('All')}
                  style={
                    selectedCategory === 'All'
                      ? {
                          backgroundImage: activeGradient.css,
                          boxShadow: `0 2px 8px ${activeGradient.primaryColor}40`,
                        }
                      : {}
                  }
                  className={`px-2.5 py-1 rounded-full whitespace-nowrap font-medium transition-colors cursor-pointer shrink-0 ${
                    selectedCategory === 'All'
                      ? 'text-white font-bold'
                      : 'bg-white/10 text-neutral-300 hover:bg-white/15'
                  }`}
                >
                  All (100)
                </button>
                {CERTIFICATE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    style={
                      selectedCategory === cat
                        ? {
                            backgroundImage: activeGradient.css,
                            boxShadow: `0 2px 8px ${activeGradient.primaryColor}40`,
                          }
                        : {}
                    }
                    className={`px-2.5 py-1 rounded-full whitespace-nowrap font-medium transition-colors cursor-pointer shrink-0 ${
                      selectedCategory === cat
                        ? 'text-white font-bold'
                        : 'bg-white/10 text-neutral-300 hover:bg-white/15'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Template Gallery Cards List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {/* Special Card: Real Scanned Certificate Sample */}
              <div
                onClick={() => {
                  setUseOfficialCertImage(true);
                  showNotification('Selected Official Scanned Diploma Sample');
                }}
                style={
                  useOfficialCertImage
                    ? {
                        borderColor: activeGradient.primaryColor,
                        backgroundColor: `${activeGradient.primaryColor}18`,
                        boxShadow: `0 4px 16px ${activeGradient.primaryColor}25`,
                      }
                    : {}
                }
                className={`p-3 rounded-xl border transition-all cursor-pointer overflow-hidden ${
                  useOfficialCertImage
                    ? 'border-white/40 shadow-lg'
                    : 'bg-white/[0.03] hover:bg-white/[0.06] border-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 shrink-0">
                        SAMPLE
                      </span>
                      <span className="font-bold text-xs truncate text-white">
                        Official Scanned Diploma Archive
                      </span>
                    </div>
                    <span className="text-[10px] text-neutral-400 block mt-0.5 truncate">
                      Real High-Res Scanned Asset • Stanford Forensics
                    </span>
                  </div>

                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white font-mono shrink-0">
                    Real Scan
                  </span>
                </div>

                <p className="text-[11px] text-neutral-400 leading-tight mb-2 line-clamp-2">
                  Official high-resolution scanned security certificate with micro-guilloche borders,
                  heraldic eagle crest, and watermark protection.
                </p>

                <div className="flex items-center justify-between text-[10px] text-neutral-400 pt-1 border-t border-white/5">
                  <span className="font-mono text-[9px] uppercase tracking-wider text-neutral-300">
                    High-Res Scan • Multi-Quadrant Protected
                  </span>
                  {useOfficialCertImage && (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      <span>Active</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Header count info */}
              <div className="text-[10px] text-neutral-400 flex items-center justify-between px-1 py-0.5">
                <span>Showing {filteredTemplates.length} of 100 Vector Templates</span>
                <span className="font-mono text-neutral-300">Content Preserved on Switch</span>
              </div>

              {/* 100 Templates List with Fixed Overflow & Protected Color Badges */}
              {filteredTemplates.map((tmpl) => {
                const isSelected = !useOfficialCertImage && tmpl.id === selectedTemplateId;
                return (
                  <div
                    key={tmpl.id}
                    onClick={() => {
                      setUseOfficialCertImage(false);
                      setSelectedTemplateId(tmpl.id);
                      showNotification(`Template changed to ${tmpl.name}`);
                    }}
                    style={
                      isSelected
                        ? {
                            borderColor: activeGradient.primaryColor,
                            backgroundColor: `${activeGradient.primaryColor}18`,
                            boxShadow: `0 4px 16px ${activeGradient.primaryColor}25`,
                          }
                        : {}
                    }
                    className={`p-3 rounded-xl border transition-all cursor-pointer overflow-hidden ${
                      isSelected
                        ? 'border-white/40 shadow-lg'
                        : 'bg-white/[0.03] hover:bg-white/[0.06] border-white/10'
                    }`}
                  >
                    {/* Top line with title and neatly constrained color palette symbols */}
                    <div className="flex items-center justify-between gap-2 mb-1.5 min-w-0">
                      {/* Left: ID and Name constrained so it NEVER pushes color symbols out */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-neutral-400 shrink-0">
                            #{tmpl.id.slice(5)}
                          </span>
                          <span className="font-bold text-xs truncate text-white">
                            {tmpl.name}
                          </span>
                        </div>
                        <span className="text-[10px] text-neutral-400 truncate block mt-0.5">
                          {tmpl.category}
                        </span>
                      </div>

                      {/* Right: Color Palette Indicators safely contained in a rounded glass pill */}
                      <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/40 border border-white/10 shrink-0 shadow-inner">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0 shadow-sm"
                          style={{ backgroundColor: tmpl.palette.borderPrimary }}
                          title={`Primary Border: ${tmpl.palette.borderPrimary}`}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0 shadow-sm"
                          style={{ backgroundColor: tmpl.palette.borderSecondary }}
                          title={`Accent: ${tmpl.palette.borderSecondary}`}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0 shadow-sm"
                          style={{ backgroundColor: tmpl.palette.sealPrimary }}
                          title={`Seal: ${tmpl.palette.sealPrimary}`}
                        />
                      </div>
                    </div>

                    <p className="text-[11px] text-neutral-400 leading-tight mb-2 line-clamp-2">
                      {tmpl.description}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-neutral-400 pt-1 border-t border-white/5">
                      <span className="font-mono text-[9px] uppercase tracking-wider text-neutral-300 truncate max-w-[200px]">
                        {tmpl.borderStyle} • {tmpl.sealType}
                      </span>
                      {isSelected && (
                        <span className="text-emerald-400 font-bold flex items-center gap-1 shrink-0">
                          <Check className="w-3 h-3" />
                          <span>Active</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 3: WebGradients Palette Showroom */}
        {sidebarTab === 'palette' && (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-white flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-amber-300" />
                  <span>WebGradients.com Colors</span>
                </span>
                <span className="text-[10px] font-mono text-neutral-400 bg-white/10 px-2 py-0.5 rounded-full">
                  {WEB_GRADIENTS.length} Palettes
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 leading-relaxed">
                Explore authentic gradients from webgradients.com to harmonize with your diplomas, badges, and seals.
              </p>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={templatePaletteSearch}
                onChange={(e) => setTemplatePaletteSearch(e.target.value)}
                placeholder="Search webgradients..."
                className="w-full bg-[#10050d] border border-white/15 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            {/* List of WebGradients cards */}
            <div className="space-y-2">
              {WEB_GRADIENTS.filter((g) => {
                const q = templatePaletteSearch.toLowerCase().trim();
                return (
                  !q ||
                  g.name.toLowerCase().includes(q) ||
                  g.number.includes(q) ||
                  g.tags.some((t) => t.toLowerCase().includes(q))
                );
              }).map((g) => {
                const isCurrent = activeGradient.id === g.id;
                return (
                  <div
                    key={g.id}
                    className={`p-2.5 rounded-xl border transition-all ${
                      isCurrent
                        ? 'bg-white/15 border-white/40 ring-1 ring-white/30'
                        : 'bg-[#150713]/80 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 mb-2">
                      <div
                        className="w-12 h-10 rounded-lg shrink-0 border border-white/20 shadow-sm relative overflow-hidden"
                        style={{ backgroundImage: g.css }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-xs text-white truncate">{g.name}</span>
                          <span className="text-[10px] font-mono text-neutral-400">#{g.number}</span>
                        </div>
                        <span className="text-[10px] text-neutral-400 block truncate">{g.category}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-white/10 text-[10px]">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-white/30"
                          style={{ backgroundColor: g.primaryColor }}
                          title={g.primaryColor}
                        />
                        <span className="font-mono text-neutral-300">{g.primaryColor}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(`background-image: ${g.css};`);
                          setCopiedGradId(g.id);
                          showNotification(`Copied CSS for ${g.name} (#${g.number})`);
                          setTimeout(() => setCopiedGradId(null), 1500);
                        }}
                        className="flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-neutral-200 hover:text-white transition-colors cursor-pointer"
                      >
                        {copiedGradId === g.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy CSS</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
