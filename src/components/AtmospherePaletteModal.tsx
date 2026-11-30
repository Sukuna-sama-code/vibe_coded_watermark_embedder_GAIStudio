import React, { useState, useMemo, useEffect } from 'react';
import { WebGradient, WEB_GRADIENTS, saveWebGradient } from '../engine/webGradients';
import {
  Palette,
  X,
  Check,
  Copy,
  ExternalLink,
  Search,
  Sparkles,
  RotateCcw,
  Heart,
  Shuffle,
  Play,
  Pause,
  Clock,
} from 'lucide-react';

const MIN_INTERVAL_SEC = 5;
const MAX_INTERVAL_SEC = 3600; // 1 hour max threshold

const PRESET_INTERVALS: Array<{ label: string; seconds: number }> = [
  { label: '10s', seconds: 10 },
  { label: '30s', seconds: 30 },
  { label: '1m', seconds: 60 },
  { label: '5m', seconds: 300 },
  { label: '15m', seconds: 900 },
  { label: '30m', seconds: 1800 },
  { label: '1h', seconds: 3600 },
];

function formatIntervalLabel(totalSeconds: number): string {
  const clamped = Math.max(MIN_INTERVAL_SEC, Math.min(MAX_INTERVAL_SEC, Math.round(totalSeconds)));
  if (clamped >= 3600) return '1h';
  if (clamped >= 60) {
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return secs === 0 ? `${mins}m` : `${mins}m ${secs}s`;
  }
  return `${clamped}s`;
}

interface AtmospherePaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeGradient: WebGradient;
  savedDefaultGradient?: WebGradient;
  onSelectGradient: (gradient: WebGradient) => void;
  atmosphere: 'radiant' | 'velvet' | 'sunset';
  onSelectAtmosphere: (mode: 'radiant' | 'velvet' | 'sunset') => void;
  autoCyclePalette?: boolean;
  onToggleAutoCycle?: (enabled: boolean) => void;
  autoCycleIntervalSec?: number;
  onChangeAutoCycleInterval?: (seconds: number) => void;
  onCycleRandomNow?: () => void;
}

export const AtmospherePaletteModal: React.FC<AtmospherePaletteModalProps> = ({
  isOpen,
  onClose,
  activeGradient,
  savedDefaultGradient,
  onSelectGradient,
  atmosphere,
  onSelectAtmosphere,
  autoCyclePalette = false,
  onToggleAutoCycle,
  autoCycleIntervalSec = 10,
  onChangeAutoCycleInterval,
  onCycleRandomNow,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showCredits, setShowCredits] = useState<boolean>(false);

  // Custom timer input state (supports seconds or minutes, strictly capped at 1 hr = 3600s)
  const [customUnit, setCustomUnit] = useState<'sec' | 'min'>(() =>
    autoCycleIntervalSec >= 60 && autoCycleIntervalSec % 60 === 0 ? 'min' : 'sec'
  );
  const [customValue, setCustomValue] = useState<string>(() =>
    autoCycleIntervalSec >= 60 && autoCycleIntervalSec % 60 === 0
      ? String(autoCycleIntervalSec / 60)
      : String(autoCycleIntervalSec)
  );
  const [clampNotice, setClampNotice] = useState<string | null>(null);

  useEffect(() => {
    if (autoCycleIntervalSec >= 60 && autoCycleIntervalSec % 60 === 0) {
      setCustomUnit('min');
      setCustomValue(String(autoCycleIntervalSec / 60));
    } else {
      setCustomUnit('sec');
      setCustomValue(String(autoCycleIntervalSec));
    }
  }, [autoCycleIntervalSec]);

  const applyCustomInterval = (rawStr: string, unit: 'sec' | 'min') => {
    if (!onChangeAutoCycleInterval) return;
    const parsed = Number(rawStr);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setClampNotice('Enter a valid time between 5s and 1 hr (60 min).');
      return;
    }
    const rawSec = unit === 'min' ? Math.round(parsed * 60) : Math.round(parsed);
    let notice: string | null = null;
    if (rawSec > MAX_INTERVAL_SEC) {
      notice = 'Capped at maximum 1 hr (60 min / 3600s) threshold.';
    } else if (rawSec < MIN_INTERVAL_SEC) {
      notice = 'Minimum cycle interval is 5 seconds.';
    }
    const clamped = Math.max(MIN_INTERVAL_SEC, Math.min(MAX_INTERVAL_SEC, rawSec));
    onChangeAutoCycleInterval(clamped);
    setClampNotice(notice);
    if (notice) {
      window.setTimeout(() => setClampNotice(null), 3000);
    }
  };

  const categories = useMemo(() => {
    const set = new Set<string>();
    WEB_GRADIENTS.forEach((g) => set.add(g.category));
    return ['All', ...Array.from(set)];
  }, []);

  const filteredGradients = useMemo(() => {
    return WEB_GRADIENTS.filter((g) => {
      const matchesCategory =
        selectedCategory === 'All' || g.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        g.name.toLowerCase().includes(q) ||
        g.number.includes(q) ||
        g.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  const handleCopyCSS = (g: WebGradient, e: React.MouseEvent) => {
    e.stopPropagation();
    const cssText = `background-image: ${g.css};`;
    navigator.clipboard.writeText(cssText);
    setCopiedId(g.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSelect = (g: WebGradient) => {
    onSelectGradient(g);
    saveWebGradient(g);
  };

  const handleResetToDefault = () => {
    const youngPassion =
      WEB_GRADIENTS.find((g) => g.id === 'young_passion') || WEB_GRADIENTS[4];
    onToggleAutoCycle?.(false);
    onSelectGradient(youngPassion);
    saveWebGradient(youngPassion);
    onSelectAtmosphere('radiant');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 animate-in fade-in duration-150">
      <div
        className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-[#140812] border border-[#cf556c]/30 shadow-2xl overflow-hidden relative"
        style={{
          boxShadow: `0 0 50px -10px ${activeGradient.primaryColor}33`,
        }}
      >
        {/* Modal Top Header with Live Active Accent */}
        <div
          className="h-[3px] w-full"
          style={{ backgroundImage: activeGradient.css }}
        />

        <div className="p-5 sm:p-6 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#1a0a16]">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg border border-white/20"
              style={{ backgroundImage: activeGradient.css }}
            >
              <Palette className="w-5 h-5 text-white drop-shadow" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-white font-display">
                  WebGradients Atmosphere Studio
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-mono bg-white/10 text-white/80 border border-white/15">
                  {WEB_GRADIENTS.length} WebGradients Palettes
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5 flex items-center gap-1.5">
                <span>Select your favorite background ambiance from</span>
                <a
                  href="https://webgradients.com"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#ff8177] hover:underline flex items-center gap-0.5 font-medium"
                >
                  webgradients.com <ExternalLink className="w-3 h-3 inline" />
                </a>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCredits(!showCredits)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-neutral-300 hover:text-white bg-rose-500/10 hover:bg-rose-500/20 rounded-lg border border-rose-500/30 transition-all cursor-pointer shadow-xs"
              title="View Credits & References for WebGradients and Coolors"
            >
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
              <span className="font-medium text-rose-200">Credits & References</span>
            </button>

            <button
              onClick={handleResetToDefault}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs text-neutral-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-colors cursor-pointer"
              title="Reset to default Young Passion"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Credits & References Banner with Heart */}
        {showCredits && (
          <div className="p-4 sm:p-5 bg-gradient-to-r from-rose-950/70 via-[#21091a]/80 to-neutral-900/90 border-b border-rose-500/30 shrink-0 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                  <h4 className="text-sm font-bold text-white font-display">
                    Credits, References & Design Attributions
                  </h4>
                  <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full font-medium">
                    Made with gratitude
                  </span>
                </div>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  The atmospheric aesthetics in MarkSecure Studio are powered by handcrafted color harmonies from two iconic design resources:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* WebGradients Card */}
                  <a
                    href="https://webgradients.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-pink-500/40 transition-all flex items-start gap-3 group cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-pink-500 to-rose-400 flex items-center justify-center shrink-0 shadow-sm">
                      <Palette className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-white group-hover:text-rose-300 transition-colors">
                        <span>WebGradients</span>
                        <ExternalLink className="w-3 h-3 text-neutral-400 group-hover:text-rose-300" />
                      </div>
                      <span className="text-[11px] text-neutral-400 block truncate">https://webgradients.com</span>
                      <p className="text-[10px] text-neutral-400 mt-1 leading-snug">
                        Curated collection of 180 linear gradients by itmeo. Free for commercial & personal digital products.
                      </p>
                    </div>
                  </a>

                  {/* Coolors Card */}
                  <a
                    href="https://coolors.co/gradients"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-500/40 transition-all flex items-start gap-3 group cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-400 via-indigo-500 to-fuchsia-500 flex items-center justify-center shrink-0 shadow-sm">
                      <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-white group-hover:text-cyan-300 transition-colors">
                        <span>Coolors Gradients</span>
                        <ExternalLink className="w-3 h-3 text-neutral-400 group-hover:text-cyan-300" />
                      </div>
                      <span className="text-[11px] text-neutral-400 block truncate">https://coolors.co/gradients</span>
                      <p className="text-[10px] text-neutral-400 mt-1 leading-snug">
                        Super fast color palette & trending gradients engine by Fabrizio Bianchi. Used by millions worldwide.
                      </p>
                    </div>
                  </a>
                </div>
              </div>

              <button
                onClick={() => setShowCredits(false)}
                className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Atmosphere Intensity Modes, Live Auto-Cycle & Search Controls */}
        <div className="p-4 sm:px-6 border-b border-white/10 bg-[#170914]/60 space-y-3 shrink-0">
          {/* Live Continuous Random Color Palette Toggle Card */}
          {onToggleAutoCycle && (
            <div
              className={`rounded-xl border px-3.5 py-3 flex flex-col gap-3 transition-colors ${
                autoCyclePalette
                  ? 'bg-white/[0.08] border-white/30 shadow-md'
                  : 'bg-[#10050d]/95 border-white/12'
              }`}
              style={
                autoCyclePalette
                  ? { borderColor: `${activeGradient.primaryColor}88` }
                  : undefined
              }
            >
              {/* Row 1: Title, Status, Next & Primary Toggle */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border border-white/20"
                    style={{
                      backgroundImage: autoCyclePalette ? activeGradient.css : undefined,
                      backgroundColor: autoCyclePalette ? undefined : 'rgba(255,255,255,0.06)',
                    }}
                  >
                    <Shuffle className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-white">
                        Live Auto-Cycle Color Palette
                      </span>
                      <span
                        className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded ${
                          autoCyclePalette
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            : 'bg-white/10 text-neutral-400 border border-white/10'
                        }`}
                      >
                        {autoCyclePalette
                          ? `LIVE · EVERY ${formatIntervalLabel(autoCycleIntervalSec)}`
                          : `OFF · INTERVAL ${formatIntervalLabel(autoCycleIntervalSec)}`}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-400 mt-0.5 leading-snug">
                      {autoCyclePalette ? (
                        <>
                          Continuously transitioning across random palettes. Toggle OFF to return to your saved default{' '}
                          <strong className="text-neutral-200">
                            {savedDefaultGradient?.name || 'Young Passion'}
                          </strong>
                          , or click any palette below to lock it as your default.
                        </>
                      ) : (
                        <>
                          Toggle ON to continuously shift the app background to a random color palette on your chosen timer (5s up to 1 hr max) without changing your saved default.
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                  {autoCyclePalette && onCycleRandomNow && (
                    <button
                      type="button"
                      onClick={onCycleRandomNow}
                      className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium text-white flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      title="Jump immediately to another random color palette"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>Next</span>
                    </button>
                  )}

                  {/* Primary ON / OFF Toggle Button */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoCyclePalette}
                    onClick={() => onToggleAutoCycle(!autoCyclePalette)}
                    style={autoCyclePalette ? { backgroundImage: activeGradient.css } : undefined}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border whitespace-nowrap ${
                      autoCyclePalette
                        ? 'text-white border-white/30 shadow-md'
                        : 'bg-white/10 hover:bg-white/20 text-white border-white/15'
                    }`}
                  >
                    {autoCyclePalette ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Stop Live Cycle</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>Start Live Cycle</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Row 2: Quick Presets + Custom User-Defined Interval (Max 1 hr = 60 min / 3600s) */}
              {onChangeAutoCycleInterval && (
                <div className="pt-2.5 border-t border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                  {/* Quick Interval Presets */}
                  <div className="flex flex-wrap items-center gap-1 bg-black/50 p-1 rounded-lg border border-white/10">
                    <span className="text-[10px] text-neutral-400 px-1.5 font-medium flex items-center gap-1">
                      <Clock className="w-3 h-3 text-neutral-400" />
                      <span>Presets:</span>
                    </span>
                    {PRESET_INTERVALS.map((preset) => (
                      <button
                        key={preset.seconds}
                        type="button"
                        onClick={() => {
                          setClampNotice(null);
                          onChangeAutoCycleInterval(preset.seconds);
                        }}
                        className={`px-2 py-0.5 text-[11px] font-mono rounded-md transition-colors cursor-pointer ${
                          autoCycleIntervalSec === preset.seconds
                            ? 'bg-white/25 text-white font-bold'
                            : 'text-neutral-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {/* Custom User-Defined Timer Input (strictly capped at 1 hr) */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      applyCustomInterval(customValue, customUnit);
                    }}
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    <span className="text-[10px] text-neutral-400 font-medium">Custom:</span>
                    <input
                      type="number"
                      min={customUnit === 'min' ? 1 : MIN_INTERVAL_SEC}
                      max={customUnit === 'min' ? 60 : MAX_INTERVAL_SEC}
                      step={1}
                      value={customValue}
                      onChange={(e) => setCustomValue(e.target.value)}
                      onBlur={() => applyCustomInterval(customValue, customUnit)}
                      aria-label="Custom palette change interval"
                      className="w-16 bg-black/60 border border-white/15 focus:border-white/40 rounded-lg px-2 py-1 text-[11px] font-mono text-white text-center focus:outline-none"
                    />
                    <div className="flex items-center bg-black/60 border border-white/15 rounded-lg p-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (customUnit === 'sec') return;
                          const mins = Number(customValue);
                          const nextVal = Number.isFinite(mins) && mins > 0 ? Math.min(MAX_INTERVAL_SEC, Math.round(mins * 60)) : autoCycleIntervalSec;
                          setCustomUnit('sec');
                          setCustomValue(String(nextVal));
                        }}
                        className={`px-2 py-0.5 text-[10px] font-mono rounded transition-colors cursor-pointer ${
                          customUnit === 'sec'
                            ? 'bg-white/20 text-white font-semibold'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        sec
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (customUnit === 'min') return;
                          const secs = Number(customValue);
                          const nextMins = Number.isFinite(secs) && secs > 0 ? Math.max(1, Math.min(60, Math.round(secs / 60))) : Math.max(1, Math.round(autoCycleIntervalSec / 60));
                          setCustomUnit('min');
                          setCustomValue(String(nextMins));
                        }}
                        className={`px-2 py-0.5 text-[10px] font-mono rounded transition-colors cursor-pointer ${
                          customUnit === 'min'
                            ? 'bg-white/20 text-white font-semibold'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        min
                      </button>
                    </div>
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-[11px] font-semibold text-white transition-colors cursor-pointer"
                    >
                      Set
                    </button>
                    <span className="text-[10px] font-mono text-neutral-400 whitespace-nowrap">
                      Max: 1 hr
                    </span>
                  </form>
                </div>
              )}

              {clampNotice && (
                <div className="text-[11px] text-amber-300 font-medium">
                  {clampNotice}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search palettes by name (e.g. Mean Fruit, Sunny Morning, Ocean)..."
                className="w-full bg-[#10050d] border border-white/15 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#ff8177]"
              />
            </div>

            {/* Atmosphere Mood Selector */}
            <div className="flex items-center gap-1 bg-[#10050d] p-1 rounded-xl border border-white/15 self-start sm:self-auto">
              <span className="text-[11px] text-neutral-400 px-2 font-medium">Intensity:</span>
              <button
                onClick={() => onSelectAtmosphere('radiant')}
                className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all ${
                  atmosphere === 'radiant'
                    ? 'bg-gradient-to-r from-[#ff8177] to-[#cf556c] text-white shadow-sm font-semibold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Radiant Flow
              </button>
              <button
                onClick={() => onSelectAtmosphere('velvet')}
                className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all ${
                  atmosphere === 'velvet'
                    ? 'bg-gradient-to-r from-[#ff8177] to-[#cf556c] text-white shadow-sm font-semibold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Velvet Glass
              </button>
              <button
                onClick={() => onSelectAtmosphere('sunset')}
                className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all ${
                  atmosphere === 'sunset'
                    ? 'bg-gradient-to-r from-[#ff8177] to-[#cf556c] text-white shadow-sm font-semibold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Twilight Glow
              </button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pb-1 text-xs">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-lg font-medium whitespace-nowrap transition-all ${
                  selectedCategory === cat
                    ? 'bg-white/20 text-white border border-white/30 shadow-sm'
                    : 'text-neutral-400 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Gradients Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredGradients.map((g) => {
            const isActive = activeGradient.id === g.id;
            return (
              <div
                key={g.id}
                onClick={() => handleSelect(g)}
                className={`cv-auto group relative rounded-xl border p-3 flex flex-col transition-colors cursor-pointer ${
                  isActive
                    ? 'border-white/60 bg-white/10 shadow-xl ring-2 ring-[#ff8177]/40'
                    : 'border-white/10 bg-[#160913]/85 hover:border-white/30 hover:bg-white/5'
                }`}
              >
                {/* Visual Swatch Preview Box */}
                <div
                  className="h-24 w-full rounded-lg relative overflow-hidden shadow-inner flex items-end p-2 transition-transform duration-200 group-hover:scale-[1.01]"
                  style={{ backgroundImage: g.css }}
                >
                  {/* Subtle glass reflection overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-white/10" />

                  {/* Number Badge */}
                  <span className="relative z-10 text-[10px] font-mono font-bold bg-black/75 text-white/95 px-2 py-0.5 rounded border border-white/15">
                    #{g.number}
                  </span>

                  {isActive && (
                    <div className="absolute top-2 right-2 z-10 flex items-center gap-1 bg-white text-neutral-950 font-bold text-[10px] px-2 py-0.5 rounded-full shadow-lg animate-in zoom-in-75">
                      <Check className="w-3 h-3 stroke-[3]" />
                      <span>Active</span>
                    </div>
                  )}
                </div>

                {/* Info & Action Footer */}
                <div className="mt-3 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-white flex items-center gap-1.5">
                      <span>{g.name}</span>
                      {g.id === 'young_passion' && (
                        <span className="text-[9px] uppercase tracking-wider bg-[#cf556c]/30 text-[#ff8177] px-1.5 py-0.5 rounded font-semibold border border-[#cf556c]/40">
                          Current
                        </span>
                      )}
                      {g.id === 'mean_fruit' && (
                        <span className="text-[9px] uppercase tracking-wider bg-purple-500/30 text-purple-300 px-1.5 py-0.5 rounded font-semibold border border-purple-500/40">
                          Requested
                        </span>
                      )}
                    </h4>
                    <span className="text-[11px] text-neutral-400">
                      {g.category}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Copy CSS Button */}
                    <button
                      onClick={(e) => handleCopyCSS(g, e)}
                      title="Copy exact CSS"
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors border border-white/10"
                    >
                      {copiedId === g.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {/* Apply Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelect(g);
                      }}
                      className={`px-2.5 py-1 text-xs rounded-lg font-semibold transition-all ${
                        isActive
                          ? 'bg-white text-neutral-950 font-bold'
                          : 'bg-white/10 hover:bg-white/20 text-white'
                      }`}
                    >
                      {isActive ? 'Applied' : 'Apply'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="p-4 px-6 border-t border-white/10 bg-[#160913]/90 flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0 text-xs text-neutral-400">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#ff8177]" />
            <span>
              Currently viewing <strong>{activeGradient.name}</strong> ({activeGradient.number}).
              Changes apply instantly to background, auroras, and accent elements.
            </span>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={() => setShowCredits(!showCredits)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-all cursor-pointer"
              title="View design credits for WebGradients and Coolors"
            >
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
              <span>Credits & References</span>
            </button>

            <button
              onClick={onClose}
              className="px-5 py-2 text-xs font-semibold rounded-xl bg-white text-neutral-950 hover:bg-neutral-200 transition-all shadow-md cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
