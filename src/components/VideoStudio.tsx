import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  TextWatermarkConfig,
  LogoWatermarkConfig,
  PositionConfig,
  VideoWatermarkConfig,
  WatermarkType,
  ForensicSecurityConfig,
} from '../types';
import {
  generateDemoVideoBlob,
  calculateFloatingOffset,
  exportWatermarkedVideo,
} from '../engine/videoEngine';
import { renderWatermarkOnCanvas } from '../engine/watermarkEngine';
import {
  Play,
  Pause,
  RotateCcw,
  Download,
  Film,
  Upload,
  Sparkles,
  Move,
  Code,
  Trash2,
  Type,
} from 'lucide-react';

interface VideoStudioProps {
  watermarkType: WatermarkType;
  onChangeWatermarkType?: (type: WatermarkType) => void;
  textConfig: TextWatermarkConfig;
  onChangeTextConfig?: (cfg: Partial<TextWatermarkConfig>) => void;
  logoConfig: LogoWatermarkConfig;
  onChangeLogoConfig?: (cfg: Partial<LogoWatermarkConfig>) => void;
  positionConfig?: PositionConfig;
  onChangePositionConfig?: (cfg: Partial<PositionConfig>) => void;
  forensics?: ForensicSecurityConfig;
  customLogoImage: HTMLImageElement | null;
  onNavigateToCode?: () => void;
}

export const VideoStudio: React.FC<VideoStudioProps> = ({
  watermarkType,
  onChangeWatermarkType,
  textConfig,
  onChangeTextConfig,
  logoConfig,
  onChangeLogoConfig,
  positionConfig,
  onChangePositionConfig,
  forensics,
  customLogoImage,
  onNavigateToCode,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [isGeneratingDemo, setIsGeneratingDemo] = useState<boolean>(false);

  // Video specific settings
  const [videoConfig, setVideoConfig] = useState<VideoWatermarkConfig>({
    startTime: 0,
    endTime: 10,
    animate: 'float-bounce', // 'static' or 'float-bounce'
    speed: 1,
    opacity: 0.85,
  });

  // Load procedural demo video on initial mount if none loaded
  useEffect(() => {
    let mounted = true;
    async function loadDemo() {
      setIsGeneratingDemo(true);
      try {
        const blob = await generateDemoVideoBlob();
        if (mounted) {
          const url = URL.createObjectURL(blob);
          setVideoSrc(url);
        }
      } catch (err) {
        console.error('Failed generating demo video', err);
      } finally {
        if (mounted) setIsGeneratingDemo(false);
      }
    }
    loadDemo();

    return () => {
      mounted = false;
    };
  }, []);

  // Frame rendering callback
  const renderCurrentFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;

    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 360;
    }

    // Determine current position based on animation config
    const basePosition: PositionConfig = positionConfig || {
      anchor: 'bottom-right',
      offsetX: 0,
      offsetY: 0,
      tiled: false,
      tileSpacingX: 180,
      tileSpacingY: 120,
      tileRotation: -30,
    };
    let activePosition: PositionConfig = { ...basePosition };

    if (videoConfig.animate === 'float-bounce') {
      const { percentOffsetX, percentOffsetY } = calculateFloatingOffset(
        video.currentTime,
        canvas.width,
        canvas.height,
        videoConfig.speed
      );
      activePosition = {
        ...activePosition,
        anchor: 'center',
        offsetX: percentOffsetX,
        offsetY: percentOffsetY,
      };
    }

    renderWatermarkOnCanvas({
      canvas,
      baseImage: video,
      type: watermarkType,
      textConfig: {
        ...textConfig,
        opacity: textConfig.opacity * videoConfig.opacity,
      },
      logoConfig,
      positionConfig: activePosition,
      customLogoImage,
      forensics,
    });
  }, [
    positionConfig,
    videoConfig,
    watermarkType,
    textConfig,
    logoConfig,
    customLogoImage,
    forensics,
  ]);

  // Animation render loop during video playback
  useEffect(() => {
    const loop = () => {
      if (videoRef.current && !videoRef.current.paused && !videoRef.current.ended) {
        setCurrentTime(videoRef.current.currentTime);
        renderCurrentFrame();
        animFrameRef.current = requestAnimationFrame(loop);
      }
    };

    if (isPlaying) {
      animFrameRef.current = requestAnimationFrame(loop);
    } else {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      renderCurrentFrame();
    }

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, renderCurrentFrame]);

  const handlePlayPause = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const handleSeek = (time: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = time;
    setCurrentTime(time);
    renderCurrentFrame();
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const url = URL.createObjectURL(file);
      setVideoSrc(url);
      setIsPlaying(false);
    }
  };

  const handleRemoveVideo = () => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    setVideoSrc(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  };

  const handleExport = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    try {
      setIsExporting(true);
      setExportProgress(0);

      const blob = await exportWatermarkedVideo(
        video,
        canvas,
        renderCurrentFrame,
        (progress) => setExportProgress(progress)
      );

      // Trigger file download
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `watermarked_video_${Date.now()}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error('Video export error', err);
    } finally {
      setIsExporting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full overflow-hidden bg-transparent">
      {/* Hidden Video element acting as frame source */}
      {videoSrc && (
        <video
          ref={videoRef}
          src={videoSrc}
          crossOrigin="anonymous"
          playsInline
          loop
          muted
          className="hidden"
          onLoadedMetadata={() => {
            if (videoRef.current) {
              setDuration(videoRef.current.duration);
              renderCurrentFrame();
            }
          }}
          onTimeUpdate={() => {
            if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
          }}
          onEnded={() => setIsPlaying(false)}
        />
      )}

      {/* Main Video Canvas Viewport */}
      <div className="flex-1 flex flex-col h-full overflow-hidden border-b lg:border-b-0 lg:border-r border-neutral-800">
        {/* Top Video Toolbar */}
        <div className="h-10 border-b border-neutral-800 bg-neutral-900/60 px-3 sm:px-4 flex items-center justify-between text-xs text-neutral-400 overflow-x-auto shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <label className="flex items-center gap-1.5 px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded cursor-pointer transition-colors shrink-0 whitespace-nowrap">
              <Upload className="w-3.5 h-3.5 text-cyan-400" />
              <span>Upload Video (MP4 / WebM)</span>
              <input
                type="file"
                accept="video/mp4,video/webm,video/ogg"
                className="hidden"
                onChange={handleVideoUpload}
              />
            </label>

            <button
              onClick={async () => {
                setIsGeneratingDemo(true);
                const b = await generateDemoVideoBlob();
                setVideoSrc(URL.createObjectURL(b));
                setIsGeneratingDemo(false);
              }}
              disabled={isGeneratingDemo}
              className="flex items-center gap-1 px-2 py-1 bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white rounded border border-neutral-800 transition-colors"
            >
              <Sparkles className="w-3 h-3 text-cyan-400" />
              <span>{isGeneratingDemo ? 'Generating...' : 'Reset Demo Video'}</span>
            </button>

            {videoSrc && (
              <button
                onClick={handleRemoveVideo}
                title="Remove video from screen"
                className="flex items-center gap-1 px-2 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 hover:text-rose-200 rounded border border-rose-500/30 transition-all cursor-pointer text-xs shadow-xs"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Remove Video</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 font-mono tabular-nums text-neutral-300">
            <span>{formatTime(currentTime)}</span>
            <span className="text-neutral-600">/</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Video Canvas Container */}
        <div className="flex-1 flex items-center justify-center p-6 bg-radial from-neutral-900 to-neutral-950 overflow-hidden relative">
          {videoSrc ? (
            <div className="relative shadow-2xl rounded-lg border border-neutral-800 bg-neutral-900 overflow-hidden max-h-[60vh] max-w-full group">
              <canvas
                ref={canvasRef}
                className="max-h-[60vh] max-w-full object-contain block"
              />

              {/* Corner Trash Button */}
              <button
                onClick={handleRemoveVideo}
                title="Remove video"
                className="absolute top-2.5 right-2.5 p-2 bg-black/80 hover:bg-rose-600 text-neutral-300 hover:text-white rounded-lg border border-white/20 backdrop-blur-md transition-all shadow-xl cursor-pointer z-10"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="text-center max-w-sm p-8 border border-dashed border-neutral-800 rounded-2xl bg-neutral-900/40">
              <Film className="w-12 h-12 text-neutral-600 mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-neutral-200 mb-1">
                No Video Loaded
              </h3>
              <p className="text-xs text-neutral-400 leading-relaxed mb-4">
                Upload your MP4 or WebM video to overlay dynamic animated floating watermarks.
              </p>
              <div className="flex items-center justify-center gap-2">
                <label className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium rounded-lg cursor-pointer transition-colors border border-neutral-700">
                  <Upload className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Upload Video</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/ogg"
                    className="hidden"
                    onChange={handleVideoUpload}
                  />
                </label>
                <button
                  onClick={async () => {
                    setIsGeneratingDemo(true);
                    const b = await generateDemoVideoBlob();
                    setVideoSrc(URL.createObjectURL(b));
                    setIsGeneratingDemo(false);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-950/40 hover:bg-cyan-900/60 text-cyan-300 text-xs font-medium rounded-lg border border-cyan-800/50 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Load Demo</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Player Controls Bar */}
        <div className="border-t border-neutral-800 bg-neutral-900/90 p-4 space-y-3">
          {/* Timeline Scrubber */}
          <div className="flex items-center gap-3">
            <input
              type="range"
              min="0"
              max={duration || 10}
              step="0.033"
              value={currentTime}
              onChange={(e) => handleSeek(Number(e.target.value))}
              className="w-full h-1.5 bg-neutral-800 rounded-lg cursor-pointer"
            />
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                onClick={handlePlayPause}
                className="w-9 h-9 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white flex items-center justify-center transition-colors shadow-sm"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>

              <button
                onClick={() => handleSeek(0)}
                className="p-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors"
                title="Rewind to start"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <span className="text-xs text-neutral-400 pl-2">
                {videoConfig.animate === 'float-bounce' ? 'Floating trajectory active' : 'Static anchor active'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleExport}
                disabled={isExporting}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-500 rounded-lg transition-colors shadow-sm disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{isExporting ? `Rendering (${exportProgress}%)` : 'Export WebM Video'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sidebar: Video Watermark Settings */}
      <aside className="w-80 lg:w-96 bg-neutral-900/95 flex flex-col p-4 space-y-5 text-xs text-neutral-300 select-none overflow-y-auto shrink-0">
        <div className="p-3 bg-cyan-950/20 border border-cyan-800/40 rounded-xl space-y-1">
          <span className="font-semibold text-cyan-300 text-xs flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5" />
            Video Watermark Pipeline
          </span>
          <p className="text-[11px] text-neutral-400 leading-relaxed">
            Overlays dynamic watermarks onto video tracks with anti-crop floating trajectories, timed overlays, and real-time canvas recording.
          </p>
        </div>

        {/* Trajectory / Motion Mode */}
        <div className="space-y-2">
          <label className="block text-neutral-400 font-medium">Trajectory & Animation</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setVideoConfig({ ...videoConfig, animate: 'static' })}
              className={`p-2.5 rounded-lg border text-left transition-colors ${
                videoConfig.animate === 'static'
                  ? 'bg-neutral-800 border-cyan-500 text-cyan-400'
                  : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:border-neutral-700'
              }`}
            >
              <span className="font-semibold block">Static Anchor</span>
              <span className="text-[10px] text-neutral-500">Pinned to position</span>
            </button>

            <button
              onClick={() => setVideoConfig({ ...videoConfig, animate: 'float-bounce' })}
              className={`p-2.5 rounded-lg border text-left transition-colors ${
                videoConfig.animate === 'float-bounce'
                  ? 'bg-neutral-800 border-cyan-500 text-cyan-400'
                  : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:border-neutral-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">Anti-Crop Float</span>
                <Move className="w-3 h-3" />
              </div>
              <span className="text-[10px] text-neutral-500">Bounces across frames</span>
            </button>
          </div>
        </div>

        {/* Motion Speed Slider */}
        {videoConfig.animate === 'float-bounce' && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-neutral-400">
              <span>Float Speed</span>
              <span className="font-mono tabular-nums">{videoConfig.speed}x</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="3"
              step="0.25"
              value={videoConfig.speed}
              onChange={(e) => setVideoConfig({ ...videoConfig, speed: Number(e.target.value) })}
              className="w-full"
            />
          </div>
        )}

        {/* Video Watermark Opacity */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-neutral-400">
            <span>Video Layer Opacity</span>
            <span className="font-mono tabular-nums">{Math.round(videoConfig.opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min="0.1"
            max="1"
            step="0.05"
            value={videoConfig.opacity}
            onChange={(e) => setVideoConfig({ ...videoConfig, opacity: Number(e.target.value) })}
            className="w-full"
          />
        </div>

        {/* Interactive Active Overlay Configuration Editor */}
        <div className="p-3.5 bg-neutral-950 border border-neutral-800 rounded-xl space-y-3.5">
          <div className="flex items-center justify-between border-b border-neutral-800/80 pb-2">
            <span className="text-white font-semibold text-xs flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5 text-cyan-400" />
              <span>Overlay Configuration</span>
            </span>
            <span className="text-[10px] text-cyan-400 font-mono uppercase bg-cyan-950/60 border border-cyan-800/50 px-2 py-0.5 rounded">
              {watermarkType}
            </span>
          </div>

          {/* Type Selector (Text / Logo / Both) */}
          {onChangeWatermarkType && (
            <div>
              <label className="text-[11px] text-neutral-400 block mb-1">Watermark Type</label>
              <div className="grid grid-cols-3 gap-1.5 bg-neutral-900 p-1 rounded-lg border border-neutral-800">
                {(['text', 'logo', 'both'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onChangeWatermarkType(t)}
                    className={`py-1 text-[11px] font-medium rounded capitalize transition-all cursor-pointer ${
                      watermarkType === t
                        ? 'bg-cyan-500/20 text-cyan-300 font-semibold border border-cyan-500/40'
                        : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Text Watermark Editing Controls */}
          {(watermarkType === 'text' || watermarkType === 'both') && onChangeTextConfig && (
            <div className="space-y-3 pt-1 border-t border-neutral-800/60">
              {/* Text Input */}
              <div>
                <label className="text-[11px] text-neutral-400 block mb-1">Overlay Text</label>
                <input
                  type="text"
                  value={textConfig.text}
                  onChange={(e) => onChangeTextConfig({ text: e.target.value })}
                  placeholder="Watermark text..."
                  className="w-full bg-neutral-900 border border-neutral-700/80 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />

                {/* Insert Tag Chips */}
                <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                  <span className="text-[10px] text-neutral-500 font-medium">Insert tag:</span>
                  {[
                    { tag: '{name}', label: '{name}', desc: 'Recipient / Holder Name' },
                    { tag: '{date}', label: '{date}', desc: 'Current Date / Timestamp' },
                    { tag: '{org}', label: '{org}', desc: 'Organization / Issuer' },
                    { tag: '{cert_id}', label: '{cert_id}', desc: 'Certificate / Serial ID' },
                    { tag: '{issuer}', label: '{issuer}', desc: 'Issuing Authority' },
                    { tag: '{year}', label: '{year}', desc: 'Current Year' },
                  ].map(({ tag, label, desc }) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        const trimmed = textConfig.text.trim();
                        const updated = trimmed ? `${trimmed} • ${tag}` : tag;
                        onChangeTextConfig({ text: updated });
                      }}
                      title={`Insert ${desc}`}
                      className="text-[10px] px-1.5 py-0.5 bg-neutral-900 hover:bg-neutral-800 text-cyan-300 hover:text-white rounded font-mono border border-neutral-800 hover:border-cyan-500/50 transition-colors cursor-pointer"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Family Selector */}
              <div>
                <label className="text-[11px] text-neutral-400 block mb-1">Typography Font</label>
                <select
                  value={textConfig.fontFamily}
                  onChange={(e) => onChangeTextConfig({ fontFamily: e.target.value })}
                  className="w-full bg-neutral-900 border border-neutral-700/80 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                >
                  <option value="Cabinet Grotesk">Cabinet Grotesk (Display)</option>
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans (Modern)</option>
                  <option value="JetBrains Mono">JetBrains Mono (Technical)</option>
                  <option value="Cinzel, Georgia, serif">Cinzel / Formal Serif</option>
                  <option value='"Great Vibes", cursive, sans-serif'>Great Vibes / Script</option>
                  <option value="Impact, sans-serif">Impact / Heavy Block</option>
                </select>
              </div>

              {/* Font Size & Weight Grid */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[11px] text-neutral-400 mb-1">
                    <span>Font Size</span>
                    <span className="font-mono text-cyan-400">{textConfig.fontSize}pt</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="64"
                    value={textConfig.fontSize}
                    onChange={(e) => onChangeTextConfig({ fontSize: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="text-[11px] text-neutral-400 block mb-1">Weight</label>
                  <select
                    value={textConfig.fontWeight}
                    onChange={(e) => onChangeTextConfig({ fontWeight: e.target.value as any })}
                    className="w-full bg-neutral-900 border border-neutral-700/80 rounded-lg px-2 py-1 text-xs text-white cursor-pointer"
                  >
                    <option value="400">Regular (400)</option>
                    <option value="600">SemiBold (600)</option>
                    <option value="700">Bold (700)</option>
                    <option value="800">Heavy (800)</option>
                  </select>
                </div>
              </div>

              {/* Text Color Picker & Presets */}
              <div>
                <label className="text-[11px] text-neutral-400 block mb-1">Text Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={textConfig.color.startsWith('#') ? textConfig.color : '#ffffff'}
                    onChange={(e) => onChangeTextConfig({ color: e.target.value })}
                    className="w-8 h-8 rounded border border-neutral-700 bg-transparent cursor-pointer p-0.5 shrink-0"
                  />
                  <div className="flex items-center gap-1.5 flex-1 overflow-x-auto no-scrollbar">
                    {['#ffffff', '#38bdf8', '#facc15', '#ef4444', '#10b981', '#a855f7', '#0f172a'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => onChangeTextConfig({ color: c })}
                        style={{ backgroundColor: c }}
                        className={`w-5 h-5 rounded-full border transition-transform cursor-pointer shrink-0 ${
                          textConfig.color.toLowerCase() === c.toLowerCase()
                            ? 'scale-125 border-white ring-2 ring-cyan-500/50'
                            : 'border-white/20 hover:scale-110'
                        }`}
                        title={c}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Logo Watermark Editing Controls */}
          {(watermarkType === 'logo' || watermarkType === 'both') && onChangeLogoConfig && (
            <div className="space-y-2.5 pt-2 border-t border-neutral-800/60">
              <span className="text-[11px] font-semibold text-neutral-300 block">Logo Properties</span>
              <div>
                <div className="flex justify-between text-[11px] text-neutral-400 mb-1">
                  <span>Logo Scale</span>
                  <span className="font-mono text-cyan-400">{Math.round(logoConfig.scale * 100)}%</span>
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
                <label className="text-[11px] text-neutral-400 block mb-1">Blend Mode</label>
                <select
                  value={logoConfig.blendMode || 'source-over'}
                  onChange={(e) => onChangeLogoConfig({ blendMode: e.target.value as any })}
                  className="w-full bg-neutral-900 border border-neutral-700/80 rounded-lg px-2 py-1 text-xs text-white cursor-pointer"
                >
                  <option value="source-over">Normal (Source Over)</option>
                  <option value="screen">Screen (Lighten)</option>
                  <option value="multiply">Multiply (Darken)</option>
                  <option value="overlay">Overlay (Contrast)</option>
                  <option value="soft-light">Soft Light (Subtle)</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Optional Code Callout only if handler provided */}
        {onNavigateToCode && (
          <div className="mt-auto pt-4 border-t border-neutral-800 space-y-2">
            <button
              onClick={onNavigateToCode}
              className="w-full p-3 rounded-xl bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 hover:border-cyan-500/50 transition-colors flex items-center justify-between group cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Code className="w-4 h-4 text-cyan-400" />
                <div className="text-left">
                  <span className="font-semibold text-neutral-200 block group-hover:text-cyan-400">
                    Get Python / MoviePy Code
                  </span>
                  <span className="text-[10px] text-neutral-500">
                    Backend video processing reference
                  </span>
                </div>
              </div>
              <span className="text-cyan-400 text-xs">→</span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
