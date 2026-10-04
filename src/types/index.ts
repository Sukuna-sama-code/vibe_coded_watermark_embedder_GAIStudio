export type MediaMode = 'image' | 'video' | 'verify' | 'batch' | 'code';

export type WatermarkType = 'text' | 'logo' | 'both';

export type AnchorPosition = 
  | 'top-left' | 'top-center' | 'top-right'
  | 'middle-left' | 'center' | 'middle-right'
  | 'bottom-left' | 'bottom-center' | 'bottom-right'
  | 'custom';

export type BlendMode = 'source-over' | 'multiply' | 'screen' | 'overlay' | 'soft-light';

export interface TextWatermarkConfig {
  text: string;
  fontFamily: string;
  fontSize: number; // in pt/px relative to base
  fontWeight: '400' | '600' | '700' | '800';
  color: string;
  opacity: number; // 0 to 1
  rotation: number; // -180 to 180 deg
  letterSpacing: number;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  hasBackground: boolean;
  backgroundColor: string;
  backgroundPadding: number;
}

export interface LogoWatermarkConfig {
  imageUrl: string;
  scale: number; // 0.05 to 1
  opacity: number;
  rotation: number;
  blendMode: BlendMode;
  aspectRatio: number;
}

export interface PositionConfig {
  anchor: AnchorPosition;
  offsetX: number; // percent -50 to 50
  offsetY: number; // percent -50 to 50
  tiled: boolean;
  tileSpacingX: number;
  tileSpacingY: number;
  tileRotation: number;
}

export interface ForensicSecurityConfig {
  embedSteganography: boolean;
  embedVisibleHash: boolean;
  embedQRCode: boolean;
  recipientName: string;
  certificateId: string;
  issuingAuthority: string;
  issueDate: string;
  securityLevel: 'standard' | 'tamper-evident' | 'high-forensic';
}

export interface VideoWatermarkConfig {
  startTime: number;
  endTime: number;
  animate: 'static' | 'float-bounce' | 'fade-pulse';
  speed: number;
  opacity: number;
}

export interface WatermarkPreset {
  id: string;
  name: string;
  description: string;
  type: WatermarkType;
  textConfig: TextWatermarkConfig;
  logoConfig?: Partial<LogoWatermarkConfig>;
  positionConfig: PositionConfig;
  forensics: ForensicSecurityConfig;
}

export interface SteganographicPayload {
  magic: string; // "MKSEC1"
  certId: string;
  recipient: string;
  issuer: string;
  timestamp: number;
  hash: string;
  signature: string;
  securityLevel: string;
}

export interface VerificationResult {
  status: 'authentic' | 'tampered' | 'not_found';
  payload?: SteganographicPayload;
  calculatedHash?: string;
  matchScore?: number;
  tamperDetails?: string;
  extractedQrData?: string;
}
