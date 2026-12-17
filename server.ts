import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_ASPECT_RATIOS = new Set([
  '1:1',
  '2:3',
  '3:2',
  '3:4',
  '4:3',
  '4:5',
  '5:4',
  '9:16',
  '16:9',
]);

// Dedicated v1beta client factory for Nano Banana 3 advanced capabilities (svg_layering).
function getImageBetaClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      timeout: 300_000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

// Lightweight per-IP sliding-window rate limiter for generation endpoint.
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 15;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const prev = rateBuckets.get(ip) ?? [];
  const active = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (active.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(ip, active);
    return false;
  }
  active.push(now);
  rateBuckets.set(ip, active);
  return true;
}

function stripDangerousSvgTags(svg: string): string {
  // Defense-in-depth on the server; client always runs DOMPurify with USE_PROFILES: { svg: true }.
  return svg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
}

function classifyGeminiError(err: unknown): { status: number; code: string; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;

  if (
    statusMatch === 403 ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('API_KEY_INVALID') ||
    (statusMatch === 400 && raw.toLowerCase().includes('api key'))
  ) {
    return {
      status: statusMatch === 400 ? 400 : 403,
      code: 'API_KEY_ERROR',
      message:
        'The Gemini API rejected the key for Nano Banana 3. Please select a valid billing-enabled API key in Settings > Secrets.',
    };
  }

  if (statusMatch === 429 || raw.includes('RESOURCE_EXHAUSTED') || raw.toLowerCase().includes('quota')) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message:
        'Quota was reached or the active key is on the free tier. Nano Banana 3 requires a billing-enabled API key in Settings > Secrets.',
    };
  }

  if (statusMatch === 404 || raw.includes('NOT_FOUND')) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      message:
        'Nano Banana 3 layered SVG endpoint returned not found. Verify that your billing-enabled API key in Settings > Secrets has access to gemini-nano-banana-3.',
    };
  }

  return {
    status: Number.isFinite(statusMatch) && statusMatch >= 400 && statusMatch < 600 ? statusMatch : 502,
    code: 'GENERATION_FAILED',
    message: raw.slice(0, 320) || 'Failed to generate layered SVG from Nano Banana 3.',
  };
}

interface GenerateSvgBody {
  prompt?: unknown;
  aspectRatio?: unknown;
  schemeTitle?: unknown;
  language?: unknown;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/studio/status', (_req: Request, res: Response) => {
    res.json({
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: 'gemini-nano-banana-3',
    });
  });

  app.post('/api/studio/generate-svg', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        code: 'RATE_LIMITED',
        message: 'Too many generation requests. Please wait a few minutes before trying again.',
      });
      return;
    }

    const body = (req.body ?? {}) as GenerateSvgBody;
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const aspectRatio = typeof body.aspectRatio === 'string' ? body.aspectRatio.trim() : '3:4';
    const schemeTitle = typeof body.schemeTitle === 'string' ? body.schemeTitle.trim().slice(0, 180) : '';
    const language = body.language === 'ta' || body.language === 'bilingual' ? body.language : 'en';

    if (prompt.length < 6 || prompt.length > 1500) {
      res.status(400).json({
        code: 'INVALID_PROMPT',
        message: 'Prompt must be between 6 and 1500 characters.',
      });
      return;
    }

    if (!ALLOWED_ASPECT_RATIOS.has(aspectRatio)) {
      res.status(400).json({
        code: 'INVALID_ASPECT_RATIO',
        message: 'Unsupported aspect ratio selected.',
      });
      return;
    }

    const imageBetaAi = getImageBetaClient();
    if (!imageBetaAi) {
      res.status(503).json({
        code: 'MISSING_API_KEY',
        message:
          'No Gemini API key is configured. Add a billing-enabled API key in Settings > Secrets to generate editable layered SVGs with Nano Banana 3.',
      });
      return;
    }

    const langDirective =
      language === 'ta'
        ? 'Use clear, natural Tamil text for visible poster labels.'
        : language === 'bilingual'
          ? 'Include clean bilingual English and Tamil headings with generous spacing.'
          : 'Use crisp, plain English text for all visible poster labels.';

    const contextLine = schemeTitle ? `Government welfare scheme: ${schemeTitle}. ` : '';
    const fullPrompt = [
      `${contextLine}Design a clean, print-ready civic awareness infographic poster as a layered editable vector SVG.`,
      'Organize artwork into clean semantic <g> layers (background, geometric accents, header banner, main headline & text, icons/illustration, footer & helpline).',
      'Keep typography sharp using editable <text> elements with high contrast and calm institutional styling.',
      langDirective,
      `User brief: ${prompt}`,
    ].join(' ');

    try {
      const interaction = await imageBetaAi.interactions.create(
        {
          model: 'gemini-nano-banana-3',
          input: fullPrompt,
          store: false,
          response_format: {
            type: 'image',
            aspect_ratio: aspectRatio as
              | '1:1'
              | '2:3'
              | '3:2'
              | '3:4'
              | '4:3'
              | '4:5'
              | '5:4'
              | '9:16'
              | '16:9',
          },
          generation_config: {
            image_config: {
              task: 'svg_layering',
            },
            thinking_level: 'medium',
          },
        },
        { timeout: 300_000 },
      );

      let svgContent = '';
      let previewDataUrl: string | null = null;

      for (const step of interaction.steps ?? []) {
        if (step.type !== 'model_output') continue;
        for (const block of step.content ?? []) {
          if (block.type === 'image' && block.data) {
            const mime = (block.mime_type || '').toLowerCase();
            if (mime === 'image/svg+xml') {
              svgContent = Buffer.from(block.data, 'base64').toString('utf-8');
            } else if (!previewDataUrl && (mime === 'image/png' || mime === 'image/jpeg' || mime === 'image/webp')) {
              previewDataUrl = `data:${mime};base64,${block.data}`;
            }
          }
        }
      }

      if (!svgContent && interaction.output_image?.data) {
        const mime = (interaction.output_image.mime_type || '').toLowerCase();
        if (mime === 'image/svg+xml') {
          svgContent = Buffer.from(interaction.output_image.data, 'base64').toString('utf-8');
        } else if (!previewDataUrl && mime.startsWith('image/')) {
          previewDataUrl = `data:${mime};base64,${interaction.output_image.data}`;
        }
      }

      if (!svgContent || !svgContent.includes('<svg')) {
        res.status(502).json({
          code: 'NO_SVG_RETURNED',
          message: `Nano Banana 3 completed without returning an SVG layer block (status: ${interaction.status ?? 'unknown'}). Please try again.`,
        });
        return;
      }

      if (Buffer.byteLength(svgContent, 'utf-8') > 2 * 1024 * 1024) {
        res.status(413).json({
          code: 'SVG_TOO_LARGE',
          message: 'The generated SVG exceeded the 2 MB editor size limit.',
        });
        return;
      }

      const cleanedSvg = stripDangerousSvgTags(svgContent);
      res.json({
        svg: cleanedSvg,
        previewDataUrl,
        model: 'gemini-nano-banana-3',
      });
    } catch (err) {
      const mapped = classifyGeminiError(err);
      console.error('Nano Banana 3 SVG generation error:', mapped.code, mapped.message);
      res.status(mapped.status).json(mapped);
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ code: 'NOT_FOUND', message: 'API route not found.' });
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    app.use(async (req: Request, res: Response, next) => {
      if (req.originalUrl.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        let html = fs.readFileSync(indexPath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Scheme Finder running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
