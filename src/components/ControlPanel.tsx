import React, { useState } from 'react';
import {
  TextWatermarkConfig,
  LogoWatermarkConfig,
  PositionConfig,
  ForensicSecurityConfig,
  WatermarkType,
  AnchorPosition,
  BlendMode,
} from '../types';
import { FoilType } from '../engine/foilShaderEngine';
import { WebGradient, WEB_GRADIENTS, saveWebGradient } from '../engine/webGradients';
import { DEFAULT_PRESETS } from '../engine/presets';
import { generateCertId } from '../engine/cryptoUtils';
import {
  Type,
  Image as ImageIcon,
  LayoutGrid,
  ShieldCheck,
  Bookmark,
  RefreshCw,
  Sparkles,
  Layers,
  Zap,
  Eye,
  Lock,
  Award,
  FileCode,
  ShieldAlert,
  Cpu,
  Fingerprint,
  Crosshair,
  Key,
  AlertTriangle,
  ExternalLink,
  Radar,
  Binary,
  Palette,
  Copy,
  Check,
  Search,
} from 'lucide-react';
import { generateHoneytokenCanary } from '../engine/honeytokenEngine';

interface ControlPanelProps {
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
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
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
  onSelectGradient,
  onExportMarkpack,
  onImportMarkpack,
  onOpenPaletteModal,
  activeFoil = 'none',
  onChangeActiveFoil,
  foilIntensity = 0.85,
  onChangeFoilIntensity,
}) => {
  const [activeTab, setActiveTab] = useState<'text' | 'logo' | 'position' | 'forensics' | 'presets'>('text');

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

  return (
    <aside
      className="w-80 lg:w-96 border-l bg-[#140812]/85 backdrop-blur-2xl flex flex-col h-full shrink-0 select-none overflow-hidden shadow-2xl transition-colors duration-500"
      style={{ borderColor: `${activeGradient.primaryColor}30` }}
    >
      {/* Studio Tab bar */}
      <div className="flex items-center border-b border-white/10 bg-[#11060e]/90 p-1.5 gap-1 shrink-0 overflow-x-auto">
        <button
          onClick={() => setActiveTab('text')}
          style={
            activeTab === 'text'
              ? {
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                }
              : {}
          }
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'text'
              ? 'text-white font-semibold shadow-sm'
              : 'text-neutral-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Type className="w-3.5 h-3.5" />
          Text
        </button>

        <button
          onClick={() => setActiveTab('logo')}
          style={
            activeTab === 'logo'
              ? {
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                }
              : {}
          }
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'logo'
              ? 'text-white font-semibold shadow-sm'
              : 'text-neutral-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          Logo
        </button>

        <button
          onClick={() => setActiveTab('position')}
          style={
            activeTab === 'position'
              ? {
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                }
              : {}
          }
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'position'
              ? 'text-white font-semibold shadow-sm'
              : 'text-neutral-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          Layout
        </button>

        <button
          onClick={() => setActiveTab('forensics')}
          style={
            activeTab === 'forensics'
              ? {
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                }
              : {}
          }
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'forensics'
              ? 'text-white font-semibold shadow-sm'
              : 'text-neutral-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Forensics
        </button>

        <button
          onClick={() => setActiveTab('presets')}
          style={
            activeTab === 'presets'
              ? {
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 3px 12px ${activeGradient.primaryColor}55`,
                }
              : {}
          }
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'presets'
              ? 'text-white font-semibold shadow-sm'
              : 'text-neutral-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          Presets
        </button>
      </div>

      {/* Target Watermark Mode Switcher */}
      <div className="px-4 py-2.5 border-b border-white/10 bg-[#160914]/60 flex items-center justify-between text-xs">
        <span className="text-neutral-300 font-medium">Layer Composition</span>
        <div className="flex items-center gap-1 bg-[#10060e] p-1 rounded-lg border border-white/15">
          <button
            onClick={() => onChangeWatermarkType('text')}
            style={
              watermarkType === 'text'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 8px ${activeGradient.primaryColor}40`,
                  }
                : {}
            }
            className={`px-2.5 py-0.5 rounded text-[11px] font-medium transition-all cursor-pointer ${
              watermarkType === 'text'
                ? 'text-white font-semibold shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Text
          </button>
          <button
            onClick={() => onChangeWatermarkType('logo')}
            style={
              watermarkType === 'logo'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 8px ${activeGradient.primaryColor}40`,
                  }
                : {}
            }
            className={`px-2.5 py-0.5 rounded text-[11px] font-medium transition-all cursor-pointer ${
              watermarkType === 'logo'
                ? 'text-white font-semibold shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Logo
          </button>
          <button
            onClick={() => onChangeWatermarkType('both')}
            style={
              watermarkType === 'both'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 8px ${activeGradient.primaryColor}40`,
                  }
                : {}
            }
            className={`px-2.5 py-0.5 rounded text-[11px] font-medium transition-all cursor-pointer ${
              watermarkType === 'both'
                ? 'text-white font-semibold shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Both
          </button>
        </div>
      </div>

      {/* Content for active tab */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs text-neutral-300">
        {/* TAB 1: TEXT WATERMARK */}
        {activeTab === 'text' && (
          <div className="space-y-4">
            <div>
              <label className="block text-neutral-400 font-medium mb-1.5">Watermark Text</label>
              <textarea
                value={textConfig.text}
                onChange={(e) => onChangeTextConfig({ text: e.target.value })}
                rows={2}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-100 focus:outline-none focus:border-cyan-500 font-sans"
                placeholder="Enter watermark text..."
              />
              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                <span className="text-[10px] text-neutral-500">Insert tag:</span>
                {['{name}', '{cert_id}', '{date}', '{issuer}', '{org}', '{year}'].map((tag) => (
                  <button
                    key={tag}
                    onClick={() => onChangeTextConfig({ text: textConfig.text + ' ' + tag })}
                    className="text-[10px] px-1.5 py-0.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded font-mono transition-colors cursor-pointer"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-neutral-400 font-medium mb-1.5">Typography Family</label>
              <select
                value={textConfig.fontFamily}
                onChange={(e) => onChangeTextConfig({ fontFamily: e.target.value })}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2 text-neutral-200 focus:outline-none focus:border-cyan-500"
              >
                {fontOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-neutral-400 mb-1">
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

              <div>
                <div className="flex justify-between text-neutral-400 mb-1">
                  <span>Weight</span>
                  <span className="font-mono tabular-nums">{textConfig.fontWeight}</span>
                </div>
                <select
                  value={textConfig.fontWeight}
                  onChange={(e) => onChangeTextConfig({ fontWeight: e.target.value as TextWatermarkConfig['fontWeight'] })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-1.5 text-neutral-200"
                >
                  <option value="400">Regular (400)</option>
                  <option value="600">Medium (600)</option>
                  <option value="700">Bold (700)</option>
                  <option value="800">Black (800)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-neutral-400 mb-1">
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

              <div>
                <div className="flex justify-between text-neutral-400 mb-1">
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

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-neutral-400 font-medium">Text Color</label>
                <button
                  type="button"
                  onClick={() => onOpenPaletteModal?.()}
                  className="text-[10px] text-cyan-400 hover:underline flex items-center gap-0.5 cursor-pointer font-medium"
                >
                  <Palette className="w-2.5 h-2.5" />
                  <span>Explore Atmosphere Palettes</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={textConfig.color.startsWith('#') ? textConfig.color : '#ffffff'}
                  onChange={(e) => onChangeTextConfig({ color: e.target.value })}
                  className="w-8 h-8 rounded bg-transparent border-0 cursor-pointer"
                />
                <input
                  type="text"
                  value={textConfig.color}
                  onChange={(e) => onChangeTextConfig({ color: e.target.value })}
                  className="flex-1 bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1 font-mono text-neutral-200"
                />
              </div>

              {/* WebGradients Popular Swatches Bar */}
              <div className="pt-1">
                <span className="text-[10px] text-neutral-400 block mb-1">
                  Popular WebGradients.com Swatches:
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {WEB_GRADIENTS.slice(0, 10).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => onChangeTextConfig({ color: g.primaryColor })}
                      title={`${g.name} (#${g.number}): ${g.primaryColor}`}
                      className="w-5 h-5 rounded-md border border-white/20 transition-transform hover:scale-110 active:scale-95 shadow-xs cursor-pointer"
                      style={{ backgroundColor: g.primaryColor }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Background pill box */}
            <div className="pt-2 border-t border-neutral-800 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-neutral-400 font-medium">Highlight / Background Box</label>
                <input
                  type="checkbox"
                  checked={textConfig.hasBackground}
                  onChange={(e) => onChangeTextConfig({ hasBackground: e.target.checked })}
                  className="rounded border-neutral-700 text-cyan-500 focus:ring-0"
                />
              </div>

              {textConfig.hasBackground && (
                <div className="grid grid-cols-2 gap-3 pl-2 border-l border-neutral-800">
                  <div>
                    <label className="block text-neutral-500 mb-1">Box Color</label>
                    <input
                      type="color"
                      value={textConfig.backgroundColor.startsWith('#') ? textConfig.backgroundColor : '#000000'}
                      onChange={(e) => onChangeTextConfig({ backgroundColor: e.target.value })}
                      className="w-7 h-7 rounded bg-transparent cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-neutral-500 mb-1">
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

        {/* TAB 2: LOGO WATERMARK */}
        {activeTab === 'logo' && (
          <div className="space-y-4">
            <div>
              <label className="block text-neutral-400 font-medium mb-1.5">Upload Custom Logo / Seal</label>
              <label className="flex flex-col items-center justify-center p-4 border border-dashed border-neutral-700 rounded-xl hover:border-cyan-500/80 cursor-pointer bg-neutral-950/40 transition-colors">
                <ImageIcon className="w-6 h-6 text-neutral-500 mb-1" />
                <span className="text-neutral-300 font-medium">Choose PNG / SVG Logo</span>
                <span className="text-[11px] text-neutral-500">Transparent background recommended</span>
                <input
                  type="file"
                  accept="image/png,image/svg+xml,image/webp,image/jpeg"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      onUploadLogo(e.target.files[0]);
                    }
                  }}
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-neutral-400 mb-1">
                  <span>Logo Scale</span>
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

              <div>
                <div className="flex justify-between text-neutral-400 mb-1">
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-neutral-400 mb-1">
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

              <div>
                <label className="block text-neutral-400 mb-1">Blend Mode</label>
                <select
                  value={logoConfig.blendMode}
                  onChange={(e) => onChangeLogoConfig({ blendMode: e.target.value as BlendMode })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-1.5 text-neutral-200"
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

        {/* TAB 3: POSITIONING & TILING (watermark.ws parity) */}
        {activeTab === 'position' && (
          <div className="space-y-5">
            {/* Tiled Pattern Toggle */}
            <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-cyan-400" />
                  <span className="font-semibold text-neutral-200">Diagonal Tiled Grid (Pattern)</span>
                </div>
                <input
                  type="checkbox"
                  checked={positionConfig.tiled}
                  onChange={(e) => onChangePositionConfig({ tiled: e.target.checked })}
                  className="rounded border-neutral-700 text-cyan-500 focus:ring-0"
                />
              </div>
              <p className="text-[11px] text-neutral-500">
                Repeats watermark diagonally across the entire image (signature watermark.ws anti-theft feature).
              </p>

              {positionConfig.tiled && (
                <div className="mt-3 pt-3 border-t border-neutral-800/80 space-y-3">
                  <div>
                    <div className="flex justify-between text-neutral-400 mb-1">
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
                    <div className="flex justify-between text-neutral-400 mb-1">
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
                    <div className="flex justify-between text-neutral-400 mb-1">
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

            {/* 9-Point Alignment Grid (if not tiled) */}
            {!positionConfig.tiled && (
              <>
                <div>
                  <label className="block text-neutral-400 font-medium mb-2">9-Point Anchor Preset</label>
                  <div className="grid grid-cols-3 gap-1.5 w-44 mx-auto p-1.5 bg-neutral-950 rounded-xl border border-neutral-800">
                    {anchorGrid.map((pos) => (
                      <button
                        key={pos}
                        onClick={() =>
                          onChangePositionConfig({
                            anchor: pos,
                            offsetX: 0,
                            offsetY: 0,
                          })
                        }
                        title={pos}
                        className={`h-9 rounded-lg border text-[10px] font-mono transition-colors flex items-center justify-center ${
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

                {/* Fine Offset Sliders */}
                <div className="space-y-3 pt-2 border-t border-neutral-800">
                  <div>
                    <div className="flex justify-between text-neutral-400 mb-1">
                      <span>Horizontal Offset (X)</span>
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
                    <div className="flex justify-between text-neutral-400 mb-1">
                      <span>Vertical Offset (Y)</span>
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

                  <button
                    onClick={() => onChangePositionConfig({ offsetX: 0, offsetY: 0 })}
                    className="w-full py-1.5 text-[11px] text-neutral-400 hover:text-white bg-neutral-950 border border-neutral-800 rounded-lg transition-colors cursor-pointer"
                  >
                    Reset Offsets to 0%
                  </button>
                </div>
              </>
            )}

            {/* Content-Aware & Anti-Inpainting Placement Engine */}
            <div
              className="p-3.5 rounded-xl border space-y-3 shadow-lg transition-colors duration-300 backdrop-blur-md"
              style={{
                background: `linear-gradient(135deg, ${activeGradient.primaryColor}14 0%, #130612 100%)`,
                borderColor: `${activeGradient.primaryColor}35`,
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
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
                  <div>
                    <span className="font-bold text-xs text-white block">
                      AI Inpainting-Resistant Placement
                    </span>
                    <span className="text-[10px] text-neutral-400">
                      Saliency & Visual Entropy Anchoring
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={forensics.enableContentAwarePlacement !== false}
                  onChange={(e) =>
                    onChangeForensics({ enableContentAwarePlacement: e.target.checked })
                  }
                  className="rounded cursor-pointer"
                  style={{ accentColor: activeGradient.secondaryColor }}
                />
              </div>

              <p className="text-[11px] text-neutral-300 leading-relaxed">
                Generative AI tools (Stable Diffusion, Adobe Fill, LaMa) easily erase watermarks situated on smooth backgrounds. Positioning watermarks over high-entropy, complex edge contours makes inpainting mathematically distort underlying content.
              </p>

              <div className="space-y-2 pt-1">
                {onAutoSnapAntiInpaint && (
                  <button
                    type="button"
                    onClick={onAutoSnapAntiInpaint}
                    className="w-full py-2 px-3 rounded-lg text-xs font-semibold text-white flex items-center justify-center gap-2 shadow-md transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
                    style={{
                      backgroundImage: activeGradient.css,
                      boxShadow: `0 4px 14px ${activeGradient.primaryColor}40`,
                    }}
                  >
                    <Radar className="w-3.5 h-3.5" />
                    <span>Auto-Snap to Optimal Anti-Inpaint Zone</span>
                  </button>
                )}

                <label
                  className="flex items-center justify-between p-2 rounded-lg bg-black/40 border cursor-pointer transition-colors"
                  style={{ borderColor: `${activeGradient.primaryColor}25` }}
                >
                  <span className="text-[11px] text-neutral-300 flex items-center gap-1.5">
                    <Eye className="w-3 h-3" style={{ color: activeGradient.secondaryColor }} />
                    Show Saliency & Inpaint Vulnerability Heatmap
                  </span>
                  <input
                    type="checkbox"
                    checked={!!forensics.showSaliencyHeatmap}
                    onChange={(e) =>
                      onChangeForensics({ showSaliencyHeatmap: e.target.checked })
                    }
                    className="rounded cursor-pointer"
                    style={{ accentColor: activeGradient.secondaryColor }}
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: CERTIFICATE & FORENSIC SECURITY */}
        {activeTab === 'forensics' && (
          <div className="space-y-4">
            <div
              className="p-3 rounded-xl space-y-1 border backdrop-blur-md transition-colors"
              style={{
                background: `linear-gradient(135deg, ${activeGradient.primaryColor}14 0%, #130612 100%)`,
                borderColor: `${activeGradient.primaryColor}30`,
              }}
            >
              <span
                className="font-semibold text-xs flex items-center gap-1.5"
                style={{ color: activeGradient.secondaryColor }}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Certificate Authenticity Suite
              </span>
              <p className="text-[11px] text-neutral-400 leading-relaxed">
                Embeds dynamic credentials, QR code verification, and custom steganographic bitstreams into certificates and files.
              </p>
            </div>

            {/* SECTION: HOT-STAMPED METALLIC FOIL & 3D SHEEN */}
            <div
              className="p-3.5 rounded-xl border space-y-3 shadow-lg transition-colors duration-300 backdrop-blur-md"
              style={{
                background: `linear-gradient(135deg, ${activeGradient.primaryColor}16 0%, #150714 100%)`,
                borderColor: `${activeGradient.primaryColor}38`,
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="font-semibold text-xs flex items-center gap-1.5"
                  style={{ color: activeGradient.secondaryColor }}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  Hot-Stamped Metallic Foil Simulation
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-neutral-300 border border-white/10">
                  GPU 120 FPS
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 leading-relaxed">
                Simulates physical hot-stamped reflective foil that dynamically reflects studio light as your cursor moves across the canvas.
              </p>

              {/* Foil Preset Selector Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { id: 'none', label: 'None', desc: 'Standard Print', bg: 'bg-neutral-900 border-white/10 text-neutral-300' },
                  { id: 'gold', label: '24K Gold', desc: 'Reflective Gold', bg: 'bg-gradient-to-r from-amber-600/30 to-yellow-500/30 border-amber-400/40 text-amber-200' },
                  { id: 'rose-gold', label: 'Rose Gold', desc: 'Warm Copper', bg: 'bg-gradient-to-r from-rose-600/30 to-pink-500/30 border-rose-400/40 text-rose-200' },
                  { id: 'hologram', label: 'Hologram', desc: 'Rainbow Shimmer', bg: 'bg-gradient-to-r from-cyan-600/30 via-purple-600/30 to-pink-600/30 border-cyan-400/40 text-cyan-200' },
                  { id: 'obsidian', label: 'Obsidian', desc: 'Chrome Mirror', bg: 'bg-gradient-to-r from-slate-700/40 to-zinc-600/40 border-slate-400/40 text-slate-200' },
                ].map((foil) => (
                  <button
                    key={foil.id}
                    type="button"
                    onClick={() => onChangeActiveFoil?.(foil.id as FoilType)}
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                      activeFoil === foil.id
                        ? 'ring-2 ring-amber-400 shadow-md font-semibold'
                        : 'opacity-70 hover:opacity-100 hover:scale-[1.02]'
                    } ${foil.bg}`}
                  >
                    <span className="text-xs font-semibold">{foil.label}</span>
                    <span className="text-[10px] opacity-75">{foil.desc}</span>
                  </button>
                ))}
              </div>

              {/* Intensity Slider */}
              {activeFoil !== 'none' && (
                <div className="pt-2 border-t border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-neutral-300">
                    <span>Foil Sheen Reflectivity</span>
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

            <div>
              <label className="block text-neutral-400 font-medium mb-1">Recipient Name</label>
              <input
                type="text"
                value={forensics.recipientName}
                onChange={(e) => onChangeForensics({ recipientName: e.target.value })}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2 text-neutral-200"
                placeholder="Holder name"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-neutral-400 font-medium">Certificate / Serial ID</label>
                <button
                  onClick={() => onChangeForensics({ certificateId: generateCertId() })}
                  className="flex items-center gap-1 text-[11px] hover:underline transition-colors"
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
                className="w-full bg-[#12050e] border border-white/10 rounded-lg p-2 font-mono text-neutral-200 focus:outline-none focus:border-white/30"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-neutral-400 font-medium text-xs">Issue Date</label>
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
                    title="Set to today's date in DD/MM/YYYY format"
                  >
                    Today (DD/MM/YYYY)
                  </button>
                </div>
                <input
                  type="text"
                  value={forensics.issueDate}
                  onChange={(e) => onChangeForensics({ issueDate: e.target.value })}
                  placeholder="DD/MM/YYYY"
                  className="w-full bg-[#12050e] border border-white/10 rounded-lg p-1.5 text-neutral-200 font-mono text-xs focus:outline-none focus:border-white/30"
                />
                <span className="text-[10px] text-neutral-500 mt-0.5 block">Format: DDMMYYYY</span>
              </div>

              <div>
                <label className="block text-neutral-400 font-medium mb-1">Issuing Authority</label>
                <input
                  type="text"
                  value={forensics.issuingAuthority}
                  onChange={(e) => onChangeForensics({ issuingAuthority: e.target.value })}
                  className="w-full bg-[#12050e] border border-white/10 rounded-lg p-1.5 text-neutral-200 focus:outline-none focus:border-white/30"
                />
              </div>
            </div>

            {/* Forensic Features Toggles */}
            <div className="space-y-3 pt-3 border-t border-white/10">
              {/* Anti-Remover Armor Feature */}
              <div
                className="p-3 rounded-xl border space-y-2.5 backdrop-blur-md transition-colors"
                style={{
                  background: `linear-gradient(135deg, ${activeGradient.secondaryColor}14 0%, #130612 100%)`,
                  borderColor: `${activeGradient.secondaryColor}35`,
                  boxShadow: `0 8px 24px -6px ${activeGradient.secondaryColor}20`,
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck
                      className="w-4 h-4"
                      style={{ color: activeGradient.secondaryColor }}
                    />
                    <span className="font-bold text-xs text-white">
                      Anti-Remover Armor (AI Proof)
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={forensics.antiRemoverArmor !== false}
                    onChange={(e) => onChangeForensics({ antiRemoverArmor: e.target.checked })}
                    className="rounded cursor-pointer"
                    style={{ accentColor: activeGradient.secondaryColor }}
                  />
                </div>
                <p className="text-[11px] text-neutral-300 leading-relaxed">
                  Replicates invisible steganography across 5 spatial quadrants. Even if an external AI remover wipes or in-paints visible marks or crops 75% of the image, the legal authenticity is 100% recovered!
                </p>

                {forensics.antiRemoverArmor !== false && (
                  <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-neutral-400 block mb-1">Redundancy Matrix</span>
                      <select
                        value={forensics.redundancyLevel || '4x'}
                        onChange={(e) => onChangeForensics({ redundancyLevel: e.target.value as any })}
                        className="w-full bg-[#160714] border border-white/15 rounded-lg px-2 py-1 text-xs text-white"
                      >
                        <option value="2x">2x Dual-Quadrant</option>
                        <option value="4x">4x Quad-Sector (Recommended)</option>
                        <option value="8x">8x Spread-Spectrum Ultra</option>
                      </select>
                    </div>

                    <div>
                      <span className="text-[10px] text-neutral-400 block mb-1">Defense Level</span>
                      <select
                        value={forensics.securityLevel || 'military-immune'}
                        onChange={(e) => onChangeForensics({ securityLevel: e.target.value as any })}
                        className="w-full bg-[#160714] border border-white/15 rounded-lg px-2 py-1 text-xs text-white"
                      >
                        <option value="military-immune">Military-Immune (Max)</option>
                        <option value="high-forensic">High-Forensic C2PA</option>
                        <option value="tamper-evident">Tamper-Evident</option>
                        <option value="standard">Standard</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <label className="flex items-center justify-between p-2.5 bg-[#12050e] rounded-lg border border-white/10 hover:border-white/20 transition-all cursor-pointer">
                <div>
                  <span className="font-medium text-neutral-200 block">Invisible Steganography (LSB)</span>
                  <span className="text-[10px] text-neutral-400">Hides encoded credentials in pixel bitstream</span>
                </div>
                <input
                  type="checkbox"
                  checked={forensics.embedSteganography}
                  onChange={(e) => onChangeForensics({ embedSteganography: e.target.checked })}
                  className="rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 bg-[#12050e] rounded-lg border border-white/10 hover:border-white/20 transition-all cursor-pointer">
                <div>
                  <span className="font-medium text-neutral-200 block">Sub-Pixel Frequency Modulation</span>
                  <span className="text-[10px] text-neutral-400">Resists lossy compression & blur filter suppression</span>
                </div>
                <input
                  type="checkbox"
                  checked={forensics.frequencyModulation !== false}
                  onChange={(e) => onChangeForensics({ frequencyModulation: e.target.checked })}
                  className="rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 bg-[#12050e] rounded-lg border border-white/10 hover:border-white/20 transition-all cursor-pointer">
                <div>
                  <span className="font-medium text-neutral-200 block">Embed Verification QR Code</span>
                  <span className="text-[10px] text-neutral-400">Visual QR scan code for instant credential lookup</span>
                </div>
                <input
                  type="checkbox"
                  checked={forensics.embedQRCode}
                  onChange={(e) => onChangeForensics({ embedQRCode: e.target.checked })}
                  className="rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 bg-[#12050e] rounded-lg border border-white/10 hover:border-white/20 transition-all cursor-pointer">
                <div>
                  <span className="font-medium text-neutral-200 block">Visible Cryptographic Hash Ribbon</span>
                  <span className="text-[10px] text-neutral-400">Tamper-evident SHA-256 signature banner</span>
                </div>
                <input
                  type="checkbox"
                  checked={forensics.embedVisibleHash}
                  onChange={(e) => onChangeForensics({ embedVisibleHash: e.target.checked })}
                  className="rounded cursor-pointer"
                />
              </label>

              {/* SECTION: DUAL-LAYER ANTI-AI POISONING (NEURIPS 2024 DEFENSE) */}
              <div
                className="p-3.5 rounded-xl border space-y-3 shadow-lg transition-colors duration-300 backdrop-blur-md"
                style={{
                  background: `linear-gradient(135deg, ${activeGradient.primaryColor}16 0%, #140713 100%)`,
                  borderColor: `${activeGradient.primaryColor}38`,
                  boxShadow: `0 8px 24px -6px ${activeGradient.primaryColor}20`,
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded-lg border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${activeGradient.primaryColor}22`,
                        borderColor: `${activeGradient.primaryColor}45`,
                        color: activeGradient.secondaryColor,
                      }}
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-xs text-white">
                          Dual-Layer Anti-AI Poisoning
                        </span>
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold border shrink-0"
                          style={{
                            backgroundColor: `${activeGradient.secondaryColor}20`,
                            borderColor: `${activeGradient.secondaryColor}40`,
                            color: activeGradient.secondaryColor,
                          }}
                        >
                          NeurIPS 2024
                        </span>
                      </div>
                      <span className="text-[10px] text-neutral-400">
                        Countermeasure to AI Diffusion Regeneration
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={forensics.enableAntiAiPoisoning !== false}
                    onChange={(e) =>
                      onChangeForensics({ enableAntiAiPoisoning: e.target.checked })
                    }
                    className="rounded cursor-pointer"
                    style={{ accentColor: activeGradient.secondaryColor }}
                  />
                </div>

                <div
                  className="p-2.5 rounded-lg border text-[10px] leading-relaxed font-mono"
                  style={{
                    backgroundColor: '#0f050d',
                    borderColor: `${activeGradient.primaryColor}25`,
                    color: '#d6c4d2',
                  }}
                >
                  <span
                    className="font-bold block mb-0.5"
                    style={{ color: activeGradient.secondaryColor }}
                  >
                    Scientific Basis (NeurIPS 2024):
                  </span>
                  Zhao et al. proved standard invisible watermarks are wiped (&gt;98%) by generative diffusion regeneration. MarkSecure&apos;s dual layer introduces bounded ℓ∞ phase perturbations that cause generative score functions to collapse and fail to erase the provenance.
                </div>

                {forensics.enableAntiAiPoisoning !== false && (
                  <div className="space-y-2.5 pt-1">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] text-neutral-400 block mb-1">Poison Intensity (ℓ∞ ε)</span>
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
                          className="w-full bg-[#160714] border rounded-lg px-2 py-1 text-xs text-neutral-200 focus:outline-none"
                          style={{ borderColor: `${activeGradient.primaryColor}30` }}
                        >
                          <option value="subtle">Subtle (ε = 2)</option>
                          <option value="balanced">Balanced (ε = 4)</option>
                          <option value="strong">Strong (ε = 7)</option>
                          <option value="maximum">Maximum Defense (ε = 11)</option>
                        </select>
                      </div>

                      <div className="flex flex-col justify-end">
                        <label
                          className="flex items-center justify-between p-1.5 rounded-lg bg-[#0e040c] border cursor-pointer text-[10px] text-neutral-300"
                          style={{ borderColor: `${activeGradient.primaryColor}25` }}
                        >
                          <span>Preview Mask</span>
                          <input
                            type="checkbox"
                            checked={!!forensics.showAdversarialNoisePreview}
                            onChange={(e) =>
                              onChangeForensics({
                                showAdversarialNoisePreview: e.target.checked,
                              })
                            }
                            className="rounded cursor-pointer"
                            style={{ accentColor: activeGradient.secondaryColor }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION: FORENSIC HONEYTOKENS & CANARY TRIPWIRES */}
              <div
                className="p-3.5 rounded-xl border space-y-3 shadow-lg transition-colors duration-300 backdrop-blur-md"
                style={{
                  background: `linear-gradient(135deg, ${activeGradient.secondaryColor}15 0%, #140713 100%)`,
                  borderColor: `${activeGradient.secondaryColor}38`,
                  boxShadow: `0 8px 24px -6px ${activeGradient.secondaryColor}20`,
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded-lg border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${activeGradient.secondaryColor}22`,
                        borderColor: `${activeGradient.secondaryColor}45`,
                        color: activeGradient.secondaryColor,
                      }}
                    >
                      <Key className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-xs text-white">
                          Forensic Honeytokens & Canaries
                        </span>
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold border shrink-0"
                          style={{
                            backgroundColor: `${activeGradient.primaryColor}20`,
                            borderColor: `${activeGradient.primaryColor}40`,
                            color: activeGradient.primaryColor,
                          }}
                        >
                          Tripwire
                        </span>
                      </div>
                      <span className="text-[10px] text-neutral-400">
                        Deceptive Micro-Signals & Exfiltration Traps
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={forensics.enableHoneytokens !== false}
                    onChange={(e) =>
                      onChangeForensics({ enableHoneytokens: e.target.checked })
                    }
                    className="rounded cursor-pointer"
                    style={{ accentColor: activeGradient.secondaryColor }}
                  />
                </div>

                <p className="text-[11px] text-neutral-300 leading-relaxed">
                  Injects zero-width Unicode sequences into visible text and synthetic steganographic decoy canaries. If an attacker scrapes text or strips visible marks, the canary tripwire trips, immediately exposing exfiltration.
                </p>

                {forensics.enableHoneytokens !== false && (
                  <div
                    className="p-2.5 rounded-lg border space-y-2 bg-[#0e040c]/90"
                    style={{ borderColor: `${activeGradient.secondaryColor}25` }}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-neutral-400 text-[10px]">Armed Canary ID:</span>
                      <button
                        type="button"
                        onClick={async () => {
                          const newCanary = await generateHoneytokenCanary(
                            forensics.certificateId,
                            forensics.recipientName
                          );
                          onChangeForensics({ honeytokenCanaryId: newCanary.canaryId });
                        }}
                        className="text-[10px] flex items-center gap-1 hover:underline cursor-pointer transition-colors"
                        style={{ color: activeGradient.secondaryColor }}
                      >
                        <RefreshCw className="w-2.5 h-2.5" />
                        Regenerate Token
                      </button>
                    </div>
                    <div
                      className="font-mono text-[11px] px-2 py-1 rounded border truncate"
                      style={{
                        backgroundColor: `${activeGradient.secondaryColor}14`,
                        borderColor: `${activeGradient.secondaryColor}35`,
                        color: activeGradient.secondaryColor,
                      }}
                    >
                      {forensics.honeytokenCanaryId || `CANARY-TRIP-${forensics.certificateId.slice(-6).toUpperCase()}`}
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION: C2PA CONTENT CREDENTIALS */}
              <div
                className="p-3.5 rounded-xl border space-y-3 shadow-lg transition-colors duration-300 backdrop-blur-md"
                style={{
                  background: `linear-gradient(135deg, ${activeGradient.primaryColor}16 0%, #140713 100%)`,
                  borderColor: `${activeGradient.primaryColor}38`,
                  boxShadow: `0 8px 24px -6px ${activeGradient.primaryColor}20`,
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded-lg border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${activeGradient.primaryColor}22`,
                        borderColor: `${activeGradient.primaryColor}45`,
                        color: activeGradient.primaryColor,
                      }}
                    >
                      <Award className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-xs text-white">
                          C2PA Content Credentials
                        </span>
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold border shrink-0"
                          style={{
                            backgroundColor: `${activeGradient.primaryColor}20`,
                            borderColor: `${activeGradient.primaryColor}40`,
                            color: activeGradient.primaryColor,
                          }}
                        >
                          v1.3 Spec
                        </span>
                      </div>
                      <span className="text-[10px] text-neutral-400">
                        Cryptographic Provenance & &ldquo;CR&rdquo; Badge Pin
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={forensics.enableC2paCredentials !== false}
                    onChange={(e) =>
                      onChangeForensics({ enableC2paCredentials: e.target.checked })
                    }
                    className="rounded cursor-pointer"
                    style={{ accentColor: activeGradient.secondaryColor }}
                  />
                </div>

                <p className="text-[11px] text-neutral-300 leading-relaxed">
                  Complies with the open Coalition for Content Provenance and Authenticity (C2PA) standard. Embeds tamper-evident manifest assertions, digital signing identity, and interactive verification badge.
                </p>

                {forensics.enableC2paCredentials !== false && (
                  <div className="space-y-2 pt-1">
                    <div>
                      <label className="text-[10px] text-neutral-400 block mb-1">
                        Signer / Trust Root Authority
                      </label>
                      <input
                        type="text"
                        value={forensics.c2paSignerName || 'Veritas Sovereign PKI (Root CA)'}
                        onChange={(e) => onChangeForensics({ c2paSignerName: e.target.value })}
                        className="w-full bg-[#12050e] border rounded-lg p-1.5 text-xs text-neutral-200 font-mono focus:outline-none"
                        style={{ borderColor: `${activeGradient.primaryColor}30` }}
                        placeholder="Trust Root"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label
                        className="flex items-center justify-between p-2 rounded-lg bg-[#0e040c] border cursor-pointer text-[10px] text-neutral-300"
                        style={{ borderColor: `${activeGradient.primaryColor}25` }}
                      >
                        <span>Show &ldquo;CR&rdquo; Pin</span>
                        <input
                          type="checkbox"
                          checked={forensics.showC2paBadge !== false}
                          onChange={(e) =>
                            onChangeForensics({ showC2paBadge: e.target.checked })
                          }
                          className="rounded cursor-pointer"
                          style={{ accentColor: activeGradient.secondaryColor }}
                        />
                      </label>

                      {onOpenC2paInspector && (
                        <button
                          type="button"
                          onClick={onOpenC2paInspector}
                          className="py-1.5 px-2 rounded-lg border text-[10px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer shadow-xs hover:scale-[1.02] active:scale-95"
                          style={{
                            backgroundImage: activeGradient.css,
                            borderColor: `${activeGradient.primaryColor}50`,
                            color: '#ffffff',
                          }}
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Inspect Manifest</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: PRESETS */}
        {activeTab === 'presets' && (
          <div className="space-y-3">
            <p className="text-neutral-400 mb-2">
              Select a pre-configured watermark template to instantly apply optimal styles:
            </p>
            {DEFAULT_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => onApplyPreset(p.id)}
                className="w-full text-left p-3 rounded-xl border border-white/10 bg-[#140611] hover:border-white/30 hover:bg-white/5 transition-all group shadow-sm"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-neutral-200 group-hover:text-white transition-colors">
                    {p.name}
                  </span>
                  <Sparkles
                    className="w-3.5 h-3.5 transition-colors"
                    style={{ color: activeGradient.secondaryColor }}
                  />
                </div>
                <p className="text-[11px] text-neutral-400 line-clamp-2">
                  {p.description}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
