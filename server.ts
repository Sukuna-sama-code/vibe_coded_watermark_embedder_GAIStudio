import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '25mb' }));

// Health check endpoints for Cloud Run liveness and readiness probes
app.get(['/health', '/api/health'], (_req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

// Shared Gemini client with telemetry header
function getAiClient() {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY || '',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Utility: Strip markdown syntax (hashes, asterisks, bullets, backticks) for clean, natural speech and prose
function cleanPlainSpeechText(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/\*\*(.*?)\*\*/g, '$1') // remove **bold**
    .replace(/\*(.*?)\*/g, '$1') // remove *italic*
    .replace(/__(.*?)__/g, '$1') // remove __bold__
    .replace(/_(.*?)_/g, '$1') // remove _italic_
    .replace(/^#{1,6}\s+/gm, '') // remove # header marks
    .replace(/^[\*\-\+]\s+/gm, '') // remove bullet points
    .replace(/`{1,3}[^`]*`{1,3}/g, '') // remove code blocks
    .replace(/\[(.*?)\]\(.*?\)/g, '$1') // replace markdown links with title
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Endpoint 1: Multi-turn Chatbot with role selection
app.post('/api/gemini/chat', async (req, res) => {
  try {
    const { messages, role, model } = req.body;
    let systemInstruction =
      'You are a specialized AI assistant inside MarkSecure Studio, an enterprise media watermarking and forensic authenticity suite. FORMATTING RULE: Write in natural, clear, conversational human prose. DO NOT use markdown symbols such as asterisks (**bold**, *italic*), hashes (#, ##, ### headers), backticks, bullet asterisks (* or -), or numbered brackets. Provide smooth, well-written paragraphs in a normal, clean way without formatting clutter.';
    if (role === 'forensic') {
      systemInstruction +=
        ' You are an expert Forensic & Steganography Analyst. You specialize in LSB bitstream decoding, cryptographic hashes (SHA-256), tamper verification, image forgery forensics, and digital authenticity proof.';
    } else if (role === 'legal') {
      systemInstruction +=
        ' You are a Copyright & Intellectual Property Legal Advisor. You advise on digital asset rights, C2PA content provenance standards, legal protection of certificates/photos/videos, and proof of origin.';
    } else if (role === 'creative') {
      systemInstruction +=
        ' You are a Creative Watermark & Branding Designer. You help users craft subtle, professional watermarks, typography, brand logo placement, and non-intrusive copyright marks.';
    } else {
      systemInstruction +=
        ' You help users navigate watermarking workflows, batch processing, video animations, and forensic audit reports.';
    }

    const selectedModel =
      model === 'gemini-3.1-flash-lite'
        ? 'gemini-3.1-flash-lite'
        : 'gemini-3.5-flash';

    const formattedContents = (messages || []).map((m: any) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }));

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: selectedModel,
      contents: formattedContents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    const plainText = cleanPlainSpeechText(response.text || '');
    res.json({ text: plainText });
  } catch (err: any) {
    console.error('Chat error:', err);
    res.status(500).json({ error: err.message || 'Chat generation failed' });
  }
});

// Endpoint 2: Google Search Grounding with gemini-3.5-flash
app.post('/api/gemini/search', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction:
          'You are an intelligent research assistant equipped with Google Search Grounding. Provide up-to-date, accurate answers with citations when relevant.',
        tools: [{ googleSearch: {} }],
      },
    });

    const candidate = response.candidates?.[0];
    const groundingMetadata = candidate?.groundingMetadata;

    res.json({
      text: response.text,
      groundingChunks: groundingMetadata?.groundingChunks || [],
      webSearchQueries: groundingMetadata?.webSearchQueries || [],
    });
  } catch (err: any) {
    console.error('Search grounding error:', err);
    res.status(500).json({ error: err.message || 'Search grounding failed' });
  }
});

// Endpoint 3: Voice / TTS Assistant with gemini-3.8-flash-lite-tts
app.post('/api/gemini/voice', async (req, res) => {
  try {
    const { text, voiceName } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const cleanSpeech = cleanPlainSpeechText(text);

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [{ text: cleanSpeech }],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName || 'Kore' },
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return res.status(500).json({ error: 'Failed to generate voice audio' });
    }

    res.json({ audioBase64: base64Audio });
  } catch (err: any) {
    console.error('Voice error:', err);
    res.status(500).json({ error: err.message || 'Voice synthesis failed' });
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
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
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

