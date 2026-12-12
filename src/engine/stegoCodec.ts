/**
 * Shared Pure 5-Sector LSB Steganography Codec (Zero DOM Dependencies)
 *
 * Single source of truth imported by:
 * - Main-thread stegoEngine.ts (encoder + decoder)
 * - Background Web Worker stegoWorker.ts (encoder + in-memory round-trip audit)
 * - Automated verification tests
 *
 * Guarantees 100% encoder/decoder parity across:
 * - Sector bounding-box math (5 disjoint spatial regions)
 * - Alpha flattening (alpha = 255 on all pixels before LSB write)
 * - Pixel/channel indexing (Blue channel bit 0)
 * - MSB-first bit ordering
 * - Magic header (MKSEC2:: / MKSEC1::), terminator (::<END_MKSEC>), and CRC-32 checksum
 */

import type { SteganographicPayload } from '../types';

export const MAGIC_HEADER_V1 = 'MKSEC1::';
export const MAGIC_HEADER_V2 = 'MKSEC2::';
export const TERMINATOR = '::<END_MKSEC>';

export interface SectorConfig {
  name: string;
  id: number;
  startX: (w: number) => number;
  startY: (h: number) => number;
  width: (w: number) => number;
  height: (h: number) => number;
}

/**
 * 5 strictly non-overlapping spatial regions for typical assets (>= 200x200):
 * - Sector 0 (Top-Left):     x in [0, floor(w/2)),          y in [0, floor(h/4))
 * - Sector 1 (Top-Right):    x in [floor(w/2), 2*floor(w/2)), y in [0, floor(h/4))
 * - Sector 2 (Bottom-Left):  x in [0, floor(w/2)),          y in [floor(h/2), 2*floor(h/2))
 * - Sector 3 (Bottom-Right): x in [floor(w/2), 2*floor(w/2)), y in [floor(h/2), 2*floor(h/2))
 * - Sector 4 (Center Core):  x in [floor(w/4), floor(w/4)+floor(w/2)), y in [floor(h/4), floor(h/2))
 *
 * Bounding Sector 0 & 1 height to floor(h/4) and Sector 4 to [floor(h/4), floor(h/2))
 * mathematically guarantees zero pixel overlap between ANY of the 5 sectors!
 */
export const STEGO_SECTORS: SectorConfig[] = [
  {
    name: 'Top-Left Quadrant',
    id: 0,
    startX: () => 0,
    startY: () => 0,
    width: (w) => Math.floor(w / 2),
    height: (h) => Math.floor(h / 4),
  },
  {
    name: 'Top-Right Quadrant',
    id: 1,
    startX: (w) => Math.floor(w / 2),
    startY: () => 0,
    width: (w) => Math.floor(w / 2),
    height: (h) => Math.floor(h / 4),
  },
  {
    name: 'Bottom-Left Quadrant',
    id: 2,
    startX: () => 0,
    startY: (h) => Math.floor(h / 2),
    width: (w) => Math.floor(w / 2),
    height: (h) => Math.floor(h / 2),
  },
  {
    name: 'Bottom-Right Quadrant',
    id: 3,
    startX: (w) => Math.floor(w / 2),
    startY: (h) => Math.floor(h / 2),
    width: (w) => Math.floor(w / 2),
    height: (h) => Math.floor(h / 2),
  },
  {
    name: 'Center Core Zone',
    id: 4,
    startX: (w) => Math.floor(w / 4),
    startY: (h) => Math.floor(h / 4),
    width: (w) => Math.floor(w / 2),
    height: (h) => Math.floor(h / 4),
  },
];

export type SectorDecodeFailureReason =
  | 'ok'
  | 'insufficient_capacity'
  | 'magic_header_mismatch'
  | 'terminator_missing'
  | 'json_parse_error'
  | 'checksum_mismatch';

export interface SectorDiagnostic {
  sectorId: number;
  sectorName: string;
  ok: boolean;
  reason: SectorDecodeFailureReason;
  detail?: string;
  payload?: SteganographicPayload;
}

export interface RoundTripAuditResult {
  survivingSectors: number[];
  expectedSectors: number;
  totalDecoded: number;
  allPassed: boolean;
  recoveredCertId?: string;
  sectorDiagnostics: SectorDiagnostic[];
}

// Standard IEEE 802.3 CRC-32 lookup table for payload integrity parity
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeCrc32Hex(bytes: Uint8Array): string {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}

function computePayloadChecksum(payload: Record<string, unknown>): string {
  const { checksum: _ignored, ...rest } = payload;
  const canonical = JSON.stringify(rest);
  const bytes = new TextEncoder().encode(canonical);
  return computeCrc32Hex(bytes);
}

/**
 * Forces alpha = 255 on every pixel in the RGBA buffer so browser canvas
 * premultiplied-alpha compositing NEVER alters or zeroes Blue-channel LSB bits.
 */
export function flattenAlphaOpaque(data: Uint8ClampedArray): void {
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] !== 255) {
      data[i] = 255;
    }
  }
}

/**
 * Computes an 8x8 perceptual block luminance hash (masking Blue LSB bit 0
 * so LSB steganography causes zero self-interference).
 */
export function computePerceptualFingerprintBuffer(
  data: Uint8ClampedArray,
  width: number,
  height: number
): string {
  const blocksX = 8;
  const blocksY = 8;
  const blockW = Math.max(1, Math.floor(width / blocksX));
  const blockH = Math.max(1, Math.floor(height / blocksY));
  const averages: number[] = [];

  for (let by = 0; by < blocksY; by++) {
    for (let bx = 0; bx < blocksX; bx++) {
      let sum = 0;
      let count = 0;
      for (let y = by * blockH; y < (by + 1) * blockH; y += 2) {
        for (let x = bx * blockW; x < (bx + 1) * blockW; x += 2) {
          const idx = (y * width + x) * 4;
          if (idx + 2 < data.length) {
            const blueVal = data[idx + 2] & 0xfe;
            sum += 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * blueVal;
            count++;
          }
        }
      }
      averages.push(count > 0 ? Math.round(sum / count) : 0);
    }
  }

  const sorted = [...averages].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] || 128;
  let hex = '';
  for (let i = 0; i < averages.length; i += 4) {
    let nibble = 0;
    for (let b = 0; b < 4; b++) {
      if ((averages[i + b] || 0) >= median) {
        nibble |= 1 << (3 - b);
      }
    }
    hex += nibble.toString(16);
  }
  return hex;
}

/**
 * Embeds a raw byte stream into a single rectangular region using Blue-channel Bit-0 LSB.
 * Writes MSB-first (bit 7 -> bit 0) in row-major order within [startX..startX+w), [startY..startY+h).
 */
export function embedInRegionBuffer(
  data: Uint8ClampedArray,
  totalWidth: number,
  startX: number,
  startY: number,
  w: number,
  h: number,
  bytes: Uint8Array
): boolean {
  if (w <= 0 || h <= 0) return false;
  const bitsNeeded = bytes.length * 8;
  const availablePixels = w * h;
  if (bitsNeeded > availablePixels) return false;

  let bitIdx = 0;
  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i];
    for (let b = 7; b >= 0; b--) {
      const bitVal = (byte >> b) & 1;
      const relY = Math.floor(bitIdx / w);
      const relX = bitIdx % w;
      if (relY >= h) return false;

      const px = startX + relX;
      const py = startY + relY;
      const pixelOffset = (py * totalWidth + px) * 4;
      const blueIdx = pixelOffset + 2;

      if (blueIdx + 1 >= data.length) return false;
      data[blueIdx] = (data[blueIdx] & 0xfe) | bitVal;
      data[pixelOffset + 3] = 255;
      bitIdx++;
    }
  }
  return true;
}

/**
 * Decodes a byte stream from a single rectangular region with exact diagnostic failure reporting.
 */
export function decodeFromRegionWithDiagnostics(
  data: Uint8ClampedArray,
  totalWidth: number,
  startX: number,
  startY: number,
  w: number,
  h: number,
  sectorId: number,
  sectorName: string
): SectorDiagnostic {
  if (w <= 0 || h <= 0 || w * h < (MAGIC_HEADER_V2.length + TERMINATOR.length + 2) * 8) {
    return {
      sectorId,
      sectorName,
      ok: false,
      reason: 'insufficient_capacity',
      detail: `Region ${w}x${h} too small for MKSEC2 payload`,
    };
  }

  const maxBytes = Math.min(Math.floor((w * h) / 8), 4096);
  const extractedBytes: number[] = [];
  const decoder = new TextDecoder('utf-8', { fatal: false });
  let currentByte = 0;
  let bitCount = 0;
  let terminatorFound = false;

  for (let i = 0; i < maxBytes * 8; i++) {
    const relY = Math.floor(i / w);
    const relX = i % w;
    if (relY >= h) break;

    const px = startX + relX;
    const py = startY + relY;
    const pixelOffset = (py * totalWidth + px) * 4;
    const blueIdx = pixelOffset + 2;
    if (blueIdx >= data.length) break;

    const bitVal = data[blueIdx] & 1;
    currentByte = (currentByte << 1) | bitVal;
    bitCount++;

    if (bitCount === 8) {
      extractedBytes.push(currentByte);
      currentByte = 0;
      bitCount = 0;

      if (extractedBytes.length === MAGIC_HEADER_V2.length) {
        const prefix = decoder.decode(new Uint8Array(extractedBytes));
        if (prefix !== MAGIC_HEADER_V2 && prefix !== MAGIC_HEADER_V1) {
          const hexPrefix = extractedBytes
            .map((byte) => byte.toString(16).padStart(2, '0'))
            .join(' ');
          return {
            sectorId,
            sectorName,
            ok: false,
            reason: 'magic_header_mismatch',
            detail: `Expected "${MAGIC_HEADER_V2}" got hex [${hexPrefix}]`,
          };
        }
      }

      if (extractedBytes.length >= MAGIC_HEADER_V2.length + TERMINATOR.length) {
        const tailBytes = extractedBytes.slice(-TERMINATOR.length);
        const tailStr = decoder.decode(new Uint8Array(tailBytes));
        if (tailStr === TERMINATOR) {
          terminatorFound = true;
          break;
        }
      }
    }
  }

  if (!terminatorFound) {
    return {
      sectorId,
      sectorName,
      ok: false,
      reason: 'terminator_missing',
      detail: `Header matched but terminator "${TERMINATOR}" not found within ${extractedBytes.length} bytes`,
    };
  }

  const fullStr = decoder.decode(new Uint8Array(extractedBytes));
  const isV2 = fullStr.startsWith(MAGIC_HEADER_V2);
  const isV1 = fullStr.startsWith(MAGIC_HEADER_V1);
  if (!isV2 && !isV1) {
    return {
      sectorId,
      sectorName,
      ok: false,
      reason: 'magic_header_mismatch',
      detail: 'Decoded UTF-8 stream failed magic header check',
    };
  }

  const header = isV2 ? MAGIC_HEADER_V2 : MAGIC_HEADER_V1;
  const termPos = fullStr.indexOf(TERMINATOR);
  if (termPos === -1) {
    return {
      sectorId,
      sectorName,
      ok: false,
      reason: 'terminator_missing',
      detail: 'Terminator index not found after UTF-8 decode',
    };
  }

  const jsonStr = fullStr.substring(header.length, termPos);
  try {
    const parsed = JSON.parse(jsonStr) as SteganographicPayload & { checksum?: string };
    // Validate CRC-32 parity checksum when embedded
    if (typeof parsed.checksum === 'string' && parsed.checksum.length === 8) {
      const expectedChecksum = computePayloadChecksum(parsed as unknown as Record<string, unknown>);
      if (parsed.checksum !== expectedChecksum) {
        return {
          sectorId,
          sectorName,
          ok: false,
          reason: 'checksum_mismatch',
          detail: `CRC-32 mismatch: embedded=${parsed.checksum}, computed=${expectedChecksum}`,
        };
      }
    }

    return {
      sectorId,
      sectorName,
      ok: true,
      reason: 'ok',
      payload: parsed,
    };
  } catch (err) {
    return {
      sectorId,
      sectorName,
      ok: false,
      reason: 'json_parse_error',
      detail: err instanceof Error ? err.message : 'Invalid JSON payload',
    };
  }
}

/**
 * Pure buffer-level 5-Sector LSB Steganography Encoder.
 * 1. Forces alpha = 255 on ALL pixels before writing LSB bits.
 * 2. Computes perceptual fingerprint (with Blue bit-0 masked).
 * 3. Embeds CRC-32 protected MKSEC2 payload into all 5 disjoint spatial sectors.
 */
export function embedSteganographyBuffer(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  payload: SteganographicPayload,
  useArmor: boolean = true
): { success: boolean; sectorsEmbedded: number; error?: string } {
  try {
    // 1. Force opaque alpha on every pixel before writing LSBs
    flattenAlphaOpaque(data);

    const encoder = new TextEncoder();
    const pFingerprint = computePerceptualFingerprintBuffer(data, width, height);
    const enrichedBase: SteganographicPayload = {
      ...payload,
      magic: 'MKSEC2',
      perceptualFingerprint: pFingerprint,
    };

    let embeddedCount = 0;

    if (useArmor && width >= 200 && height >= 200) {
      for (const sector of STEGO_SECTORS) {
        const sX = sector.startX(width);
        const sY = sector.startY(height);
        const sW = sector.width(width);
        const sH = sector.height(height);

        const sectorPayloadBase: Record<string, unknown> = {
          ...enrichedBase,
          quadrantId: sector.id,
          redundancyCount: STEGO_SECTORS.length,
        };
        const checksum = computePayloadChecksum(sectorPayloadBase);
        const sectorPayload = { ...sectorPayloadBase, checksum };

        const rawString = MAGIC_HEADER_V2 + JSON.stringify(sectorPayload) + TERMINATOR;
        const bytes = encoder.encode(rawString);

        if (embedInRegionBuffer(data, width, sX, sY, sW, sH, bytes)) {
          embeddedCount++;
        }
      }
    }

    // Fallback to single linear stream if armor is disabled or image too small for 5 sectors
    if (embeddedCount === 0) {
      const linearBase: Record<string, unknown> = {
        ...enrichedBase,
        quadrantId: -1,
        redundancyCount: 1,
      };
      const checksum = computePayloadChecksum(linearBase);
      const linearPayload = { ...linearBase, checksum };
      const linearString = MAGIC_HEADER_V2 + JSON.stringify(linearPayload) + TERMINATOR;
      const linearBytes = encoder.encode(linearString);

      const ok = embedInRegionBuffer(data, width, 0, 0, width, Math.min(height, 120), linearBytes);
      if (ok) embeddedCount = 1;
    }

    return { success: embeddedCount > 0, sectorsEmbedded: embeddedCount };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, sectorsEmbedded: 0, error: msg };
  }
}

/**
 * Immediate in-memory round-trip decoder audit executed right after embedLSB().
 * Verifies every sector in-place and exposes exact per-sector failure reasons.
 */
export function runInMemoryRoundTripAudit(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  expectedSectors: number = 5
): RoundTripAuditResult {
  const sectorDiagnostics: SectorDiagnostic[] = [];
  const survivingSectors: number[] = [];
  let recoveredCertId: string | undefined;

  for (const sector of STEGO_SECTORS) {
    const diag = decodeFromRegionWithDiagnostics(
      data,
      width,
      sector.startX(width),
      sector.startY(height),
      sector.width(width),
      sector.height(height),
      sector.id,
      sector.name
    );
    sectorDiagnostics.push(diag);
    if (diag.ok) {
      survivingSectors.push(sector.id);
      if (!recoveredCertId && diag.payload?.certId) {
        recoveredCertId = diag.payload.certId;
      }
    }
  }

  // If 1-sector linear mode was used, verify linear stream too
  if (survivingSectors.length === 0 && expectedSectors === 1) {
    const linearDiag = decodeFromRegionWithDiagnostics(
      data,
      width,
      0,
      0,
      width,
      Math.min(height, 120),
      -1,
      'Linear Stream'
    );
    if (linearDiag.ok) {
      survivingSectors.push(-1);
      recoveredCertId = linearDiag.payload?.certId;
      sectorDiagnostics.push(linearDiag);
    }
  }

  return {
    survivingSectors,
    expectedSectors,
    totalDecoded: survivingSectors.length,
    allPassed: survivingSectors.length >= expectedSectors,
    recoveredCertId,
    sectorDiagnostics,
  };
}
