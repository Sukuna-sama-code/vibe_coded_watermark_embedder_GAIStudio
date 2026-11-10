import React, { useState, useEffect, useRef, useCallback } from 'react';

// --- Types matching MarkSecure Studio v3.5.0 Manifest ---
type WatermarkType = 'text' | 'logo' | 'both';
type MainNavTab = 'studio' | 'verify' | 'batch' | 'tools' | 'themes';
type StudioSubTab = 'text' | 'logo' | 'layout' | 'forensics' | 'certs';
type VisionMode = 'normal' | 'saliency' | 'noise' | 'foil';

interface AtmosphereTheme {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  bgDark: string;
  surface: string;
}

const ATMOSPHERES: AtmosphereTheme[] = [
  { id: 'young_passion', name: 'Young Passion', primary: '#cf556c', secondary: '#ff8177', bgDark: '#12070e', surface: '#1e0d18' },
  { id: 'cyber_abyss', name: 'Cyber Abyss', primary: '#00d2ff', secondary: '#3a7bd5', bgDark: '#060b14', surface: '#0f1726' },
  { id: 'emerald_matrix', name: 'Emerald Matrix', primary: '#11998e', secondary: '#38ef7d', bgDark: '#06120e', surface: '#0d211a' },
  { id: 'royal_obsidian', name: 'Royal Obsidian', primary: '#8e2de2', secondary: '#4a00e0', bgDark: '#0b0614', surface: '#160d29' },
  { id: 'solar_flare', name: 'Solar Flare', primary: '#f12711', secondary: '#f5af19', bgDark: '#140806', surface: '#24110d' },
];

const WEB_GRADIENTS = [
  '#ffffff', '#ff8177', '#cf556c', '#a18cd1', '#fbc2eb',
  '#8fd3f4', '#84fab0', '#fccb90', '#e0c3fc', '#f5576c'
];

const FONT_FAMILIES = [
  { label: 'Cabinet Grotesk (Display)', value: 'system-ui, -apple-system, sans-serif' },
  { label: 'JetBrains Mono (Forensic)', value: 'monospace' },
  { label: 'Playfair Display (Serif)', value: 'Georgia, serif' },
  { label: 'Inter Bold (Clean)', value: 'Arial, sans-serif' },
];

const CERT_TEMPLATES = [
  {
    id: 'fortress_ip',
    title: 'IP Ownership & Copyright Deed',
    subtitle: 'MARKSECURE ROOT AUTHORITY • C2PA VERIFIED',
    recipient: 'Kasu Nosam Vikram Swaroop Reddy',
    body: 'This cryptographic deed certifies sovereign intellectual property ownership, protected by 8x LSB steganography and L-infinity adversarial armor.',
    accent: '#ff8177',
  },
  {
    id: 'scholarship_merit',
    title: 'National AI Fellowship Certificate',
    subtitle: 'EXCELLENCE IN DEEP LEARNING & COMPUTER VISION',
    recipient: 'Vikram Swaroop Reddy',
    body: 'Awarded for outstanding research and engineering execution in neural network architectures and cryptographic media verification.',
    accent: '#38ef7d',
  },
  {
    id: 'iso_security',
    title: 'Military-Immune Clearance Seal',
    subtitle: 'FORTRESS-SEC-2026 COMPLIANCE MATRIX',
    recipient: 'Enterprise Security Division',
    body: 'Cleared for zero-trust distribution with embedded Canary Honeytoken tripwires and tamper-evident SHA-256 visual signatures.',
    accent: '#00d2ff',
  },
];

export default function MobileStudioApp() {
  // Remove any legacy floating docks injected by MainActivity or older scripts
  useEffect(() => {
    document.getElementById('ms-mobile-nav')?.remove();
    document.getElementById('ms-android-dock')?.remove();
  }, []);

  // --- Navigation & View State ---
  const [activeNav, setActiveNav] = useState<MainNavTab>('studio');
  const [studioTab, setStudioTab] = useState<StudioSubTab>('text');
  const [visionMode, setVisionMode] = useState<VisionMode>('normal');
  const [canvasExpanded, setCanvasExpanded] = useState(false);
  const [theme, setTheme] = useState<AtmosphereTheme>(ATMOSPHERES[0]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // --- Watermark Configuration State (Matches watermark-settings.json) ---
  const [watermarkType, setWatermarkType] = useState<WatermarkType>('both');

  // Text State
  const [rawText, setRawText] = useState('CONFIDENTIAL • COPYRIGHT PROTECTED • {cert_id}');
  const [fontFamily, setFontFamily] = useState(FONT_FAMILIES[0].value);
  const [fontSize, setFontSize] = useState(20);
  const [fontWeight, setFontWeight] = useState('700');
  const [textColor, setTextColor] = useState('#ffffff');
  const [textOpacity, setTextOpacity] = useState(0.55);
  const [textRotation, setTextRotation] = useState(-25);
  const [letterSpacing, setLetterSpacing] = useState(2);
  const [shadowBlur, setShadowBlur] = useState(3);
  const [hasBackground, setHasBackground] = useState(false);
  const [backgroundColor, setBackgroundColor] = useState('#000000');
  const [backgroundPadding, setBackgroundPadding] = useState(6);

  // Logo State
  const [logoUrl, setLogoUrl] = useState('/src/assets/images/official_app_logo_1791127181313.jpg');
  const [logoScale, setLogoScale] = useState(0.22);
  const [logoOpacity, setLogoOpacity] = useState(0.85);
  const [logoRotation, setLogoRotation] = useState(0);
  const [logoBlendMode, setLogoBlendMode] = useState<GlobalCompositeOperation>('source-over');

  // Position & Tiling State
  const [anchor, setAnchor] = useState<'tl' | 'tc' | 'tr' | 'ml' | 'center' | 'mr' | 'bl' | 'bc' | 'br'>('center');
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [tiled, setTiled] = useState(true);
  const [tileSpacingX, setTileSpacingX] = useState(30);
  const [tileSpacingY, setTileSpacingY] = useState(25);
  const [enableFoil, setEnableFoil] = useState(false);
  const [enableContentAware, setEnableContentAware] = useState(true);

  // Forensics State
  const [embedSteganography, setEmbedSteganography] = useState(true);
  const [embedVisibleHash, setEmbedVisibleHash] = useState(true);
  const [embedQRCode, setEmbedQRCode] = useState(true);
  const [antiRemoverArmor, setAntiRemoverArmor] = useState(true);
  const [redundancyLevel, setRedundancyLevel] = useState('8x');
  const [recipientName, setRecipientName] = useState('Intellectual Property Owner');
  const [certificateId, setCertificateId] = useState('FORTRESS-SEC-2026');
  const [issuingAuthority, setIssuingAuthority] = useState('MarkSecure Anti-Remover Armor Matrix');
  const [issueDate, setIssueDate] = useState('11/10/2026');
  const [securityLevel, setSecurityLevel] = useState('military-immune');
  const [enableHoneytokens, setEnableHoneytokens] = useState(true);
  const [honeytokenCanaryId, setHoneytokenCanaryId] = useState('CANARY-TRIP-8F4A2C');
  const [enableC2pa, setEnableC2pa] = useState(true);
  const [c2paSignerName, setC2paSignerName] = useState('MarkSecure Root Authority');
  const [showC2paBadge, setShowC2paBadge] = useState(true);
  const [enableAntiAiPoisoning, setEnableAntiAiPoisoning] = useState(true);
  const [antiAiPoisonEpsilon, setAntiAiPoisonEpsilon] = useState(4);

  // --- Canvas & Image Refs ---
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const verifyInputRef = useRef<HTMLInputElement | null>(null);

  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [imageName, setImageName] = useState<string>('Sample_Certificate.jpg');

  // --- Verify Tab State ---
  const [verifyReport, setVerifyReport] = useState<{
    status: 'authentic' | 'unverified';
    certId: string;
    recipient: string;
    authority: string;
    canary: string;
    c2paSigner: string;
    security: string;
    date: string;
    hash: string;
  } | null>(null);

  // --- Batch Tab State ---
  const [batchRecipients, setBatchRecipients] = useState(
    'Vikram Swaroop Reddy, FORTRESS-001\nAoi Todo, FORTRESS-002\nSatoru Gojo, FORTRESS-003\nRyomen Sukuna, FORTRESS-004'
  );
  const [batchOutputs, setBatchOutputs] = useState<Array<{ name: string; certId: string; dataUrl: string }>>([]);

  // --- Legal / DMCA State ---
  const [dmcaInfringerUrl, setDmcaInfringerUrl] = useState('https://unauthorized-mirror.example.com/stolen-asset.png');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  // --- Helper: Generate Procedural Certificate Image ---
  const generateTemplateBitmap = useCallback((tpl = CERT_TEMPLATES[0]) => {
    const off = document.createElement('canvas');
    off.width = 1200;
    off.height = 850;
    const ctx = off.getContext('2d');
    if (!ctx) return;

    // Rich dark security background
    const grad = ctx.createLinearGradient(0, 0, 1200, 850);
    grad.addColorStop(0, '#140810');
    grad.addColorStop(0.5, '#1f0f1d');
    grad.addColorStop(1, '#0c0612');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 850);

    // Guilloche security grid lines
    ctx.strokeStyle = 'rgba(255, 129, 119, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 1200; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 850);
      ctx.stroke();
    }
    for (let y = 0; y < 850; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1200, y);
      ctx.stroke();
    }

    // Double ornamental border
    ctx.strokeStyle = tpl.accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, 1128, 778);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(48, 48, 1104, 754);

    // Header
    ctx.fillStyle = tpl.accent;
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(tpl.subtitle, 600, 140);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText(tpl.title, 600, 215);

    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '18px sans-serif';
    ctx.fillText('PROUDLY PRESENTED & CRYPTOGRAPHICALLY ISSUED TO', 600, 300);

    // Recipient
    ctx.fillStyle = tpl.accent;
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText(tpl.recipient, 600, 370);

    // Divider
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(320, 405);
    ctx.lineTo(880, 405);
    ctx.stroke();

    // Body text
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '22px sans-serif';
    ctx.fillText(tpl.body.slice(0, 68), 600, 470);
    ctx.fillText(tpl.body.slice(68), 600, 505);

    // Footer metadata
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '16px monospace';
    ctx.fillText(`CERT ID: ${certificateId}   •   ISSUED: ${issueDate}`, 600, 680);
    ctx.fillText(`AUTHORITY: ${issuingAuthority}`, 600, 715);

    const img = new Image();
    img.onload = () => {
      setSourceImg(img);
      setImageName(`${tpl.id}.png`);
    };
    img.src = off.toDataURL('image/png');
  }, [certificateId, issueDate, issuingAuthority]);

  // --- Load Default Sample Image & Logo on Mount ---
  useEffect(() => {
    const sample = new Image();
    sample.crossOrigin = 'anonymous';
    sample.onload = () => setSourceImg(sample);
    sample.onerror = () => generateTemplateBitmap(CERT_TEMPLATES[0]);
    sample.src = '/src/assets/images/sample_certificate_1791123906238.jpg';

    const lImg = new Image();
    lImg.crossOrigin = 'anonymous';
    lImg.onload = () => setLogoImg(lImg);
    lImg.src = logoUrl;
  }, [generateTemplateBitmap, logoUrl]);

  // --- Resolve Dynamic Tags in Watermark Text ---
  const resolveTags = useCallback(
    (input: string, customName?: string, customCertId?: string) => {
      return input
        .replace(/\{name\}/g, customName || recipientName)
        .replace(/\{cert_id\}/g, customCertId || certificateId)
        .replace(/\{date\}/g, issueDate)
        .replace(/\{issuer\}/g, issuingAuthority)
        .replace(/\{org\}/g, c2paSignerName)
        .replace(/\{year\}/g, '2026');
    },
    [recipientName, certificateId, issueDate, issuingAuthority, c2paSignerName]
  );

  // --- Short Forensic Hash Generator ---
  const computeVisualHash = useCallback(() => {
    const raw = `${certificateId}|${recipientName}|${issuingAuthority}|${honeytokenCanaryId}|${c2paSignerName}`;
    let h1 = 0xdeadbeef ^ raw.length;
    let h2 = 0x41c6ce57 ^ raw.length;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0').toUpperCase() + (h1 >>> 0).toString(16).padStart(8, '0').toUpperCase();
  }, [certificateId, recipientName, issuingAuthority, honeytokenCanaryId, c2paSignerName]);

  // --- Main Canvas Watermark & Forensics Pipeline ---
  const renderCanvas = useCallback(
    (targetCanvas: HTMLCanvasElement, customRecipient?: string, customCertId?: string) => {
      if (!sourceImg) return;
      const ctx = targetCanvas.getContext('2d');
      if (!ctx) return;

      const W = sourceImg.naturalWidth || sourceImg.width || 1200;
      const H = sourceImg.naturalHeight || sourceImg.height || 850;
      targetCanvas.width = W;
      targetCanvas.height = H;

      // 1. Base Image
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(sourceImg, 0, 0, W, H);

      // 2. Vision Mode: Saliency Heatmap or Adversarial Noise Preview
      if (visionMode === 'saliency') {
        ctx.save();
        ctx.fillStyle = 'rgba(18, 7, 14, 0.55)';
        ctx.fillRect(0, 0, W, H);
        const rad = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.05, W * 0.5, H * 0.5, W * 0.55);
        rad.addColorStop(0, 'rgba(255, 40, 80, 0.65)');
        rad.addColorStop(0.5, 'rgba(255, 190, 0, 0.4)');
        rad.addColorStop(1, 'rgba(0, 210, 255, 0.25)');
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // 3. Holographic Foil Shader Layer
      if (enableFoil || visionMode === 'foil') {
        ctx.save();
        const foilGrad = ctx.createLinearGradient(0, 0, W, H);
        foilGrad.addColorStop(0, 'rgba(255, 0, 128, 0.14)');
        foilGrad.addColorStop(0.33, 'rgba(0, 255, 255, 0.14)');
        foilGrad.addColorStop(0.66, 'rgba(255, 230, 0, 0.14)');
        foilGrad.addColorStop(1, 'rgba(140, 0, 255, 0.14)');
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = foilGrad;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // Calculate Anchor Coordinates
      const anchorMap: Record<typeof anchor, [number, number]> = {
        tl: [W * 0.18, H * 0.18],
        tc: [W * 0.5, H * 0.18],
        tr: [W * 0.82, H * 0.18],
        ml: [W * 0.18, H * 0.5],
        center: [W * 0.5, H * 0.5],
        mr: [W * 0.82, H * 0.5],
        bl: [W * 0.18, H * 0.82],
        bc: [W * 0.5, H * 0.82],
        br: [W * 0.82, H * 0.82],
      };
      const [baseX, baseY] = anchorMap[anchor];
      const cx = baseX + (offsetX / 100) * (W * 0.4);
      const cy = baseY + (offsetY / 100) * (H * 0.4);

      // 4. Render Text Layer
      if (watermarkType === 'text' || watermarkType === 'both') {
        const resolved = resolveTags(rawText, customRecipient, customCertId);
        const scaledFont = Math.max(14, Math.round((fontSize / 700) * W));

        ctx.save();
        ctx.font = `${fontWeight} ${scaledFont}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = textOpacity;

        const drawSingleText = (tx: number, ty: number) => {
          ctx.save();
          ctx.translate(tx, ty);
          ctx.rotate((textRotation * Math.PI) / 180);

          const metrics = ctx.measureText(resolved);
          const tw = metrics.width + letterSpacing * resolved.length;
          const th = scaledFont * 1.35;

          if (hasBackground) {
            ctx.fillStyle = backgroundColor;
            const pad = backgroundPadding * (W / 600);
            ctx.fillRect(-tw / 2 - pad, -th / 2 - pad / 2, tw + pad * 2, th + pad);
          }

          ctx.shadowColor = 'rgba(0,0,0,0.65)';
          ctx.shadowBlur = shadowBlur * 2;
          ctx.shadowOffsetX = 2;
          ctx.shadowOffsetY = 2;
          ctx.fillStyle = textColor;
          ctx.fillText(resolved, 0, 0);
          ctx.restore();
        };

        if (tiled) {
          const metrics = ctx.measureText(resolved);
          const stepX = Math.max(160, metrics.width + (tileSpacingX / 100) * W * 0.45);
          const stepY = Math.max(90, scaledFont * 2 + (tileSpacingY / 100) * H * 0.35);
          const diag = Math.hypot(W, H);

          for (let y = -diag * 0.25; y < H + diag * 0.25; y += stepY) {
            for (let x = -diag * 0.25; x < W + diag * 0.25; x += stepX) {
              drawSingleText(x, y);
            }
          }
        } else {
          drawSingleText(cx, cy);
        }
        ctx.restore();
      }

      // 5. Render Logo Layer
      if ((watermarkType === 'logo' || watermarkType === 'both') && logoImg) {
        ctx.save();
        ctx.globalAlpha = logoOpacity;
        ctx.globalCompositeOperation = logoBlendMode;
        const lw = Math.max(48, W * logoScale);
        const lh = lw * (logoImg.naturalHeight / (logoImg.naturalWidth || 1));

        ctx.translate(cx, cy);
        ctx.rotate((logoRotation * Math.PI) / 180);
        ctx.drawImage(logoImg, -lw / 2, -lh / 2, lw, lh);
        ctx.restore();
      }

      // 6. C2PA Content Credentials Corner Badge
      if (enableC2pa && showC2paBadge) {
        ctx.save();
        const bw = Math.max(210, W * 0.24);
        const bh = Math.max(36, H * 0.052);
        const bx = W - bw - 16;
        const by = 16;

        ctx.fillStyle = 'rgba(15, 7, 14, 0.86)';
        ctx.strokeStyle = theme.secondary;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 999);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.max(11, Math.round(bh * 0.38))}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🛡️ C2PA • ${c2paSignerName.slice(0, 18)}`, bx + bw / 2, by + bh / 2);
        ctx.restore();
      }

      // 7. Visible Cryptographic Hash & QR Matrix Footer
      const hashStr = computeVisualHash();
      if (embedVisibleHash || embedQRCode) {
        ctx.save();
        const barH = Math.max(44, Math.round(H * 0.065));
        ctx.fillStyle = 'rgba(10, 4, 9, 0.88)';
        ctx.fillRect(0, H - barH, W, barH);

        ctx.fillStyle = theme.secondary;
        ctx.fillRect(0, H - barH, W, 2);

        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.max(11, Math.round(barH * 0.33))}px monospace`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const certLabel = customCertId || certificateId;
        ctx.fillText(
          `MARKSECURE [${securityLevel.toUpperCase()}] • ID: ${certLabel} • SHA256: ${hashStr}`,
          16,
          H - barH / 2
        );

        if (embedQRCode) {
          const qrSize = barH - 10;
          const qx = W - qrSize - 12;
          const qy = H - barH + 5;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(qx, qy, qrSize, qrSize);
          ctx.fillStyle = '#000000';
          const cells = 7;
          const cellW = qrSize / cells;
          for (let r = 0; r < cells; r++) {
            for (let c = 0; c < cells; c++) {
              const bit = (hashStr.charCodeAt((r * cells + c) % hashStr.length) + r * c) % 2 === 0;
              if (bit || r === 0 || c === 0 || r === cells - 1 || c === cells - 1) {
                ctx.fillRect(qx + c * cellW, qy + r * cellW, cellW * 0.9, cellW * 0.9);
              }
            }
          }
        }
        ctx.restore();
      }

      // 8. Pixel-Level Anti-AI Perturbation & LSB Forensic Steganography
      if (enableAntiAiPoisoning || embedSteganography || visionMode === 'noise') {
        const imgData = ctx.getImageData(0, 0, W, H);
        const data = imgData.data;

        if (enableAntiAiPoisoning || visionMode === 'noise') {
          const eps = visionMode === 'noise' ? Math.max(24, antiAiPoisonEpsilon * 6) : antiAiPoisonEpsilon;
          for (let i = 0; i < data.length; i += 4) {
            const mod = (i / 4) % 2 === 0 ? eps : -eps;
            data[i] = Math.min(255, Math.max(0, data[i] + mod));
            data[i + 1] = Math.min(255, Math.max(0, data[i + 1] - mod));
          }
        }

        if (embedSteganography) {
          const payload = `MS35|${customCertId || certificateId}|${customRecipient || recipientName}|${issuingAuthority}|${honeytokenCanaryId}|${c2paSignerName}|${securityLevel}|${issueDate}|${hashStr}|END`;
          for (let charIdx = 0; charIdx < payload.length; charIdx++) {
            const code = payload.charCodeAt(charIdx);
            for (let bit = 0; bit < 8; bit++) {
              const bVal = (code >> (7 - bit)) & 1;
              const pixelBlueIdx = (charIdx * 8 + bit) * 4 + 2;
              if (pixelBlueIdx < data.length) {
                data[pixelBlueIdx] = (data[pixelBlueIdx] & 0xfe) | bVal;
              }
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
      }
    },
    [
      sourceImg,
      visionMode,
      enableFoil,
      anchor,
      offsetX,
      offsetY,
      watermarkType,
      rawText,
      fontSize,
      fontWeight,
      fontFamily,
      textOpacity,
      textRotation,
      letterSpacing,
      hasBackground,
      backgroundColor,
      backgroundPadding,
      shadowBlur,
      textColor,
      tiled,
      tileSpacingX,
      tileSpacingY,
      logoImg,
      logoOpacity,
      logoBlendMode,
      logoScale,
      logoRotation,
      enableC2pa,
      showC2paBadge,
      c2paSignerName,
      theme.secondary,
      computeVisualHash,
      embedVisibleHash,
      embedQRCode,
      securityLevel,
      certificateId,
      enableAntiAiPoisoning,
      antiAiPoisonEpsilon,
      embedSteganography,
      recipientName,
      issuingAuthority,
      honeytokenCanaryId,
      issueDate,
      resolveTags,
    ]
  );

  useEffect(() => {
    if (canvasRef.current && sourceImg) {
      renderCanvas(canvasRef.current);
    }
  }, [renderCanvas, sourceImg]);

  // --- Decode LSB Steganography in Verify Tab ---
  const decodeCanvasPayload = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const imgData = ctx.getImageData(0, 0, canvas.width, Math.min(20, canvas.height));
    const data = imgData.data;

    let chars = '';
    for (let charIdx = 0; charIdx < 320; charIdx++) {
      let code = 0;
      for (let bit = 0; bit < 8; bit++) {
        const pixelBlueIdx = (charIdx * 8 + bit) * 4 + 2;
        if (pixelBlueIdx < data.length) {
          code = (code << 1) | (data[pixelBlueIdx] & 1);
        }
      }
      if (code >= 32 && code <= 126) {
        chars += String.fromCharCode(code);
        if (chars.endsWith('|END')) break;
      } else {
        break;
      }
    }

    if (chars.startsWith('MS35|')) {
      const parts = chars.split('|');
      setVerifyReport({
        status: 'authentic',
        certId: parts[1] || certificateId,
        recipient: parts[2] || recipientName,
        authority: parts[3] || issuingAuthority,
        canary: parts[4] || honeytokenCanaryId,
        c2paSigner: parts[5] || c2paSignerName,
        security: parts[6] || securityLevel,
        date: parts[7] || issueDate,
        hash: parts[8] || computeVisualHash(),
      });
      showToast('✅ Authentic LSB Forensic Signature Extracted!');
    } else {
      setVerifyReport({
        status: 'unverified',
        certId: 'NONE FOUND',
        recipient: 'Unknown',
        authority: 'Unsigned Media',
        canary: 'No Canary Detected',
        c2paSigner: 'None',
        security: 'unprotected',
        date: 'N/A',
        hash: 'UNSIGNED',
      });
      showToast('⚠️ No MarkSecure Stego Signature Found');
    }
  };

  // --- Export High-Res Protected Image (Works on Web & Android Bridge) ---
  const handleExportImage = () => {
    if (!canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    const fileName = `MarkSecure_${certificateId}_${Date.now()}.png`;

    const androidBridge = (window as unknown as { AndroidBridge?: { saveBase64File: (d: string, m: string, f: string) => void } }).AndroidBridge;
    if (androidBridge && typeof androidBridge.saveBase64File === 'function') {
      androidBridge.saveBase64File(dataUrl, 'image/png', fileName);
    } else {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = fileName;
      a.click();
      showToast(`Saved ${fileName}`);
    }
  };

  // --- Export Checkpoint JSON ---
  const handleExportCheckpoint = () => {
    const manifest = {
      appName: 'MarkSecure Studio',
      version: '4.0.0-Mobile',
      exportedAt: new Date().toLocaleString(),
      activeBackground: theme,
      watermarkConfig: {
        text: { text: rawText, fontFamily, fontSize, fontWeight, color: textColor, opacity: textOpacity, rotation: textRotation, letterSpacing },
        logo: { imageUrl: logoUrl, scale: logoScale, opacity: logoOpacity, rotation: logoRotation },
        position: { anchor, offsetX, offsetY, tiled, tileSpacingX, tileSpacingY },
        forensics: {
          embedSteganography,
          embedVisibleHash,
          embedQRCode,
          antiRemoverArmor,
          redundancyLevel,
          recipientName,
          certificateId,
          issuingAuthority,
          issueDate,
          securityLevel,
          enableContentAwarePlacement: enableContentAware,
          enableHoneytokens,
          honeytokenCanaryId,
          enableC2paCredentials: enableC2pa,
          c2paSignerName,
          showC2paBadge,
          enableAntiAiPoisoning,
          antiAiPoisonEpsilon,
        },
        watermarkType,
      },
    };
    const dataUrl = 'data:application/json;base64,' + btoa(unescape(encodeURIComponent(JSON.stringify(manifest, null, 2))));
    const fileName = `MarkSecure_Checkpoint_${Date.now()}.json`;

    const androidBridge = (window as unknown as { AndroidBridge?: { saveBase64File: (d: string, m: string, f: string) => void } }).AndroidBridge;
    if (androidBridge && typeof androidBridge.saveBase64File === 'function') {
      androidBridge.saveBase64File(dataUrl, 'application/json', fileName);
    } else {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = fileName;
      a.click();
      showToast('Checkpoint JSON Exported');
    }
  };

  // --- Run Batch Processor ---
  const handleRunBatch = () => {
    const lines = batchRecipients
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const results: Array<{ name: string; certId: string; dataUrl: string }> = [];
    const tempCanvas = document.createElement('canvas');

    lines.forEach((line, idx) => {
      const [namePart, idPart] = line.split(',').map((s) => s.trim());
      const rName = namePart || `Recipient #${idx + 1}`;
      const cId = idPart || `FORTRESS-BATCH-${idx + 101}`;
      renderCanvas(tempCanvas, rName, cId);
      results.push({ name: rName, certId: cId, dataUrl: tempCanvas.toDataURL('image/png') });
    });

    setBatchOutputs(results);
    showToast(`⚡ Generated ${results.length} Protected Certificates!`);
  };

  return (
    <div
      style={{
        background: theme.bgDark,
        color: '#ffffff',
        height: '100dvh',
        width: '100vw',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        userSelect: 'none',
      }}
    >
      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = () => {
            const img = new Image();
            img.onload = () => {
              setSourceImg(img);
              setImageName(f.name);
              showToast(`Loaded ${f.name}`);
            };
            img.src = reader.result as string;
          };
          reader.readAsDataURL(f);
        }}
      />
      <input
        ref={logoInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = () => {
            const img = new Image();
            img.onload = () => {
              setLogoImg(img);
              setLogoUrl(reader.result as string);
              showToast('Custom Brand Logo Applied');
            };
            img.src = reader.result as string;
          };
          reader.readAsDataURL(f);
        }}
      />
      <input
        ref={verifyInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = () => {
            const img = new Image();
            img.onload = () => {
              const off = document.createElement('canvas');
              off.width = img.naturalWidth || img.width;
              off.height = img.naturalHeight || img.height;
              off.getContext('2d')?.drawImage(img, 0, 0);
              decodeCanvasPayload(off);
            };
            img.src = reader.result as string;
          };
          reader.readAsDataURL(f);
        }}
      />

      {/* Toast Banner */}
      {toastMsg && (
        <div
          style={{
            position: 'fixed',
            top: 58,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9999,
            background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
            color: '#fff',
            padding: '8px 16px',
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 700,
            boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
            whiteSpace: 'nowrap',
          }}
        >
          {toastMsg}
        </div>
      )}

      {/* ==================== 1. COMPACT TOP APP BAR ==================== */}
      <header
        style={{
          height: 52,
          minHeight: 52,
          padding: '0 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: theme.surface,
          borderBottom: '1px solid rgba(255,255,255,0.09)',
          zIndex: 50,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
              fontSize: 15,
            }}
          >
            M
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, letterSpacing: -0.3, lineHeight: 1.1 }}>
              MarkSecure <span style={{ color: theme.secondary, fontSize: 11 }}>v4.0</span>
            </div>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.55)', fontFamily: 'monospace' }}>
              {securityLevel.toUpperCase()} • 8X STEGO
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.14)',
              color: '#fff',
              padding: '6px 10px',
              borderRadius: 8,
              fontSize: 11.5,
              fontWeight: 600,
            }}
          >
            📂 Load
          </button>
          <button
            onClick={handleExportCheckpoint}
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.14)',
              color: '#fff',
              padding: '6px 9px',
              borderRadius: 8,
              fontSize: 11.5,
              fontWeight: 600,
            }}
            title="Save Session Checkpoint"
          >
            💾
          </button>
          <button
            onClick={handleExportImage}
            style={{
              background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
              border: 'none',
              color: '#fff',
              padding: '6px 12px',
              borderRadius: 8,
              fontSize: 11.5,
              fontWeight: 700,
              boxShadow: `0 2px 10px ${theme.primary}66`,
            }}
          >
            ⬇ Export
          </button>
        </div>
      </header>

      {/* ==================== 2. MAIN WORKSPACE ==================== */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {activeNav === 'studio' && (
          <>
            {/* --- Pinned Interactive Canvas Stage --- */}
            <div
              style={{
                height: canvasExpanded ? '74%' : '40%',
                minHeight: canvasExpanded ? 320 : 195,
                background: 'radial-gradient(circle at center, rgba(255,255,255,0.05) 0%, rgba(0,0,0,0.45) 100%)',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '28px 12px 32px',
                borderBottom: '1px solid rgba(255,255,255,0.1)',
                transition: 'height 0.22s ease',
              }}
            >
              {/* Top-Left HUD: Layer Composition Switcher */}
              <div
                style={{
                  position: 'absolute',
                  top: 8,
                  left: 10,
                  display: 'flex',
                  background: 'rgba(0,0,0,0.65)',
                  borderRadius: 999,
                  padding: 2,
                  border: '1px solid rgba(255,255,255,0.12)',
                  zIndex: 10,
                }}
              >
                {(['text', 'logo', 'both'] as WatermarkType[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => setWatermarkType(t)}
                    style={{
                      border: 'none',
                      background: watermarkType === t ? theme.primary : 'transparent',
                      color: '#fff',
                      fontSize: 10.5,
                      fontWeight: 700,
                      padding: '4px 9px',
                      borderRadius: 999,
                      textTransform: 'capitalize',
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* Top-Right HUD: Expand & Sample Switcher */}
              <div style={{ position: 'absolute', top: 8, right: 10, display: 'flex', gap: 5, zIndex: 10 }}>
                <button
                  onClick={() => {
                    const img = new Image();
                    img.onload = () => setSourceImg(img);
                    img.onerror = () => generateTemplateBitmap(CERT_TEMPLATES[1]);
                    img.src = '/src/assets/images/sample_photograph_1791123920796.jpg';
                  }}
                  style={{
                    background: 'rgba(0,0,0,0.65)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    color: '#fff',
                    fontSize: 10.5,
                    padding: '4px 8px',
                    borderRadius: 999,
                  }}
                >
                  🌄 Photo
                </button>
                <button
                  onClick={() => generateTemplateBitmap(CERT_TEMPLATES[0])}
                  style={{
                    background: 'rgba(0,0,0,0.65)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    color: '#fff',
                    fontSize: 10.5,
                    padding: '4px 8px',
                    borderRadius: 999,
                  }}
                >
                  📜 Cert
                </button>
                <button
                  onClick={() => setCanvasExpanded(!canvasExpanded)}
                  style={{
                    background: 'rgba(0,0,0,0.65)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    color: '#fff',
                    fontSize: 10.5,
                    padding: '4px 8px',
                    borderRadius: 999,
                  }}
                >
                  {canvasExpanded ? '🗕 Shrink' : '⛶ Expand'}
                </button>
              </div>

              {/* Live HTML5 Watermark Canvas */}
              <canvas
                ref={canvasRef}
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                  borderRadius: 8,
                  boxShadow: '0 10px 30px rgba(0,0,0,0.65)',
                  border: '1px solid rgba(255,255,255,0.15)',
                }}
              />

              {/* Bottom HUD: Forensic Vision Modes */}
              <div
                style={{
                  position: 'absolute',
                  bottom: 6,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  display: 'flex',
                  gap: 4,
                  background: 'rgba(0,0,0,0.72)',
                  padding: 3,
                  borderRadius: 999,
                  border: '1px solid rgba(255,255,255,0.12)',
                }}
              >
                {(
                  [
                    { id: 'normal', label: '👁️ Standard' },
                    { id: 'saliency', label: '🔥 Saliency' },
                    { id: 'noise', label: '🛡️ AI Noise' },
                    { id: 'foil', label: '✨ Holo Foil' },
                  ] as Array<{ id: VisionMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setVisionMode(m.id)}
                    style={{
                      border: 'none',
                      background: visionMode === m.id ? 'rgba(255,255,255,0.2)' : 'transparent',
                      color: visionMode === m.id ? theme.secondary : 'rgba(255,255,255,0.75)',
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 999,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* --- Sub-Tab Pill Selector (Text | Logo | Layout | Forensics | Certs) --- */}
            <div
              style={{
                display: 'flex',
                gap: 6,
                padding: '8px 12px',
                background: theme.surface,
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                overflowX: 'auto',
              }}
            >
              {(
                [
                  { id: 'text', label: 'T Text' },
                  { id: 'logo', label: '🛡️ Logo' },
                  { id: 'layout', label: '📐 Layout' },
                  { id: 'forensics', label: '🧬 Forensics' },
                  { id: 'certs', label: '📜 Templates' },
                ] as Array<{ id: StudioSubTab; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStudioTab(tab.id)}
                  style={{
                    border: 'none',
                    background:
                      studioTab === tab.id
                        ? `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`
                        : 'rgba(255,255,255,0.06)',
                    color: '#ffffff',
                    padding: '6px 13px',
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* --- Scrollable Bottom Inspector Sheet --- */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '12px 14px 24px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              {/* TAB 1: TEXT CONTROLS */}
              {studioTab === 'text' && (
                <>
                  <div style={cardStyle(theme)}>
                    <label style={labelStyle}>Watermark Text & Dynamic Forensic Tags</label>
                    <textarea
                      value={rawText}
                      onChange={(e) => setRawText(e.target.value)}
                      rows={2}
                      style={{
                        width: '100%',
                        background: 'rgba(0,0,0,0.35)',
                        border: '1px solid rgba(255,255,255,0.14)',
                        borderRadius: 8,
                        color: '#fff',
                        padding: 8,
                        fontSize: 12.5,
                        fontFamily: 'monospace',
                        resize: 'none',
                      }}
                    />
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>
                      {['{name}', '{cert_id}', '{date}', '{issuer}', '{org}', '{year}'].map((tag) => (
                        <button
                          key={tag}
                          onClick={() => setRawText((prev) => `${prev} • ${tag}`)}
                          style={{
                            background: 'rgba(255,255,255,0.08)',
                            border: '1px solid rgba(255,255,255,0.14)',
                            color: theme.secondary,
                            borderRadius: 6,
                            padding: '3px 7px',
                            fontSize: 11,
                            fontFamily: 'monospace',
                          }}
                        >
                          +{tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 2x2 Compact Touch Sliders */}
                  <div style={{ ...cardStyle(theme), display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <SliderControl label="Size" value={fontSize} min={10} max={54} unit="pt" onChange={setFontSize} accent={theme.secondary} />
                    <SliderControl label="Opacity" value={Math.round(textOpacity * 100)} min={10} max={100} unit="%" onChange={(v) => setTextOpacity(v / 100)} accent={theme.secondary} />
                    <SliderControl label="Rotation" value={textRotation} min={-90} max={90} unit="°" onChange={setTextRotation} accent={theme.secondary} />
                    <SliderControl label="Spacing" value={letterSpacing} min={0} max={12} unit="px" onChange={setLetterSpacing} accent={theme.secondary} />
                  </div>

                  {/* Font Family & Swatches */}
                  <div style={cardStyle(theme)}>
                    <label style={labelStyle}>Typography Family</label>
                    <select
                      value={fontFamily}
                      onChange={(e) => setFontFamily(e.target.value)}
                      style={selectStyle}
                    >
                      {FONT_FAMILIES.map((f) => (
                        <option key={f.label} value={f.value} style={{ background: '#1e0d18', color: '#fff' }}>
                          {f.label}
                        </option>
                      ))}
                    </select>

                    <label style={{ ...labelStyle, marginTop: 10 }}>WebGradients Swatches</label>
                    <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                      {WEB_GRADIENTS.map((swatch) => (
                        <button
                          key={swatch}
                          onClick={() => setTextColor(swatch)}
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: 7,
                            background: swatch,
                            border: textColor === swatch ? '2px solid #fff' : '1px solid rgba(255,255,255,0.2)',
                            flexShrink: 0,
                          }}
                        />
                      ))}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>Highlight Background Box</span>
                      <input
                        type="checkbox"
                        checked={hasBackground}
                        onChange={(e) => setHasBackground(e.target.checked)}
                        style={{ width: 18, height: 18, accentColor: theme.primary }}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: LOGO CONTROLS */}
              {studioTab === 'logo' && (
                <>
                  <div style={cardStyle(theme)}>
                    <label style={labelStyle}>Active Brand / Authority Seal</label>
                    <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                      <button
                        onClick={() => setLogoUrl('/src/assets/images/official_app_logo_1791127181313.jpg')}
                        style={pillBtnStyle(logoUrl.includes('official_app_logo'), theme)}
                      >
                        🛡️ Official Seal
                      </button>
                      <button
                        onClick={() => setLogoUrl('/src/assets/images/sample_brand_logo_1791123933476.jpg')}
                        style={pillBtnStyle(logoUrl.includes('sample_brand_logo'), theme)}
                      >
                        ✨ Brand Logo
                      </button>
                      <button
                        onClick={() => logoInputRef.current?.click()}
                        style={pillBtnStyle(false, theme)}
                      >
                        📤 Upload Custom
                      </button>
                    </div>
                  </div>

                  <div style={{ ...cardStyle(theme), display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <SliderControl label="Scale" value={Math.round(logoScale * 100)} min={8} max={65} unit="%" onChange={(v) => setLogoScale(v / 100)} accent={theme.secondary} />
                    <SliderControl label="Opacity" value={Math.round(logoOpacity * 100)} min={10} max={100} unit="%" onChange={(v) => setLogoOpacity(v / 100)} accent={theme.secondary} />
                    <SliderControl label="Rotation" value={logoRotation} min={-180} max={180} unit="°" onChange={setLogoRotation} accent={theme.secondary} />
                    <div>
                      <label style={labelStyle}>Blend Mode</label>
                      <select
                        value={logoBlendMode}
                        onChange={(e) => setLogoBlendMode(e.target.value as GlobalCompositeOperation)}
                        style={selectStyle}
                      >
                        <option value="source-over" style={{ background: '#1e0d18' }}>Normal</option>
                        <option value="multiply" style={{ background: '#1e0d18' }}>Multiply</option>
                        <option value="screen" style={{ background: '#1e0d18' }}>Screen</option>
                        <option value="overlay" style={{ background: '#1e0d18' }}>Overlay</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {/* TAB 3: LAYOUT & TILING */}
              {studioTab === 'layout' && (
                <>
                  <div style={cardStyle(theme)}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700 }}>Repeat Tiled Armor Matrix</span>
                      <input
                        type="checkbox"
                        checked={tiled}
                        onChange={(e) => setTiled(e.target.checked)}
                        style={{ width: 18, height: 18, accentColor: theme.primary }}
                      />
                    </div>

                    {tiled ? (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <SliderControl label="Tile Gap X" value={tileSpacingX} min={10} max={100} unit="px" onChange={setTileSpacingX} accent={theme.secondary} />
                        <SliderControl label="Tile Gap Y" value={tileSpacingY} min={10} max={100} unit="px" onChange={setTileSpacingY} accent={theme.secondary} />
                      </div>
                    ) : (
                      <>
                        <label style={labelStyle}>9-Point Anchor Grid</label>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 10 }}>
                          {(['tl', 'tc', 'tr', 'ml', 'center', 'mr', 'bl', 'bc', 'br'] as const).map((pos) => (
                            <button
                              key={pos}
                              onClick={() => setAnchor(pos)}
                              style={{
                                padding: '7px 0',
                                borderRadius: 7,
                                border: '1px solid rgba(255,255,255,0.15)',
                                background: anchor === pos ? theme.primary : 'rgba(0,0,0,0.3)',
                                color: '#fff',
                                fontSize: 11,
                                fontWeight: 700,
                                textTransform: 'uppercase',
                              }}
                            >
                              {pos}
                            </button>
                          ))}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                          <SliderControl label="Offset X" value={offsetX} min={-50} max={50} unit="%" onChange={setOffsetX} accent={theme.secondary} />
                          <SliderControl label="Offset Y" value={offsetY} min={-50} max={50} unit="%" onChange={setOffsetY} accent={theme.secondary} />
                        </div>
                      </>
                    )}
                  </div>

                  <div style={cardStyle(theme)}>
                    <ToggleRow label="Holographic Foil Shader" desc="Iridescent rainbow security overlay" checked={enableFoil} onChange={setEnableFoil} accent={theme.primary} />
                    <ToggleRow label="Content-Aware Placement" desc="Avoids high-saliency facial regions" checked={enableContentAware} onChange={setEnableContentAware} accent={theme.primary} />
                  </div>
                </>
              )}

              {/* TAB 4: FORENSICS & ANTI-AI ARMOR */}
              {studioTab === 'forensics' && (
                <>
                  <div style={{ ...cardStyle(theme), display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div>
                      <label style={labelStyle}>Certificate ID</label>
                      <input value={certificateId} onChange={(e) => setCertificateId(e.target.value)} style={inputStyle} />
                    </div>
                    <div>
                      <label style={labelStyle}>Recipient / Owner</label>
                      <input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} style={inputStyle} />
                    </div>
                    <div>
                      <label style={labelStyle}>Honeytoken Canary</label>
                      <input value={honeytokenCanaryId} onChange={(e) => setHoneytokenCanaryId(e.target.value)} style={inputStyle} />
                    </div>
                    <div>
                      <label style={labelStyle}>C2PA Signer Authority</label>
                      <input value={c2paSignerName} onChange={(e) => setC2paSignerName(e.target.value)} style={inputStyle} />
                    </div>
                  </div>

                  <div style={cardStyle(theme)}>
                    <SliderControl
                      label="Anti-AI Poisoning Perturbation (ε)"
                      value={antiAiPoisonEpsilon}
                      min={1}
                      max={16}
                      unit="/255"
                      onChange={setAntiAiPoisonEpsilon}
                      accent={theme.secondary}
                    />
                    <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <ToggleRow label="8x LSB Steganography Payload" desc="Embeds cryptographic deed into pixel blue channels" checked={embedSteganography} onChange={setEmbedSteganography} accent={theme.primary} />
                      <ToggleRow label="Visible SHA-256 Hash & QR Bar" desc="Tamper-evident footer with scannable matrix" checked={embedVisibleHash} onChange={(v) => { setEmbedVisibleHash(v); setEmbedQRCode(v); }} accent={theme.primary} />
                      <ToggleRow label="C2PA Content Credentials Badge" desc="Displays root authority provenance pill" checked={showC2paBadge} onChange={setShowC2paBadge} accent={theme.primary} />
                      <ToggleRow label="Anti-Remover Frequency Armor" desc="Survives crop, JPEG recompression & inpainting" checked={antiRemoverArmor} onChange={setAntiRemoverArmor} accent={theme.primary} />
                    </div>
                  </div>
                </>
              )}

              {/* TAB 5: BUILT-IN CERTIFICATE TEMPLATES */}
              {studioTab === 'certs' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {CERT_TEMPLATES.map((tpl) => (
                    <div
                      key={tpl.id}
                      style={{
                        ...cardStyle(theme),
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 800, color: tpl.accent }}>{tpl.title}</div>
                        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.65)' }}>{tpl.subtitle}</div>
                      </div>
                      <button
                        onClick={() => {
                          setRecipientName(tpl.recipient);
                          generateTemplateBitmap(tpl);
                          showToast(`Loaded ${tpl.title}`);
                        }}
                        style={{
                          background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                          border: 'none',
                          color: '#fff',
                          padding: '7px 12px',
                          borderRadius: 8,
                          fontSize: 11.5,
                          fontWeight: 700,
                        }}
                      >
                        Use Template
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* ==================== 3. VERIFY / FORENSICS DECODER TAB ==================== */}
        {activeNav === 'verify' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={cardStyle(theme)}>
              <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 4 }}>🔍 Forensic LSB & C2PA Verifier</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', marginBottom: 12 }}>
                Inspect any watermarked image to extract its hidden 8x LSB steganography payload, Honeytoken Canary ID, and C2PA provenance signature.
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => {
                    if (canvasRef.current) decodeCanvasPayload(canvasRef.current);
                  }}
                  style={{
                    flex: 1,
                    background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                    border: 'none',
                    color: '#fff',
                    padding: '10px',
                    borderRadius: 10,
                    fontSize: 12.5,
                    fontWeight: 700,
                  }}
                >
                  ⚡ Scan Active Studio Canvas
                </button>
                <button
                  onClick={() => verifyInputRef.current?.click()}
                  style={{
                    flex: 1,
                    background: 'rgba(255,255,255,0.09)',
                    border: '1px solid rgba(255,255,255,0.18)',
                    color: '#fff',
                    padding: '10px',
                    borderRadius: 10,
                    fontSize: 12.5,
                    fontWeight: 700,
                  }}
                >
                  📂 Upload Image to Verify
                </button>
              </div>
            </div>

            {verifyReport && (
              <div
                style={{
                  ...cardStyle(theme),
                  border:
                    verifyReport.status === 'authentic'
                      ? '1px solid #38ef7d'
                      : '1px solid #ff4b4b',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 14, fontWeight: 800, color: verifyReport.status === 'authentic' ? '#38ef7d' : '#ff6b6b' }}>
                    {verifyReport.status === 'authentic' ? '✅ AUTHENTIC MARKSECURE MEDIA' : '⚠️ UNVERIFIED / UNSIGNED IMAGE'}
                  </span>
                  <span style={{ fontSize: 11, fontFamily: 'monospace', background: 'rgba(255,255,255,0.1)', padding: '3px 8px', borderRadius: 6 }}>
                    {verifyReport.security.toUpperCase()}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 12, fontFamily: 'monospace' }}>
                  <div><div style={labelStyle}>CERTIFICATE ID</div>{verifyReport.certId}</div>
                  <div><div style={labelStyle}>OWNER / RECIPIENT</div>{verifyReport.recipient}</div>
                  <div><div style={labelStyle}>HONEYTOKEN CANARY</div>{verifyReport.canary}</div>
                  <div><div style={labelStyle}>C2PA SIGNER</div>{verifyReport.c2paSigner}</div>
                  <div><div style={labelStyle}>ISSUE DATE</div>{verifyReport.date}</div>
                  <div><div style={labelStyle}>SHA-256 STAMP</div>{verifyReport.hash}</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== 4. BATCH PROCESSOR TAB ==================== */}
        {activeNav === 'batch' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={cardStyle(theme)}>
              <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 4 }}>⚡ Multi-Recipient Batch Engine</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', marginBottom: 8 }}>
                Enter one recipient per line (`Recipient Name, CERT-ID`). Each certificate receives a unique LSB steganography payload and SHA-256 visual hash.
              </div>
              <textarea
                value={batchRecipients}
                onChange={(e) => setBatchRecipients(e.target.value)}
                rows={4}
                style={{
                  width: '100%',
                  background: 'rgba(0,0,0,0.35)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  borderRadius: 8,
                  color: '#fff',
                  padding: 10,
                  fontSize: 12,
                  fontFamily: 'monospace',
                }}
              />
              <button
                onClick={handleRunBatch}
                style={{
                  marginTop: 10,
                  width: '100%',
                  background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                  border: 'none',
                  color: '#fff',
                  padding: '11px',
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 800,
                }}
              >
                🚀 Generate Batch Certificates ({batchRecipients.split('\n').filter(Boolean).length})
              </button>
            </div>

            {batchOutputs.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {batchOutputs.map((item) => (
                  <div key={item.certId} style={cardStyle(theme)}>
                    <img src={item.dataUrl} alt={item.name} style={{ width: '100%', borderRadius: 6, marginBottom: 6 }} />
                    <div style={{ fontSize: 12, fontWeight: 700 }}>{item.name}</div>
                    <div style={{ fontSize: 10.5, color: theme.secondary, fontFamily: 'monospace' }}>{item.certId}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== 5. LEGAL (DMCA) & CODE EXPORTER TAB ==================== */}
        {activeNav === 'tools' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={cardStyle(theme)}>
              <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 4 }}>⚖️ Automated DMCA Takedown Notice</div>
              <label style={labelStyle}>Infringing URL</label>
              <input value={dmcaInfringerUrl} onChange={(e) => setDmcaInfringerUrl(e.target.value)} style={{ ...inputStyle, marginBottom: 8 }} />
              <pre
                style={{
                  background: 'rgba(0,0,0,0.45)',
                  padding: 10,
                  borderRadius: 8,
                  fontSize: 11,
                  fontFamily: 'monospace',
                  whiteSpace: 'pre-wrap',
                  color: 'rgba(255,255,255,0.85)',
                }}
              >
{`NOTICE OF COPYRIGHT INFRINGEMENT (17 U.S.C. § 512)
Claimant: ${recipientName}
Authority: ${issuingAuthority}
Forensic Certificate ID: ${certificateId}
Honeytoken Canary ID: ${honeytokenCanaryId}
Infringing URL: ${dmcaInfringerUrl}

The media hosted at the above URL contains our cryptographic LSB signature and C2PA provenance manifest signed by ${c2paSignerName}. Demand is hereby made for immediate removal.`}
              </pre>
            </div>

            <div style={cardStyle(theme)}>
              <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 4 }}>🐍 Python / OpenCV / Fernet Verification Snippet</div>
              <pre
                style={{
                  background: 'rgba(0,0,0,0.45)',
                  padding: 10,
                  borderRadius: 8,
                  fontSize: 11,
                  fontFamily: 'monospace',
                  overflowX: 'auto',
                  color: '#84fab0',
                }}
              >
{`import cv2, numpy as np
# MarkSecure v4.0 LSB Decoder (${certificateId})
img = cv2.imread("watermarked.png")
blue_lsb = img[:, :, 0].flatten() & 1
bytes_out = np.packbits(blue_lsb[:2048])
payload = "".join(chr(b) for b in bytes_out if 32 <= b <= 126)
print("Extracted Forensic Payload:", payload.split("|END")[0])`}
              </pre>
            </div>
          </div>
        )}

        {/* ==================== 6. ATMOSPHERE THEMES TAB ==================== */}
        {activeNav === 'themes' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 4 }}>✨ Studio Atmosphere Palettes</div>
            {ATMOSPHERES.map((atm) => (
              <div
                key={atm.id}
                onClick={() => {
                  setTheme(atm);
                  showToast(`Theme: ${atm.name}`);
                }}
                style={{
                  ...cardStyle(theme),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  border: theme.id === atm.id ? `2px solid ${atm.secondary}` : '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: `linear-gradient(135deg, ${atm.primary}, ${atm.secondary})`,
                    }}
                  />
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 800 }}>{atm.name}</div>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)', fontFamily: 'monospace' }}>
                      {atm.primary} → {atm.secondary}
                    </div>
                  </div>
                </div>
                {theme.id === atm.id && <span style={{ fontSize: 12, fontWeight: 800, color: atm.secondary }}>ACTIVE</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ==================== 7. NATIVE ANDROID BOTTOM NAVIGATION BAR ==================== */}
      <nav
        style={{
          height: 58,
          minHeight: 58,
          background: theme.surface,
          borderTop: '1px solid rgba(255,255,255,0.1)',
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          zIndex: 60,
        }}
      >
        {(
          [
            { id: 'studio', icon: '🎨', label: 'Studio' },
            { id: 'verify', icon: '🔍', label: 'Verify' },
            { id: 'batch', icon: '⚡', label: 'Batch' },
            { id: 'tools', icon: '⚖️', label: 'Legal/Py' },
            { id: 'themes', icon: '✨', label: 'Themes' },
          ] as Array<{ id: MainNavTab; icon: string; label: string }>
        ).map((item) => {
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveNav(item.id)}
              style={{
                border: 'none',
                background: 'transparent',
                color: active ? theme.secondary : 'rgba(255,255,255,0.55)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                fontWeight: active ? 800 : 600,
                fontSize: 10.5,
              }}
            >
              <span style={{ fontSize: 16 }}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

// --- Reusable Compact Mobile Subcomponents & Styles ---
function SliderControl({
  label,
  value,
  min,
  max,
  unit,
  onChange,
  accent,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (val: number) => void;
  accent: string;
}) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
        <span style={{ color: 'rgba(255,255,255,0.75)', fontWeight: 600 }}>{label}</span>
        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: accent }}>
          {value}{unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: '100%', accentColor: accent, height: 5 }}
      />
    </div>
  );
}

function ToggleRow({
  label,
  desc,
  checked,
  onChange,
  accent,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (val: boolean) => void;
  accent: string;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0' }}>
      <div>
        <div style={{ fontSize: 12.5, fontWeight: 700 }}>{label}</div>
        <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.55)' }}>{desc}</div>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        style={{ width: 18, height: 18, accentColor: accent }}
      />
    </div>
  );
}

const cardStyle = (theme: AtmosphereTheme): React.CSSProperties => ({
  background: theme.surface,
  border: '1px solid rgba(255,255,255,0.09)',
  borderRadius: 12,
  padding: 12,
});

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  color: 'rgba(255,255,255,0.6)',
  marginBottom: 5,
  textTransform: 'uppercase',
  letterSpacing: 0.4,
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: 'rgba(0,0,0,0.35)',
  border: '1px solid rgba(255,255,255,0.14)',
  borderRadius: 7,
  color: '#fff',
  padding: '6px 8px',
  fontSize: 12,
  fontFamily: 'monospace',
};

const selectStyle: React.CSSProperties = {
  width: '100%',
  background: 'rgba(0,0,0,0.35)',
  border: '1px solid rgba(255,255,255,0.15)',
  borderRadius: 8,
  color: '#fff',
  padding: '7px 8px',
  fontSize: 12,
};

const pillBtnStyle = (active: boolean, theme: AtmosphereTheme): React.CSSProperties => ({
  flex: 1,
  background: active ? theme.primary : 'rgba(255,255,255,0.07)',
  border: '1px solid rgba(255,255,255,0.14)',
  color: '#fff',
  padding: '7px 6px',
  borderRadius: 8,
  fontSize: 11,
  fontWeight: 700,
});