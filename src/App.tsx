/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  MediaMode,
  WatermarkType,
  TextWatermarkConfig,
  LogoWatermarkConfig,
  PositionConfig,
  ForensicSecurityConfig,
} from './types';
import { DEFAULT_PRESETS } from './engine/presets';
import {
  SAMPLE_CERTIFICATE_URL,
  SAMPLE_PHOTOGRAPH_URL,
  SAMPLE_BRAND_LOGO_URL,
} from './assets/sampleAssets';
import { Navbar } from './components/Navbar';
import { WatermarkCanvas } from './components/WatermarkCanvas';
import { ControlPanel } from './components/ControlPanel';
import { VideoStudio } from './components/VideoStudio';
import { ForensicsVerifier } from './components/ForensicsVerifier';
import { StreamlitCodeExporter } from './components/StreamlitCodeExporter';
import { BatchProcessor } from './components/BatchProcessor';
import { ExportModal } from './components/ExportModal';

export default function App() {
  const [currentMode, setCurrentMode] = useState<MediaMode>('image');
  const [watermarkType, setWatermarkType] = useState<WatermarkType>('both');

  // Text watermark state initialized from first preset
  const [textConfig, setTextConfig] = useState<TextWatermarkConfig>(
    DEFAULT_PRESETS[0].textConfig
  );

  // Logo overlay state
  const [logoConfig, setLogoConfig] = useState<LogoWatermarkConfig>({
    imageUrl: SAMPLE_BRAND_LOGO_URL,
    scale: 0.22,
    opacity: 0.85,
    rotation: 0,
    blendMode: 'source-over',
    aspectRatio: 1,
  });

  // Positioning & Tiling state
  const [positionConfig, setPositionConfig] = useState<PositionConfig>(
    DEFAULT_PRESETS[0].positionConfig
  );

  // Forensics state
  const [forensics, setForensics] = useState<ForensicSecurityConfig>(
    DEFAULT_PRESETS[0].forensics
  );

  // Loaded HTML Image objects
  const [baseImage, setBaseImage] = useState<HTMLImageElement | null>(null);
  const [customLogoImage, setCustomLogoImage] = useState<HTMLImageElement | null>(null);

  // Export modal state
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);
  const studioCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Load initial sample certificate and brand logo
  useEffect(() => {
    const certImg = new Image();
    certImg.crossOrigin = 'anonymous';
    certImg.onload = () => setBaseImage(certImg);
    certImg.src = SAMPLE_CERTIFICATE_URL;

    const logoImg = new Image();
    logoImg.crossOrigin = 'anonymous';
    logoImg.onload = () => setCustomLogoImage(logoImg);
    logoImg.src = SAMPLE_BRAND_LOGO_URL;
  }, []);

  const handleLoadSampleCert = () => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setBaseImage(img);
      handleApplyPreset('cert-seal-qr');
    };
    img.src = SAMPLE_CERTIFICATE_URL;
  };

  const handleLoadSamplePhoto = () => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setBaseImage(img);
      handleApplyPreset('photo-signature');
    };
    img.src = SAMPLE_PHOTOGRAPH_URL;
  };

  const handleUploadUserImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        const img = new Image();
        img.onload = () => setBaseImage(img);
        img.src = e.target.result as string;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadUserLogo = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        const img = new Image();
        img.onload = () => {
          setCustomLogoImage(img);
          setLogoConfig((prev) => ({
            ...prev,
            aspectRatio: img.naturalWidth / (img.naturalHeight || 1),
          }));
        };
        img.src = e.target.result as string;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = DEFAULT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setWatermarkType(preset.type);
    setTextConfig({ ...preset.textConfig });
    setPositionConfig({ ...preset.positionConfig });
    setForensics({ ...preset.forensics });
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-neutral-950 text-neutral-100 font-sans overflow-hidden">
      {/* 3-Zone Top Navigation Contract */}
      <Navbar
        currentMode={currentMode}
        onSelectMode={setCurrentMode}
        onOpenExport={() => setIsExportOpen(true)}
        onLoadSampleCert={handleLoadSampleCert}
        onLoadSamplePhoto={handleLoadSamplePhoto}
      />

      {/* Main Workspace Frame */}
      <main className="flex-1 flex overflow-hidden relative">
        {currentMode === 'image' && (
          <>
            <WatermarkCanvas
              baseImage={baseImage}
              watermarkType={watermarkType}
              textConfig={textConfig}
              logoConfig={logoConfig}
              positionConfig={positionConfig}
              forensics={forensics}
              customLogoImage={customLogoImage}
              onUpdatePosition={(newPos) => setPositionConfig((p) => ({ ...p, ...newPos }))}
              onUploadImage={handleUploadUserImage}
              exportCanvasRef={studioCanvasRef}
            />
            <ControlPanel
              watermarkType={watermarkType}
              onChangeWatermarkType={setWatermarkType}
              textConfig={textConfig}
              onChangeTextConfig={(cfg) => setTextConfig((t) => ({ ...t, ...cfg }))}
              logoConfig={logoConfig}
              onChangeLogoConfig={(cfg) => setLogoConfig((l) => ({ ...l, ...cfg }))}
              positionConfig={positionConfig}
              onChangePositionConfig={(cfg) => setPositionConfig((p) => ({ ...p, ...cfg }))}
              forensics={forensics}
              onChangeForensics={(cfg) => setForensics((f) => ({ ...f, ...cfg }))}
              onApplyPreset={handleApplyPreset}
              onUploadLogo={handleUploadUserLogo}
            />
          </>
        )}

        {currentMode === 'video' && (
          <VideoStudio
            watermarkType={watermarkType}
            textConfig={textConfig}
            logoConfig={logoConfig}
            positionConfig={positionConfig}
            customLogoImage={customLogoImage}
            onNavigateToCode={() => setCurrentMode('code')}
          />
        )}

        {currentMode === 'verify' && (
          <ForensicsVerifier currentCanvasRef={studioCanvasRef} />
        )}

        {currentMode === 'batch' && (
          <BatchProcessor
            watermarkType={watermarkType}
            textConfig={textConfig}
            logoConfig={logoConfig}
            positionConfig={positionConfig}
            forensics={forensics}
            customLogoImage={customLogoImage}
          />
        )}

        {currentMode === 'code' && <StreamlitCodeExporter />}
      </main>

      {/* Export & Resolution Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        canvasRef={studioCanvasRef}
        recipientName={forensics.recipientName}
        certId={forensics.certificateId}
      />
    </div>
  );
}
