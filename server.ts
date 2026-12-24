import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL = 'gemini-helium';

const ALLOWED_TOPICS = new Set([
  'C & C++ Programming',
  'Calculus',
  'Differential Equations',
  'Digital Logic',
  'Computer Architecture',
  'Electronics & Circuits',
  'Embedded Systems',
  'Engineering Mathematics',
  'General CpE Study Help',
]);

const ALLOWED_MODES = new Set([
  'Concept explanation',
  'Practice problems',
  'Programming assistance',
  'Step-by-step tutorial',
  'Quiz generation',
  'Study recommendations',
]);

const app = express();
app.use(express.json({ limit: '100kb' }));

// Simple per-IP in-memory rate limit (25 requests / minute)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (bucket.count >= 25) return false;
  bucket.count += 1;
  return true;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

app.get('/api/ai/status', (_req, res) => {
  res.json({
    configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    model: MODEL,
  });
});

app.post('/api/ai/study', async (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || 'local';
  if (!checkRateLimit(ip)) {
    res.status(429).json({
      error: 'Too many study requests. Please wait a minute and try again.',
    });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI study service is not configured on this server (missing GEMINI_API_KEY environment variable). Add the key in your runtime environment secrets to enable live tutoring.',
      code: 'NOT_CONFIGURED',
    });
    return;
  }

  const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
  const topic = typeof req.body?.topic === 'string' && ALLOWED_TOPICS.has(req.body.topic)
    ? req.body.topic
    : 'General CpE Study Help';
  const mode = typeof req.body?.mode === 'string' && ALLOWED_MODES.has(req.body.mode)
    ? req.body.mode
    : 'Concept explanation';
  const academicContext = typeof req.body?.academicContext === 'string'
    ? req.body.academicContext.slice(0, 1200)
    : '';
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];

  if (!rawPrompt || rawPrompt.length < 2) {
    res.status(400).json({ error: 'Please enter a study question or topic prompt.' });
    return;
  }
  if (rawPrompt.length > 4000) {
    res.status(400).json({ error: 'Prompt is too long (maximum 4,000 characters).' });
    return;
  }

  const safeHistoryText = history
    .filter(
      (item: unknown): item is { role: 'user' | 'assistant'; content: string } =>
        Boolean(item) &&
        typeof item === 'object' &&
        ((item as { role?: unknown }).role === 'user' || (item as { role?: unknown }).role === 'assistant') &&
        typeof (item as { content?: unknown }).content === 'string',
    )
    .map((item: { role: 'user' | 'assistant'; content: string }) => `${item.role === 'user' ? 'Student' : 'Tutor'}: ${item.content.slice(0, 1200)}`)
    .join('\n\n');

  const systemInstruction = [
    'You are a knowledgeable, patient Computer Engineering (BSCpE) tutor for Southern Leyte State University (SLSU) students.',
    `Focus topic: ${topic}.`,
    `Study mode: ${mode}.`,
    'Rules:',
    '- Give clear, rigorous, step-by-step explanations grounded in engineering fundamentals.',
    '- When writing C/C++, Verilog, or 8086 assembly, provide clean, well-commented, correct code.',
    '- For math and circuits, explicitly show formulas, units, and intermediate steps.',
    '- For quizzes/practice problems, include answers and brief solution outlines at the end.',
    '- Never fabricate SLSU official university policies, registrar rules, or student grades.',
    '- Keep formatting concise and readable with clear headings and bullet points.',
  ].join('\n');

  const promptParts = [];
  if (academicContext) {
    promptParts.push(`Student-shared academic context (optional reference only):\n${academicContext}`);
  }
  if (safeHistoryText) {
    promptParts.push(`Recent conversation:\n${safeHistoryText}`);
  }
  promptParts.push(`Student request (${topic} · ${mode}):\n${rawPrompt}`);

  try {
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: promptParts.join('\n\n---\n\n'),
      system_instruction: systemInstruction,
      store: false,
    });
    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: 'The AI tutor returned an empty response. Please try rephrasing your question.' });
      return;
    }
    res.json({ reply: text, model: MODEL });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error while contacting the AI tutor.';
    console.error('[AI Study Error]', message);
    res.status(502).json({
      error: `AI tutor request failed: ${message}`,
    });
  }
});

// Serves an honest, self-contained HTML snapshot download when dist/index.html exists
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, mode: process.env.NODE_ENV || 'development' });
});

async function start() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SLSU CpE Academic OS server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
