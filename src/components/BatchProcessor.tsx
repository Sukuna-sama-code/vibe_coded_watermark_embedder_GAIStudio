import React, { useState } from 'react';
import JSZip from 'jszip';
import {
  TextWatermarkConfig,
  LogoWatermarkConfig,
  PositionConfig,
  ForensicSecurityConfig,
  WatermarkType,
} from '../types';
import { renderWatermarkOnCanvas } from '../engine/watermarkEngine';
import { SAMPLE_CERTIFICATE_URL, SAMPLE_PHOTOGRAPH_URL } from '../assets/sampleAssets';
import { Layers, Download, Upload, CheckCircle2, Loader2, Sparkles } from 'lucide-react';

interface BatchProcessorProps {
  watermarkType: WatermarkType;
  textConfig: TextWatermarkConfig;
  logoConfig: LogoWatermarkConfig;
  positionConfig: PositionConfig;
  forensics: ForensicSecurityConfig;
  customLogoImage: HTMLImageElement | null;
}

interface BatchItem {
  id: string;
  name: string;
  recipient: string;
  src: string;
  status: 'pending' | 'processing' | 'done';
}

export const BatchProcessor: React.FC<BatchProcessorProps> = ({
  watermarkType,
  textConfig,
  logoConfig,
  positionConfig,
  forensics,
  customLogoImage,
}) => {
  const [items, setItems] = useState<BatchItem[]>([
    {
      id: '1',
      name: 'Certificate_Sarah_Lin.jpg',
      recipient: 'Dr. Sarah Lin',
      src: SAMPLE_CERTIFICATE_URL,
      status: 'pending',
    },
    {
      id: '2',
      name: 'Certificate_Marcus_Thorne.jpg',
      recipient: 'Marcus Thorne',
      src: SAMPLE_CERTIFICATE_URL,
      status: 'pending',
    },
    {
      id: '3',
      name: 'Editorial_Gallery_Photo.jpg',
      recipient: 'Client Preview',
      src: SAMPLE_PHOTOGRAPH_URL,
      status: 'pending',
    },
    {
      id: '4',
      name: 'Certificate_Elena_Rostova.jpg',
      recipient: 'Elena Rostova',
      src: SAMPLE_CERTIFICATE_URL,
      status: 'pending',
    },
  ]);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);

  const handleUploadFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newItems: BatchItem[] = Array.from(e.target.files).map((file, idx) => ({
        id: `upload-${Date.now()}-${idx}`,
        name: file.name,
        recipient: file.name.replace(/\.[^/.]+$/, ''),
        src: URL.createObjectURL(file),
        status: 'pending',
      }));
      setItems((prev) => [...prev, ...newItems]);
    }
  };

  const handleProcessAndDownloadZip = async () => {
    setIsProcessing(true);
    setProgress(0);

    const zip = new JSZip();
    const folder = zip.folder('marksecure_watermarked')!;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      // Update item status
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, status: 'processing' } : it))
      );

      // Load image into temporary canvas
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.src = item.src;
      });

      const offCanvas = document.createElement('canvas');
      offCanvas.width = img.naturalWidth || 1200;
      offCanvas.height = img.naturalHeight || 900;

      await renderWatermarkOnCanvas({
        canvas: offCanvas,
        baseImage: img,
        type: watermarkType,
        textConfig,
        logoConfig,
        positionConfig,
        forensics: {
          ...forensics,
          recipientName: item.recipient,
          certificateId: `MKSEC-${Date.now().toString().slice(-5)}-${i + 1}`,
        },
        customLogoImage,
      });

      // Get Blob and add to zip
      const blob = await new Promise<Blob | null>((resolve) => {
        offCanvas.toBlob((b) => resolve(b), 'image/jpeg', 0.95);
      });

      if (blob) {
        folder.file(`watermarked_${item.name}`, blob);
      }

      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, status: 'done' } : it))
      );
      setProgress(Math.round(((i + 1) / items.length) * 100));
    }

    // Generate zip
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(zipBlob);
    a.download = `MarkSecure_Batch_Watermarks_${Date.now()}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setIsProcessing(false);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-neutral-950 overflow-hidden">
      {/* Top Header */}
      <div className="border-b border-neutral-800 bg-neutral-900/80 px-6 py-4 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2 font-display">
            <Layers className="w-4 h-4 text-cyan-400" />
            Batch Watermark Engine
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Process multiple certificates and imagery concurrently with dynamic recipient substitution and 1-click ZIP package download.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-neutral-200 bg-neutral-800 hover:bg-neutral-700 rounded-lg border border-neutral-700 cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-cyan-400" />
            <span>Add Files</span>
            <input
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={handleUploadFiles}
            />
          </label>

          <button
            onClick={handleProcessAndDownloadZip}
            disabled={isProcessing || items.length === 0}
            className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-500 rounded-lg transition-colors shadow-sm disabled:opacity-50"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Processing ({progress}%)</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Download All as ZIP</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Progress Bar when active */}
      {isProcessing && (
        <div className="w-full bg-neutral-900 h-1">
          <div
            className="bg-cyan-500 h-1 transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Grid of Batch Items */}
      <div className="flex-1 overflow-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden flex flex-col group hover:border-neutral-700 transition-colors"
            >
              <div className="h-44 bg-neutral-950 relative overflow-hidden flex items-center justify-center">
                <img
                  src={item.src}
                  alt={item.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-2 right-2">
                  {item.status === 'done' && (
                    <span className="p-1 rounded-full bg-emerald-500 text-white shadow">
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                  )}
                  {item.status === 'processing' && (
                    <span className="p-1 rounded-full bg-cyan-500 text-white shadow animate-spin">
                      <Loader2 className="w-4 h-4" />
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3 text-xs space-y-2">
                <div className="truncate font-semibold text-neutral-200">{item.name}</div>
                <div>
                  <label className="text-[10px] text-neutral-500 block mb-0.5">Dynamic Holder</label>
                  <input
                    type="text"
                    value={item.recipient}
                    onChange={(e) => {
                      const val = e.target.value;
                      setItems((prev) =>
                        prev.map((it) => (it.id === item.id ? { ...it, recipient: val } : it))
                      );
                    }}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-2 py-1 text-neutral-300 font-mono text-[11px]"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
