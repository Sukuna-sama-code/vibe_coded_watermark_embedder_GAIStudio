import React, { useState, useMemo, useEffect } from 'react';
import {
  DEFAULT_IMAGE_SAMPLES,
  DEFAULT_4K_SAMPLES,
  DefaultImageItem,
  Default4kItem,
} from '../assets/defaultImageSamples';
import { CERTIFICATE_TEMPLATES } from '../engine/certificateTemplates';
import { CertificateTemplate } from '../types';
import { exportCertificateDataUrl } from '../engine/certificateRenderer';
import { SAMPLE_PHOTOGRAPH_URL } from '../assets/sampleAssets';
import { soundEngine } from '../engine/soundEngine';
import { WebGradient } from '../engine/webGradients';
import {
  X,
  Search,
  Download,
  FileSearch,
  Images,
  Award,
  Camera,
  Filter,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

export interface DefaultUnifiedSampleItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  description: string;
  url?: string;
  thumbUrl?: string;
  resolution?: string;
  category?: string;
  certificateTemplate?: CertificateTemplate;
}

interface DefaultImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectImageForStudio: (imageElement: HTMLImageElement, sample: DefaultUnifiedSampleItem) => void;
  onSelectImageForForensics?: (dataUrl: string, sample: DefaultUnifiedSampleItem) => void;
  activeGradient: WebGradient;
  initialTab?: 'image' | 'certificate' | 'photo';
}

const ITEMS_PER_PAGE = 20;

export const DefaultImageModal: React.FC<DefaultImageModalProps> = ({
  isOpen,
  onClose,
  onSelectImageForStudio,
  onSelectImageForForensics,
  activeGradient,
  initialTab = 'image',
}) => {
  const [activeTab, setActiveTab] = useState<'image' | 'certificate' | 'photo'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [loadingSampleId, setLoadingSampleId] = useState<string | null>(null);

  // Sync initial tab when changed externally
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
      setCurrentPage(1);
    }
  }, [initialTab]);

  // Reset pagination & category on tab switch
  const handleTabChange = (tab: 'image' | 'certificate' | 'photo') => {
    soundEngine.playLockClick();
    setActiveTab(tab);
    setSelectedCategory('All');
    setSearchQuery('');
    setCurrentPage(1);
  };

  // Reset page when category or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchQuery]);

  // Categories for active tab
  const categoriesForTab = useMemo(() => {
    if (activeTab === 'image') {
      return ['All', 'Nature', 'Architecture', 'Art & Abstract', 'Urban & Street', 'Technology'];
    }
    if (activeTab === 'certificate') {
      const cats = Array.from(new Set(CERTIFICATE_TEMPLATES.map((t) => t.category)));
      return ['All', ...cats];
    }
    return ['All', 'Landscape 4K', 'Urban 4K', 'Macro 4K', 'Space 4K', 'Architecture 4K'];
  }, [activeTab]);

  // Filtered Image Samples (100 Web Images)
  const filteredImageSamples = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return DEFAULT_IMAGE_SAMPLES.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [searchQuery, selectedCategory]);

  // Filtered Certificate Templates (100 Official Certificates)
  const filteredCertificateSamples = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return CERTIFICATE_TEMPLATES.filter((cert) => {
      const matchesCat = selectedCategory === 'All' || cert.category === selectedCategory;
      const matchesQuery =
        !q ||
        cert.name.toLowerCase().includes(q) ||
        cert.category.toLowerCase().includes(q) ||
        cert.description.toLowerCase().includes(q) ||
        cert.tags.some((t) => t.toLowerCase().includes(q)) ||
        cert.borderStyle.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [searchQuery, selectedCategory]);

  // Filtered 4K Photo Samples (100 High-Res 4K Images)
  const filtered4kSamples = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return DEFAULT_4K_SAMPLES.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [searchQuery, selectedCategory]);

  // Current active list & pagination
  const currentTotalItems =
    activeTab === 'image'
      ? filteredImageSamples.length
      : activeTab === 'certificate'
      ? filteredCertificateSamples.length
      : filtered4kSamples.length;

  const totalPages = Math.max(1, Math.ceil(currentTotalItems / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedImages = useMemo(() => {
    const start = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredImageSamples.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredImageSamples, safeCurrentPage]);

  const paginatedCertificates = useMemo(() => {
    const start = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredCertificateSamples.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredCertificateSamples, safeCurrentPage]);

  const paginated4k = useMemo(() => {
    const start = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filtered4kSamples.slice(start, start + ITEMS_PER_PAGE);
  }, [filtered4kSamples, safeCurrentPage]);

  if (!isOpen) return null;

  // Load high-res web image onto canvas with fallback
  const loadFullResImage = (url: string, fallbackUrl: string): Promise<HTMLImageElement> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';

      const timer = setTimeout(() => {
        const fb = new Image();
        fb.crossOrigin = 'anonymous';
        fb.onload = () => resolve(fb);
        fb.onerror = () => resolve(fb);
        fb.src = fallbackUrl;
      }, 5000);

      img.onload = () => {
        clearTimeout(timer);
        resolve(img);
      };
      img.onerror = () => {
        clearTimeout(timer);
        const fb = new Image();
        fb.crossOrigin = 'anonymous';
        fb.onload = () => resolve(fb);
        fb.onerror = () => resolve(fb);
        fb.src = fallbackUrl;
      };
      img.src = url;
    });
  };

  // 1. Load Web Image to Studio
  const handleLoadWebImageToStudio = async (item: DefaultImageItem | Default4kItem) => {
    soundEngine.playPassSound();
    setLoadingSampleId(item.id);
    try {
      const img = await loadFullResImage(item.url, item.thumbUrl || SAMPLE_PHOTOGRAPH_URL);
      const unifiedSample: DefaultUnifiedSampleItem = {
        id: item.id,
        title: item.title,
        subtitle: item.subtitle,
        badge: item.badge,
        description: item.description,
        url: item.url,
        thumbUrl: item.thumbUrl,
        resolution: item.resolution,
        category: item.category,
      };
      onSelectImageForStudio(img, unifiedSample);
      setTimeout(() => {
        setLoadingSampleId(null);
        onClose();
      }, 150);
    } catch {
      setLoadingSampleId(null);
    }
  };

  // 2. Load Web Image to Forensics
  const handleLoadWebImageToForensics = async (e: React.MouseEvent, item: DefaultImageItem | Default4kItem) => {
    e.stopPropagation();
    soundEngine.playPassSound();
    setLoadingSampleId(item.id);
    try {
      const img = await loadFullResImage(item.url, item.thumbUrl || SAMPLE_PHOTOGRAPH_URL);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 1920;
      canvas.height = img.naturalHeight || 1080;
      const ctx = canvas.getContext('2d');
      let dataUrl = item.url;
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        try {
          dataUrl = canvas.toDataURL('image/png');
        } catch {
          dataUrl = item.thumbUrl || item.url;
        }
      }
      const unifiedSample: DefaultUnifiedSampleItem = {
        id: item.id,
        title: item.title,
        subtitle: item.subtitle,
        badge: item.badge,
        description: item.description,
        url: item.url,
        thumbUrl: item.thumbUrl,
        resolution: item.resolution,
        category: item.category,
      };
      if (onSelectImageForForensics) {
        onSelectImageForForensics(dataUrl, unifiedSample);
      }
      setTimeout(() => {
        setLoadingSampleId(null);
        onClose();
      }, 150);
    } catch {
      setLoadingSampleId(null);
    }
  };

  // 3. Load Certificate Template to Studio
  const handleLoadCertificateToStudio = async (template: CertificateTemplate) => {
    soundEngine.playPassSound();
    setLoadingSampleId(template.id);
    try {
      const dataUrl = await exportCertificateDataUrl(template, template.defaultContent, false);
      const img = new Image();
      img.onload = () => {
        const unifiedSample: DefaultUnifiedSampleItem = {
          id: template.id,
          title: template.name,
          subtitle: template.category,
          badge: template.sealType,
          description: template.description,
          url: dataUrl,
          resolution: '1754 × 1240',
          category: template.category,
          certificateTemplate: template,
        };
        onSelectImageForStudio(img, unifiedSample);
        setTimeout(() => {
          setLoadingSampleId(null);
          onClose();
        }, 150);
      };
      img.src = dataUrl;
    } catch {
      setLoadingSampleId(null);
    }
  };

  // 4. Load Certificate Template to Forensics
  const handleLoadCertificateToForensics = async (e: React.MouseEvent, template: CertificateTemplate) => {
    e.stopPropagation();
    soundEngine.playPassSound();
    setLoadingSampleId(template.id);
    try {
      const dataUrl = await exportCertificateDataUrl(template, template.defaultContent, false);
      const unifiedSample: DefaultUnifiedSampleItem = {
        id: template.id,
        title: template.name,
        subtitle: template.category,
        badge: template.sealType,
        description: template.description,
        url: dataUrl,
        resolution: '1754 × 1240',
        category: template.category,
        certificateTemplate: template,
      };
      if (onSelectImageForForensics) {
        onSelectImageForForensics(dataUrl, unifiedSample);
      }
      setTimeout(() => {
        setLoadingSampleId(null);
        onClose();
      }, 150);
    } catch {
      setLoadingSampleId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-6xl h-[90vh] flex flex-col bg-neutral-950/95 border rounded-2xl shadow-2xl overflow-hidden backdrop-blur-2xl"
        style={{
          boxShadow: `0 0 50px ${activeGradient.primaryColor}30, 0 20px 40px rgba(0,0,0,0.85)`,
          borderColor: `${activeGradient.primaryColor}45`,
        }}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between gap-4 bg-neutral-900/60 backdrop-blur-lg shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg shrink-0"
              style={{ backgroundImage: activeGradient.css }}
            >
              <Images className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-white font-display">
                  Default Image
                </h2>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/10 text-white/90 border border-white/20">
                  Studio Asset Library
                </span>
              </div>
              <p className="text-xs text-neutral-300 mt-0.5">
                Browse official web images, academic & corporate certificates, and 4K photographs. 1-click to load any real asset onto the Studio canvas.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              soundEngine.playLockClick();
              onClose();
            }}
            className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* The 3 Main Sub-Tabs under 'Default Image' */}
        <div className="px-4 py-3 border-b border-white/10 bg-black/40 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            {/* Sub-Tab 1: Image Samples */}
            <button
              type="button"
              onClick={() => handleTabChange('image')}
              style={activeTab === 'image' ? { backgroundImage: activeGradient.css } : {}}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm ${
                activeTab === 'image'
                  ? 'text-white shadow-md ring-1 ring-white/30'
                  : 'bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white border border-white/10'
              }`}
            >
              <Images className="w-4 h-4" />
              <span>Image Samples</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/40 text-neutral-200">
                100
              </span>
            </button>

            {/* Sub-Tab 2: Certificate Samples (100 Certificates Moved Here) */}
            <button
              type="button"
              onClick={() => handleTabChange('certificate')}
              style={activeTab === 'certificate' ? { backgroundImage: activeGradient.css } : {}}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm ${
                activeTab === 'certificate'
                  ? 'text-white shadow-md ring-1 ring-white/30'
                  : 'bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white border border-white/10'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>Certificate Samples</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/40 text-neutral-200">
                100
              </span>
            </button>

            {/* Sub-Tab 3: 4K Image Samples */}
            <button
              type="button"
              onClick={() => handleTabChange('photo')}
              style={activeTab === 'photo' ? { backgroundImage: activeGradient.css } : {}}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm ${
                activeTab === 'photo'
                  ? 'text-white shadow-md ring-1 ring-white/30'
                  : 'bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white border border-white/10'
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>4K Image Samples</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/40 text-neutral-200">
                100
              </span>
            </button>
          </div>

          {/* Search Box */}
          <div className="relative min-w-[240px] sm:min-w-[280px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${activeTab === 'image' ? 'nature, architecture, art...' : activeTab === 'certificate' ? 'diplomas, university, gold...' : 'landscapes, urban, macro...'}`}
              className="w-full bg-black/50 border border-white/15 focus:border-white/40 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-neutral-400 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Sub-Category Filter Badges */}
        <div className="px-4 py-2 border-b border-white/10 bg-neutral-900/40 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
          <Filter className="w-3.5 h-3.5 text-neutral-400 shrink-0 mr-1" />
          {categoriesForTab.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-white text-neutral-950 font-bold shadow-sm'
                  : 'bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white border border-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Scrollable Main Grid Area (Structured with min-h-0 to avoid CSS grid squishing) */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5">
          {/* TAB 1: 100 Web Image Samples */}
          {activeTab === 'image' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {paginatedImages.map((sample) => (
                <div
                  key={sample.id}
                  onClick={() => handleLoadWebImageToStudio(sample)}
                  className="group relative flex flex-col justify-between rounded-xl border border-white/15 bg-neutral-900/80 hover:border-white/40 hover:bg-neutral-800/90 transition-all overflow-hidden shadow-lg cursor-pointer backdrop-blur-sm min-h-[310px]"
                >
                  {/* Thumbnail Image Banner */}
                  <div className="relative w-full h-44 bg-neutral-950 overflow-hidden shrink-0">
                    <img
                      src={sample.thumbUrl || sample.url}
                      alt={sample.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => {
                        const target = e.currentTarget;
                        target.src = SAMPLE_PHOTOGRAPH_URL;
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

                    <div className="absolute top-2 left-2 flex items-center gap-1.5 pointer-events-none">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-black/80 text-white border border-white/20 backdrop-blur-md">
                        {sample.badge}
                      </span>
                    </div>

                    <div className="absolute top-2 right-2 pointer-events-none">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/80 text-neutral-300 border border-white/15 backdrop-blur-md">
                        {sample.resolution}
                      </span>
                    </div>
                  </div>

                  {/* Card Info & Actions */}
                  <div className="p-3.5 flex flex-col justify-between flex-1">
                    <div>
                      <h3 className="text-sm font-bold text-white group-hover:text-amber-200 transition-colors line-clamp-1">
                        {sample.title}
                      </h3>
                      <p className="text-[11px] text-neutral-300 font-medium mt-0.5 line-clamp-1">
                        {sample.subtitle}
                      </p>
                      <p className="text-[11px] text-neutral-400 mt-1.5 line-clamp-2 leading-relaxed">
                        {sample.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-3 mt-auto">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleLoadWebImageToStudio(sample);
                        }}
                        disabled={loadingSampleId === sample.id}
                        style={{ backgroundImage: activeGradient.css }}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-white shadow-md hover:brightness-110 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Load Studio</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleLoadWebImageToForensics(e, sample)}
                        disabled={loadingSampleId === sample.id}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-emerald-300 bg-emerald-500/20 hover:bg-emerald-500/30 active:scale-95 transition-all cursor-pointer border border-emerald-500/40 shadow-sm disabled:opacity-50"
                      >
                        <FileSearch className="w-3.5 h-3.5" />
                        <span>Verify</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {filteredImageSamples.length === 0 && (
                <div className="col-span-full py-16 text-center text-neutral-400">
                  <Images className="w-10 h-10 mx-auto text-neutral-500 mb-2" />
                  <p className="text-sm font-medium">No image samples found matching "{searchQuery}".</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: 100 Certificate Templates */}
          {activeTab === 'certificate' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {paginatedCertificates.map((cert) => (
                <div
                  key={cert.id}
                  onClick={() => handleLoadCertificateToStudio(cert)}
                  className="group relative flex flex-col justify-between rounded-xl border border-white/15 bg-neutral-900/80 hover:border-white/40 hover:bg-neutral-800/90 transition-all overflow-hidden shadow-lg cursor-pointer backdrop-blur-sm min-h-[310px]"
                >
                  {/* Real Certificate Preview Banner with Authentic Heraldry */}
                  <div
                    className="relative w-full h-44 p-3 flex flex-col justify-between border-b border-white/10 overflow-hidden shrink-0 shadow-inner"
                    style={{
                      backgroundColor: cert.palette.background,
                      color: cert.palette.textTitle,
                    }}
                  >
                    {/* Decorative Multi-Border Frame */}
                    <div
                      className="absolute inset-1.5 border-2 rounded-sm pointer-events-none opacity-90"
                      style={{ borderColor: cert.palette.borderPrimary }}
                    />
                    <div
                      className="absolute inset-2.5 border border-dashed rounded-xs pointer-events-none opacity-60"
                      style={{ borderColor: cert.palette.borderSecondary }}
                    />

                    {/* Top Row: Category Pill & Template ID */}
                    <div className="relative z-10 flex items-center justify-between">
                      <span
                        className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shadow-sm"
                        style={{
                          backgroundColor: cert.palette.sealSecondary || cert.palette.borderPrimary,
                          color: '#ffffff',
                        }}
                      >
                        {cert.category}
                      </span>
                      <span
                        className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-black/10"
                        style={{ color: cert.palette.textTitle }}
                      >
                        #{cert.id.slice(5)}
                      </span>
                    </div>

                    {/* Center Typography: Title & Recipient */}
                    <div className="relative z-10 text-center px-2 py-1">
                      <div
                        className="text-xs font-serif font-black tracking-widest uppercase line-clamp-1"
                        style={{ color: cert.palette.textTitle }}
                      >
                        {cert.defaultContent.title}
                      </div>
                      <div
                        className="text-[11px] font-serif italic mt-0.5 font-bold line-clamp-1"
                        style={{ color: cert.palette.textRecipient }}
                      >
                        {cert.defaultContent.recipientName}
                      </div>
                      <div
                        className="text-[9px] line-clamp-1 opacity-75 mt-0.5"
                        style={{ color: cert.palette.textBody }}
                      >
                        {cert.borderStyle} border • {cert.sealType}
                      </div>
                    </div>

                    {/* Bottom Row: Issuer & Gold Heraldic Seal */}
                    <div className="relative z-10 flex items-center justify-between text-[9px] border-t border-black/10 pt-1">
                      <div
                        className="font-mono text-[8px] truncate max-w-[140px] font-medium"
                        style={{ color: cert.palette.textMuted }}
                      >
                        {cert.defaultContent.issuerOrganization}
                      </div>
                      <div
                        className="w-6 h-6 rounded-full flex items-center justify-center font-bold text-[9px] shadow-md shrink-0"
                        style={{
                          backgroundColor: cert.palette.sealPrimary,
                          color: '#ffffff',
                          border: `1.5px solid ${cert.palette.accentGold || '#d4af37'}`,
                        }}
                        title={cert.sealType}
                      >
                        ★
                      </div>
                    </div>
                  </div>

                  {/* Card Info & Actions */}
                  <div className="p-3.5 flex flex-col justify-between flex-1">
                    <div>
                      <h3 className="text-sm font-bold text-white group-hover:text-amber-200 transition-colors line-clamp-1">
                        {cert.name}
                      </h3>
                      <p className="text-[11px] text-amber-300 font-medium mt-0.5 line-clamp-1">
                        {cert.category} • {cert.borderStyle}
                      </p>
                      <p className="text-[11px] text-neutral-400 mt-1.5 line-clamp-2 leading-relaxed">
                        {cert.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-3 mt-auto">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleLoadCertificateToStudio(cert);
                        }}
                        disabled={loadingSampleId === cert.id}
                        style={{ backgroundImage: activeGradient.css }}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-white shadow-md hover:brightness-110 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Load Studio</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleLoadCertificateToForensics(e, cert)}
                        disabled={loadingSampleId === cert.id}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-emerald-300 bg-emerald-500/20 hover:bg-emerald-500/30 active:scale-95 transition-all cursor-pointer border border-emerald-500/40 shadow-sm disabled:opacity-50"
                      >
                        <FileSearch className="w-3.5 h-3.5" />
                        <span>Verify</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {filteredCertificateSamples.length === 0 && (
                <div className="col-span-full py-16 text-center text-neutral-400">
                  <Award className="w-10 h-10 mx-auto text-neutral-500 mb-2" />
                  <p className="text-sm font-medium">No certificate templates found matching "{searchQuery}".</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: 100 4K Ultra-HD Photographic Samples */}
          {activeTab === 'photo' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {paginated4k.map((sample) => (
                <div
                  key={sample.id}
                  onClick={() => handleLoadWebImageToStudio(sample)}
                  className="group relative flex flex-col justify-between rounded-xl border border-white/15 bg-neutral-900/80 hover:border-white/40 hover:bg-neutral-800/90 transition-all overflow-hidden shadow-lg cursor-pointer backdrop-blur-sm min-h-[310px]"
                >
                  {/* Thumbnail Banner */}
                  <div className="relative w-full h-44 bg-neutral-950 overflow-hidden shrink-0">
                    <img
                      src={sample.thumbUrl || sample.url}
                      alt={sample.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => {
                        const target = e.currentTarget;
                        target.src = SAMPLE_PHOTOGRAPH_URL;
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

                    <div className="absolute top-2 left-2 flex items-center gap-1.5 pointer-events-none">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-black/80 text-cyan-300 border border-cyan-400/40 backdrop-blur-md">
                        {sample.badge}
                      </span>
                    </div>

                    <div className="absolute top-2 right-2 pointer-events-none">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/80 text-white border border-white/20 backdrop-blur-md font-bold">
                        {sample.resolution}
                      </span>
                    </div>
                  </div>

                  {/* Card Info & Actions */}
                  <div className="p-3.5 flex flex-col justify-between flex-1">
                    <div>
                      <h3 className="text-sm font-bold text-white group-hover:text-cyan-200 transition-colors line-clamp-1">
                        {sample.title}
                      </h3>
                      <p className="text-[11px] text-cyan-300 font-medium mt-0.5 line-clamp-1">
                        {sample.subtitle}
                      </p>
                      <p className="text-[11px] text-neutral-400 mt-1.5 line-clamp-2 leading-relaxed">
                        {sample.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-3 mt-auto">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleLoadWebImageToStudio(sample);
                        }}
                        disabled={loadingSampleId === sample.id}
                        style={{ backgroundImage: activeGradient.css }}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-white shadow-md hover:brightness-110 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Load Studio</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleLoadWebImageToForensics(e, sample)}
                        disabled={loadingSampleId === sample.id}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-emerald-300 bg-emerald-500/20 hover:bg-emerald-500/30 active:scale-95 transition-all cursor-pointer border border-emerald-500/40 shadow-sm disabled:opacity-50"
                      >
                        <FileSearch className="w-3.5 h-3.5" />
                        <span>Verify</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {filtered4kSamples.length === 0 && (
                <div className="col-span-full py-16 text-center text-neutral-400">
                  <Camera className="w-10 h-10 mx-auto text-neutral-500 mb-2" />
                  <p className="text-sm font-medium">No 4K samples found matching "{searchQuery}".</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer with Pagination Bar */}
        <div className="p-3 border-t border-white/10 bg-neutral-900/80 px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-300 shrink-0">
          <div className="flex items-center gap-2">
            <span>
              Showing{' '}
              <strong className="text-white">
                {currentTotalItems > 0 ? (safeCurrentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-
                {Math.min(safeCurrentPage * ITEMS_PER_PAGE, currentTotalItems)}
              </strong>{' '}
              of <strong className="text-white">{currentTotalItems}</strong> items
            </span>
            <span className="hidden md:inline text-neutral-500">•</span>
            <span className="hidden md:inline text-neutral-400">
              Click any card to load onto Studio canvas
            </span>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playLockClick();
                  setCurrentPage((p) => Math.max(1, p - 1));
                }}
                disabled={safeCurrentPage <= 1}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors border border-white/10"
                title="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => {
                      soundEngine.playLockClick();
                      setCurrentPage(pageNum);
                    }}
                    style={safeCurrentPage === pageNum ? { backgroundImage: activeGradient.css } : {}}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      safeCurrentPage === pageNum
                        ? 'text-white shadow-md'
                        : 'bg-white/5 hover:bg-white/15 text-neutral-400 hover:text-white border border-white/10'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playLockClick();
                  setCurrentPage((p) => Math.min(totalPages, p + 1));
                }}
                disabled={safeCurrentPage >= totalPages}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors border border-white/10"
                title="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
