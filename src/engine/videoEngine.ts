import {
  TextWatermarkConfig,
  LogoWatermarkConfig,
  PositionConfig,
  VideoWatermarkConfig,
  WatermarkType,
} from '../types';

/**
 * Creates a procedural animated test video blob in case the user doesn't have a local video.
 */
export async function generateDemoVideoBlob(): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d')!;

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, {
    mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm',
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: 'video/webm' }));
    };

    recorder.start();

    let frame = 0;
    const totalFrames = 120; // 4 seconds at 30fps

    const drawFrame = () => {
      if (frame >= totalFrames) {
        recorder.stop();
        return;
      }

      // Draw background gradient
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.5, '#1e1b4b');
      grad.addColorStop(1, '#0284c7');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw moving graphic circle
      const angle = (frame / 30) * Math.PI;
      const cx = canvas.width / 2 + Math.cos(angle) * 160;
      const cy = canvas.height / 2 + Math.sin(angle) * 80;

      ctx.beginPath();
      ctx.arc(cx, cy, 40, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
      ctx.fill();

      // Draw grid lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }

      // Draw timecode
      ctx.font = 'bold 24px monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`PRO VIDEO FEED — ${(frame / 30).toFixed(2)}s / 4.00s`, 32, 50);

      ctx.font = '14px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillText(`Frame ${frame} | 640x360 @ 30FPS`, 32, 80);

      frame++;
      requestAnimationFrame(drawFrame);
    };

    drawFrame();
  });
}

/**
 * Calculates animated floating coordinates for video watermarking (anti-cropping / anti-tamper).
 */
export function calculateFloatingOffset(
  currentTime: number,
  canvasWidth: number,
  canvasHeight: number,
  speedMultiplier: number = 1
): { percentOffsetX: number; percentOffsetY: number } {
  // Bouncing harmonic trajectory
  const freqX = 0.4 * speedMultiplier;
  const freqY = 0.3 * speedMultiplier;

  const percentOffsetX = Math.sin(currentTime * freqX * Math.PI) * 35;
  const percentOffsetY = Math.cos(currentTime * freqY * Math.PI) * 35;

  return { percentOffsetX, percentOffsetY };
}

/**
 * Exports video with watermark applied frame-by-frame via MediaRecorder
 */
export async function exportWatermarkedVideo(
  videoElement: HTMLVideoElement,
  watermarkCanvas: HTMLCanvasElement,
  renderFrameFn: () => void,
  onProgress: (percent: number) => void
): Promise<Blob> {
  const originalTime = videoElement.currentTime;
  const wasPlaying = !videoElement.paused;
  videoElement.pause();

  const duration = videoElement.duration || 5;
  const stream = watermarkCanvas.captureStream(30);

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 4000000,
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve, reject) => {
    recorder.onstop = () => {
      videoElement.currentTime = originalTime;
      if (wasPlaying) videoElement.play().catch(() => {});
      const finalBlob = new Blob(chunks, { type: 'video/webm' });
      resolve(finalBlob);
    };

    recorder.onerror = (e) => reject(e);

    recorder.start(100);

    const fps = 30;
    const interval = 1 / fps;
    let currTime = 0;

    const processNextFrame = () => {
      if (currTime >= duration) {
        recorder.stop();
        return;
      }

      videoElement.currentTime = currTime;

      // Wait until frame seeks
      const onSeeked = () => {
        videoElement.removeEventListener('seeked', onSeeked);
        renderFrameFn();
        currTime += interval;
        onProgress(Math.min(100, Math.round((currTime / duration) * 100)));
        requestAnimationFrame(processNextFrame);
      };

      videoElement.addEventListener('seeked', onSeeked, { once: true });
    };

    processNextFrame();
  });
}
