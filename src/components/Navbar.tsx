import React, { useState, useEffect, useMemo } from 'react';
import { MediaMode, ControlPanelTab, BatchEngineTab } from '../types';
import { WebGradient } from '../engine/webGradients';
import { DEFAULT_PRESETS } from '../engine/presets';
import { DEFAULT_IMAGE_SAMPLES, DEFAULT_4K_SAMPLES } from '../assets/defaultImageSamples';
import { CERTIFICATE_TEMPLATES } from '../engine/certificateTemplates';
import { exportCertificateDataUrl } from '../engine/certificateRenderer';
import { generateProceduralPhotograph } from '../engine/sampleGenerators';
import { soundEngine } from '../engine/soundEngine';
import {
  Image as ImageIcon,
  FileSearch,
  Download,
  HelpCircle,
  Camera,
  Palette,
  Award,
  GraduationCap,
  Volume2,
  VolumeX,
  Search,
  Share2,
  Copy,
  Check,
  ExternalLink,
  X,
  Compass,
  Sliders,
  Images,
  Archive,
  Type,
  LayoutGrid,
  ShieldCheck,
  ShieldAlert,
  Bookmark,
  Layers,
  Zap,
  Laptop,
  MessageSquareHeart,
  CornerDownLeft,
  LogOut,
  Building2,
  Scale,
  BookOpen,
  FileText,
} from 'lucide-react';
import type { UserProfileData } from '../contexts/AuthContext';
import type { LegalTab } from './LegalModal';

interface NavbarProps {
  currentMode: MediaMode;
  onSelectMode: (mode: MediaMode) => void;
  onSelectControlTab?: (tab: ControlPanelTab) => void;
  onNavigateToBatchTab?: (tab: BatchEngineTab) => void;
  onApplyPreset?: (presetId: string) => void;
  onLoadAssetToStudio?: (imageEl: HTMLImageElement, title: string, category?: string) => void;
  onOpenExport: () => void;
  onSaveCheckpoint?: () => void;
  onOpenGuide: () => void;
  onOpenLogoModal: () => void;
  onOpenPaletteModal: () => void;
  onOpenFeedback?: () => void;
  onOpenDefaultImage?: (tab?: 'image' | 'certificate' | 'photo') => void;
  activeGradient: WebGradient;
  autoCyclePalette?: boolean;
  customBrandLogo: string | null;
  atmosphere: 'radiant' | 'velvet' | 'sunset';
  onSelectAtmosphere: (atm: 'radiant' | 'velvet' | 'sunset') => void;
  onLoadSampleCert: () => void;
  onLoadSamplePhoto: () => void;
  onOpenShowcase?: () => void;
  onOpenC2paInspector?: () => void;
  uiLayout?: 'modern' | 'classic';
  onToggleLayout?: () => void;
  userProfile?: UserProfileData | null;
  isAdmin?: boolean;
  openAlertCount?: number;
  onSignOut?: () => Promise<void> | void;
  onUpdateOrganization?: (orgName: string) => Promise<void> | void;
  onOpenLegal?: (tab?: LegalTab) => void;
}

type SearchCategory =
  | 'All'
  | 'Workspaces'
  | 'Studio Controls'
  | 'Batch Tabs'
  | 'Presets'
  | 'Tools'
  | 'Samples';

interface UniversalSearchItem {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<SearchCategory, 'All'>;
  keywords?: string;
  badge: string;
  action: () => void | Promise<void>;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentMode,
  onSelectMode,
  onSelectControlTab,
  onNavigateToBatchTab,
  onApplyPreset,
  onLoadAssetToStudio,
  onOpenExport,
  onSaveCheckpoint,
  onOpenGuide,
  onOpenLogoModal,
  onOpenPaletteModal,
  onOpenFeedback,
  onOpenDefaultImage,
  activeGradient,
  autoCyclePalette = false,
  customBrandLogo,
  onLoadSampleCert,
  onLoadSamplePhoto,
  onOpenShowcase,
  onOpenC2paInspector,
  uiLayout = 'modern',
  onToggleLayout,
  userProfile,
  isAdmin = false,
  openAlertCount = 0,
  onSignOut,
  onUpdateOrganization,
  onOpenLegal,
}) => {
  const [soundEnabled, setSoundEnabled] = useState<boolean>(soundEngine.getSoundEnabled());
  const [isFinderOpen, setIsFinderOpen] = useState<boolean>(false);
  const [isShareOpen, setIsShareOpen] = useState<boolean>(false);
  const [isAccountOpen, setIsAccountOpen] = useState<boolean>(false);
  const [orgInput, setOrgInput] = useState<string>('');
  const [orgSaved, setOrgSaved] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchCategory, setSearchCategory] = useState<SearchCategory>('All');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const [copiedDevUrl, setCopiedDevUrl] = useState<boolean>(false);

  useEffect(() => {
    setOrgInput(userProfile?.organization || '');
  }, [userProfile?.organization]);

  const handleSaveOrg = async () => {
    if (!onUpdateOrganization) return;
    await onUpdateOrganization(orgInput);
    soundEngine.playPassSound();
    setOrgSaved(true);
    setTimeout(() => setOrgSaved(false), 2000);
  };

  const PUBLIC_SHARE_URL = 'https://marksecurestudio.ai.studio/';

  const getPublicShareUrl = (): string => {
    if (typeof window === 'undefined') {
      return PUBLIC_SHARE_URL;
    }
    const origin = window.location.origin;
    if (origin.endsWith('.ai.studio')) {
      return origin + '/';
    }
    return PUBLIC_SHARE_URL;
  };

  const getLiveDevUrl = (): string => {
    if (typeof window === 'undefined') {
      return 'https://ais-dev-nuyrsyxjtk4cx3motpjla3-940712205512.asia-southeast1.run.app/';
    }
    const origin = window.location.origin;
    if (origin.includes('ais-pre-')) {
      return origin.replace('ais-pre-', 'ais-dev-') + '/';
    }
    if (origin.includes('ais-dev-')) {
      return origin + '/';
    }
    return 'https://ais-dev-nuyrsyxjtk4cx3motpjla3-940712205512.asia-southeast1.run.app/';
  };

  const publicShareUrl = getPublicShareUrl();
  const liveDevUrl = getLiveDevUrl();

  const handleCopyShareUrl = () => {
    navigator.clipboard.writeText(publicShareUrl);
    soundEngine.playPassSound();
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  const handleCopyDevUrl = () => {
    navigator.clipboard.writeText(liveDevUrl);
    soundEngine.playPassSound();
    setCopiedDevUrl(true);
    setTimeout(() => setCopiedDevUrl(false), 2500);
  };

  const handleToggleSound = () => {
    const next = soundEngine.toggleSound();
    setSoundEnabled(next);
  };

  // Helper to load web sample safely from universal search
  const loadWebImageSample = (url: string, title: string, category: string) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      const fb = new Image();
      fb.onload = () => onLoadAssetToStudio?.(fb, title, category);
      fb.src = generateProceduralPhotograph();
    }, 5000);
    img.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      onLoadAssetToStudio?.(img, title, category);
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const fb = new Image();
      fb.onload = () => onLoadAssetToStudio?.(fb, title, category);
      fb.src = generateProceduralPhotograph();
    };
    img.src = url;
  };

  const jumpToStudioTab = (tab: ControlPanelTab) => {
    onSelectMode('image');
    onSelectControlTab?.(tab);
  };

  const jumpToBatchTab = (tab: BatchEngineTab) => {
    onSelectMode('batch');
    onNavigateToBatchTab?.(tab);
  };

  const baseSearchItems: UniversalSearchItem[] = useMemo(
    () => [
      // Workspaces
      {
        id: 'ws-studio',
        title: 'Image Studio',
        subtitle: 'Interactive 60fps canvas with 400% pixel loupe, split comparison, and metallic foil shaders',
        category: 'Workspaces',
        keywords: 'canvas watermark editor home studio image',
        badge: 'Mode',
        action: () => onSelectMode('image'),
      },
      {
        id: 'ws-verify',
        title: 'Verify Forensics & Steganography Lab',
        subtitle: '3-Tier SHA-256 + 5-Sector LSB + 256-Bit PDQ Perceptual Hash Bank verification',
        category: 'Workspaces',
        keywords: 'forensic detector tamper decode verify lsb steganography ela pdq hash bank',
        badge: 'Mode',
        action: () => onSelectMode('verify'),
      },
      {
        id: 'ws-diffusion-lab',
        title: 'AI Diffusion Trial Lab (7 Adversarial Attacks)',
        subtitle: 'Benchmark NeurIPS diffusion regeneration, VAE bottleneck, JPEG Q42, filters & external AI outputs',
        category: 'Workspaces',
        keywords: 'diffusion trial benchmark lab adversarial stable diffusion sdedit watermark removal csv pdq',
        badge: 'Lab',
        action: () => onSelectMode('verify'),
      },
      {
        id: 'ws-pdq-bank',
        title: 'Zero-Upload PDQ-256 Perceptual Hash Bank Vault',
        subtitle: 'Open-standard 256-bit DCT PDQ hashing, 8 dihedral symmetries & 16-bucket MIH screening',
        category: 'Workspaces',
        keywords: 'pdq perceptual hash bank mih bucket zero upload fingerprint vault dihedral',
        badge: 'Vault',
        action: () => onSelectMode('verify'),
      },
      {
        id: 'ws-batch',
        title: 'Batch & CSV Workspace',
        subtitle: 'Scholarship auditor, Smart CSV 500 generator, Multi-Image watermark, Image Samples & 4K Batches',
        category: 'Workspaces',
        keywords: 'batch csv zip bulk export process',
        badge: 'Mode',
        action: () => onSelectMode('batch'),
      },
      ...(isAdmin
        ? [
            {
              id: 'ws-admin',
              title: 'Admin Real-Time Forgery Monitor & Form XIV Packet',
              subtitle: 'Live tamper alerts, culprit attribution, certificate revocation, user controls & copyright files',
              category: 'Workspaces' as const,
              keywords: 'admin monitor forgery alerts suspend revoke copyright form xiv',
              badge: 'Admin',
              action: () => onSelectMode('admin'),
            },
          ]
        : []),

      // Batch Sub-Tabs
      {
        id: 'batch-audit',
        title: 'Batch Tab: Scholarship Certificate Auditor',
        subtitle: 'Simultaneously audit student credentials against tamper attacks and export forensic CSV dossiers',
        category: 'Batch Tabs',
        keywords: 'scholarship audit verify student batch csv',
        badge: 'Batch Tab',
        action: () => jumpToBatchTab('scholarship_audit'),
      },
      {
        id: 'batch-csv',
        title: 'Batch Tab: Smart CSV 500 Generator',
        subtitle: '1-click load 500 student records and package custom watermarked certificates into a single ZIP',
        category: 'Batch Tabs',
        keywords: 'csv 500 students bulk diplomas certificates',
        badge: 'Batch Tab',
        action: () => jumpToBatchTab('csv_generation'),
      },
      {
        id: 'batch-img-samples',
        title: 'Batch Tab: Image Samples Batch (100 Web Images)',
        subtitle: 'Batch watermark and ZIP export curated Nature, Architecture, Art, Urban & Technology photos',
        category: 'Batch Tabs',
        keywords: 'image samples batch 100 web nature architecture urban',
        badge: 'Batch Tab',
        action: () => jumpToBatchTab('image_samples_batch'),
      },
      {
        id: 'batch-4k-samples',
        title: 'Batch Tab: 4K Images Batch (100 UHD Photographs)',
        subtitle: 'Process ultra-high-definition 4K landscape, macro, urban & space image batches into a ZIP',
        category: 'Batch Tabs',
        keywords: '4k images batch uhd 3840 2160 landscape macro space',
        badge: 'Batch Tab',
        action: () => jumpToBatchTab('4k_samples_batch'),
      },

      // Studio Control Panel Tabs & Nested Security Settings
      {
        id: 'ctrl-text',
        title: 'Studio Control: Text Watermark & Typography',
        subtitle: 'Edit watermark text, dynamic tags ({name}, {cert_id}, {date}), font family, opacity & rotation',
        category: 'Studio Controls',
        keywords: 'text font typography size opacity rotation color tags shadow',
        badge: 'Control Tab',
        action: () => jumpToStudioTab('text'),
      },
      {
        id: 'ctrl-logo',
        title: 'Studio Control: Logo Overlay & Layer Composition',
        subtitle: 'Upload logo overlays, switch Text / Logo / Both modes, adjust scale & blend modes',
        category: 'Studio Controls',
        keywords: 'logo brand badge composition scale blend mode overlay',
        badge: 'Control Tab',
        action: () => jumpToStudioTab('logo'),
      },
      {
        id: 'ctrl-layout',
        title: 'Studio Control: Layout, Snap Anchor & Diagonal Tiling',
        subtitle: 'Configure 3x3 snap grid positions, X/Y offset percentages, and repeating tiled matrix spacing',
        category: 'Studio Controls',
        keywords: 'layout position anchor snap center corner tiled matrix spacing',
        badge: 'Control Tab',
        action: () => jumpToStudioTab('position'),
      },
      {
        id: 'ctrl-forensics',
        title: 'Studio Control: Forensics & LSB Steganography',
        subtitle: 'Configure MKSEC2 5-sector steganography, Anti-Remover Armor, QR verification, Foil & C2PA',
        category: 'Studio Controls',
        keywords: 'forensics stego lsb security armor qr c2pa foil honeytoken',
        badge: 'Control Tab',
        action: () => jumpToStudioTab('forensics'),
      },
      {
        id: 'ctrl-foil',
        title: 'Hot-Stamped Metallic Foil Shaders (24K Gold / Rose Gold / Hologram / Obsidian)',
        subtitle: 'Configure metallic reflective foil lighting and sheen intensity on studio watermarks',
        category: 'Studio Controls',
        keywords: 'foil gold rose hologram obsidian metallic sheen shader',
        badge: 'Forensics',
        action: () => jumpToStudioTab('forensics'),
      },
      {
        id: 'ctrl-armor',
        title: 'Anti-Remover Armor & Dual-Layer Defense',
        subtitle: '5-sector spread-spectrum spatial replication & adversarial perturbation against erasure tools',
        category: 'Studio Controls',
        keywords: 'anti remover armor poison defense erase recovery',
        badge: 'Forensics',
        action: () => jumpToStudioTab('forensics'),
      },
      {
        id: 'ctrl-honeytoken',
        title: 'Forensic Honeytokens & Canary Tripwires',
        subtitle: 'Embed zero-width canary IDs and decoys to detect unauthorized scraping or credential leakage',
        category: 'Studio Controls',
        keywords: 'honeytoken canary tripwire trap leak detection',
        badge: 'Forensics',
        action: () => jumpToStudioTab('forensics'),
      },
      {
        id: 'ctrl-presets',
        title: 'Studio Control: Watermark Presets & .markpack',
        subtitle: 'Switch between 6 engineered protection profiles or import/export portable .markpack files',
        category: 'Studio Controls',
        keywords: 'presets profiles markpack import export saved templates',
        badge: 'Control Tab',
        action: () => jumpToStudioTab('presets'),
      },

      // All 6 Presets
      ...DEFAULT_PRESETS.map((preset) => ({
        id: `preset-${preset.id}`,
        title: `Apply Preset: ${preset.name.replace(/^🛡️\s*/, '')}`,
        subtitle: preset.description,
        category: 'Presets' as const,
        keywords: `preset apply ${preset.name} ${preset.description}`,
        badge: 'Apply Preset',
        action: () => {
          onSelectMode('image');
          onApplyPreset?.(preset.id);
          onSelectControlTab?.('presets');
        },
      })),

      // Tools & Modals
      {
        id: 'tool-default-img',
        title: 'Default Image Library — Image Samples (100 Web)',
        subtitle: 'Open the 3-tab library on 100 curated Nature, Architecture, Art, Urban & Technology images',
        category: 'Tools',
        keywords: 'default image samples library 100 web nature',
        badge: 'Library',
        action: () => onOpenDefaultImage?.('image'),
      },
      {
        id: 'tool-default-cert',
        title: 'Default Image Library — Certificate Samples (100)',
        subtitle: 'Browse 100 institutional certificate & diploma designs with guilloche borders and wax seals',
        category: 'Tools',
        keywords: 'certificate samples diploma templates 100 academic corporate',
        badge: 'Library',
        action: () => onOpenDefaultImage?.('certificate'),
      },
      {
        id: 'tool-default-4k',
        title: 'Default Image Library — 4K Photo Samples (100)',
        subtitle: 'Load 3840x2160 UHD landscape, macro, urban, and space photographs directly onto canvas',
        category: 'Tools',
        keywords: '4k photo samples ultra hd uhd wallpaper nature space',
        badge: 'Library',
        action: () => onOpenDefaultImage?.('photo'),
      },
      {
        id: 'tool-export',
        title: 'Export & Codec Benchmark (WebP / AVIF / JPEG / PNG)',
        subtitle: 'Side-by-side file size vs. visual fidelity inspection with 4K resolution upscaling',
        category: 'Tools',
        keywords: 'export download save avif webp png jpeg quality codec',
        badge: 'Modal',
        action: () => onOpenExport(),
      },
      {
        id: 'tool-checkpoint',
        title: 'Save Project Checkpoint (Full Studio ZIP)',
        subtitle: 'Download a portable ZIP containing active canvas renders, studio config JSON, and manifest',
        category: 'Tools',
        keywords: 'save project checkpoint backup zip download archive',
        badge: 'Backup',
        action: () => onSaveCheckpoint?.(),
      },
      {
        id: 'tool-c2pa',
        title: 'C2PA Content Credentials Manifest Inspector',
        subtitle: 'Inspect SHA-256 cryptographic assertions, signer info, and pixel provenance status',
        category: 'Tools',
        keywords: 'c2pa credentials manifest hash sha256 provenance inspector',
        badge: 'Inspector',
        action: () => {
          onSelectMode('image');
          onOpenC2paInspector?.();
        },
      },
      {
        id: 'tool-showcase',
        title: 'Ambient Studio Showcase & Presentation Mode',
        subtitle: 'Preview watermarked work inside framed gallery displays, diploma binders, and studio lightboxes',
        category: 'Tools',
        keywords: 'showcase presentation frame mockup gallery preview',
        badge: 'Modal',
        action: () => {
          onSelectMode('image');
          onOpenShowcase?.();
        },
      },
      {
        id: 'tool-palette',
        title: 'Studio Theme & Gradient Atmosphere Palette',
        subtitle: 'Customize radiant gradient themes, glow intensity, and background visual palettes',
        category: 'Tools',
        keywords: 'theme palette color gradient background atmosphere obsidian velvet sunset',
        badge: 'Theme',
        action: () => onOpenPaletteModal(),
      },
      {
        id: 'tool-brand-logo',
        title: 'Customize Official App Logo & Favicon',
        subtitle: 'Upload a custom studio logo or organization badge for navbar and canvas overlays',
        category: 'Tools',
        keywords: 'app logo favicon brand upload icon',
        badge: 'Settings',
        action: () => onOpenLogoModal(),
      },
      {
        id: 'tool-sound',
        title: soundEnabled ? 'Mute Studio Sound Effects' : 'Enable Studio Sound Effects',
        subtitle: 'Toggle tactile shutter clicks, foil sheen, and forensic alarm audio feedback',
        category: 'Tools',
        keywords: 'sound audio mute volume effects',
        badge: 'Toggle',
        action: () => handleToggleSound(),
      },
      {
        id: 'tool-share',
        title: 'Share Public Friend-Accessible App Link',
        subtitle: 'Copy public preview URL to share MarkSecure Studio safely',
        category: 'Tools',
        keywords: 'share link url copy friends',
        badge: 'Modal',
        action: () => setIsShareOpen(true),
      },
      {
        id: 'tool-guide',
        title: 'Interactive Studio Feature Guide',
        subtitle: 'View organized overview cards and cryptographic security architecture notes',
        category: 'Tools',
        keywords: 'help guide walkthrough documentation',
        badge: 'Modal',
        action: () => onOpenGuide(),
      },
      {
        id: 'tool-ieee-paper-pdf',
        title: 'Download IEEE Research Paper (PDF)',
        subtitle: 'Download the 7-page two-column IEEE manuscript on MarkSecure Studio architecture & LSB steganography',
        category: 'Tools',
        keywords: 'ieee research paper pdf manuscript download latex steganography',
        badge: 'PDF',
        action: () => {
          const a = document.createElement('a');
          a.href = '/research/MarkSecure_Studio_IEEE_Research_Paper.pdf';
          a.download = 'MarkSecure_Studio_IEEE_Research_Paper.pdf';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        },
      },
      ...(onSignOut
        ? [
            {
              id: 'tool-sign-out',
              title: 'Sign Out & Open Sign-In / Register Screen',
              subtitle: 'Sign out of your current Google or GitHub session to view the login screen or switch accounts',
              category: 'Tools' as const,
              keywords: 'sign out logout login sign in register switch account profile',
              badge: 'Auth',
              action: async () => {
                await onSignOut();
              },
            },
          ]
        : []),
      ...(onOpenFeedback
        ? [
            {
              id: 'tool-feedback',
              title: 'Send Feedback or Report Issue',
              subtitle: 'Open feedback composer to share suggestions or bug reports',
              category: 'Tools' as const,
              keywords: 'feedback bug support contact report',
              badge: 'Modal',
              action: () => onOpenFeedback(),
            },
          ]
        : []),
      ...(onToggleLayout
        ? [
            {
              id: 'tool-layout-mode',
              title: uiLayout === 'modern' ? 'Show Quick-Start Toolbar Strip' : 'Hide Quick-Start Toolbar Strip',
              subtitle: 'Toggle optional quick-start sample shortcuts beneath the main header',
              category: 'Tools' as const,
              keywords: 'layout classic modern toolbar toggle',
              badge: 'Layout',
              action: () => onToggleLayout(),
            },
          ]
        : []),
      {
        id: 'sample-quick-cert',
        title: 'Quick Load: Sample Official Certificate',
        subtitle: 'Load a ready-to-test diploma onto the canvas and apply Official Seal & QR preset',
        category: 'Samples',
        keywords: 'load sample certificate quick test diploma',
        badge: '1-Click',
        action: () => {
          onSelectMode('image');
          onLoadSampleCert();
        },
      },
      {
        id: 'sample-quick-photo',
        title: 'Quick Load: Sample High-Res Photograph',
        subtitle: 'Load a sample photograph with photographer attribution onto the canvas',
        category: 'Samples',
        keywords: 'load sample photo quick test picture',
        badge: '1-Click',
        action: () => {
          onSelectMode('image');
          onLoadSamplePhoto();
        },
      },
    ],
    [currentMode, uiLayout, soundEnabled, isAdmin]
  );

  // Build searchable results only when Finder modal is actually open
  const searchResults = useMemo(() => {
    if (!isFinderOpen) return [];
    const q = searchQuery.toLowerCase().trim();

    const matchedStatic = baseSearchItems.filter((item) => {
      const catMatch = searchCategory === 'All' || item.category === searchCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.keywords && item.keywords.toLowerCase().includes(q))
      );
    });

    const shouldIncludeSampleLibrary =
      searchCategory === 'Samples' || (searchCategory === 'All' && q.length >= 2);

    if (!shouldIncludeSampleLibrary) {
      return matchedStatic;
    }

    const sampleMatches: UniversalSearchItem[] = [];

    for (const s of DEFAULT_IMAGE_SAMPLES) {
      if (
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      ) {
        sampleMatches.push({
          id: `lib-${s.id}`,
          title: s.title,
          subtitle: `${s.category} · ${s.resolution} · ${s.description}`,
          category: 'Samples',
          badge: 'Load Image',
          action: () => loadWebImageSample(s.url, s.title, s.category),
        });
        if (sampleMatches.length >= 6) break;
      }
    }

    let certCount = 0;
    for (const cert of CERTIFICATE_TEMPLATES) {
      if (
        !q ||
        cert.name.toLowerCase().includes(q) ||
        cert.category.toLowerCase().includes(q) ||
        cert.description.toLowerCase().includes(q)
      ) {
        sampleMatches.push({
          id: `lib-cert-${cert.id}`,
          title: cert.name,
          subtitle: `Certificate · ${cert.category} · ${cert.description}`,
          category: 'Samples',
          badge: 'Load Cert',
          action: async () => {
            const dataUrl = await exportCertificateDataUrl(cert, cert.defaultContent, false);
            const img = new Image();
            img.onload = () => onLoadAssetToStudio?.(img, cert.name, cert.category);
            img.src = dataUrl;
          },
        });
        certCount++;
        if (certCount >= 4) break;
      }
    }

    let uhdCount = 0;
    for (const u of DEFAULT_4K_SAMPLES) {
      if (
        !q ||
        u.title.toLowerCase().includes(q) ||
        u.category.toLowerCase().includes(q) ||
        u.description.toLowerCase().includes(q)
      ) {
        sampleMatches.push({
          id: `lib-${u.id}`,
          title: u.title,
          subtitle: `4K UHD · ${u.category} · ${u.description}`,
          category: 'Samples',
          badge: 'Load 4K',
          action: () => loadWebImageSample(u.url, u.title, u.category),
        });
        uhdCount++;
        if (uhdCount >= 4) break;
      }
    }

    return [...matchedStatic, ...sampleMatches];
  }, [isFinderOpen, baseSearchItems, searchQuery, searchCategory]);

  // Reset highlighted index when query/category changes
  useEffect(() => {
    setHighlightedIndex(0);
  }, [searchQuery, searchCategory, isFinderOpen]);

  // Global Cmd+K / Ctrl+K shortcut & arrow navigation inside Finder
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setIsFinderOpen((prev) => !prev);
        soundEngine.playLockClick();
        return;
      }

      if (e.key === 'Escape') {
        setIsFinderOpen(false);
        setIsShareOpen(false);
        setIsAccountOpen(false);
        return;
      }

      if (!isFinderOpen || searchResults.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % searchResults.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev - 1 + searchResults.length) % searchResults.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = searchResults[highlightedIndex] || searchResults[0];
        if (chosen) {
          soundEngine.playLockClick();
          chosen.action();
          setIsFinderOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFinderOpen, searchResults, highlightedIndex]);

  const categories: SearchCategory[] = [
    'All',
    'Workspaces',
    'Studio Controls',
    'Batch Tabs',
    'Presets',
    'Tools',
    'Samples',
  ];

  return (
    <div className="flex flex-col z-40 sticky top-0 shrink-0">
      {/* Dynamic Active WebGradients Accent Bar */}
      <div
        className="h-[2.5px] w-full transition-all duration-500 shadow-md"
        style={{
          backgroundImage: activeGradient.css,
          boxShadow: `0 0 14px ${activeGradient.primaryColor}80`,
        }}
      />

      <header className="h-14 border-b border-white/10 bg-[#10060e]/94 px-2 sm:px-3 lg:px-4 flex items-center justify-between gap-1.5 sm:gap-2 w-full max-w-full transition-colors overflow-x-clip overflow-y-visible shrink-0">
        {/* Zone 1: Brand Logo & Wordmark enclosed in subtle tone-matched container */}
        <div
          className="flex items-center gap-1.5 sm:gap-2 px-2 py-1 rounded-xl border transition-colors duration-200 shrink-0 bg-black/30"
          style={{
            borderColor: 'rgba(255, 255, 255, 0.12)',
          }}
        >
          <button
            onClick={onOpenLogoModal}
            className="group relative w-7 h-7 rounded-lg bg-black/40 border border-white/20 hover:border-white/40 flex items-center justify-center text-white transition-all overflow-hidden shrink-0 cursor-pointer shadow-md"
            style={{ borderColor: `${activeGradient.primaryColor}55` }}
            title="Click to view or change official logo"
            aria-label="Official app logo"
          >
            <img
              src={customBrandLogo || '/favicon.png'}
              alt="Official App Logo"
              className="w-full h-full object-cover rounded-md"
            />
            <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <Camera className="w-3.5 h-3.5 text-white" />
            </div>
          </button>

          <div className="flex flex-col justify-center">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                onSelectMode('image');
              }}
              className="text-xs sm:text-sm font-bold tracking-tight text-white font-display leading-none whitespace-nowrap"
            >
              MarkSecure <span className="theme-gradient-text font-black">Studio</span>
            </a>
          </div>
        </div>

        {/* Zone 2: Primary Workspace Modes */}
        <nav className="flex items-center gap-0.5 bg-black/50 border border-white/10 p-0.5 sm:p-1 rounded-xl shadow-inner shadow-black/40 shrink-0">
          <button
            onClick={() => onSelectMode('image')}
            style={
              currentMode === 'image'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              currentMode === 'image'
                ? 'text-white font-semibold'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
            title="Image Watermark & Steganography Studio"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span className="hidden 2xl:inline">Image Studio</span>
            <span className="2xl:hidden">Studio</span>
          </button>

          <button
            onClick={() => onSelectMode('verify')}
            style={
              currentMode === 'verify'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              currentMode === 'verify'
                ? 'text-white font-semibold'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
            title="Verify Forensics & Extract Steganography"
          >
            <FileSearch className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden 2xl:inline">Verify Forensics</span>
            <span className="2xl:hidden">Verify</span>
          </button>

          <button
            onClick={() => onSelectMode('batch')}
            style={
              currentMode === 'batch'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                  }
                : {}
            }
            className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              currentMode === 'batch'
                ? 'text-white font-semibold'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
            title="Batch CSV, Image Samples & 4K Batch Processor"
          >
            <GraduationCap className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden 2xl:inline">Batch &amp; CSV</span>
            <span className="2xl:hidden">Batch</span>
          </button>

          {isAdmin && (
            <button
              onClick={() => onSelectMode('admin')}
              style={
                currentMode === 'admin'
                  ? {
                      backgroundImage: activeGradient.css,
                      boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                    }
                  : {}
              }
              className={`relative flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                currentMode === 'admin'
                  ? 'text-white font-semibold'
                  : 'text-rose-200 hover:text-white hover:bg-rose-500/15'
              }`}
              title="Admin Real-Time Forgery Monitor, Form XIV & IEEE Paper"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden 2xl:inline">Security Monitor</span>
              <span className="2xl:hidden">Monitor</span>
              {openAlertCount > 0 && (
                <span
                  aria-label={`${openAlertCount} open security alerts`}
                  className="pointer-events-none absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] leading-none font-bold font-mono tabular-nums flex items-center justify-center ring-2 ring-[#10060e] shadow-md"
                >
                  {openAlertCount > 99 ? '99+' : openAlertCount}
                </span>
              )}
            </button>
          )}
        </nav>

        {/* Zone 3: Default Image, Universal Search, Share, Palette, Sound, Save, Export, Guide & Profile */}
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 shrink-0 z-20">
          {onOpenDefaultImage && (
            <button
              onClick={() => {
                soundEngine.playLockClick();
                onOpenDefaultImage('image');
              }}
              className="flex items-center gap-1.5 px-2 py-1.5 text-xs text-amber-200 hover:text-white bg-amber-500/15 hover:bg-amber-500/25 rounded-xl border border-amber-400/35 transition-all cursor-pointer shadow-sm shrink-0 font-semibold whitespace-nowrap"
              title="Browse Default Image Library: Image Samples, Certificate Samples & 4K Photo Samples"
            >
              <Images className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden 2xl:inline">Default Image</span>
              <span className="hidden lg:inline 2xl:hidden">Samples</span>
            </button>
          )}

          {/* Compact Universal Search Bar */}
          <button
            onClick={() => {
              soundEngine.playLockClick();
              setIsFinderOpen(true);
            }}
            className="flex items-center justify-between gap-1.5 px-2 sm:px-2.5 py-1.5 text-xs text-neutral-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl border border-white/15 hover:border-amber-400/45 transition-all cursor-pointer shadow-sm shrink-0 md:w-28 xl:w-32 2xl:w-36 whitespace-nowrap"
            title="Universal Search across all tabs, presets, tools & 300 samples (Ctrl+K)"
            aria-label="Open Universal Search"
          >
            <span className="flex items-center gap-1.5 truncate">
              <Search className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="hidden md:inline truncate text-neutral-400">Search...</span>
            </span>
            <kbd className="hidden xl:inline text-[10px] px-1.5 py-0.2 rounded bg-black/50 text-neutral-300 font-mono border border-white/15 shrink-0">
              ⌘K
            </kbd>
          </button>

          {/* Share Public Link */}
          <button
            onClick={() => {
              soundEngine.playLockClick();
              setIsShareOpen(true);
            }}
            className="flex items-center gap-1.5 px-2 py-1.5 text-xs text-emerald-200 hover:text-white bg-emerald-500/15 hover:bg-emerald-500/25 rounded-xl border border-emerald-400/35 transition-all cursor-pointer shadow-sm shrink-0 whitespace-nowrap"
            title="Get Public Shareable Link"
          >
            <Share2 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden 2xl:inline font-semibold">Share</span>
          </button>

          {/* Theme Palette */}
          <button
            onClick={onOpenPaletteModal}
            className="relative flex items-center gap-1 px-2 py-1.5 text-xs text-white bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 hover:border-white/20 transition-all cursor-pointer shadow-sm group shrink-0"
            title={
              autoCyclePalette
                ? 'Live Color Palette Auto-Cycle: ON — Click to configure or stop'
                : 'Change Studio Theme, Background Palette & Live Auto-Cycle'
            }
          >
            <span
              className="w-3.5 h-3.5 rounded-full shadow-sm shrink-0 border border-white/30 transition-all duration-700"
              style={{ backgroundImage: activeGradient.css }}
            />
            <Palette className="w-3.5 h-3.5 text-neutral-300 group-hover:text-white transition-colors" />
            {autoCyclePalette && (
              <span
                className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-black animate-pulse"
                aria-label="Live color palette cycling active"
              />
            )}
          </button>

          {/* Sound Toggle */}
          <button
            onClick={handleToggleSound}
            className={`p-1.5 rounded-lg border transition-all cursor-pointer shadow-sm shrink-0 ${
              soundEnabled
                ? 'bg-amber-500/15 border-amber-400/35 text-amber-300 hover:bg-amber-500/25'
                : 'bg-white/5 border-white/10 text-neutral-400 hover:text-white hover:bg-white/10'
            }`}
            title={soundEnabled ? 'Sound Effects: On' : 'Sound Effects: Muted'}
            aria-label="Toggle sound design"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-neutral-500" />
            )}
          </button>

          {/* Save Project Checkpoint */}
          {onSaveCheckpoint && (
            <button
              onClick={() => {
                soundEngine.playPassSound();
                onSaveCheckpoint();
              }}
              className="flex items-center gap-1.5 px-2 py-1.5 text-xs font-semibold text-cyan-200 hover:text-white bg-cyan-500/15 hover:bg-cyan-500/25 rounded-xl border border-cyan-400/35 transition-all cursor-pointer shadow-sm shrink-0 whitespace-nowrap"
              title="Save Project Checkpoint (Full Studio ZIP Archive Download)"
            >
              <Archive className="w-3.5 h-3.5 text-cyan-300" />
              <span className="hidden 2xl:inline">Save Project</span>
              <span className="hidden xl:inline 2xl:hidden">Save</span>
            </button>
          )}

          {/* Export Button */}
          <button
            onClick={onOpenExport}
            style={{
              backgroundImage: activeGradient.css,
              boxShadow: `0 4px 16px ${activeGradient.primaryColor}55`,
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white rounded-lg transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer shadow-md shrink-0 whitespace-nowrap"
            title="Export with WebP/AVIF/JPEG/PNG Side-by-Side Quality Comparison"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>

          {/* Guide Button */}
          <button
            onClick={onOpenGuide}
            className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-all border border-white/15 hover:border-white/30 cursor-pointer shadow-sm shrink-0"
            title="Interactive Guide & Feature Walkthrough"
            aria-label="Open Guide Modal"
          >
            <HelpCircle className="w-3.5 h-3.5" style={{ color: activeGradient.secondaryColor }} />
          </button>

          {/* Authenticated Account Menu Trigger (Always visible inside header bounds) */}
          {userProfile && (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playLockClick();
                  setIsAccountOpen((prev) => !prev);
                }}
                className="flex items-center gap-1.5 p-1 sm:pr-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 hover:border-white/35 transition-all cursor-pointer shadow-sm"
                title={`Account & Profile: ${userProfile.displayName} (${userProfile.email})`}
                aria-label="Open account menu"
                aria-expanded={isAccountOpen}
              >
                {userProfile.photoURL ? (
                  <img
                    src={userProfile.photoURL}
                    alt={userProfile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover border border-white/30"
                  />
                ) : (
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
                    style={{ backgroundImage: activeGradient.css }}
                  >
                    {(userProfile.displayName || 'M').charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden sm:inline text-xs font-semibold text-white max-w-[78px] truncate">
                  {userProfile.displayName.split(' ')[0]}
                </span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Fixed Top-Level Account Popover (Renders cleanly above ControlPanel & Canvas) */}
      {userProfile && isAccountOpen && (
        <>
          <div
            className="fixed inset-0 z-[100] bg-black/25"
            onClick={() => setIsAccountOpen(false)}
          />
          <div
            className="fixed top-[62px] right-3 sm:right-5 w-72 sm:w-80 rounded-2xl bg-neutral-950/95 border shadow-2xl backdrop-blur-2xl overflow-hidden z-[110] animate-in fade-in duration-150"
            style={{ borderColor: `${activeGradient.primaryColor}55` }}
          >
            <div className="h-[3px] w-full" style={{ backgroundImage: activeGradient.css }} />
            <div className="p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  {userProfile.photoURL ? (
                    <img
                      src={userProfile.photoURL}
                      alt={userProfile.displayName}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-white/20 shrink-0"
                    />
                  ) : (
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
                      style={{ backgroundImage: activeGradient.css }}
                    >
                      {(userProfile.displayName || 'M').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">
                      {userProfile.displayName}
                    </div>
                    <div className="text-[11px] text-neutral-400 truncate">
                      {userProfile.email}
                    </div>
                    <div className="text-[10px] text-neutral-500 mt-0.5">
                      Signed in with{' '}
                      {userProfile.provider === 'github.com' ? 'GitHub' : 'Google (Gmail)'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAccountOpen(false)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0 self-start"
                  aria-label="Close account menu"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {onUpdateOrganization && (
                <div className="pt-2.5 border-t border-white/10 space-y-1.5">
                  <label className="text-[11px] font-medium text-neutral-300 flex items-center gap-1.5">
                    <Building2 className="w-3 h-3 text-neutral-400" />
                    <span>Issuing Organization</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={120}
                      value={orgInput}
                      onChange={(e) => setOrgInput(e.target.value)}
                      placeholder="Your studio or brand name"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-black/60 border border-white/15 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-white/35"
                    />
                    <button
                      type="button"
                      onClick={handleSaveOrg}
                      className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer shrink-0"
                    >
                      {orgSaved ? 'Saved' : 'Save'}
                    </button>
                  </div>
                </div>
              )}

              {/* Direct IEEE Research Paper Downloads (1-click access from any screen) */}
              <div className="pt-2 border-t border-white/10 space-y-1.5">
                <a
                  href="/research/MarkSecure_Studio_IEEE_Research_Paper.pdf"
                  download="MarkSecure_Studio_IEEE_Research_Paper.pdf"
                  onClick={() => {
                    soundEngine.playPassSound();
                    setIsAccountOpen(false);
                  }}
                  style={{ backgroundImage: activeGradient.css }}
                  className="w-full py-2 px-3 rounded-xl text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-opacity hover:opacity-95"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Download IEEE Research Paper (PDF)</span>
                </a>
                <a
                  href="/research/MarkSecure_Studio_ICCT2026_Presentation.pptx"
                  download="MarkSecure_Studio_ICCT2026_Presentation.pptx"
                  onClick={() => {
                    soundEngine.playPassSound();
                    setIsAccountOpen(false);
                  }}
                  className="w-full py-1.5 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 hover:text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <FileText className="w-3 h-3 text-amber-300" />
                  <span>ICCT-2026 Presentation (.pptx)</span>
                </a>
                <a
                  href="/research/MarkSecure_Studio_Workflow_and_Issuer_Guide.pdf"
                  download="MarkSecure_Studio_Workflow_and_Issuer_Guide.pdf"
                  onClick={() => {
                    soundEngine.playPassSound();
                    setIsAccountOpen(false);
                  }}
                  className="w-full py-1.5 px-3 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/35 text-indigo-200 hover:text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <FileText className="w-3 h-3 text-indigo-300" />
                  <span>Issuer Workflow Guide (PDF)</span>
                </a>
                <a
                  href="/research/MarkSecure_Studio_Conference_Abstract.pdf"
                  download="MarkSecure_Studio_Conference_Abstract.pdf"
                  onClick={() => {
                    soundEngine.playPassSound();
                    setIsAccountOpen(false);
                  }}
                  className="w-full py-1.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 hover:text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <FileText className="w-3 h-3 text-emerald-300" />
                  <span>Conference Abstract (PDF)</span>
                </a>
                <a
                  href="/research/MarkSecure_Studio_Abstract.docx"
                  download="MarkSecure_Studio_Abstract.docx"
                  onClick={() => {
                    soundEngine.playPassSound();
                    setIsAccountOpen(false);
                  }}
                  className="w-full py-1.5 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 hover:text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <FileText className="w-3 h-3 text-cyan-300" />
                  <span>Conference Abstract (.docx)</span>
                </a>
                <a
                  href="/research/MarkSecure_Studio_IEEE_Research_Paper.tex"
                  download="MarkSecure_Studio_IEEE_Research_Paper.tex"
                  onClick={() => {
                    soundEngine.playLockClick();
                    setIsAccountOpen(false);
                  }}
                  className="w-full py-1.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 hover:text-white text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors"
                >
                  <FileText className="w-3 h-3 text-neutral-400" />
                  <span>Download LaTeX Manuscript (.tex)</span>
                </a>
              </div>

              {onOpenLegal && (
                <div className="pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAccountOpen(false);
                      soundEngine.playLockClick();
                      onOpenLegal('license');
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-200 hover:text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Scale className="w-3.5 h-3.5 text-neutral-300" />
                    <span>Copyright, License &amp; Privacy</span>
                  </button>
                </div>
              )}

              {onSignOut && (
                <div className="pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={async () => {
                      setIsAccountOpen(false);
                      soundEngine.playLockClick();
                      await onSignOut();
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-200 hover:text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Optional Classic Sub-Header Quick-Access Strip (strictly non-repeating items only) */}
      {uiLayout === 'classic' && (
        <div className="min-h-8 bg-black/60 backdrop-blur-md border-b border-white/10 px-3 sm:px-5 py-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-300 select-none overflow-hidden">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-neutral-400 font-medium flex items-center gap-1">
              <Compass className="w-3 h-3 text-amber-400" />
              <span>Quick Load:</span>
            </span>
            <button
              type="button"
              onClick={() => {
                onSelectMode('image');
                onLoadSampleCert();
              }}
              className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-amber-200 hover:text-white border border-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              1. Instant Diploma Sample
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectMode('image');
                onLoadSamplePhoto();
              }}
              className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-cyan-200 hover:text-white border border-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              2. Instant 4K Photo Sample
            </button>
          </div>
          <span className="hidden sm:inline font-mono text-[10px] text-neutral-400">
            OffscreenCanvas Cache: 60 FPS
          </span>
        </div>
      )}

      {/* Universal Search Modal (Ctrl+K / Cmd+K) */}
      {isFinderOpen && (
        <div
          onClick={() => setIsFinderOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-start justify-center pt-14 p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-neutral-950/95 border rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl backdrop-blur-2xl"
            style={{ borderColor: `${activeGradient.primaryColor}55` }}
          >
            {/* Search Input Header */}
            <div className="p-3.5 border-b border-white/10 flex items-center gap-2.5 bg-neutral-900/60">
              <Search className="w-4 h-4 text-amber-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any tab, studio control, batch mode, preset, or 300 samples..."
                className="w-full bg-transparent text-xs sm:text-sm text-white placeholder-neutral-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[11px] px-2 py-0.5 rounded bg-white/10 text-neutral-300 hover:text-white cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsFinderOpen(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Category Filter Strip */}
            <div className="px-3.5 py-2 border-b border-white/10 bg-black/40 flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    soundEngine.playLockClick();
                    setSearchCategory(cat);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    searchCategory === cat
                      ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40 font-semibold'
                      : 'bg-white/5 text-neutral-400 hover:text-white border border-transparent'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Results List */}
            <div className="max-h-[58vh] overflow-y-auto p-3 space-y-1.5">
              {searchResults.length === 0 ? (
                <div className="py-12 text-center text-xs text-neutral-400">
                  No studio features, presets, or samples matched &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                searchResults.map((feat, idx) => {
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <button
                      key={feat.id}
                      type="button"
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => {
                        soundEngine.playLockClick();
                        feat.action();
                        setIsFinderOpen(false);
                      }}
                      className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        isHighlighted
                          ? 'bg-white/10 border-amber-400/50 shadow-md'
                          : 'bg-white/5 hover:bg-white/10 border-white/5'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white flex items-center gap-2 flex-wrap">
                          <span className={isHighlighted ? 'text-amber-300' : ''}>{feat.title}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-neutral-300 font-mono">
                            {feat.category}
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-400 mt-0.5 truncate">{feat.subtitle}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[10px] font-mono font-semibold shrink-0 flex items-center gap-1 whitespace-nowrap">
                        <span>{feat.badge}</span>
                        <CornerDownLeft className="w-3 h-3" />
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer Keyboard Legend */}
            <div className="px-4 py-2 border-t border-white/10 bg-neutral-900/60 flex items-center justify-between text-[10px] text-neutral-400 font-mono">
              <span>{searchResults.length} results · Use ↑↓ to navigate, Enter to jump</span>
              <span>ESC to close</span>
            </div>
          </div>
        </div>
      )}

      {/* Share App Modal */}
      {isShareOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div
            className="bg-neutral-950/95 border rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl backdrop-blur-2xl"
            style={{ borderColor: `${activeGradient.primaryColor}55` }}
          >
            <div className="h-[3px] w-full" style={{ backgroundImage: activeGradient.css }} />
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-neutral-900/60">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-sm sm:text-base text-white font-display">
                  Share MarkSecure Studio with Friends
                </h3>
              </div>
              <button
                onClick={() => setIsShareOpen(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-neutral-300">
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 space-y-1.5">
                <div className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Public Share Link vs. Live Dev URL</span>
                </div>
                <p className="text-[11px] text-neutral-200 leading-relaxed">
                  Share <code className="text-emerald-300 font-mono">https://marksecurestudio.ai.studio/</code> with users to access the published studio. Recent workspace edits run immediately on the <code className="text-cyan-300 font-mono">ais-dev-...</code> Live Dev URL until you publish updates.
                </p>
              </div>

              <div>
                <label className="block text-neutral-300 font-semibold mb-1.5">
                  Public Share URL (<code className="text-emerald-400">marksecurestudio.ai.studio</code>):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={publicShareUrl}
                    className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 font-mono text-[11px] text-emerald-300 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyShareUrl}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer transition-all"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-neutral-300 font-semibold mb-1.5">
                  Live Workspace Dev URL (<code className="text-cyan-400">ais-dev</code>):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={liveDevUrl}
                    className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 font-mono text-[11px] text-cyan-300 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyDevUrl}
                    className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer transition-all"
                  >
                    {copiedDevUrl ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Dev</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-white/10 bg-neutral-900/60 flex justify-end gap-2">
              <a
                href={liveDevUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-medium flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Live Dev</span>
              </a>
              <a
                href={publicShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-medium flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Shared Link</span>
              </a>
              <button
                onClick={() => setIsShareOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-white text-neutral-950 font-semibold text-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
