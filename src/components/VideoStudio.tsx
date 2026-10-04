import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  TextWatermarkConfig,
  LogoWatermarkConfig,
  PositionConfig,
  VideoWatermarkConfig,
  WatermarkType,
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
} from 'lucide-react';

interface VideoStudioProps {
  watermarkType: WatermarkType;
  textConfig: TextWatermarkConfig;
  logoConfig: LogoWatermarkConfig;
  positionConfig: PositionConfig;
  customLogoImage: HTMLImageElement | null;
  onNavigateToCode: () => void;
}

export const VideoStudio: React.FC<VideoStudioProps> = ({
  watermarkType,
  textConfig,
  logoConfig,
  positionConfig,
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
    let activePosition = { ...positionConfig };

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
    });
  }, [
    positionConfig,
    videoConfig,
    watermarkType,
    textConfig,
    logoConfig,
    customLogoImage,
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
    <div className="flex-1 flex flex-col lg:flex-row h-full overflow-hidden bg-neutral-950">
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
        <div className="h-10 border-b border-neutral-800 bg-neutral-900/60 px-4 flex items-center justify-between text-xs text-neutral-400">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded cursor-pointer transition-colors">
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
          </div>

          <div className="flex items-center gap-2 font-mono tabular-nums text-neutral-300">
            <span>{formatTime(currentTime)}</span>
            <span className="text-neutral-600">/</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Video Canvas Container */}
        <div className="flex-1 flex items-center justify-center p-6 bg-radial from-neutral-900 to-neutral-950 overflow-hidden relative">
          <div className="relative shadow-2xl rounded-lg border border-neutral-800 bg-neutral-900 overflow-hidden max-h-[60vh] max-w-full">
            <canvas
              ref={canvasRef}
              className="max-h-[60vh] max-w-full object-contain block"
            />
          </div>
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

        {/* Watermark active display preview */}
        <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl space-y-2">
          <span className="text-neutral-400 font-medium block">Active Overlay Config</span>
          <div className="space-y-1 text-[11px] font-mono text-neutral-300">
            <div>Type: <span className="text-cyan-400 uppercase">{watermarkType}</span></div>
            <div className="truncate">Text: &quot;{textConfig.text}&quot;</div>
            <div>Font: {textConfig.fontFamily} ({textConfig.fontSize}pt)</div>
            <div>Color: <span style={{ color: textConfig.color }}>{textConfig.color}</span></div>
          </div>
        </div>

        {/* Python Streamlit Integration Callout */}
        <div className="mt-auto pt-4 border-t border-neutral-800 space-y-2">
          <button
            onClick={onNavigateToCode}
            className="w-full p-3 rounded-xl bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 hover:border-cyan-500/50 transition-colors flex items-center justify-between group"
          >
            <div className="flex items-center gap-2">
              <Code className="w-4 h-4 text-cyan-400" />
              <div className="text-left">
                <span className="font-semibold text-neutral-200 block group-hover:text-cyan-400">
                  Get Python / MoviePy Code
                </span>
                <span className="text-[10px] text-neutral-500">
                  Ready to copy into your Streamlit backend
                </span>
              </div>
            </div>
            <span className="text-cyan-400 text-xs">→</span>
          </button>
        </div>
      </aside>
    </div>
  );
};
