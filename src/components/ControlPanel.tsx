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
} from 'lucide-react';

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
    <aside className="w-80 lg:w-96 border-l border-neutral-800 bg-neutral-900/95 flex flex-col h-full shrink-0 select-none overflow-hidden">
      {/* Studio Tab bar */}
      <div className="flex items-center border-b border-neutral-800 bg-neutral-950/60 p-1.5 gap-1 shrink-0 overflow-x-auto">
        <button
          onClick={() => setActiveTab('text')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'text' ? 'bg-neutral-800 text-cyan-400' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Type className="w-3.5 h-3.5" />
          Text
        </button>

        <button
          onClick={() => setActiveTab('logo')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'logo' ? 'bg-neutral-800 text-cyan-400' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          Logo
        </button>

        <button
          onClick={() => setActiveTab('position')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'position' ? 'bg-neutral-800 text-cyan-400' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          Layout
        </button>

        <button
          onClick={() => setActiveTab('forensics')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'forensics' ? 'bg-neutral-800 text-cyan-400' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Forensics
        </button>

        <button
          onClick={() => setActiveTab('presets')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'presets' ? 'bg-neutral-800 text-cyan-400' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          Presets
        </button>
      </div>

      {/* Target Watermark Mode Switcher */}
      <div className="px-4 py-2.5 border-b border-neutral-800/80 bg-neutral-900 flex items-center justify-between text-xs">
        <span className="text-neutral-400 font-medium">Layer Composition</span>
        <div className="flex items-center gap-1 bg-neutral-950 p-1 rounded-lg border border-neutral-800">
          <button
            onClick={() => onChangeWatermarkType('text')}
            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
              watermarkType === 'text' ? 'bg-cyan-500/20 text-cyan-400' : 'text-neutral-400 hover:text-white'
            }`}
          >
            Text
          </button>
          <button
            onClick={() => onChangeWatermarkType('logo')}
            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
              watermarkType === 'logo' ? 'bg-cyan-500/20 text-cyan-400' : 'text-neutral-400 hover:text-white'
            }`}
          >
            Logo
          </button>
          <button
            onClick={() => onChangeWatermarkType('both')}
            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
              watermarkType === 'both' ? 'bg-cyan-500/20 text-cyan-400' : 'text-neutral-400 hover:text-white'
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
                {['{name}', '{cert_id}', '{date}', '{issuer}'].map((tag) => (
                  <button
                    key={tag}
                    onClick={() => onChangeTextConfig({ text: textConfig.text + ' ' + tag })}
                    className="text-[10px] px-1.5 py-0.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded font-mono transition-colors"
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
              <label className="block text-neutral-400 font-medium">Text Color</label>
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
                    className="w-full py-1.5 text-[11px] text-neutral-400 hover:text-white bg-neutral-950 border border-neutral-800 rounded-lg transition-colors"
                  >
                    Reset Offsets to 0%
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 4: CERTIFICATE & FORENSIC SECURITY */}
        {activeTab === 'forensics' && (
          <div className="space-y-4">
            <div className="p-3 bg-cyan-950/20 border border-cyan-800/40 rounded-xl space-y-1">
              <span className="font-semibold text-cyan-300 text-xs flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Certificate Authenticity Suite
              </span>
              <p className="text-[11px] text-neutral-400 leading-relaxed">
                Embeds dynamic credentials, QR code verification, and custom steganographic bitstreams into certificates and files.
              </p>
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
                  className="flex items-center gap-1 text-[11px] text-cyan-400 hover:underline"
                >
                  <RefreshCw className="w-3 h-3" />
                  Generate
                </button>
              </div>
              <input
                type="text"
                value={forensics.certificateId}
                onChange={(e) => onChangeForensics({ certificateId: e.target.value })}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2 font-mono text-neutral-200"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-neutral-400 font-medium mb-1">Issue Date</label>
                <input
                  type="date"
                  value={forensics.issueDate}
                  onChange={(e) => onChangeForensics({ issueDate: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-1.5 text-neutral-200"
                />
              </div>

              <div>
                <label className="block text-neutral-400 font-medium mb-1">Issuing Authority</label>
                <input
                  type="text"
                  value={forensics.issuingAuthority}
                  onChange={(e) => onChangeForensics({ issuingAuthority: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-1.5 text-neutral-200"
                />
              </div>
            </div>

            {/* Forensic Features Toggles */}
            <div className="space-y-3 pt-3 border-t border-neutral-800">
              <label className="flex items-center justify-between p-2.5 bg-neutral-950 rounded-lg border border-neutral-800/80 cursor-pointer">
                <div>
                  <span className="font-medium text-neutral-200 block">Embed Verification QR Code</span>
                  <span className="text-[10px] text-neutral-500">Visual QR scan code for instant credential lookup</span>
                </div>
                <input
                  type="checkbox"
                  checked={forensics.embedQRCode}
                  onChange={(e) => onChangeForensics({ embedQRCode: e.target.checked })}
                  className="rounded border-neutral-700 text-cyan-500 focus:ring-0"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 bg-neutral-950 rounded-lg border border-neutral-800/80 cursor-pointer">
                <div>
                  <span className="font-medium text-neutral-200 block">Visible Cryptographic Hash Ribbon</span>
                  <span className="text-[10px] text-neutral-500">Tamper-evident SHA-256 signature banner</span>
                </div>
                <input
                  type="checkbox"
                  checked={forensics.embedVisibleHash}
                  onChange={(e) => onChangeForensics({ embedVisibleHash: e.target.checked })}
                  className="rounded border-neutral-700 text-cyan-500 focus:ring-0"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 bg-neutral-950 rounded-lg border border-neutral-800/80 cursor-pointer">
                <div>
                  <span className="font-medium text-neutral-200 block">Invisible Steganography (LSB)</span>
                  <span className="text-[10px] text-neutral-500">Hides encoded credentials in pixel bitstream</span>
                </div>
                <input
                  type="checkbox"
                  checked={forensics.embedSteganography}
                  onChange={(e) => onChangeForensics({ embedSteganography: e.target.checked })}
                  className="rounded border-neutral-700 text-cyan-500 focus:ring-0"
                />
              </label>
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
                className="w-full text-left p-3 rounded-xl border border-neutral-800 bg-neutral-950 hover:border-cyan-500/60 hover:bg-neutral-900 transition-colors group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-neutral-200 group-hover:text-cyan-400 transition-colors">
                    {p.name}
                  </span>
                  <Sparkles className="w-3.5 h-3.5 text-neutral-500 group-hover:text-cyan-400" />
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
