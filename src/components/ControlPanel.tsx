import React, { useState, useEffect, useRef } from 'react';
import {
  TextWatermarkConfig,
  LogoWatermarkConfig,
  PositionConfig,
  ForensicSecurityConfig,
  WatermarkType,
  AnchorPosition,
  BlendMode,
  ControlPanelTab,
} from '../types';
import { FoilType } from '../engine/foilShaderEngine';
import { WebGradient, WEB_GRADIENTS } from '../engine/webGradients';
import { DEFAULT_PRESETS } from '../engine/presets';
import { generateCertId } from '../engine/cryptoUtils';
import { soundEngine } from '../engine/soundEngine';
import {
  Type,
  Image as ImageIcon,
  LayoutGrid,
  ShieldCheck,
  Bookmark,
  RefreshCw,
  Sparkles,
  Layers,
  Eye,
  Award,
  ShieldAlert,
  Crosshair,
  Key,
  ExternalLink,
  Radar,
  Palette,
  ChevronDown,
  ChevronUp,
  Download,
  Upload,
} from 'lucide-react';
import { generateHoneytokenCanary } from '../engine/honeytokenEngine';

interface ControlPanelProps {
  side?: 'left' | 'right';
  watermarkType: WatermarkType;
  onChangeWatermarkType: (type: WatermarkType) => void;
  textConfig: TextWatermarkConfig;
  onChangeTextConfig: (cfg: Partial<TextWatermarkConfig>) => void;
  logoConfig: LogoWatermarkConfig;
  onChangeLogoConfig: (cfg: Partial<LogoWatermarkConfig>) => void;
  positionConfig: PositionConfig;
  onChangePositionConfig: (cfg: Partial<PositionConfig>) => void;
  forensics: ForensicSecurityConfig;
  onChangeForensics: (cfg: Partial<ForensicSecurityConfig>) => void;
  onApplyPreset: (presetId: string) => void;
  onUploadLogo: (file: File) => void;
  activeGradient: WebGradient;
  onOpenC2paInspector?: () => void;
  onAutoSnapAntiInpaint?: () => void;
  onSelectGradient?: (gradient: WebGradient) => void;
  onExportMarkpack?: (name?: string) => void;
  onImportMarkpack?: (file: File) => void;
  onOpenPaletteModal?: () => void;
  activeFoil?: FoilType;
  onChangeActiveFoil?: (foil: FoilType) => void;
  foilIntensity?: number;
  onChangeFoilIntensity?: (intensity: number) => void;
  activeTab?: ControlPanelTab;
  onChangeActiveTab?: (tab: ControlPanelTab) => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  side = 'right',
  watermarkType,
  onChangeWatermarkType,
  textConfig,
  onChangeTextConfig,
  logoConfig,
  onChangeLogoConfig,
  positionConfig,
  onChangePositionConfig,
  forensics,
  onChangeForensics,
  onApplyPreset,
  onUploadLogo,
  activeGradient,
  onOpenC2paInspector,
  onAutoSnapAntiInpaint,
  onExportMarkpack,
  onImportMarkpack,
  onOpenPaletteModal,
  activeFoil = 'none',
  onChangeActiveFoil,
  foilIntensity = 0.85,
  onChangeFoilIntensity,
  activeTab,
  onChangeActiveTab,
}) => {
  const [expandedSections, setExpandedSections] = useState<Record<ControlPanelTab, boolean>>({
    text: true,
    logo: true,
    presets: true,
    position: true,
    forensics: true,
  });

  const sectionRefs = useRef<Partial<Record<ControlPanelTab, HTMLElement | null>>>({});

  // When Universal Search or another control focuses a section, auto-expand and scroll it into view
  useEffect(() => {
    if (!activeTab) return;
    const belongsHere =
      side === 'left'
        ? activeTab === 'text' || activeTab === 'logo' || activeTab === 'presets'
        : activeTab === 'position' || activeTab === 'forensics';

    if (belongsHere) {
      setExpandedSections((prev) => ({ ...prev, [activeTab]: true }));
      const el = sectionRefs.current[activeTab];
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 60);
      }
    }
  }, [activeTab, side]);

  const toggleSection = (sec: ControlPanelTab) => {
    soundEngine.playLockClick();
    setExpandedSections((prev) => ({ ...prev, [sec]: !prev[sec] }));
    onChangeActiveTab?.(sec);
  };

  const anchorGrid: AnchorPosition[] = [
    'top-left', 'top-center', 'top-right',
    'middle-left', 'center', 'middle-right',
    'bottom-left', 'bottom-center', 'bottom-right',
  ];

  const blendModes: BlendMode[] = ['source-over', 'multiply', 'screen', 'overlay', 'soft-light'];

  const fontOptions = [
    { label: 'Cabinet Grotesk (Display)', value: 'Cabinet Grotesk' },
    { label: 'Plus Jakarta Sans (Modern)', value: 'Plus Jakarta Sans' },
    { label: 'JetBrains Mono (Technical)', value: 'JetBrains Mono' },
    { label: 'Cinzel / Formal Serif', value: 'Cinzel, Georgia, serif' },
    { label: 'Great Vibes / Script', value: '"Great Vibes", cursive, sans-serif' },
    { label: 'Impact / Heavy Block', value: 'Impact, sans-serif' },
  ];

  const cardHighlightStyle = (sec: ControlPanelTab) =>
    activeTab === sec
      ? {
          borderColor: `${activeGradient.primaryColor}70`,
          boxShadow: `0 8px 24px -8px ${activeGradient.primaryColor}35`,
        }
      : {
          borderColor: `${activeGradient.primaryColor}28`,
        };

  if (side === 'left') {
    return (
      <aside
        aria-label="Text, Logo, and Presets Studio Controls"
        className="w-full lg:w-[295px] xl:w-[335px] border-b lg:border-b-0 lg:border-r bg-[#140812]/70 backdrop-blur-2xl flex flex-col lg:h-full shrink-0 select-none overflow-hidden transition-colors duration-500"
        style={{ borderColor: `${activeGradient.primaryColor}30` }}
      >
        <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs text-neutral-300">
          {/* PANEL 1: TEXT WATERMARK */}
          <section
            ref={(el) => {
              sectionRefs.current.text = el;
            }}
            id="studio-section-text"
            className="rounded-2xl border bg-black/45 backdrop-blur-xl overflow-hidden transition-all"
            style={cardHighlightStyle('text')}
          >
            <button
              type="button"
              onClick={() => toggleSection('text')}
              className="w-full px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border-b border-white/10 flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2 font-bold text-white">
                <span
                  className="w-6 h-6 rounded-lg flex items-center justify-center border shrink-0"
                  style={{
                    backgroundColor: `${activeGradient.primaryColor}25`,
                    borderColor: `${activeGradient.primaryColor}45`,
                  }}
                >
                  <Type className="w-3.5 h-3.5" style={{ color: activeGradient.secondaryColor }} />
                </span>
                <span>Text Watermark</span>
              </div>
              {expandedSections.text ? (
                <ChevronUp className="w-4 h-4 text-neutral-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-neutral-400" />
              )}
            </button>

            {expandedSections.text && (
              <div className="p-3.5 space-y-3.5">
                {/* Layer Composition Switcher */}
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                  <span className="text-neutral-300 font-medium text-[11px]">Layer Mode</span>
                  <div className="flex items-center gap-0.5 bg-[#10060e] p-0.5 rounded-lg border border-white/15">
                    {(['text', 'logo', 'both'] as WatermarkType[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onChangeWatermarkType(mode)}
                        style={
                          watermarkType === mode
                            ? {
                                backgroundImage: activeGradient.css,
                                boxShadow: `0 2px 8px ${activeGradient.primaryColor}40`,
                              }
                            : {}
                        }
                        className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize transition-all cursor-pointer whitespace-nowrap ${
                          watermarkType === mode
                            ? 'text-white font-semibold shadow-sm'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-neutral-400 font-medium mb-1">Watermark Text</label>
                  <textarea
                    value={textConfig.text}
                    onChange={(e) => onChangeTextConfig({ text: e.target.value })}
                    rows={2}
                    className="w-full bg-neutral-950/90 border border-neutral-800 rounded-lg p-2 text-neutral-100 focus:outline-none focus:border-cyan-500 font-sans text-xs"
                    placeholder="Enter watermark text..."
                  />
                  <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                    <span className="text-[10px] text-neutral-500">Tags:</span>
                    {['{name}', '{cert_id}', '{date}', '{issuer}', '{org}', '{year}'].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => onChangeTextConfig({ text: textConfig.text + ' ' + tag })}
                        className="text-[10px] px-1.5 py-0.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded font-mono transition-colors cursor-pointer"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-neutral-400 font-medium mb-1">Typography Family</label>
                  <select
                    value={textConfig.fontFamily}
                    onChange={(e) => onChangeTextConfig({ fontFamily: e.target.value })}
                    className="w-full min-w-0 bg-neutral-950/90 border border-neutral-800 rounded-lg p-1.5 text-neutral-200 focus:outline-none focus:border-cyan-500 text-xs"
                  >
                    {fontOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="min-w-0">
                    <div className="flex justify-between text-neutral-400 mb-1 text-[11px]">
                      <span>Size</span>
                      <span className="font-mono tabular-nums">{textConfig.fontSize}pt</span>
                    </div>
                    <input
                      type="range"
                      min="8"
                      max="72"
                      value={textConfig.fontSize}
                      onChange={(e) => onChangeTextConfig({ fontSize: Number(e.target.value) })}
                      className="w-full"
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex justify-between text-neutral-400 mb-1 text-[11px]">
                      <span>Weight</span>
                      <span className="font-mono tabular-nums">{textConfig.fontWeight}</span>
                    </div>
                    <select
                      value={textConfig.fontWeight}
                      onChange={(e) =>
                        onChangeTextConfig({ fontWeight: e.target.value as TextWatermarkConfig['fontWeight'] })
                      }
                      className="w-full min-w-0 bg-neutral-950/90 border border-neutral-800 rounded-lg p-1 text-neutral-200 text-[11px]"
                    >
                      <option value="400">Regular (400)</option>
                      <option value="600">Medium (600)</option>
                      <option value="700">Bold (700)</option>
                      <option value="800">Black (800)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="min-w-0">
                    <div className="flex justify-between text-neutral-400 mb-1 text-[11px]">
                      <span>Opacity</span>
                      <span className="font-mono tabular-nums">{Math.round(textConfig.opacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.05"
                      max="1"
                      step="0.05"
                      value={textConfig.opacity}
                      onChange={(e) => onChangeTextConfig({ opacity: Number(e.target.value) })}
                      className="w-full"
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex justify-between text-neutral-400 mb-1 text-[11px]">
                      <span>Rotation</span>
                      <span className="font-mono tabular-nums">{textConfig.rotation}°</span>
                    </div>
                    <input
                      type="range"
                      min="-90"
                      max="90"
                      value={textConfig.rotation}
                      onChange={(e) => onChangeTextConfig({ rotation: Number(e.target.value) })}
                      className="w-full"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-neutral-400 font-medium text-[11px]">Text Color</label>
                    <button
                      type="button"
                      onClick={() => onOpenPaletteModal?.()}
                      className="text-[10px] text-cyan-400 hover:underline flex items-center gap-0.5 cursor-pointer font-medium whitespace-nowrap"
                    >
                      <Palette className="w-2.5 h-2.5" />
                      <span>Palettes</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={textConfig.color.startsWith('#') ? textConfig.color : '#ffffff'}
                      onChange={(e) => onChangeTextConfig({ color: e.target.value })}
                      className="w-7 h-7 rounded bg-transparent border-0 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      value={textConfig.color}
                      onChange={(e) => onChangeTextConfig({ color: e.target.value })}
                      className="flex-1 min-w-0 bg-neutral-950 border border-neutral-800 rounded px-2 py-1 font-mono text-neutral-200 text-[11px]"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    {WEB_GRADIENTS.slice(0, 10).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => onChangeTextConfig({ color: g.primaryColor })}
                        title={`${g.name} (#${g.number}): ${g.primaryColor}`}
                        className="w-4 h-4 rounded border border-white/20 transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                        style={{ backgroundColor: g.primaryColor }}
                      />
                    ))}
                  </div>
                </div>

                {/* Highlight / Background Box */}
                <div className="pt-2 border-t border-white/10 space-y-2.5">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-neutral-300 font-medium text-[11px]">Highlight / Background Box</span>
                    <input
                      type="checkbox"
                      checked={textConfig.hasBackground}
                      onChange={(e) => onChangeTextConfig({ hasBackground: e.target.checked })}
                      className="rounded border-neutral-700 text-cyan-500 focus:ring-0 cursor-pointer"
                    />
                  </label>

                  {textConfig.hasBackground && (
                    <div className="grid grid-cols-2 gap-2.5 pl-2 border-l border-neutral-800">
                      <div>
                        <label className="block text-neutral-500 mb-1 text-[10px]">Box Color</label>
                        <input
                          type="color"
                          value={textConfig.backgroundColor.startsWith('#') ? textConfig.backgroundColor : '#000000'}
                          onChange={(e) => onChangeTextConfig({ backgroundColor: e.target.value })}
                          className="w-6 h-6 rounded bg-transparent cursor-pointer"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex justify-between text-neutral-500 mb-1 text-[10px]">
                          <span>Padding</span>
                          <span className="font-mono">{textConfig.backgroundPadding}px</span>
                        </div>
                        <input
                          type="range"
                          min="2"
                          max="24"
                          value={textConfig.backgroundPadding}
                          onChange={(e) => onChangeTextConfig({ backgroundPadding: Number(e.target.value) })}
                          className="w-full"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* PANEL 2: LOGO WATERMARK */}
          <section
            ref={(el) => {
              sectionRefs.current.logo = el;
            }}
            id="studio-section-logo"
            className="rounded-2xl border bg-black/45 backdrop-blur-xl overflow-hidden transition-all"
            style={cardHighlightStyle('logo')}
          >
            <button
              type="button"
              onClick={() => toggleSection('logo')}
              className="w-full px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border-b border-white/10 flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2 font-bold text-white">
                <span className="w-6 h-6 rounded-lg bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center shrink-0">
                  <ImageIcon className="w-3.5 h-3.5 text-cyan-300" />
                </span>
                <span>Logo &amp; Brand Seal</span>
              </div>
              {expandedSections.logo ? (
                <ChevronUp className="w-4 h-4 text-neutral-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-neutral-400" />
              )}
            </button>

            {expandedSections.logo && (
              <div className="p-3.5 space-y-3">
                <label className="flex flex-col items-center justify-center p-3 border border-dashed border-neutral-700 rounded-xl hover:border-cyan-500/80 cursor-pointer bg-neutral-950/50 transition-colors text-center">
                  <ImageIcon className="w-5 h-5 text-cyan-400 mb-1" />
                  <span className="text-neutral-200 font-medium text-xs">Choose PNG / SVG Logo</span>
                  <span className="text-[10px] text-neutral-500">Transparent PNG/SVG seal</span>
                  <input
                    type="file"
                    accept="image/png,image/svg+xml,image/webp,image/jpeg"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) onUploadLogo(e.target.files[0]);
                    }}
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="min-w-0">
                    <div className="flex justify-between text-neutral-400 mb-1 text-[11px]">
                      <span>Scale</span>
                      <span className="font-mono tabular-nums">{Math.round(logoConfig.scale * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.05"
                      max="0.6"
                      step="0.01"
                      value={logoConfig.scale}
                      onChange={(e) => onChangeLogoConfig({ scale: Number(e.target.value) })}
                      className="w-full"
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex justify-between text-neutral-400 mb-1 text-[11px]">
                      <span>Opacity</span>
                      <span className="font-mono tabular-nums">{Math.round(logoConfig.opacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.05"
                      max="1"
                      step="0.05"
                      value={logoConfig.opacity}
                      onChange={(e) => onChangeLogoConfig({ opacity: Number(e.target.value) })}
                      className="w-full"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="min-w-0">
                    <div className="flex justify-between text-neutral-400 mb-1 text-[11px]">
                      <span>Rotation</span>
                      <span className="font-mono tabular-nums">{logoConfig.rotation}°</span>
                    </div>
                    <input
                      type="range"
                      min="-180"
                      max="180"
                      value={logoConfig.rotation}
                      onChange={(e) => onChangeLogoConfig({ rotation: Number(e.target.value) })}
                      className="w-full"
                    />
                  </div>

                  <div className="min-w-0">
                    <label className="block text-neutral-400 mb-1 text-[11px]">Blend Mode</label>
                    <select
                      value={logoConfig.blendMode}
                      onChange={(e) => onChangeLogoConfig({ blendMode: e.target.value as BlendMode })}
                      className="w-full min-w-0 bg-neutral-950 border border-neutral-800 rounded-lg p-1 text-neutral-200 text-[11px]"
                    >
                      {blendModes.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* PANEL 3: PRESETS & MARKPACKS */}
          <section
            ref={(el) => {
              sectionRefs.current.presets = el;
            }}
            id="studio-section-presets"
            className="rounded-2xl border bg-black/45 backdrop-blur-xl overflow-hidden transition-all"
            style={cardHighlightStyle('presets')}
          >
            <button
              type="button"
              onClick={() => toggleSection('presets')}
              className="w-full px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border-b border-white/10 flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2 font-bold text-white">
                <span className="w-6 h-6 rounded-lg bg-rose-500/15 border border-rose-400/35 flex items-center justify-center shrink-0">
                  <Bookmark className="w-3.5 h-3.5 text-rose-300" />
                </span>
                <span>Studio Presets ({DEFAULT_PRESETS.length})</span>
              </div>
              {expandedSections.presets ? (
                <ChevronUp className="w-4 h-4 text-neutral-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-neutral-400" />
              )}
            </button>

            {expandedSections.presets && (
              <div className="p-3.5 space-y-2.5">
                {DEFAULT_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playStampSound();
                      onApplyPreset(p.id);
                    }}
                    className="w-full text-left p-2.5 rounded-xl border border-white/10 bg-[#140611]/90 hover:border-white/30 hover:bg-white/5 transition-all group cursor-pointer shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="font-semibold text-[11px] text-neutral-100 group-hover:text-white truncate">
                        {p.name}
                      </span>
                      <Sparkles
                        className="w-3 h-3 shrink-0"
                        style={{ color: activeGradient.secondaryColor }}
                      />
                    </div>
                    <p className="text-[10px] text-neutral-400 line-clamp-2">{p.description}</p>
                  </button>
                ))}

                {(onExportMarkpack || onImportMarkpack) && (
                  <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2">
                    {onExportMarkpack && (
                      <button
                        type="button"
                        onClick={() => onExportMarkpack('MarkSecure_Preset')}
                        className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-semibold text-neutral-200 cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3 h-3 text-cyan-300" />
                        <span>Save .markpack</span>
                      </button>
                    )}
                    {onImportMarkpack && (
                      <label className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-semibold text-neutral-200 cursor-pointer whitespace-nowrap">
                        <Upload className="w-3 h-3 text-amber-300" />
                        <span>Load .markpack</span>
                        <input
                          type="file"
                          accept=".markpack,application/json"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.[0]) onImportMarkpack(e.target.files[0]);
                          }}
                        />
                      </label>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </aside>
    );
  }

  // RIGHT SIDE SPACE: LAYOUT & FORENSICS PANELS
  return (
    <aside
      aria-label="Layout and Forensics Security Studio Controls"
      className="w-full lg:w-[295px] xl:w-[335px] border-t lg:border-t-0 lg:border-l bg-[#140812]/70 backdrop-blur-2xl flex flex-col lg:h-full shrink-0 select-none overflow-hidden transition-colors duration-500"
      style={{ borderColor: `${activeGradient.primaryColor}30` }}
    >
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs text-neutral-300">
        {/* PANEL 4: LAYOUT & POSITIONING */}
        <section
          ref={(el) => {
            sectionRefs.current.position = el;
          }}
          id="studio-section-position"
          className="rounded-2xl border bg-black/45 backdrop-blur-xl overflow-hidden transition-all"
          style={cardHighlightStyle('position')}
        >
          <button
            type="button"
            onClick={() => toggleSection('position')}
            className="w-full px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border-b border-white/10 flex items-center justify-between gap-2 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2 font-bold text-white">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center shrink-0">
                <LayoutGrid className="w-3.5 h-3.5 text-emerald-300" />
              </span>
              <span>Layout &amp; Anti-Inpaint</span>
            </div>
            {expandedSections.position ? (
              <ChevronUp className="w-4 h-4 text-neutral-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-neutral-400" />
            )}
          </button>

          {expandedSections.position && (
            <div className="p-3.5 space-y-3.5">
              {/* Tiled Pattern Toggle */}
              <div className="p-3 bg-neutral-950/85 rounded-xl border border-neutral-800">
                <label className="flex items-center justify-between gap-2 cursor-pointer mb-1">
                  <div className="flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="font-semibold text-neutral-200 text-xs">Diagonal Tiled Grid</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={positionConfig.tiled}
                    onChange={(e) => onChangePositionConfig({ tiled: e.target.checked })}
                    className="rounded border-neutral-700 text-cyan-500 focus:ring-0 cursor-pointer"
                  />
                </label>
                <p className="text-[10px] text-neutral-500">
                  Repeats watermark diagonally across the entire asset for full coverage.
                </p>

                {positionConfig.tiled && (
                  <div className="mt-2.5 pt-2.5 border-t border-neutral-800/80 space-y-2.5">
                    <div>
                      <div className="flex justify-between text-neutral-400 mb-0.5 text-[11px]">
                        <span>Horizontal Spacing</span>
                        <span className="font-mono tabular-nums">{positionConfig.tileSpacingX}%</span>
                      </div>
                      <input
                        type="range"
                        min="15"
                        max="70"
                        value={positionConfig.tileSpacingX}
                        onChange={(e) => onChangePositionConfig({ tileSpacingX: Number(e.target.value) })}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-neutral-400 mb-0.5 text-[11px]">
                        <span>Vertical Spacing</span>
                        <span className="font-mono tabular-nums">{positionConfig.tileSpacingY}%</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="60"
                        value={positionConfig.tileSpacingY}
                        onChange={(e) => onChangePositionConfig({ tileSpacingY: Number(e.target.value) })}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-neutral-400 mb-0.5 text-[11px]">
                        <span>Diagonal Angle</span>
                        <span className="font-mono tabular-nums">{positionConfig.tileRotation}°</span>
                      </div>
                      <input
                        type="range"
                        min="-75"
                        max="75"
                        value={positionConfig.tileRotation}
                        onChange={(e) => onChangePositionConfig({ tileRotation: Number(e.target.value) })}
                        className="w-full"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 9-Point Alignment Grid */}
              {!positionConfig.tiled && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-neutral-400 font-medium mb-1.5 text-[11px]">
                      9-Point Anchor Grid
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 w-44 mx-auto p-1.5 bg-neutral-950 rounded-xl border border-neutral-800">
                      {anchorGrid.map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          onClick={() =>
                            onChangePositionConfig({
                              anchor: pos,
                              offsetX: 0,
                              offsetY: 0,
                            })
                          }
                          title={pos}
                          className={`h-8 rounded-lg border text-[10px] font-mono transition-colors flex items-center justify-center cursor-pointer ${
                            positionConfig.anchor === pos
                              ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                              : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                          }`}
                        >
                          {pos
                            .split('-')
                            .map((w) => w[0].toUpperCase())
                            .join('')}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
                    <div>
                      <div className="flex justify-between text-neutral-400 mb-1 text-[10px]">
                        <span>Offset X</span>
                        <span className="font-mono tabular-nums">{positionConfig.offsetX}%</span>
                      </div>
                      <input
                        type="range"
                        min="-50"
                        max="50"
                        step="0.5"
                        value={positionConfig.offsetX}
                        onChange={(e) => onChangePositionConfig({ offsetX: Number(e.target.value) })}
                        className="w-full"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-neutral-400 mb-1 text-[10px]">
                        <span>Offset Y</span>
                        <span className="font-mono tabular-nums">{positionConfig.offsetY}%</span>
                      </div>
                      <input
                        type="range"
                        min="-50"
                        max="50"
                        step="0.5"
                        value={positionConfig.offsetY}
                        onChange={(e) => onChangePositionConfig({ offsetY: Number(e.target.value) })}
                        className="w-full"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onChangePositionConfig({ offsetX: 0, offsetY: 0 })}
                    className="w-full py-1.5 text-[11px] text-neutral-400 hover:text-white bg-neutral-950 border border-neutral-800 rounded-lg transition-colors cursor-pointer"
                  >
                    Reset Offsets to 0%
                  </button>
                </div>
              )}

              {/* Content-Aware & Anti-Inpainting Placement */}
              <div
                className="p-3 rounded-xl border space-y-2.5 shadow-lg transition-colors duration-300 backdrop-blur-md"
                style={{
                  background: `linear-gradient(135deg, ${activeGradient.primaryColor}14 0%, #130612 100%)`,
                  borderColor: `${activeGradient.primaryColor}35`,
                }}
              >
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="w-6 h-6 rounded-lg border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${activeGradient.primaryColor}22`,
                        borderColor: `${activeGradient.primaryColor}45`,
                        color: activeGradient.secondaryColor,
                      }}
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <span className="font-bold text-[11px] text-white block truncate">
                        Anti-Inpaint Saliency Anchoring
                      </span>
                      <span className="text-[10px] text-neutral-400 block truncate">
                        High-entropy placement defense
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={forensics.enableContentAwarePlacement !== false}
                    onChange={(e) => onChangeForensics({ enableContentAwarePlacement: e.target.checked })}
                    className="rounded cursor-pointer shrink-0"
                    style={{ accentColor: activeGradient.secondaryColor }}
                  />
                </label>

                {onAutoSnapAntiInpaint && (
                  <button
                    type="button"
                    onClick={onAutoSnapAntiInpaint}
                    className="w-full py-1.5 px-2.5 rounded-lg text-[11px] font-semibold text-white flex items-center justify-center gap-1.5 shadow-md transition-all hover:scale-[1.01] active:scale-95 cursor-pointer"
                    style={{
                      backgroundImage: activeGradient.css,
                      boxShadow: `0 4px 14px ${activeGradient.primaryColor}40`,
                    }}
                  >
                    <Radar className="w-3.5 h-3.5 shrink-0" />
                    <span>Auto-Snap Optimal Zone</span>
                  </button>
                )}

                <label
                  className="flex items-center justify-between p-2 rounded-lg bg-black/40 border cursor-pointer transition-colors"
                  style={{ borderColor: `${activeGradient.primaryColor}25` }}
                >
                  <span className="text-[10px] text-neutral-300 flex items-center gap-1.5">
                    <Eye className="w-3 h-3 shrink-0" style={{ color: activeGradient.secondaryColor }} />
                    <span>Show Saliency Vulnerability Map</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={!!forensics.showSaliencyHeatmap}
                    onChange={(e) => onChangeForensics({ showSaliencyHeatmap: e.target.checked })}
                    className="rounded cursor-pointer shrink-0"
                    style={{ accentColor: activeGradient.secondaryColor }}
                  />
                </label>
              </div>
            </div>
          )}
        </section>

        {/* PANEL 5: FORENSIC SECURITY & METALLIC FOIL */}
        <section
          ref={(el) => {
            sectionRefs.current.forensics = el;
          }}
          id="studio-section-forensics"
          className="rounded-2xl border bg-black/45 backdrop-blur-xl overflow-hidden transition-all"
          style={cardHighlightStyle('forensics')}
        >
          <button
            type="button"
            onClick={() => toggleSection('forensics')}
            className="w-full px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border-b border-white/10 flex items-center justify-between gap-2 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2 font-bold text-white">
              <span className="w-6 h-6 rounded-lg bg-purple-500/15 border border-purple-400/35 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 text-purple-300" />
              </span>
              <span>Forensics &amp; Foil</span>
            </div>
            {expandedSections.forensics ? (
              <ChevronUp className="w-4 h-4 text-neutral-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-neutral-400" />
            )}
          </button>

          {expandedSections.forensics && (
            <div className="p-3.5 space-y-3.5">
              {/* Hot-Stamped Metallic Foil Simulation */}
              <div
                className="p-3 rounded-xl border space-y-2.5 shadow-lg transition-colors duration-300 backdrop-blur-md"
                style={{
                  background: `linear-gradient(135deg, ${activeGradient.primaryColor}16 0%, #150714 100%)`,
                  borderColor: `${activeGradient.primaryColor}38`,
                }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="font-semibold text-[11px] flex items-center gap-1.5"
                    style={{ color: activeGradient.secondaryColor }}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>Hot-Stamped Metallic Foil</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {[
                    { id: 'none', label: 'None', desc: 'Standard', bg: 'bg-neutral-900 border-white/10 text-neutral-300' },
                    { id: 'gold', label: '24K Gold', desc: 'Reflective', bg: 'bg-gradient-to-r from-amber-600/30 to-yellow-500/30 border-amber-400/40 text-amber-200' },
                    { id: 'rose-gold', label: 'Rose Gold', desc: 'Copper', bg: 'bg-gradient-to-r from-rose-600/30 to-pink-500/30 border-rose-400/40 text-rose-200' },
                    { id: 'hologram', label: 'Hologram', desc: 'Rainbow', bg: 'bg-gradient-to-r from-cyan-600/30 via-purple-600/30 to-pink-600/30 border-cyan-400/40 text-cyan-200' },
                    { id: 'obsidian', label: 'Obsidian', desc: 'Chrome', bg: 'bg-gradient-to-r from-slate-700/40 to-zinc-600/40 border-slate-400/40 text-slate-200' },
                  ].map((foil) => (
                    <button
                      key={foil.id}
                      type="button"
                      onClick={() => onChangeActiveFoil?.(foil.id as FoilType)}
                      className={`p-1.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        activeFoil === foil.id
                          ? 'ring-2 ring-amber-400 shadow-md font-semibold'
                          : 'opacity-75 hover:opacity-100'
                      } ${foil.bg}`}
                    >
                      <span className="text-[11px] font-semibold">{foil.label}</span>
                      <span className="text-[9px] opacity-75">{foil.desc}</span>
                    </button>
                  ))}
                </div>

                {activeFoil !== 'none' && (
                  <div className="pt-2 border-t border-white/10 space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-neutral-300">
                      <span>Foil Sheen</span>
                      <span className="font-mono text-amber-300">{Math.round((foilIntensity || 0.85) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.3"
                      max="1.0"
                      step="0.05"
                      value={foilIntensity || 0.85}
                      onChange={(e) => onChangeFoilIntensity?.(parseFloat(e.target.value))}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                )}
              </div>

              {/* Credential Metadata Fields */}
              <div className="space-y-2.5">
                <div>
                  <label className="block text-neutral-400 font-medium mb-1 text-[11px]">Recipient Name</label>
                  <input
                    type="text"
                    value={forensics.recipientName}
                    onChange={(e) => onChangeForensics({ recipientName: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-1.5 text-neutral-200 text-xs"
                    placeholder="Holder name"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-neutral-400 font-medium text-[11px]">Certificate / Serial ID</label>
                    <button
                      type="button"
                      onClick={() => onChangeForensics({ certificateId: generateCertId() })}
                      className="flex items-center gap-1 text-[10px] hover:underline cursor-pointer"
                      style={{ color: activeGradient.secondaryColor }}
                    >
                      <RefreshCw className="w-3 h-3" />
                      Generate
                    </button>
                  </div>
                  <input
                    type="text"
                    value={forensics.certificateId}
                    onChange={(e) => onChangeForensics({ certificateId: e.target.value })}
                    className="w-full bg-[#12050e] border border-white/10 rounded-lg p-1.5 font-mono text-neutral-200 text-xs focus:outline-none focus:border-white/30"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-neutral-400 font-medium text-[11px]">Issue Date</label>
                      <button
                        type="button"
                        onClick={() => {
                          const d = new Date();
                          const dd = String(d.getDate()).padStart(2, '0');
                          const mm = String(d.getMonth() + 1).padStart(2, '0');
                          const yyyy = d.getFullYear();
                          onChangeForensics({ issueDate: `${dd}/${mm}/${yyyy}` });
                        }}
                        className="text-[10px] text-cyan-400 hover:underline cursor-pointer font-medium"
                      >
                        Today
                      </button>
                    </div>
                    <input
                      type="text"
                      value={forensics.issueDate}
                      onChange={(e) => onChangeForensics({ issueDate: e.target.value })}
                      placeholder="DD/MM/YYYY"
                      className="w-full min-w-0 bg-[#12050e] border border-white/10 rounded-lg p-1.5 text-neutral-200 font-mono text-[11px] focus:outline-none focus:border-white/30"
                    />
                  </div>

                  <div className="min-w-0">
                    <label className="block text-neutral-400 font-medium mb-1 text-[11px]">Issuing Authority</label>
                    <input
                      type="text"
                      value={forensics.issuingAuthority}
                      onChange={(e) => onChangeForensics({ issuingAuthority: e.target.value })}
                      className="w-full min-w-0 bg-[#12050e] border border-white/10 rounded-lg p-1.5 text-neutral-200 text-[11px] focus:outline-none focus:border-white/30"
                    />
                  </div>
                </div>
              </div>

              {/* Anti-Remover Armor */}
              <div
                className="p-3 rounded-xl border space-y-2 backdrop-blur-md transition-colors"
                style={{
                  background: `linear-gradient(135deg, ${activeGradient.secondaryColor}14 0%, #130612 100%)`,
                  borderColor: `${activeGradient.secondaryColor}35`,
                }}
              >
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: activeGradient.secondaryColor }} />
                    <span className="font-bold text-[11px] text-white truncate">Anti-Remover Armor</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={forensics.antiRemoverArmor !== false}
                    onChange={(e) => onChangeForensics({ antiRemoverArmor: e.target.checked })}
                    className="rounded cursor-pointer shrink-0"
                    style={{ accentColor: activeGradient.secondaryColor }}
                  />
                </label>

                {forensics.antiRemoverArmor !== false && (
                  <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="text-[10px] text-neutral-400 block mb-1">Redundancy</span>
                      <select
                        value={forensics.redundancyLevel || '4x'}
                        onChange={(e) => onChangeForensics({ redundancyLevel: e.target.value as any })}
                        className="w-full min-w-0 bg-[#160714] border border-white/15 rounded-lg px-1.5 py-1 text-[11px] text-white"
                      >
                        <option value="2x">2x Dual</option>
                        <option value="4x">4x Quad</option>
                        <option value="8x">8x Spread</option>
                      </select>
                    </div>

                    <div className="min-w-0">
                      <span className="text-[10px] text-neutral-400 block mb-1">Defense</span>
                      <select
                        value={forensics.securityLevel || 'military-immune'}
                        onChange={(e) => onChangeForensics({ securityLevel: e.target.value as any })}
                        className="w-full min-w-0 bg-[#160714] border border-white/15 rounded-lg px-1.5 py-1 text-[11px] text-white"
                      >
                        <option value="military-immune">Military Max</option>
                        <option value="high-forensic">High C2PA</option>
                        <option value="tamper-evident">Tamper-Evident</option>
                        <option value="standard">Standard</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* Stego / QR / Hash Checkboxes */}
              <div className="space-y-1.5">
                <label className="flex items-center justify-between p-2 bg-[#12050e] rounded-lg border border-white/10 hover:border-white/20 transition-all cursor-pointer">
                  <div className="min-w-0 pr-2">
                    <span className="font-medium text-neutral-200 text-[11px] block">Invisible Steganography (LSB)</span>
                    <span className="text-[10px] text-neutral-400 block truncate">5-sector pixel bitstream</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={forensics.embedSteganography}
                    onChange={(e) => onChangeForensics({ embedSteganography: e.target.checked })}
                    className="rounded cursor-pointer shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between p-2 bg-[#12050e] rounded-lg border border-white/10 hover:border-white/20 transition-all cursor-pointer">
                  <div className="min-w-0 pr-2">
                    <span className="font-medium text-neutral-200 text-[11px] block">Sub-Pixel Frequency Mod</span>
                    <span className="text-[10px] text-neutral-400 block truncate">Resists JPEG/blur suppression</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={forensics.frequencyModulation !== false}
                    onChange={(e) => onChangeForensics({ frequencyModulation: e.target.checked })}
                    className="rounded cursor-pointer shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between p-2 bg-[#12050e] rounded-lg border border-white/10 hover:border-white/20 transition-all cursor-pointer">
                  <div className="min-w-0 pr-2">
                    <span className="font-medium text-neutral-200 text-[11px] block">Embed Verification QR Code</span>
                    <span className="text-[10px] text-neutral-400 block truncate">Visual scannable credential</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={forensics.embedQRCode}
                    onChange={(e) => onChangeForensics({ embedQRCode: e.target.checked })}
                    className="rounded cursor-pointer shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between p-2 bg-[#12050e] rounded-lg border border-white/10 hover:border-white/20 transition-all cursor-pointer">
                  <div className="min-w-0 pr-2">
                    <span className="font-medium text-neutral-200 text-[11px] block">Visible SHA-256 Hash Ribbon</span>
                    <span className="text-[10px] text-neutral-400 block truncate">Tamper-evident footer signature</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={forensics.embedVisibleHash}
                    onChange={(e) => onChangeForensics({ embedVisibleHash: e.target.checked })}
                    className="rounded cursor-pointer shrink-0"
                  />
                </label>
              </div>

              {/* Dual-Layer Anti-AI Poisoning */}
              <div
                className="p-3 rounded-xl border space-y-2 backdrop-blur-md"
                style={{
                  background: `linear-gradient(135deg, ${activeGradient.primaryColor}16 0%, #140713 100%)`,
                  borderColor: `${activeGradient.primaryColor}38`,
                }}
              >
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" style={{ color: activeGradient.secondaryColor }} />
                    <span className="font-bold text-[11px] text-white truncate">Anti-AI Erasure Poisoning</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={forensics.enableAntiAiPoisoning !== false}
                    onChange={(e) => onChangeForensics({ enableAntiAiPoisoning: e.target.checked })}
                    className="rounded cursor-pointer shrink-0"
                    style={{ accentColor: activeGradient.secondaryColor }}
                  />
                </label>

                {forensics.enableAntiAiPoisoning !== false && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <select
                      value={forensics.antiAiPoisonIntensity || 'balanced'}
                      onChange={(e) =>
                        onChangeForensics({
                          antiAiPoisonIntensity: e.target.value as any,
                          antiAiPoisonEpsilon:
                            e.target.value === 'subtle'
                              ? 2
                              : e.target.value === 'balanced'
                              ? 4
                              : e.target.value === 'strong'
                              ? 7
                              : 11,
                        })
                      }
                      className="w-full min-w-0 bg-[#160714] border rounded-lg px-1.5 py-1 text-[10px] text-neutral-200 focus:outline-none"
                      style={{ borderColor: `${activeGradient.primaryColor}30` }}
                    >
                      <option value="subtle">Subtle (ε=2)</option>
                      <option value="balanced">Balanced (ε=4)</option>
                      <option value="strong">Strong (ε=7)</option>
                      <option value="maximum">Max (ε=11)</option>
                    </select>

                    <label
                      className="flex items-center justify-between p-1.5 rounded-lg bg-[#0e040c] border cursor-pointer text-[10px] text-neutral-300"
                      style={{ borderColor: `${activeGradient.primaryColor}25` }}
                    >
                      <span>Noise Mask</span>
                      <input
                        type="checkbox"
                        checked={!!forensics.showAdversarialNoisePreview}
                        onChange={(e) => onChangeForensics({ showAdversarialNoisePreview: e.target.checked })}
                        className="rounded cursor-pointer shrink-0"
                        style={{ accentColor: activeGradient.secondaryColor }}
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Honeytokens & Canaries */}
              <div
                className="p-3 rounded-xl border space-y-2 backdrop-blur-md"
                style={{
                  background: `linear-gradient(135deg, ${activeGradient.secondaryColor}15 0%, #140713 100%)`,
                  borderColor: `${activeGradient.secondaryColor}38`,
                }}
              >
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Key className="w-3.5 h-3.5 shrink-0" style={{ color: activeGradient.secondaryColor }} />
                    <span className="font-bold text-[11px] text-white truncate">Honeytokens &amp; Canaries</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={forensics.enableHoneytokens !== false}
                    onChange={(e) => onChangeForensics({ enableHoneytokens: e.target.checked })}
                    className="rounded cursor-pointer shrink-0"
                    style={{ accentColor: activeGradient.secondaryColor }}
                  />
                </label>

                {forensics.enableHoneytokens !== false && (
                  <div className="flex items-center justify-between gap-2 bg-[#0e040c]/90 p-1.5 rounded-lg border border-white/10">
                    <span
                      className="font-mono text-[10px] truncate"
                      style={{ color: activeGradient.secondaryColor }}
                    >
                      {forensics.honeytokenCanaryId ||
                        `CANARY-${forensics.certificateId.slice(-6).toUpperCase()}`}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        const newCanary = await generateHoneytokenCanary(
                          forensics.certificateId,
                          forensics.recipientName
                        );
                        onChangeForensics({ honeytokenCanaryId: newCanary.canaryId });
                      }}
                      className="text-[10px] flex items-center gap-0.5 hover:underline cursor-pointer shrink-0"
                      style={{ color: activeGradient.secondaryColor }}
                    >
                      <RefreshCw className="w-2.5 h-2.5" />
                      New
                    </button>
                  </div>
                )}
              </div>

              {/* C2PA Content Credentials */}
              <div
                className="p-3 rounded-xl border space-y-2 backdrop-blur-md"
                style={{
                  background: `linear-gradient(135deg, ${activeGradient.primaryColor}16 0%, #140713 100%)`,
                  borderColor: `${activeGradient.primaryColor}38`,
                }}
              >
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Award className="w-3.5 h-3.5 shrink-0" style={{ color: activeGradient.primaryColor }} />
                    <span className="font-bold text-[11px] text-white truncate">C2PA Provenance</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={forensics.enableC2paCredentials !== false}
                    onChange={(e) => onChangeForensics({ enableC2paCredentials: e.target.checked })}
                    className="rounded cursor-pointer shrink-0"
                    style={{ accentColor: activeGradient.secondaryColor }}
                  />
                </label>

                {forensics.enableC2paCredentials !== false && (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={forensics.c2paSignerName || 'Veritas Sovereign PKI (Root CA)'}
                      onChange={(e) => onChangeForensics({ c2paSignerName: e.target.value })}
                      className="w-full bg-[#12050e] border rounded-lg p-1.5 text-[11px] text-neutral-200 font-mono focus:outline-none"
                      style={{ borderColor: `${activeGradient.primaryColor}30` }}
                      placeholder="Trust Root"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <label
                        className="flex items-center justify-between p-1.5 rounded-lg bg-[#0e040c] border cursor-pointer text-[10px] text-neutral-300"
                        style={{ borderColor: `${activeGradient.primaryColor}25` }}
                      >
                        <span>&ldquo;CR&rdquo; Pin</span>
                        <input
                          type="checkbox"
                          checked={forensics.showC2paBadge !== false}
                          onChange={(e) => onChangeForensics({ showC2paBadge: e.target.checked })}
                          className="rounded cursor-pointer shrink-0"
                          style={{ accentColor: activeGradient.secondaryColor }}
                        />
                      </label>

                      {onOpenC2paInspector && (
                        <button
                          type="button"
                          onClick={onOpenC2paInspector}
                          className="py-1.5 px-2 rounded-lg border text-[10px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap"
                          style={{
                            backgroundImage: activeGradient.css,
                            borderColor: `${activeGradient.primaryColor}50`,
                            color: '#ffffff',
                          }}
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span>Manifest</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </aside>
  );
};
