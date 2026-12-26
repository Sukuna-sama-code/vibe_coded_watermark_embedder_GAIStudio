import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, type Part } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '25mb' }));

// Vertex AI / Gemini platform client (uses local ADC or Cloud Run IAM)
const project = process.env.GOOGLE_CLOUD_PROJECT;
if (!project) {
  console.warn('Warning: GOOGLE_CLOUD_PROJECT is not set in .env');
}
const ai = new GoogleGenAI({
  enterprise: true,
  project,
  location: process.env.GOOGLE_CLOUD_LOCATION || 'global',
});

const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-lite-image';
const MAX_PROMPT_LENGTH = 2000;
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/heic',
  'image/heif',
]);

function sanitizeErrorMessage(err: unknown): string {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : 'Vertex AI image request failed';
  return raw
    .replace(/data:[^;\s]+;base64,[A-Za-z0-9+/=\s]+/gi, 'data:[base64-redacted]')
    .replace(/[A-Za-z0-9+/=]{128,}/g, '[base64-redacted]')
    .slice(0, 600);
}

function classifyVertexError(err: unknown, safeMessage: string): {
  statusCode: number;
  hint?: string;
} {
  const errObj = typeof err === 'object' && err !== null ? (err as Record<string, unknown>) : {};
  const rawStatus =
    typeof errObj.status === 'number'
      ? errObj.status
      : typeof errObj.code === 'number'
        ? errObj.code
        : undefined;

  const adcPattern =
    /could not load the default credentials|application-default|invalid_grant|reauth|refresherror|token has been expired or revoked|unauthenticated|unable to authenticate|credentials/i;
  if (rawStatus === 401 || adcPattern.test(safeMessage)) {
    return {
      statusCode: rawStatus === 403 ? 403 : 401,
      hint: 'Local Google Cloud ADC credentials may be missing or expired. Run `gcloud auth application-default login` in your terminal and retry.',
    };
  }

  if (rawStatus === 403 || /permission_denied|permission denied|forbidden/i.test(safeMessage)) {
    return {
      statusCode: 403,
      hint: 'Verify that the Vertex AI API is enabled for GOOGLE_CLOUD_PROJECT and your ADC identity has `roles/aiplatform.user` (or refresh via `gcloud auth application-default login`).',
    };
  }

  if (rawStatus === 429 || /resource_exhausted|quota|rate limit/i.test(safeMessage)) {
    return { statusCode: 429 };
  }

  if (rawStatus === 400 || /invalid_argument/i.test(safeMessage)) {
    return { statusCode: 400 };
  }

  if (typeof rawStatus === 'number' && rawStatus >= 400 && rawStatus <= 599) {
    return { statusCode: rawStatus };
  }

  return { statusCode: 500 };
}

// Health check endpoints for Cloud Run liveness and readiness probes
app.get(['/health', '/api/health'], (_req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

// Image generation & adversarial editing endpoint powered by gemini-3.1-flash-lite-image
app.post('/api/gemini/image', async (req, res) => {
  try {
    const { prompt, imageBase64, mimeType } = req.body ?? {};

    if (typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ error: 'A non-empty string `prompt` is required.' });
      return;
    }

    const trimmedPrompt = prompt.trim();
    if (trimmedPrompt.length > MAX_PROMPT_LENGTH) {
      res.status(400).json({
        error: `Prompt exceeds maximum length of ${MAX_PROMPT_LENGTH} characters (received ${trimmedPrompt.length}).`,
      });
      return;
    }

    const parts: Part[] = [];

    if (imageBase64 !== undefined && imageBase64 !== null) {
      if (typeof imageBase64 !== 'string') {
        res.status(400).json({ error: '`imageBase64` must be a base64 string or data URL.' });
        return;
      }

      const trimmedImage = imageBase64.trim();
      if (trimmedImage.length > 0) {
        const providedMime =
          typeof mimeType === 'string' && mimeType.trim()
            ? mimeType.trim().toLowerCase()
            : '';

        if (providedMime && !ALLOWED_IMAGE_MIME_TYPES.has(providedMime)) {
          res.status(400).json({
            error: `Unsupported mimeType "${providedMime}". Allowed types: ${Array.from(ALLOWED_IMAGE_MIME_TYPES).join(', ')}.`,
          });
          return;
        }

        let resolvedMime = providedMime;
        let resolvedData = '';

        if (trimmedImage.startsWith('data:')) {
          const commaIdx = trimmedImage.indexOf(',');
          const header = commaIdx !== -1 ? trimmedImage.slice(5, commaIdx) : '';
          const semiIdx = header.indexOf(';');
          const encodingTag = semiIdx !== -1 ? header.slice(semiIdx + 1).trim().toLowerCase() : '';

          if (commaIdx === -1 || semiIdx === -1 || encodingTag !== 'base64') {
            res.status(400).json({
              error: 'Invalid data URL format; expected `data:<mimeType>;base64,<payload>`.',
            });
            return;
          }

          const dataUrlMime = header.slice(0, semiIdx).trim().toLowerCase();
          if (!ALLOWED_IMAGE_MIME_TYPES.has(dataUrlMime)) {
            res.status(400).json({
              error: `Unsupported data URL MIME type "${dataUrlMime}". Allowed types: ${Array.from(ALLOWED_IMAGE_MIME_TYPES).join(', ')}.`,
            });
            return;
          }

          resolvedMime = dataUrlMime;
          resolvedData = trimmedImage.slice(commaIdx + 1).replace(/\s+/g, '');
        } else {
          resolvedData = trimmedImage.replace(/\s+/g, '');
        }

        if (!resolvedMime || !ALLOWED_IMAGE_MIME_TYPES.has(resolvedMime)) {
          res.status(400).json({
            error: `A valid \`mimeType\` is required when \`imageBase64\` is provided. Allowed types: ${Array.from(ALLOWED_IMAGE_MIME_TYPES).join(', ')}.`,
          });
          return;
        }

        if (!resolvedData) {
          res.status(400).json({ error: '`imageBase64` payload is empty.' });
          return;
        }

        parts.push({
          inlineData: {
            mimeType: resolvedMime,
            data: resolvedData,
          },
        });
      }
    }

    if (!project) {
      res.status(500).json({
        error: 'GOOGLE_CLOUD_PROJECT is not set in .env on the local server.',
      });
      return;
    }

    parts.push({ text: trimmedPrompt });

    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: [{ role: 'user', parts }],
      config: {
        responseModalities: ['IMAGE', 'TEXT'],
      },
    });

    const candidate = response.candidates?.[0];
    const finishReason =
      candidate?.finishReason ?? response.promptFeedback?.blockReason ?? null;
    const candidateParts = candidate?.content?.parts ?? [];
    const imagePart = candidateParts.find((p) => p.inlineData?.data);
    const textOutput = candidateParts
      .filter((p) => typeof p.text === 'string' && p.text)
      .map((p) => p.text)
      .join('\n')
      .trim();

    const outBase64 = imagePart?.inlineData?.data;
    if (!outBase64) {
      const reasonLabel = finishReason ? String(finishReason) : 'NO_IMAGE_RETURNED';
      const detail = textOutput
        ? `Vertex AI returned no inline image (${reasonLabel}): ${textOutput}`
        : `Vertex AI returned no inline image (finishReason: ${reasonLabel}). The output may have been blocked by safety filters or produced a text-only response.`;
      res.status(422).json({
        error: detail,
        model: IMAGE_MODEL,
        finishReason: reasonLabel,
        text: textOutput || null,
      });
      return;
    }

    const outMime = imagePart.inlineData?.mimeType || 'image/jpeg';

    res.json({
      model: IMAGE_MODEL,
      imageBase64: outBase64,
      mimeType: outMime,
      dataUrl: `data:${outMime};base64,${outBase64}`,
      text: textOutput,
    });
  } catch (err: unknown) {
    const safeMessage = sanitizeErrorMessage(err);
    const { statusCode, hint } = classifyVertexError(err, safeMessage);
    console.error(`[Vertex Image API] HTTP ${statusCode}: ${safeMessage}`);
    res.status(statusCode).json({
      error: hint ? `${safeMessage} (${hint})` : safeMessage,
      ...(hint ? { hint } : {}),
    });
  }
});

// Prevent unhandled errors from crashing the dev server process
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});

async function startServer() {
  const distPath = path.join(__dirname, 'dist');
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction && fs.existsSync(distPath)) {
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const publicPath = path.join(__dirname, 'public');
    if (fs.existsSync(publicPath)) {
      app.use(express.static(publicPath));
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT} (mode: ${isProduction ? 'production' : 'development'})`);
  });

  // Graceful termination for Cloud Run container lifecycle
  process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(() => {
      console.log('HTTP server closed cleanly');
      process.exit(0);
    });
  });
}

startServer();
