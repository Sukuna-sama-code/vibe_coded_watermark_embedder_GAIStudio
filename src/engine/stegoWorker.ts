/**
 * Dedicated Background Web Worker for Pixel-Level Anti-AI Poisoning
 * and 5-Sector LSB Steganography.
 *
 * Strictly shares sector math, alpha flattening, CRC-32 checksum, and
 * immediate in-memory round-trip verification via stegoCodec.ts so worker
 * encoding has 100% bit-level parity with stegoEngine.ts decoding.
 */

import {
  embedSteganographyBuffer,
  flattenAlphaOpaque,
  runInMemoryRoundTripAudit,
} from './stegoCodec';

function applyPoisonBuffer(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  epsilon: number,
  intensity: 'subtle' | 'balanced' | 'strong' | 'maximum'
): void {
  let eps = Math.min(12, Math.max(1, epsilon));
  if (intensity === 'subtle') eps = 2;
  else if (intensity === 'balanced') eps = 4;
  else if (intensity === 'strong') eps = 7;
  else if (intensity === 'maximum') eps = 11;

  const freq1 = 0.28;
  const freq2 = 0.53;
  const freq3 = 0.89;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;

      const waveR = Math.sin(x * freq1 + y * freq2) * Math.cos(x * freq3);
      const waveG = Math.sin((x + 15) * freq2 + (y - 10) * freq1) * Math.cos(y * freq3);
      const waveB = Math.sin((x - 8) * freq3 + (y + 12) * freq2) * Math.cos((x + y) * freq1);

      const hashVal = ((x * 374761393 + y * 668265263) ^ 0x5bf03635) & 0xff;
      const jitter = (hashVal / 255 - 0.5) * 0.4;

      const deltaR = Math.round(Math.max(-eps, Math.min(eps, (waveR + jitter) * eps)));
      const deltaG = Math.round(Math.max(-eps, Math.min(eps, (waveG + jitter) * eps)));
      const deltaB = Math.round(Math.max(-eps, Math.min(eps, (waveB + jitter) * eps)));

      data[idx] = Math.max(0, Math.min(255, data[idx] + deltaR));
      data[idx + 1] = Math.max(0, Math.min(255, data[idx + 1] + deltaG));
      const currentBlueLsb = data[idx + 2] & 1;
      const perturbedBlue = Math.max(0, Math.min(255, data[idx + 2] + deltaB));
      data[idx + 2] = (perturbedBlue & 0xfe) | currentBlueLsb;
      data[idx + 3] = 255;
    }
  }
}

self.onmessage = (e: MessageEvent) => {
  const {
    jobId,
    buffer,
    width,
    height,
    enableAntiAiPoisoning,
    antiAiPoisonEpsilon,
    antiAiPoisonIntensity,
    embedStego,
    payload,
    useArmor,
  } = e.data;

  const startTime = performance.now();
  const data = new Uint8ClampedArray(buffer);

  // Strict render order:
  // 1. Anti-AI Erasure Poisoning (epsilon = 4 balanced) runs BEFORE LSB steganography
  if (enableAntiAiPoisoning) {
    applyPoisonBuffer(
      data,
      width,
      height,
      antiAiPoisonEpsilon || 4,
      antiAiPoisonIntensity || 'balanced'
    );
  }

  // 2. Force alpha = 255 on ALL pixels before LSB write
  flattenAlphaOpaque(data);

  // 3. 5-Sector LSB Steganography is the ABSOLUTE FINAL pixel write
  let sectorsEmbedded = 0;
  let roundTrip = null;

  if (embedStego && payload) {
    const embedRes = embedSteganographyBuffer(data, width, height, payload, useArmor !== false);
    const expected = useArmor !== false && width >= 200 && height >= 200 ? 5 : 1;
    roundTrip = runInMemoryRoundTripAudit(data, width, height, expected);
    sectorsEmbedded = roundTrip.totalDecoded;
    if (!embedRes.success) {
      sectorsEmbedded = 0;
    }
  }

  const durationMs = Math.max(0.1, Number((performance.now() - startTime).toFixed(2)));

  (self as unknown as Worker).postMessage(
    {
      jobId,
      buffer: data.buffer,
      width,
      height,
      sectorsEmbedded,
      roundTrip,
      durationMs,
    },
    [data.buffer]
  );
};
