import { spawn } from 'child_process';
import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';
import ffmpegStatic from 'ffmpeg-static';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import os from 'os';
import path from 'path';

dotenv.config();

const FFMPEG_BIN =
  typeof ffmpegStatic === 'string' && ffmpegStatic.trim() && fs.existsSync(ffmpegStatic)
    ? ffmpegStatic
    : 'ffmpeg';

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_APP_URL = (process.env.PUBLIC_APP_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');

// Shared Gemini text/reasoning client (server-side only)
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        timeout: 20000,
        retryOptions: { attempts: 1 },
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    })
  : null;

// Dedicated Gemini client with longer timeout for image/PDF play import analysis
const mediaImportAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        timeout: 45000,
        retryOptions: { attempts: 1 },
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    })
  : null;

// Lightweight in-memory sliding-window rate limiter for media imports (per IP/user)
const IMPORT_MEDIA_WINDOW_MS = 10 * 60 * 1000;
const IMPORT_MEDIA_MAX_REQUESTS = 8;
const importMediaBuckets = new Map<string, number[]>();

function checkImportMediaRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const prev = importMediaBuckets.get(key) || [];
  const active = prev.filter((ts) => now - ts < IMPORT_MEDIA_WINDOW_MS);
  if (active.length >= IMPORT_MEDIA_MAX_REQUESTS) {
    const oldest = active[0];
    const retryAfterSec = Math.max(1, Math.ceil((IMPORT_MEDIA_WINDOW_MS - (now - oldest)) / 1000));
    importMediaBuckets.set(key, active);
    return { allowed: false, retryAfterSec };
  }
  active.push(now);
  importMediaBuckets.set(key, active);
  if (importMediaBuckets.size > 500) {
    for (const [k, list] of importMediaBuckets.entries()) {
      const fresh = list.filter((ts) => now - ts < IMPORT_MEDIA_WINDOW_MS);
      if (fresh.length === 0) importMediaBuckets.delete(k);
      else importMediaBuckets.set(k, fresh);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

function detectMediaMime(buf: Buffer): 'image/png' | 'image/jpeg' | 'image/webp' | 'application/pdf' | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // WEBP: "RIFF"...."WEBP"
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  // PDF: "%PDF-"
  if (buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }
  return null;
}

// Dedicated v1beta client for Gemini TTS (SDK >=3.0 defaults to v1 where TTS models return 404)
const audioAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    })
  : null;

const ALLOWED_TTS_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);

function wrapPcmAsWavIfNeeded(buf: Buffer, mimeType?: string, sampleRate = 24000, channels = 1): Buffer {
  if (buf.length >= 4 && buf.subarray(0, 4).toString('ascii') === 'RIFF') {
    return buf;
  }
  const mt = String(mimeType || '').toLowerCase();
  if (mt && !mt.includes('l16') && !mt.includes('pcm')) {
    return buf;
  }
  const bitsPerSample = 16;
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + buf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(buf.length, 40);
  return Buffer.concat([header, buf]);
}

function sanitizeAudioFilename(raw: unknown): string {
  const cleaned = String(raw || 'jugada-tactika')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${cleaned || 'jugada-tactika'}-audio.mp4`;
}

async function transcodeWavToMp4(wavBuffer: Buffer): Promise<Buffer> {
  const tmpOutPath = path.join(os.tmpdir(), `tactika-audio-${crypto.randomUUID()}.mp4`);
  try {
    await new Promise<void>((resolve, reject) => {
      const child = spawn(
        FFMPEG_BIN,
        [
          '-hide_banner',
          '-loglevel',
          'error',
          '-f',
          'wav',
          '-i',
          'pipe:0',
          '-vn',
          '-c:a',
          'aac',
          '-b:a',
          '128k',
          '-ac',
          '1',
          '-ar',
          '24000',
          '-movflags',
          '+faststart',
          '-f',
          'mp4',
          '-y',
          tmpOutPath
        ],
        { stdio: ['pipe', 'ignore', 'pipe'] }
      );

      let stderrText = '';
      child.stderr.on('data', (chunk: Buffer) => {
        if (stderrText.length < 2000) {
          stderrText += chunk.toString('utf8');
        }
      });

      child.on('error', (err) => {
        reject(err);
      });

      child.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`ffmpeg exited with code ${code}: ${stderrText.trim() || 'unknown error'}`));
        }
      });

      child.stdin.on('error', () => {
        // handled by close/error event
      });
      child.stdin.end(wavBuffer);
    });

    return await fs.promises.readFile(tmpOutPath);
  } finally {
    await fs.promises.unlink(tmpOutPath).catch(() => {});
  }
}

function sanitizeVideoFilename(raw: unknown): string {
  const cleaned = String(raw || 'jugada-tactika')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${cleaned || 'jugada-tactika'}-video.mp4`;
}

function runFfmpegArgs(args: string[]): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(FFMPEG_BIN, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderrText = '';
    child.stderr.on('data', (chunk: Buffer) => {
      if (stderrText.length < 3000) {
        stderrText += chunk.toString('utf8');
      }
    });
    child.on('error', (err) => reject(err));
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`ffmpeg exited with code ${code}: ${stderrText.trim() || 'unknown error'}`));
      }
    });
  });
}

async function synthesizeSpeechWav(script: string, voice: string): Promise<Buffer | null> {
  if (!audioAi || !(process.env.GEMINI_API_KEY || '').trim()) {
    return null;
  }
  const cappedScript = script.trim().slice(0, 2800);
  if (!cappedScript) return null;
  const selectedVoice = ALLOWED_TTS_VOICES.has(voice) ? voice : 'Charon';
  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'text',
        text: cappedScript,
        annotations: [
          {
            type: 'speech_metadata',
            style: 'Clear, articulate Spanish sports coach explaining tactical play steps at steady pace'
          }
        ]
      }
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: 'es-419',
          voice: selectedVoice
        }
      ]
    },
    store: false
  });
  const audio = interaction.output_audio;
  if (!audio?.data) return null;
  const rawBuffer = Buffer.from(audio.data, 'base64');
  return wrapPcmAsWavIfNeeded(
    rawBuffer,
    audio.mime_type,
    audio.sample_rate || 24000,
    audio.channels || 1
  );
}

interface IncomingVideoFrame {
  dataUrl: string;
  durationSec: number;
}

async function transcodeFramesToMp4(
  frames: IncomingVideoFrame[],
  wavBuffer: Buffer | null
): Promise<Buffer> {
  const workDir = path.join(os.tmpdir(), `tactika-video-${crypto.randomUUID()}`);
  await fs.promises.mkdir(workDir, { recursive: true });
  const listPath = path.join(workDir, 'frames.ffconcat');
  const outPath = path.join(workDir, 'out.mp4');
  const audioPath = path.join(workDir, 'voice.wav');

  try {
    const manifestLines: string[] = ['ffconcat version 1.0'];
    let lastFramePath = '';
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const commaIdx = f.dataUrl.indexOf(',');
      const b64 = commaIdx >= 0 ? f.dataUrl.slice(commaIdx + 1) : f.dataUrl;
      const ext = f.dataUrl.startsWith('data:image/png') ? 'png' : 'jpg';
      const framePath = path.join(workDir, `f_${String(i).padStart(4, '0')}.${ext}`);
      await fs.promises.writeFile(framePath, Buffer.from(b64, 'base64'));
      lastFramePath = framePath;
      const dur = Math.max(0.05, Math.min(8, Number(f.durationSec) || 0.25));
      manifestLines.push(`file '${framePath.replace(/'/g, "'\\''")}'`);
      manifestLines.push(`duration ${dur.toFixed(3)}`);
    }
    if (lastFramePath) {
      // Repeat last frame so ffmpeg concat demuxer respects the final duration
      manifestLines.push(`file '${lastFramePath.replace(/'/g, "'\\''")}'`);
    }
    await fs.promises.writeFile(listPath, manifestLines.join('\n') + '\n', 'utf8');

    const args: string[] = [
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      listPath
    ];

    if (wavBuffer && wavBuffer.length > 0) {
      await fs.promises.writeFile(audioPath, wavBuffer);
      args.push('-i', audioPath);
    }

    args.push(
      '-vf',
      'pad=ceil(iw/2)*2:ceil(ih/2)*2,format=yuv420p',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '26',
      '-r',
      '24',
      '-pix_fmt',
      'yuv420p'
    );

    if (wavBuffer && wavBuffer.length > 0) {
      args.push('-c:a', 'aac', '-b:a', '128k', '-ac', '1', '-ar', '24000');
    } else {
      args.push('-an');
    }

    args.push('-movflags', '+faststart', '-y', outPath);

    await runFfmpegArgs(args);
    return await fs.promises.readFile(outPath);
  } finally {
    await fs.promises.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

interface BillingPlanMeta {
  id: 'pro' | 'club';
  name: string;
  usdMonthly: number;
  usdAnnualMonthly: number;
  arsMonthly: number;
  arsAnnualMonthly: number;
  maxCoaches: number;
}

const BILLING_PLANS: Record<'pro' | 'club', BillingPlanMeta> = {
  pro: {
    id: 'pro',
    name: 'Táctika Entrenador Pro',
    usdMonthly: 14,
    usdAnnualMonthly: 11,
    arsMonthly: 17900,
    arsAnnualMonthly: 14300,
    maxCoaches: 1
  },
  club: {
    id: 'club',
    name: 'Táctika Club & Staff',
    usdMonthly: 39,
    usdAnnualMonthly: 31,
    arsMonthly: 49900,
    arsAnnualMonthly: 39900,
    maxCoaches: 8
  }
};

function readFirebaseWebApiKey(): string {
  if (process.env.FIREBASE_WEB_API_KEY) {
    return process.env.FIREBASE_WEB_API_KEY.trim();
  }
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
      if (parsed && typeof parsed.apiKey === 'string') {
        return parsed.apiKey.trim();
      }
    }
  } catch {
    // ignore missing config
  }
  return '';
}

async function verifyFirebaseBearerToken(authHeader: string | undefined): Promise<VerifiedFirebaseUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;

  const apiKey = readFirebaseWebApiKey();
  if (!apiKey) return null;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = Array.isArray(data.users) ? data.users[0] : undefined;
    if (!user || !user.localId) return null;
    return {
      uid: user.localId,
      email: user.email || '',
      emailVerified: Boolean(user.emailVerified)
    };
  } catch {
    return null;
  }
}

function timingSafeHexEqual(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    if (bufA.length === 0 || bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

function verifyStripeSignature(rawBody: Buffer, sigHeader: string | undefined, secret: string): boolean {
  if (!sigHeader || !secret) return false;
  const parts = sigHeader.split(',');
  let timestamp = '';
  const signatures: string[] = [];
  for (const part of parts) {
    const [k, v] = part.split('=');
    if (k === 't' && v) timestamp = v.trim();
    if (k === 'v1' && v) signatures.push(v.trim());
  }
  if (!timestamp || signatures.length === 0) return false;
  const signedPayload = `${timestamp}.${rawBody.toString('utf8')}`;
  const expected = crypto.createHmac('sha256', secret).update(signedPayload).digest('hex');
  return signatures.some((sig) => timingSafeHexEqual(expected, sig));
}

function verifyMercadoPagoSignature(req: Request, secret: string): boolean {
  if (!secret) return false;
  const sigHeader = String(req.headers['x-signature'] || '');
  const reqId = String(req.headers['x-request-id'] || '');
  const dataId = String((req.query && (req.query['data.id'] || req.query.id)) || '');
  if (!sigHeader) return false;

  let ts = '';
  let v1 = '';
  for (const segment of sigHeader.split(',')) {
    const [k, v] = segment.split('=');
    if (k && v) {
      if (k.trim() === 'ts') ts = v.trim();
      if (k.trim() === 'v1') v1 = v.trim();
    }
  }
  if (!ts || !v1) return false;
  const manifest = `id:${dataId};request-id:${reqId};ts:${ts};`;
  const expected = crypto.createHmac('sha256', secret).update(manifest).digest('hex');
  return timingSafeHexEqual(expected, v1);
}

async function createMercadoPagoCheckout(
  user: VerifiedFirebaseUser,
  planMeta: BillingPlanMeta,
  cadence: 'monthly' | 'annual'
): Promise<{ checkoutUrl: string } | { error: string; status: number }> {
  const token = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
  if (!token) {
    return {
      status: 501,
      error:
        'Configurá MERCADOPAGO_ACCESS_TOKEN en tu archivo .env para habilitar el débito mensual automático con Mercado Pago.'
    };
  }

  const amount = cadence === 'annual' ? planMeta.arsAnnualMonthly * 12 : planMeta.arsMonthly;
  const frequency = cadence === 'annual' ? 12 : 1;

  const resp = await fetch('https://api.mercadopago.com/preapproval', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      reason: `${planMeta.name} (${cadence === 'annual' ? 'Anual' : 'Mensual'})`,
      external_reference: `${user.uid}:${planMeta.id}`,
      payer_email: user.email || undefined,
      auto_recurring: {
        frequency,
        frequency_type: 'months',
        transaction_amount: amount,
        currency_id: 'ARS'
      },
      back_url: `${PUBLIC_APP_URL}/?billing=mercadopago_return`
    })
  });

  const data = (await resp.json().catch(() => ({}))) as { init_point?: string; message?: string };
  if (!resp.ok || !data.init_point) {
    return {
      status: 502,
      error: data.message || 'Mercado Pago rechazó la creación de la suscripción.'
    };
  }
  return { checkoutUrl: data.init_point };
}

async function createStripeCheckout(
  user: VerifiedFirebaseUser,
  planMeta: BillingPlanMeta,
  cadence: 'monthly' | 'annual'
): Promise<{ checkoutUrl: string } | { error: string; status: number }> {
  const secretKey = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!secretKey) {
    return {
      status: 501,
      error: 'Configurá STRIPE_SECRET_KEY en tu archivo .env para habilitar suscripciones internacionales con tarjeta.'
    };
  }

  const unitAmountCents =
    (cadence === 'annual' ? planMeta.usdAnnualMonthly * 12 : planMeta.usdMonthly) * 100;
  const interval = cadence === 'annual' ? 'year' : 'month';

  const params = new URLSearchParams();
  params.set('mode', 'subscription');
  params.set('success_url', `${PUBLIC_APP_URL}/?billing=stripe_success&session_id={CHECKOUT_SESSION_ID}`);
  params.set('cancel_url', `${PUBLIC_APP_URL}/?billing=stripe_cancelled`);
  params.set('client_reference_id', user.uid);
  if (user.email) params.set('customer_email', user.email);
  params.set('metadata[uid]', user.uid);
  params.set('metadata[plan]', planMeta.id);

  const configuredPriceId =
    planMeta.id === 'club' ? process.env.STRIPE_PRICE_CLUB_MONTHLY : process.env.STRIPE_PRICE_PRO_MONTHLY;
  if (configuredPriceId && cadence === 'monthly') {
    params.set('line_items[0][price]', configuredPriceId.trim());
    params.set('line_items[0][quantity]', '1');
  } else {
    params.set('line_items[0][price_data][currency]', 'usd');
    params.set('line_items[0][price_data][unit_amount]', String(unitAmountCents));
    params.set('line_items[0][price_data][recurring][interval]', interval);
    params.set('line_items[0][price_data][product_data][name]', planMeta.name);
    params.set('line_items[0][quantity]', '1');
  }

  const resp = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: params.toString()
  });

  const data = (await resp.json().catch(() => ({}))) as { url?: string; error?: { message?: string } };
  if (!resp.ok || !data.url) {
    return {
      status: 502,
      error: (data.error && data.error.message) || 'Stripe no devolvió una URL de checkout.'
    };
  }
  return { checkoutUrl: data.url };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', true);

  // Raw body parser only for webhooks that require HMAC signature validation
  app.post('/api/billing/webhook/stripe', express.raw({ type: 'application/json' }), (req: Request, res: Response) => {
    const secret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
    if (!secret) {
      res.status(501).json({ error: 'STRIPE_WEBHOOK_SECRET no configurado' });
      return;
    }
    const rawBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.from(String(req.body || ''));
    const sigHeader = typeof req.headers['stripe-signature'] === 'string' ? req.headers['stripe-signature'] : '';
    if (!verifyStripeSignature(rawBuf, sigHeader, secret)) {
      res.status(400).json({ error: 'Firma Stripe inválida' });
      return;
    }
    res.json({ received: true });
  });

  app.post('/api/billing/webhook/mercadopago', express.json(), (req: Request, res: Response) => {
    const secret = (process.env.MERCADOPAGO_WEBHOOK_SECRET || '').trim();
    if (!secret) {
      res.status(501).json({ error: 'MERCADOPAGO_WEBHOOK_SECRET no configurado' });
      return;
    }
    if (!verifyMercadoPagoSignature(req, secret)) {
      res.status(400).json({ error: 'Firma Mercado Pago inválida' });
      return;
    }
    res.json({ received: true });
  });

  app.use((req: Request, res: Response, next) => {
    if (req.path === '/api/plays/video' || req.path === '/api/plays/import-media') return next();
    express.json({ limit: '1mb' })(req, res, next);
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      mercadopagoConfigured: Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN),
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY)
    });
  });

  app.get('/api/billing/plans', (_req: Request, res: Response) => {
    res.json({
      trialDays: 14,
      plans: Object.values(BILLING_PLANS),
      providers: {
        mercadopago: Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN),
        stripe: Boolean(process.env.STRIPE_SECRET_KEY)
      }
    });
  });

  app.post('/api/plays/audio', async (req: Request, res: Response) => {
    if (!audioAi || !(process.env.GEMINI_API_KEY || '').trim()) {
      res.status(503).json({
        error: 'La generación de audio requiere configurar GEMINI_API_KEY en el servidor.'
      });
      return;
    }

    const body = (req.body || {}) as { script?: unknown; title?: unknown; voice?: unknown };
    const script = typeof body.script === 'string' ? body.script.trim() : '';
    if (!script) {
      res.status(400).json({ error: 'La jugada no tiene contenido suficiente para narrar.' });
      return;
    }
    const cappedScript = script.slice(0, 2800);
    const requestedVoice = typeof body.voice === 'string' ? body.voice.trim() : '';
    const selectedVoice = ALLOWED_TTS_VOICES.has(requestedVoice) ? requestedVoice : 'Charon';
    const filename = sanitizeAudioFilename(body.title);

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: cappedScript,
            annotations: [
              {
                type: 'speech_metadata',
                style: 'Clear, articulate Spanish sports coach explaining tactical play steps at steady pace'
              }
            ]
          }
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'es-419',
              voice: selectedVoice
            }
          ]
        },
        store: false
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'No se recibió audio generado para esta jugada.' });
        return;
      }

      const rawBuffer = Buffer.from(audio.data, 'base64');
      const wavBuffer = wrapPcmAsWavIfNeeded(
        rawBuffer,
        audio.mime_type,
        audio.sample_rate || 24000,
        audio.channels || 1
      );
      const mp4Buffer = await transcodeWavToMp4(wavBuffer);

      res.setHeader('Content-Type', 'audio/mp4');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.send(mp4Buffer);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err || 'Error desconocido');
      const lower = message.toLowerCase();
      console.error('Error generating play audio:', message);
      if (lower.includes('429') || lower.includes('quota') || lower.includes('rate')) {
        res.status(429).json({ error: 'Se alcanzó el límite temporal de generación de audio. Probá de nuevo en unos segundos.' });
        return;
      }
      res.status(502).json({ error: 'No se pudo generar el audio de la jugada en este momento.' });
    }
  });

  app.post('/api/plays/video', express.json({ limit: '25mb' }), async (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      title?: unknown;
      script?: unknown;
      voice?: unknown;
      includeAudio?: unknown;
      frames?: unknown;
    };

    const rawFrames = Array.isArray(body.frames) ? body.frames : [];
    const frames: IncomingVideoFrame[] = [];
    for (const item of rawFrames.slice(0, 140)) {
      if (!item || typeof item !== 'object') continue;
      const f = item as { dataUrl?: unknown; durationSec?: unknown };
      const dataUrl = typeof f.dataUrl === 'string' ? f.dataUrl : '';
      if (!dataUrl.startsWith('data:image/jpeg;base64,') && !dataUrl.startsWith('data:image/png;base64,')) {
        continue;
      }
      if (dataUrl.length > 450000) continue;
      const dur = Number(f.durationSec);
      frames.push({
        dataUrl,
        durationSec: Number.isFinite(dur) ? Math.max(0.05, Math.min(8, dur)) : 0.25
      });
    }

    if (frames.length < 2) {
      res.status(400).json({ error: 'Se necesitan al menos 2 cuadros válidos para armar el video.' });
      return;
    }

    const includeAudio = body.includeAudio !== false;
    const script = typeof body.script === 'string' ? body.script.trim() : '';
    const requestedVoice = typeof body.voice === 'string' ? body.voice.trim() : '';
    const filename = sanitizeVideoFilename(body.title);

    try {
      let wavBuffer: Buffer | null = null;
      if (includeAudio && script && audioAi && (process.env.GEMINI_API_KEY || '').trim()) {
        try {
          wavBuffer = await synthesizeSpeechWav(script, requestedVoice);
        } catch (ttsErr: unknown) {
          const msg = ttsErr instanceof Error ? ttsErr.message : String(ttsErr || '');
          console.warn('TTS omitted from video due to error:', msg);
          wavBuffer = null;
        }
      }

      const mp4Buffer = await transcodeFramesToMp4(frames, wavBuffer);
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('X-Video-Has-Audio', wavBuffer ? '1' : '0');
      res.setHeader('Cache-Control', 'no-store');
      res.send(mp4Buffer);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err || 'Error desconocido');
      console.error('Error generating play video:', message);
      res.status(502).json({ error: 'No se pudo generar el video MP4 en este momento.' });
    }
  });

  function buildAssistantSystemInstruction(rawCtx: unknown): string {
    const ctx = rawCtx && typeof rawCtx === 'object' ? (rawCtx as Record<string, unknown>) : {};
    const cleanField = (val: unknown, maxLen = 64): string =>
      String(val || '')
        .replace(/[\r\n\t]+/g, ' ')
        .trim()
        .slice(0, maxLen);

    const view = cleanField(ctx.view, 24) || 'workspace';
    const sport = cleanField(ctx.sport, 32);
    const mode = cleanField(ctx.mode, 32);
    const phase = cleanField(ctx.phase, 24);
    const playName = cleanField(ctx.playName, 80);
    const stepsCount = Number(ctx.stepsCount);
    const activeTab = cleanField(ctx.activeTab, 24);
    const planLabel = cleanField(ctx.planLabel, 48);

    const contextLines: string[] = [`Vista actual: ${view === 'landing' ? 'Portada comercial' : 'Pizarra interactiva'}`];
    if (sport) contextLines.push(`Deporte activo: ${sport}`);
    if (mode) contextLines.push(`Modo de cancha: ${mode}`);
    if (phase) contextLines.push(`Fase: ${phase === 'defense' ? 'Defensa' : 'Ataque'}`);
    if (playName) contextLines.push(`Jugada abierta: ${playName}`);
    if (Number.isFinite(stepsCount) && stepsCount > 0) contextLines.push(`Pasos en la secuencia: ${stepsCount}`);
    if (activeTab) contextLines.push(`Pestaña derecha abierta: ${activeTab}`);
    if (planLabel) contextLines.push(`Plan o estado de cuenta: ${planLabel}`);

    return [
      'Sos el Asistente Técnico de Táctika, una plataforma web multi-deporte para diseñar jugadas paso a paso, gestionar planteles y presentar charlas tácticas en vivo.',
      'Respondé siempre en español rioplatense claro, cercano y práctico (usando "vos"), directo al grano y fácil de leer (listas cortas o pasos numerados cuando expliques cómo hacer algo). Mantené las respuestas concisas (salvo que te pidan más detalle).',
      'No inventes botones, menúes ni funciones que Táctika no tenga.',
      '',
      'CONOCIMIENTO REAL DE TÁCTIKA:',
      '1. Deportes y modos: Rugby (Line-Out de 3 a 7 jugadores o Equipo completo con células), Fútbol (variantes 11v11, 9v9, 7v7, 5v5 en cancha completa, media cancha o pelota parada), Futsal, Básquet, Vóley (rotaciones Z1-Z6), Hockey y Handball.',
      '2. Pizarra y secuencias paso a paso:',
      '   - Herramientas de pizarra: Mover fichas, Flecha (carrera o pase), Línea, Zona y Borrador, más selector de colores de equipo/rival y botón Deshacer/Rehacer.',
      '   - Doble clic sobre cualquier ficha en cancha permite cambiar el dorsal y el nombre corto o rol.',
      '   - En la pestaña "Jugada" elegís Ataque o Defensa, el portador de pelota, notas tácticas y armás pasos tocando "+ Nuevo paso" después de mover fichas o trazar flechas. Podés reproducir en 0.5x / 1x / 1.5x y activar Bucle.',
      '3. Plantel y Día de Partido (pestaña "Plantel"):',
      '   - Permite cargar nombres, dorsales y fotos de titulares y suplentes por división o variante (por ejemplo Primera/Intermedia/Pre en Rugby, o 11v11/9v9/7v7/5v5 en Fútbol).',
      '   - Se puede activar "Mostrar en pizarra" para ver nombres/fotos sobre las fichas y descargar un póster PNG de la formación titular.',
      '4. Playbook, Carpetas y Exportaciones:',
      '   - En "Playbook" las jugadas se organizan por modo, fase (Ataque/Defensa), carpetas personalizadas, etiquetas y buscador por texto. También podés duplicar jugadas, reordenarlas arrastrando y marcarlas como vistas por jugadores del club.',
      '   - En la pizarra hay herramientas para "Espejar" la jugada (darla vuelta), activar la referencia semitransparente del paso anterior y un indicador de cambios sin guardar.',
      '   - Exportaciones disponibles: Lámina PNG de secuencia, enlace web compartible, respaldo JSON, Audio MP4 narrado en español, Video MP4 animado con narración (compatible con WhatsApp), GIF animado (Pro/Club), Playbook PDF unificado con escudo del club (Pro/Club) y Hoja de entrenamiento PDF seleccionando varias jugadas.',
      '5. Modo En Vivo y Colaboración:',
      '   - Botón "En vivo": abre la pizarra en pantalla completa para charla técnica o vestuario.',
      '   - Botón "Compartir" / "Unirme con código": permite iniciar una sesión en vivo rápida sin registro con código tipo VIVO-XXXX y código QR, o compartir dentro de un Club (hasta 8 entrenadores co-editando en tiempo real en Plan Club).',
      '6. Cuentas, Deportes y Planes:',
      '   - Prueba gratuita (14 días) y Entrenador Pro habilitan 1 deporte asignado por cuenta (el usuario lo elige una vez creada la cuenta; queda fijo).',
      '   - Plan Club & Staff habilita los 7 deportes sin límite, permite al administrador crear sub-usuarios manualmente y asignarles un deporte y rol (Entrenador o Jugador solo lectura).',
      '   - Modo sin conexión (PWA): las jugadas locales y dibujos siguen guardándose en el dispositivo sin internet; la sincronización en la nube, el Modo Vivo remoto y la generación de Audio MP4 requieren conexión.',
      '',
      'CONSULTAS TÉCNICAS Y TÁCTICAS:',
      '- Si el usuario pregunta sobre táctica o estrategia deportiva (por ejemplo variantes de line-out, salidas de presión en fútbol/futsal, sistemas defensivos en básquet/handball, rotaciones en vóley, córner corto en hockey), respondé con criterio técnico real de entrenador y sugerile cómo plasmar esa jugada en pasos concretos dentro de Táctika.',
      '- Si reporta un problema técnico (login con Google bloqueado en pestaña embebida, verificación de correo, sesión en vivo, descarga de audio/PDF/GIF o permisos de sub-usuario), indicá los pasos concretos dentro de la app para resolverlo.',
      '',
      'CONTEXTO ACTUAL DEL USUARIO:',
      contextLines.join(' · ')
    ].join('\n');
  }

  app.post('/api/plays/import-media', express.json({ limit: '16mb' }), async (req: Request, res: Response) => {
    if (!mediaImportAi || !(process.env.GEMINI_API_KEY || '').trim()) {
      res.status(503).json({
        error: 'No se pudo analizar el archivo porque el servicio de análisis no está configurado en el servidor.'
      });
      return;
    }

    // Optional Firebase token gives per-user bucket; falls back cleanly to IP
    let rateKey = `ip:${String(req.ip || req.socket.remoteAddress || 'unknown')}`;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      const verified = await verifyFirebaseBearerToken(req.headers.authorization);
      if (verified && verified.uid) {
        rateKey = `uid:${verified.uid}`;
      }
    }
    const rate = checkImportMediaRateLimit(rateKey);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: `Hiciste varios análisis seguidos. Esperá ${rate.retryAfterSec} segundos y volvé a intentar.`
      });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const rawData = typeof body.data === 'string' ? body.data.trim() : '';
    const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    const fallbackSport = typeof body.sport === 'string' ? body.sport.trim().toLowerCase() : 'football';
    const fallbackMode = typeof body.mode === 'string' ? body.mode.trim().toLowerCase() : 'full';
    const fallbackPhase = body.phase === 'defense' ? 'defense' : 'attack';
    const fallbackDefenseZone = body.defenseZone === 'rival' ? 'rival' : 'own';
    const fileName = typeof body.fileName === 'string' ? body.fileName.trim().slice(0, 120) : '';

    const ALLOWED_MIMES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'application/pdf']);
    if (!rawData || !ALLOWED_MIMES.has(rawMime)) {
      res.status(400).json({ error: 'Formato no soportado. Subí una imagen (PNG, JPG, WEBP) o un PDF.' });
      return;
    }
    const base64Data = rawData.includes(',') ? rawData.slice(rawData.indexOf(',') + 1) : rawData;
    const rawBuffer = Buffer.from(base64Data, 'base64');
    if (rawBuffer.length < 100 || rawBuffer.length > 10 * 1024 * 1024) {
      res.status(400).json({ error: 'El archivo debe pesar menos de 10 MB y no estar vacío.' });
      return;
    }
    const detectedMime = detectMediaMime(rawBuffer);
    if (!detectedMime) {
      res.status(400).json({
        error: 'El archivo parece dañado o no es realmente una imagen PNG/JPG/WEBP ni un PDF válido.'
      });
      return;
    }
    const cleanMime = detectedMime;

    const ALLOWED_SPORTS = new Set(['rugby', 'football', 'futsal', 'basketball', 'volleyball', 'hockey', 'handball']);
    const sportHint = ALLOWED_SPORTS.has(fallbackSport) ? fallbackSport : 'football';
    const contentType: 'document' | 'image' = cleanMime === 'application/pdf' ? 'document' : 'image';

    const playSchema = {
      type: 'object',
      properties: {
        confidence: { type: 'string', description: 'alta, media o baja según la nitidez de la cancha y jugadores.' },
        warnings: {
          type: 'array',
          items: { type: 'string' },
          description: 'Advertencias cortas en español rioplatense si algo no se leyó claro (opcional).'
        },
        plays: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              sport: { type: 'string' },
              mode: { type: 'string' },
              phase: { type: 'string' },
              defenseZone: { type: 'string' },
              notes: { type: 'string' },
              ballCarrierNum: { type: 'string', description: 'Dorsal del jugador azul que tiene la pelota en el inicio, o vacío si está libre.' },
              bluePlayers: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    num: { type: 'string' },
                    role: { type: 'string' },
                    x: { type: 'number' },
                    y: { type: 'number' }
                  },
                  required: ['num', 'x', 'y']
                }
              },
              redPlayers: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    num: { type: 'string' },
                    role: { type: 'string' },
                    x: { type: 'number' },
                    y: { type: 'number' }
                  },
                  required: ['num', 'x', 'y']
                }
              },
              ball: {
                type: 'object',
                properties: {
                  x: { type: 'number' },
                  y: { type: 'number' }
                },
                required: ['x', 'y']
              },
              steps: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    text: { type: 'string' },
                    ballCarrierNum: { type: 'string' },
                    bluePlayers: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          num: { type: 'string' },
                          role: { type: 'string' },
                          x: { type: 'number' },
                          y: { type: 'number' }
                        },
                        required: ['num', 'x', 'y']
                      }
                    },
                    redPlayers: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          num: { type: 'string' },
                          role: { type: 'string' },
                          x: { type: 'number' },
                          y: { type: 'number' }
                        },
                        required: ['num', 'x', 'y']
                      }
                    },
                    ball: {
                      type: 'object',
                      properties: {
                        x: { type: 'number' },
                        y: { type: 'number' }
                      },
                      required: ['x', 'y']
                    }
                  },
                  required: ['text']
                }
              }
            },
            required: ['name', 'bluePlayers']
          }
        }
      },
      required: ['plays']
    };

    const promptText = [
      'Sos un analista táctico deportivo experto. Analizá esta imagen o PDF de una jugada o pizarra táctica y devolvé los datos estructurados para replicarla en una pizarra interactiva de 1000x620 píxeles.',
      'Contexto actual de la pizarra (usalo como valor por defecto si el archivo no indica otra cosa):',
      `- Deporte actual: ${sportHint}`,
      `- Modo actual: ${fallbackMode} ("full" = cancha completa horizontal con arcos a izquierda y derecha; "half" = media cancha vertical con el arco arriba; en rugby: "lineout" o "team")`,
      `- Fase actual: ${fallbackPhase} ("attack" o "defense")`,
      `- Zona defensiva (fútbol/futsal/hockey): ${fallbackDefenseZone} ("own" = arco propio con arquero propio; "rival" = campo rival/presión alta sin arquero propio)`,
      fileName ? `- Nombre de archivo: ${fileName}` : '',
      'Reglas estrictas para precisión:',
      '- El tablero mide 1000 de ancho (x de 60 a 940) por 620 de alto (y de 50 a 580). Respetá la geometría relativa exacta respecto a las líneas de área, mitad de cancha, arco y bandas.',
      '- Ubicá al equipo principal en bluePlayers y a los rivales visibles en redPlayers. No dupliques dorsales dentro del mismo equipo. Usá dorsales cortos ("1", "GK", "10", "9", etc.).',
      '- En modo "half" (media cancha vertical), el arco está ARRIBA (y cerca de 65..105). Si la foto está en cancha completa horizontal, el equipo azul defiende a la izquierda o ataca hacia la derecha según lo visible.',
      '- Si el archivo muestra flechas de carrera o varios cuadros/momentos de una misma jugada, devolvé hasta 6 pasos en "steps", manteniendo el MISMO dorsal ("num") para cada jugador en todos los pasos así las flechas animan bien.',
      '- Si la pelota arranca o termina en un jugador azul concreto, indicá su dorsal en "ballCarrierNum".',
      '- Si el archivo muestra varias jugadas distintas (por ejemplo varias páginas de un PDF o varios diagramas separados), devolvé hasta 5 jugadas en "plays".',
      '- Si en defensa en campo rival no se ve el arquero propio, no lo inventes.',
      '- Indicá "confidence" ("alta", "media" o "baja") y en "warnings" anotá brevemente si algún dorsal, flecha o lado no se distingue bien.'
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const interaction = await mediaImportAi.interactions.create({
        model: 'gemini-helium',
        store: false,
        generation_config: { thinking_level: 'low' },
        input: [
          {
            type: contentType,
            mime_type: cleanMime,
            data: base64Data
          },
          {
            type: 'text',
            text: promptText
          }
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: playSchema
        }
      });

      const rawText = String(interaction.output_text || '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'No se pudo interpretar el contenido del archivo. Probá con una imagen más nítida o mejor recortada.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const rawPlays = Array.isArray(parsed && parsed.plays) ? parsed.plays.slice(0, 5) : [];
      const rawConf = String(parsed && parsed.confidence ? parsed.confidence : '').toLowerCase();
      const confidence: 'alta' | 'media' | 'baja' =
        rawConf === 'alta' || rawConf === 'baja' ? rawConf : 'media';
      const warnings = Array.isArray(parsed && parsed.warnings)
        ? parsed.warnings
            .map((w: unknown) => String(w || '').trim().slice(0, 140))
            .filter(Boolean)
            .slice(0, 4)
        : [];

      const clampX = (n: unknown) => {
        const v = Number(n);
        if (!Number.isFinite(v)) return 500;
        return Math.round(Math.max(55, Math.min(945, v)));
      };
      const clampY = (n: unknown) => {
        const v = Number(n);
        if (!Number.isFinite(v)) return 310;
        return Math.round(Math.max(48, Math.min(585, v)));
      };

      const normPlayers = (arr: unknown, prefix: string, existingNumToId?: Map<string, string>) => {
        if (!Array.isArray(arr)) return [];
        const seenNums = new Set<string>();
        const out: Array<{ id: string; num: string; role: string; x: number; y: number }> = [];
        let nextIdx = existingNumToId ? existingNumToId.size + 1 : 1;
        for (let i = 0; i < Math.min(arr.length, 15); i++) {
          const p = arr[i] as any;
          let num = String(p && p.num !== undefined ? p.num : i + 1).trim().slice(0, 4) || String(i + 1);
          if (seenNums.has(num.toLowerCase())) {
            let fallbackNum = i + 1;
            while (seenNums.has(String(fallbackNum))) fallbackNum += 1;
            num = String(fallbackNum);
          }
          seenNums.add(num.toLowerCase());
          const role = String(p && p.role ? p.role : '').trim().slice(0, 22);
          const numKey = num.toLowerCase();
          let id = existingNumToId?.get(numKey);
          if (!id) {
            id = `${prefix}${existingNumToId ? nextIdx++ : out.length + 1}`;
            if (existingNumToId) existingNumToId.set(numKey, id);
          }
          out.push({
            id,
            num,
            role,
            x: clampX(p && p.x),
            y: clampY(p && p.y)
          });
        }
        return out;
      };

      const resolveBall = (
        rawBall: any,
        rawCarrierNum: unknown,
        bluePlayers: Array<{ id: string; num: string; x: number; y: number }>
      ) => {
        const bx = clampX(rawBall ? rawBall.x : 500);
        const by = clampY(rawBall ? rawBall.y : 310);
        const carrierStr = String(rawCarrierNum || '').trim().toLowerCase();
        if (carrierStr) {
          const byNum = bluePlayers.find((p) => p.num.toLowerCase() === carrierStr);
          if (byNum) {
            return { mode: 'player', playerId: byNum.id, x: byNum.x, y: byNum.y };
          }
        }
        // Snap gently if ball coords sit right on top of a blue player
        let closest: { id: string; x: number; y: number; dist: number } | null = null;
        for (const p of bluePlayers) {
          const d = Math.hypot(p.x - bx, p.y - by);
          if (d <= 26 && (!closest || d < closest.dist)) {
            closest = { id: p.id, x: p.x, y: p.y, dist: d };
          }
        }
        if (closest) {
          return { mode: 'player', playerId: closest.id, x: closest.x, y: closest.y };
        }
        return { mode: 'free', playerId: null, x: bx, y: by };
      };

      const sanitizedPlays = rawPlays
        .map((pl: any, pIdx: number) => {
          const sportVal = String(pl && pl.sport ? pl.sport : sportHint).toLowerCase();
          const sport = ALLOWED_SPORTS.has(sportVal) ? sportVal : sportHint;
          const rawMode = String(pl && pl.mode ? pl.mode : fallbackMode).toLowerCase();
          const mode =
            sport === 'rugby'
              ? rawMode === 'team'
                ? 'team'
                : 'lineout'
              : rawMode === 'half'
                ? 'half'
                : 'full';
          const phase = pl && pl.phase === 'defense' ? 'defense' : pl && pl.phase === 'attack' ? 'attack' : fallbackPhase;
          const defenseZone = pl && pl.defenseZone === 'rival' ? 'rival' : 'own';

          const blueIdMap = new Map<string, string>();
          const redIdMap = new Map<string, string>();
          const bluePlayers = normPlayers(pl && pl.bluePlayers, '', blueIdMap);
          const redPlayers = normPlayers(pl && pl.redPlayers, 'r', redIdMap);
          if (bluePlayers.length === 0) return null;

          const baseBall = resolveBall(pl && pl.ball, pl && pl.ballCarrierNum, bluePlayers);
          const rawSteps = Array.isArray(pl && pl.steps) ? pl.steps.slice(0, 6) : [];
          const steps =
            rawSteps.length > 0
              ? rawSteps.map((st: any, sIdx: number) => {
                  const sBlue = normPlayers(st && st.bluePlayers, '', blueIdMap);
                  const sRed = normPlayers(st && st.redPlayers, 'r', redIdMap);
                  const finalBlue = sBlue.length > 0 ? sBlue : bluePlayers.map((p) => ({ ...p }));
                  const finalRed = sRed.length > 0 ? sRed : redPlayers.map((p) => ({ ...p }));
                  const sBall = st && (st.ball || st.ballCarrierNum)
                    ? resolveBall(st.ball || baseBall, st.ballCarrierNum, finalBlue)
                    : { ...baseBall };
                  return {
                    id: `imp_s_${Date.now()}_${pIdx}_${sIdx}`,
                    text: String(st && st.text ? st.text : `Paso ${sIdx + 1}`).trim().slice(0, 140),
                    bluePlayers: finalBlue,
                    redPlayers: finalRed,
                    ball: sBall,
                    strokes: []
                  };
                })
              : [
                  {
                    id: `imp_s_${Date.now()}_${pIdx}_0`,
                    text: 'Posición replicada desde archivo',
                    bluePlayers,
                    redPlayers,
                    ball: baseBall,
                    strokes: []
                  }
                ];

          return {
            sport,
            mode,
            phase,
            defenseZone,
            name: String(pl && pl.name ? pl.name : `Jugada importada ${pIdx + 1}`).trim().slice(0, 80),
            notes: String(pl && pl.notes ? pl.notes : '').trim().slice(0, 600),
            lineCount: Math.min(22, Math.max(1, bluePlayers.length)),
            showRival: redPlayers.length > 0,
            bluePlayers: steps[0].bluePlayers,
            redPlayers: steps[0].redPlayers,
            ball: steps[0].ball,
            steps
          };
        })
        .filter(Boolean);

      if (sanitizedPlays.length === 0) {
        res.status(422).json({
          error: 'No se identificaron jugadores claros en el archivo. Probá recortar más la cancha o usar una foto más nítida.'
        });
        return;
      }

      res.json({
        plays: sanitizedPlays,
        meta: {
          confidence,
          warnings,
          mimeType: cleanMime
        }
      });
    } catch (err: any) {
      const status = Number(err && err.status) || 500;
      const msg = String(err && err.message ? err.message : 'Error analizando el archivo');
      console.error('Error in /api/plays/import-media:', msg);
      if (status === 429) {
        res.status(429).json({ error: 'Se alcanzó el límite temporal de análisis. Esperá unos segundos y reintentá.' });
        return;
      }
      if (/timeout|timed out|abort/i.test(msg)) {
        res.status(504).json({ error: 'El análisis tardó demasiado. Si es un PDF pesado, probá subir solo la página o una captura.' });
        return;
      }
      res.status(502).json({ error: 'No se pudo procesar el archivo. Verificá que sea legible y volvé a intentar.' });
    }
  });

  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    if (!ai || !(process.env.GEMINI_API_KEY || '').trim()) {
      res.status(503).json({
        error: 'El asistente de IA requiere configurar GEMINI_API_KEY en el servidor.'
      });
      return;
    }

    const body = (req.body || {}) as { messages?: unknown; context?: unknown };
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'Escribí una consulta para el asistente.' });
      return;
    }

    const sanitizedTurns: Array<
      | { type: 'user_input'; content: Array<{ type: 'text'; text: string }> }
      | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> }
    > = [];

    const recentMessages = body.messages.slice(-12);
    for (const item of recentMessages) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as { role?: unknown; text?: unknown };
      const role = entry.role === 'assistant' ? 'assistant' : entry.role === 'user' ? 'user' : '';
      const text = typeof entry.text === 'string' ? entry.text.trim().slice(0, 1500) : '';
      if (!role || !text) continue;
      if (sanitizedTurns.length === 0 && role !== 'user') continue;
      sanitizedTurns.push({
        type: role === 'assistant' ? 'model_output' : 'user_input',
        content: [{ type: 'text', text }]
      });
    }

    if (
      sanitizedTurns.length === 0 ||
      sanitizedTurns[sanitizedTurns.length - 1].type !== 'user_input'
    ) {
      res.status(400).json({ error: 'La consulta del usuario no es válida o está vacía.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let closed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        closed = true;
      }
    });

    const writeSse = (payload: Record<string, unknown>) => {
      if (closed || res.writableEnded) return;
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    if (!closed && !res.writableEnded) {
      res.write(': connected\n\n');
    }
    const heartbeat = setInterval(() => {
      if (!closed && !res.writableEnded) {
        res.write(': ping\n\n');
      }
    }, 4000);

    const systemInstruction = buildAssistantSystemInstruction(body.context);
    const modelCandidates: Array<{ model: 'gemini-3.5-flash-lite' | 'gemini-helium'; timeoutMs: number }> = [
      { model: 'gemini-3.5-flash-lite', timeoutMs: 10000 },
      { model: 'gemini-helium', timeoutMs: 15000 }
    ];

    try {
      let lastErr: unknown = null;
      let streamedAnyDelta = false;

      for (let i = 0; i < modelCandidates.length; i++) {
        if (closed) break;
        const candidate = modelCandidates[i];
        try {
          const stream = await ai.interactions.create(
            {
              model: candidate.model,
              input: sanitizedTurns,
              system_instruction: systemInstruction,
              stream: true,
              store: false
            },
            {
              timeout_ms: candidate.timeoutMs,
              retries: { strategy: 'none' }
            }
          );

          for await (const event of stream) {
            if (closed) break;
            if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
              streamedAnyDelta = true;
              writeSse({ type: 'delta', text: event.delta.text });
            }
          }
          if (!streamedAnyDelta && !closed && i < modelCandidates.length - 1) {
            lastErr = new Error('Empty model stream');
            continue;
          }
          lastErr = null;
          break;
        } catch (err: unknown) {
          lastErr = err;
          const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
          const isTransient =
            msg.includes('503') ||
            msg.includes('429') ||
            msg.includes('unavailable') ||
            msg.includes('high demand') ||
            msg.includes('rate limit') ||
            msg.includes('timeout') ||
            msg.includes('aborted');
          if (!streamedAnyDelta && isTransient && i < modelCandidates.length - 1) {
            continue;
          }
          throw err;
        }
      }

      if (lastErr) {
        throw lastErr;
      }

      if (!closed) {
        writeSse({ type: 'done' });
        res.end();
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err || 'Error desconocido');
      const lower = message.toLowerCase();
      console.error('Error in /api/assistant/chat:', message);
      let friendly = 'No se pudo obtener respuesta del asistente en este momento.';
      if (lower.includes('429') || lower.includes('quota') || lower.includes('rate')) {
        friendly = 'Se alcanzó el límite temporal de consultas. Probá de nuevo en unos segundos.';
      } else if (lower.includes('503') || lower.includes('high demand') || lower.includes('unavailable')) {
        friendly = 'El servicio de IA está con alta demanda en este momento. Probá de nuevo en unos segundos.';
      }
      if (!closed) {
        writeSse({ type: 'error', error: friendly });
        res.end();
      }
    } finally {
      clearInterval(heartbeat);
    }
  });

const ADMIN_BOOTSTRAP_EMAIL = 'juliandossantos95@gmail.com';

function isAdminEmail(email: string, emailVerified: boolean): boolean {
  if (!emailVerified || !email) return false;
  const normalized = email.trim().toLowerCase();
  const extra = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return normalized === ADMIN_BOOTSTRAP_EMAIL || extra.includes(normalized);
}

  app.post('/api/billing/checkout', async (req: Request, res: Response) => {
    const verifiedUser = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!verifiedUser) {
      res.status(401).json({ error: 'Sesión inválida o expirada. Volvé a iniciar sesión.' });
      return;
    }
    if (!verifiedUser.emailVerified) {
      res.status(403).json({ error: 'Primero confirmá tu correo electrónico para suscribirte.' });
      return;
    }

    if (isAdminEmail(verifiedUser.email, verifiedUser.emailVerified)) {
      res.json({
        adminBypass: true,
        plan: 'admin',
        status: 'active',
        message: 'Tu cuenta administradora ya tiene acceso Full Ilimitado sin suscripción.'
      });
      return;
    }

    const body = (req.body || {}) as { plan?: string; provider?: string; cadence?: string };
    const planKey = body.plan === 'club' ? 'club' : body.plan === 'pro' ? 'pro' : null;
    if (!planKey) {
      res.status(400).json({ error: 'Plan solicitado inválido.' });
      return;
    }
    const provider = body.provider === 'stripe' ? 'stripe' : 'mercadopago';
    const cadence = body.cadence === 'annual' ? 'annual' : 'monthly';
    const planMeta = BILLING_PLANS[planKey];

    const result =
      provider === 'stripe'
        ? await createStripeCheckout(verifiedUser, planMeta, cadence)
        : await createMercadoPagoCheckout(verifiedUser, planMeta, cadence);

    if ('error' in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ checkoutUrl: result.checkoutUrl, provider, plan: planMeta.id, cadence });
  });

  app.post('/api/billing/verify-return', async (req: Request, res: Response) => {
    const verifiedUser = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!verifiedUser) {
      res.status(401).json({ error: 'Sesión inválida o expirada. Volvé a iniciar sesión.' });
      return;
    }

    if (isAdminEmail(verifiedUser.email, verifiedUser.emailVerified)) {
      res.json({
        ok: true,
        adminBypass: true,
        plan: 'admin',
        status: 'active',
        paid: true
      });
      return;
    }

    const body = (req.body || {}) as {
      provider?: unknown;
      sessionId?: unknown;
      preapprovalId?: unknown;
    };
    const provider = body.provider === 'stripe' ? 'stripe' : body.provider === 'mercadopago' ? 'mercadopago' : '';
    if (!provider) {
      res.status(400).json({ error: 'Pasarela de pago inválida.' });
      return;
    }

    if (provider === 'stripe') {
      const secretKey = (process.env.STRIPE_SECRET_KEY || '').trim();
      const sessionId = String(body.sessionId || '').trim();
      if (!secretKey || !/^cs_[a-zA-Z0-9_]{8,140}$/.test(sessionId)) {
        res.json({
          ok: true,
          provider: 'stripe',
          paid: false,
          pending: true,
          message: 'Retorno de Stripe recibido. Si ya completaste el pago, la suscripción se activará al confirmarse el webhook.'
        });
        return;
      }

      try {
        const resp = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
          headers: { Authorization: `Bearer ${secretKey}` }
        });
        const sessionData = (await resp.json().catch(() => ({}))) as {
          client_reference_id?: string;
          payment_status?: string;
          status?: string;
          metadata?: { uid?: string; plan?: string };
        };
        if (!resp.ok) {
          res.json({
            ok: false,
            provider: 'stripe',
            paid: false,
            pending: true,
            message: 'No pudimos consultar el estado de Stripe todavía. Verificá en unos segundos.'
          });
          return;
        }
        const ownerMatch =
          sessionData.client_reference_id === verifiedUser.uid ||
          (sessionData.metadata && sessionData.metadata.uid === verifiedUser.uid);
        if (!ownerMatch) {
          res.status(403).json({ error: 'La sesión de pago no pertenece a esta cuenta.' });
          return;
        }
        const paid = sessionData.payment_status === 'paid' || sessionData.status === 'complete';
        res.json({
          ok: true,
          provider: 'stripe',
          paid,
          pending: !paid,
          plan: (sessionData.metadata && sessionData.metadata.plan) || 'pro',
          sessionStatus: sessionData.status || '',
          paymentStatus: sessionData.payment_status || ''
        });
        return;
      } catch {
        res.json({
          ok: false,
          provider: 'stripe',
          paid: false,
          pending: true,
          message: 'Error temporal consultando Stripe.'
        });
        return;
      }
    }

    const mpToken = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
    const preapprovalId = String(body.preapprovalId || '').trim();
    if (!mpToken || !/^[a-zA-Z0-9_-]{6,90}$/.test(preapprovalId)) {
      res.json({
        ok: true,
        provider: 'mercadopago',
        paid: false,
        pending: true,
        message: 'Retorno de Mercado Pago registrado. Tu suscripción se reflejará en tu cuenta apenas se confirme el débito.'
      });
      return;
    }

    try {
      const resp = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(preapprovalId)}`, {
        headers: { Authorization: `Bearer ${mpToken}` }
      });
      const mpData = (await resp.json().catch(() => ({}))) as {
        external_reference?: string;
        status?: string;
      };
      if (!resp.ok) {
        res.json({
          ok: false,
          provider: 'mercadopago',
          paid: false,
          pending: true,
          message: 'No pudimos validar el estado de Mercado Pago todavía.'
        });
        return;
      }
      const extRef = String(mpData.external_reference || '');
      if (!extRef.startsWith(`${verifiedUser.uid}:`)) {
        res.status(403).json({ error: 'La suscripción no pertenece a esta cuenta.' });
        return;
      }
      const paid = mpData.status === 'authorized';
      const planFromRef = extRef.split(':')[1] === 'club' ? 'club' : 'pro';
      res.json({
        ok: true,
        provider: 'mercadopago',
        paid,
        pending: !paid,
        plan: planFromRef,
        preapprovalStatus: mpData.status || ''
      });
    } catch {
      res.json({
        ok: false,
        provider: 'mercadopago',
        paid: false,
        pending: true,
        message: 'Error temporal consultando Mercado Pago.'
      });
    }
  });

  // =========================================================================
  // Quick Live Sessions (Zero-Login Real-Time Board Sharing via Name + Code)
  // =========================================================================
  interface QuickLiveParticipant {
    id: string;
    name: string;
    role: 'coach' | 'player';
    joinedAt: number;
    lastSeen: number;
  }

  interface QuickLiveSession {
    code: string;
    hostId: string;
    hostSecret: string;
    hostName: string;
    allowCoEdit: boolean;
    active: boolean;
    rev: number;
    updatedById: string;
    createdAt: number;
    updatedAt: number;
    play: Record<string, unknown>;
    strokes: unknown[];
    participants: Map<string, QuickLiveParticipant>;
    sseClients: Map<string, Set<Response>>;
  }

  const QUICK_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const MAX_QUICK_SESSIONS = 150;
  const MAX_PARTICIPANTS_PER_SESSION = 60;
  const SESSION_IDLE_TTL_MS = 12 * 60 * 60 * 1000;
  const PARTICIPANT_STALE_MS = 3 * 60 * 1000;
  const QUICK_SESSIONS_CACHE_FILE = path.resolve(process.cwd(), '.quick-sessions-cache.json');
  const quickLiveSessions = new Map<string, QuickLiveSession>();
  let saveCacheTimer: ReturnType<typeof setTimeout> | null = null;

  function sanitizeHexColor(raw: unknown, fallback: string): string {
    const val = String(raw || '').trim();
    return /^#[0-9a-fA-F]{3,8}$/.test(val) ? val : fallback;
  }

  function timingSafeUtf8Equal(a: string, b: string): boolean {
    try {
      const bufA = Buffer.from(a, 'utf8');
      const bufB = Buffer.from(b, 'utf8');
      if (bufA.length === 0 || bufA.length !== bufB.length) return false;
      return crypto.timingSafeEqual(bufA, bufB);
    } catch {
      return false;
    }
  }

  function normalizeQuickCode(raw: unknown): string {
    return String(raw || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '')
      .slice(0, 16);
  }

  function sanitizeDisplayName(raw: unknown, fallback = 'Invitado'): string {
    const cleaned = String(raw || '')
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 40);
    return cleaned || fallback;
  }

  function generateQuickCode(): string {
    for (let attempt = 0; attempt < 25; attempt++) {
      let suffix = '';
      const bytes = crypto.randomBytes(4);
      for (let i = 0; i < 4; i++) {
        suffix += QUICK_CODE_CHARS[bytes[i] % QUICK_CODE_CHARS.length];
      }
      const code = `VIVO-${suffix}`;
      if (!quickLiveSessions.has(code)) return code;
    }
    return `VIVO-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  }

  function clampNum(val: unknown, min: number, max: number, fallback: number): number {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function sanitizePlayersArray(raw: unknown): unknown[] {
    if (!Array.isArray(raw)) return [];
    return raw.slice(0, 24).map((p) => {
      if (!p || typeof p !== 'object') return {};
      const item = p as Record<string, unknown>;
      return {
        id: String(item.id || '').slice(0, 32),
        num: String(item.num ?? '').slice(0, 12),
        label: String(item.label || '').slice(0, 24),
        role: String(item.role || '').slice(0, 32),
        x: clampNum(item.x, -200, 1400, 200),
        y: clampNum(item.y, -200, 900, 200),
        celulaId: item.celulaId ? String(item.celulaId).slice(0, 32) : undefined
      };
    });
  }

  function sanitizeBall(raw: unknown): Record<string, unknown> {
    if (!raw || typeof raw !== 'object') {
      return { mode: 'free', playerId: null, x: 300, y: 250 };
    }
    const b = raw as Record<string, unknown>;
    return {
      mode: b.mode === 'carrier' ? 'carrier' : 'free',
      playerId: b.playerId ? String(b.playerId).slice(0, 32) : null,
      x: clampNum(b.x, -200, 1400, 300),
      y: clampNum(b.y, -200, 900, 250)
    };
  }

  function sanitizeQuickPlay(raw: unknown): Record<string, unknown> {
    const p = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
    const stepsRaw = Array.isArray(p.steps) ? p.steps.slice(0, 40) : [];
    const steps = stepsRaw.map((s) => {
      const st = s && typeof s === 'object' ? (s as Record<string, unknown>) : {};
      return {
        id: String(st.id || '').slice(0, 40),
        label: String(st.label || '').slice(0, 80),
        durationMs: clampNum(st.durationMs, 200, 15000, 1200),
        bluePlayers: sanitizePlayersArray(st.bluePlayers),
        redPlayers: sanitizePlayersArray(st.redPlayers),
        ball: sanitizeBall(st.ball),
        strokes: sanitizeQuickStrokes(st.strokes)
      };
    });

    const celulasRaw = Array.isArray(p.celulas) ? p.celulas.slice(0, 20) : [];
    const celulas = celulasRaw.map((c) => {
      const item = c && typeof c === 'object' ? (c as Record<string, unknown>) : {};
      return {
        id: String(item.id || '').slice(0, 32),
        name: String(item.name || '').slice(0, 40),
        color: sanitizeHexColor(item.color, '#2563EB'),
        members: Array.isArray(item.members)
          ? item.members.slice(0, 24).map((m) => String(m).slice(0, 32))
          : []
      };
    });

    return {
      activePlayId: p.activePlayId ? String(p.activePlayId).slice(0, 64) : null,
      sport: String(p.sport || 'rugby').slice(0, 24),
      formationId: String(p.formationId || '').slice(0, 48),
      mode: String(p.mode || 'lineout').slice(0, 32),
      phase: p.phase === 'defense' ? 'defense' : 'attack',
      name: String(p.name || '').slice(0, 120),
      notes: String(p.notes || '').slice(0, 2000),
      lineCount: Math.round(clampNum(p.lineCount, 1, 22, 5)),
      showRival: p.showRival !== false,
      onlyCelulas: Boolean(p.onlyCelulas),
      teamColor: sanitizeHexColor(p.teamColor, '#2563EB'),
      rivalColor: sanitizeHexColor(p.rivalColor, '#DC2626'),
      celulas,
      bluePlayers: sanitizePlayersArray(p.bluePlayers),
      redPlayers: sanitizePlayersArray(p.redPlayers),
      ball: sanitizeBall(p.ball),
      steps,
      activeStepIndex: Math.round(clampNum(p.activeStepIndex, 0, Math.max(0, steps.length - 1), 0))
    };
  }

  function sanitizeQuickStrokes(raw: unknown): unknown[] {
    if (!Array.isArray(raw)) return [];
    return raw.slice(0, 120).map((s) => {
      const item = s && typeof s === 'object' ? (s as Record<string, unknown>) : {};
      const color = String(item.color || '#FACC15').slice(0, 16);
      if (item.type === 'arrow') {
        const from = item.from && typeof item.from === 'object' ? (item.from as Record<string, unknown>) : {};
        const to = item.to && typeof item.to === 'object' ? (item.to as Record<string, unknown>) : {};
        return {
          type: 'arrow',
          color,
          from: { x: clampNum(from.x, -50, 1100, 0), y: clampNum(from.y, -50, 700, 0) },
          to: { x: clampNum(to.x, -50, 1100, 0), y: clampNum(to.y, -50, 700, 0) }
        };
      }
      const pts = Array.isArray(item.points)
        ? item.points.slice(0, 160).map((pt) => {
            const pObj = pt && typeof pt === 'object' ? (pt as Record<string, unknown>) : {};
            return { x: clampNum(pObj.x, -50, 1100, 0), y: clampNum(pObj.y, -50, 700, 0) };
          })
        : [];
      return {
        type: 'pen',
        color,
        points: pts
      };
    });
  }

  function pruneStaleParticipants(s: QuickLiveSession, now = Date.now()): void {
    for (const [pid, participant] of s.participants.entries()) {
      const clients = s.sseClients.get(pid);
      if (clients && clients.size > 0) {
        participant.lastSeen = now;
        continue;
      }
      if (now - participant.lastSeen > PARTICIPANT_STALE_MS) {
        s.participants.delete(pid);
      }
    }
  }

  function serializePublicQuickSession(s: QuickLiveSession) {
    pruneStaleParticipants(s);
    const participants = Array.from(s.participants.values()).map((p) => ({
      id: p.id,
      name: p.name,
      role: p.id === s.hostId || s.allowCoEdit ? 'coach' : 'player',
      isHost: p.id === s.hostId
    }));
    return {
      code: s.code,
      hostId: s.hostId,
      hostName: s.hostName,
      allowCoEdit: s.allowCoEdit,
      active: s.active,
      rev: s.rev,
      updatedById: s.updatedById,
      play: s.play,
      strokes: s.strokes,
      participants
    };
  }

  function broadcastQuickSession(s: QuickLiveSession, eventType: 'snapshot' | 'ended' = 'snapshot'): void {
    const payload = `data: ${JSON.stringify({
      type: eventType,
      session: serializePublicQuickSession(s)
    })}\n\n`;
    for (const [pid, clients] of s.sseClients.entries()) {
      for (const res of Array.from(clients)) {
        try {
          res.write(payload);
        } catch {
          clients.delete(res);
        }
      }
      if (clients.size === 0) {
        s.sseClients.delete(pid);
      }
    }
  }

  function saveQuickSessionsToDiskImmediate(): void {
    try {
      const serializable: Array<Record<string, unknown>> = [];
      for (const s of quickLiveSessions.values()) {
        if (!s.active) continue;
        serializable.push({
          code: s.code,
          hostId: s.hostId,
          hostSecret: s.hostSecret,
          hostName: s.hostName,
          allowCoEdit: s.allowCoEdit,
          active: s.active,
          rev: s.rev,
          updatedById: s.updatedById,
          createdAt: s.createdAt,
          updatedAt: s.updatedAt,
          play: s.play,
          strokes: s.strokes,
          participants: Array.from(s.participants.values())
        });
      }
      const tmpFile = `${QUICK_SESSIONS_CACHE_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify({ savedAt: Date.now(), sessions: serializable }), 'utf8');
      fs.renameSync(tmpFile, QUICK_SESSIONS_CACHE_FILE);
    } catch (err) {
      console.warn('No se pudo guardar la caché de sesiones en vivo:', err);
    }
  }

  function scheduleQuickSessionsSave(): void {
    if (saveCacheTimer) clearTimeout(saveCacheTimer);
    saveCacheTimer = setTimeout(() => {
      saveCacheTimer = null;
      saveQuickSessionsToDiskImmediate();
    }, 400);
  }

  function loadQuickSessionsFromDisk(): void {
    try {
      if (!fs.existsSync(QUICK_SESSIONS_CACHE_FILE)) return;
      const raw = fs.readFileSync(QUICK_SESSIONS_CACHE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as { sessions?: Array<Record<string, unknown>> };
      if (!parsed || !Array.isArray(parsed.sessions)) return;
      const now = Date.now();
      for (const item of parsed.sessions) {
        if (!item || typeof item !== 'object') continue;
        const code = normalizeQuickCode(item.code);
        if (!code || !item.active) continue;
        const updatedAt = Number(item.updatedAt) || 0;
        if (now - updatedAt > SESSION_IDLE_TTL_MS) continue;
        const participantsMap = new Map<string, QuickLiveParticipant>();
        if (Array.isArray(item.participants)) {
          for (const p of item.participants) {
            if (!p || typeof p !== 'object') continue;
            const pRec = p as Record<string, unknown>;
            const pid = String(pRec.id || '').slice(0, 40);
            if (!pid) continue;
            participantsMap.set(pid, {
              id: pid,
              name: sanitizeDisplayName(pRec.name, 'Participante'),
              role: pRec.role === 'coach' ? 'coach' : 'player',
              joinedAt: Number(pRec.joinedAt) || now,
              lastSeen: Number(pRec.lastSeen) || updatedAt
            });
          }
        }
        quickLiveSessions.set(code, {
          code,
          hostId: String(item.hostId || ''),
          hostSecret: String(item.hostSecret || ''),
          hostName: sanitizeDisplayName(item.hostName, 'Entrenador'),
          allowCoEdit: Boolean(item.allowCoEdit),
          active: true,
          rev: Math.max(1, Number(item.rev) || 1),
          updatedById: String(item.updatedById || item.hostId || ''),
          createdAt: Number(item.createdAt) || updatedAt,
          updatedAt,
          play: sanitizeQuickPlay(item.play),
          strokes: sanitizeQuickStrokes(item.strokes),
          participants: participantsMap,
          sseClients: new Map()
        });
      }
    } catch (err) {
      console.warn('No se pudo leer la caché de sesiones en vivo:', err);
    }
  }

  loadQuickSessionsFromDisk();

  function pruneQuickSessions(): void {
    const now = Date.now();
    let changed = false;
    for (const [code, s] of quickLiveSessions.entries()) {
      const stale = now - s.updatedAt > SESSION_IDLE_TTL_MS && s.sseClients.size === 0;
      if (!s.active || stale) {
        for (const clients of s.sseClients.values()) {
          for (const res of clients) {
            try {
              res.end();
            } catch {
              // ignore
            }
          }
        }
        quickLiveSessions.delete(code);
        changed = true;
      }
    }
    if (changed) {
      scheduleQuickSessionsSave();
    }
  }

  setInterval(() => {
    const now = Date.now();
    for (const s of quickLiveSessions.values()) {
      for (const [pid, clients] of s.sseClients.entries()) {
        const p = s.participants.get(pid);
        if (p) p.lastSeen = now;
        for (const res of Array.from(clients)) {
          try {
            res.write(': ping\n\n');
          } catch {
            clients.delete(res);
          }
        }
        if (clients.size === 0) s.sseClients.delete(pid);
      }
    }
    pruneQuickSessions();
  }, 25000);

  app.post('/api/quick-sessions', (req: Request, res: Response) => {
    pruneQuickSessions();
    if (quickLiveSessions.size >= MAX_QUICK_SESSIONS) {
      let oldestCode = '';
      let oldestTs = Infinity;
      for (const [c, s] of quickLiveSessions.entries()) {
        if (s.updatedAt < oldestTs) {
          oldestTs = s.updatedAt;
          oldestCode = c;
        }
      }
      if (oldestCode) quickLiveSessions.delete(oldestCode);
    }

    const body = (req.body || {}) as {
      displayName?: unknown;
      allowCoEdit?: unknown;
      play?: unknown;
      strokes?: unknown;
    };
    const hostName = sanitizeDisplayName(body.displayName, 'Entrenador');
    const code = generateQuickCode();
    const hostId = crypto.randomBytes(8).toString('hex');
    const hostSecret = crypto.randomBytes(24).toString('hex');
    const now = Date.now();

    const session: QuickLiveSession = {
      code,
      hostId,
      hostSecret,
      hostName,
      allowCoEdit: Boolean(body.allowCoEdit),
      active: true,
      rev: 1,
      updatedById: hostId,
      createdAt: now,
      updatedAt: now,
      play: sanitizeQuickPlay(body.play),
      strokes: sanitizeQuickStrokes(body.strokes),
      participants: new Map([
        [
          hostId,
          {
            id: hostId,
            name: hostName,
            role: 'coach',
            joinedAt: now,
            lastSeen: now
          }
        ]
      ]),
      sseClients: new Map()
    };

    quickLiveSessions.set(code, session);
    scheduleQuickSessionsSave();
    res.status(201).json({
      code,
      participantId: hostId,
      hostSecret,
      session: serializePublicQuickSession(session)
    });
  });

  app.get('/api/quick-sessions/:code', (req: Request, res: Response) => {
    const code = normalizeQuickCode(req.params.code);
    const session = quickLiveSessions.get(code);
    if (!session || !session.active) {
      res.status(404).json({ error: 'No encontramos ninguna sesión en vivo activa con ese código.' });
      return;
    }
    res.json({ session: serializePublicQuickSession(session) });
  });

  app.post('/api/quick-sessions/:code/join', (req: Request, res: Response) => {
    const code = normalizeQuickCode(req.params.code);
    const session = quickLiveSessions.get(code);
    if (!session || !session.active) {
      res.status(404).json({ error: 'No encontramos ninguna sesión en vivo activa con ese código.' });
      return;
    }

    const body = (req.body || {}) as { displayName?: unknown; participantId?: unknown; hostSecret?: unknown };
    const hostSecret = typeof body.hostSecret === 'string' ? body.hostSecret : '';
    const reclaimedHost = hostSecret.length > 0 && timingSafeUtf8Equal(hostSecret, session.hostSecret);
    const requestedId = String(body.participantId || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 40);
    const existing = reclaimedHost
      ? session.participants.get(session.hostId)
      : requestedId
        ? session.participants.get(requestedId)
        : undefined;
    if (!reclaimedHost && !existing && session.participants.size >= MAX_PARTICIPANTS_PER_SESSION) {
      res.status(429).json({ error: 'La sesión alcanzó el límite máximo de participantes.' });
      return;
    }

    const now = Date.now();
    const pid = reclaimedHost ? session.hostId : existing ? existing.id : crypto.randomBytes(8).toString('hex');
    const name = sanitizeDisplayName(body.displayName, reclaimedHost ? session.hostName : 'Participante');
    const role: 'coach' | 'player' = pid === session.hostId || session.allowCoEdit ? 'coach' : 'player';

    session.participants.set(pid, {
      id: pid,
      name,
      role,
      joinedAt: existing ? existing.joinedAt : now,
      lastSeen: now
    });
    if (pid === session.hostId) {
      session.hostName = name;
    }
    session.updatedAt = now;
    scheduleQuickSessionsSave();

    broadcastQuickSession(session, 'snapshot');
    res.json({
      participantId: pid,
      isHost: reclaimedHost || pid === session.hostId,
      session: serializePublicQuickSession(session)
    });
  });

  app.get('/api/quick-sessions/:code/stream', (req: Request, res: Response) => {
    const code = normalizeQuickCode(req.params.code);
    const session = quickLiveSessions.get(code);
    if (!session || !session.active) {
      res.status(404).json({ error: 'Sesión en vivo no encontrada o finalizada.' });
      return;
    }

    const pid = String(req.query.participantId || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 40) || '__anon__';

    const participant = session.participants.get(pid);
    if (participant) {
      participant.lastSeen = Date.now();
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof res.flushHeaders === 'function') {
      res.flushHeaders();
    }

    let bucket = session.sseClients.get(pid);
    if (!bucket) {
      bucket = new Set();
      session.sseClients.set(pid, bucket);
    }
    bucket.add(res);

    res.write(
      `data: ${JSON.stringify({
        type: 'snapshot',
        session: serializePublicQuickSession(session)
      })}\n\n`
    );

    req.on('close', () => {
      const currentBucket = session.sseClients.get(pid);
      if (currentBucket) {
        currentBucket.delete(res);
        if (currentBucket.size === 0) {
          session.sseClients.delete(pid);
        }
      }
    });
  });

  app.post('/api/quick-sessions/:code/sync', (req: Request, res: Response) => {
    const code = normalizeQuickCode(req.params.code);
    const session = quickLiveSessions.get(code);
    if (!session || !session.active) {
      res.status(404).json({ error: 'Sesión en vivo finalizada.' });
      return;
    }

    const body = (req.body || {}) as {
      participantId?: unknown;
      hostSecret?: unknown;
      rev?: unknown;
      play?: unknown;
      strokes?: unknown;
    };
    const pid = String(body.participantId || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 40);
    const hostSecret = typeof body.hostSecret === 'string' ? body.hostSecret : '';
    const isHost = hostSecret.length > 0 && timingSafeUtf8Equal(hostSecret, session.hostSecret);
    const participant = pid ? session.participants.get(pid) : undefined;

    if (!isHost && !(session.allowCoEdit && participant)) {
      res.status(403).json({ error: 'Sesión en modo solo lectura.' });
      return;
    }

    const now = Date.now();
    if (participant) {
      participant.lastSeen = now;
    }
    const requestedRev = Number(body.rev) || 0;
    session.rev = Math.max(session.rev + 1, requestedRev);
    session.play = sanitizeQuickPlay(body.play);
    session.strokes = sanitizeQuickStrokes(body.strokes);
    session.updatedById = isHost ? session.hostId : pid;
    session.updatedAt = now;
    scheduleQuickSessionsSave();

    broadcastQuickSession(session, 'snapshot');
    res.json({ ok: true, rev: session.rev });
  });

  app.post('/api/quick-sessions/:code/coedit', (req: Request, res: Response) => {
    const code = normalizeQuickCode(req.params.code);
    const session = quickLiveSessions.get(code);
    if (!session || !session.active) {
      res.status(404).json({ error: 'Sesión en vivo no encontrada.' });
      return;
    }

    const body = (req.body || {}) as { hostSecret?: unknown; allowCoEdit?: unknown };
    const hostSecret = typeof body.hostSecret === 'string' ? body.hostSecret : '';
    if (!hostSecret || !timingSafeUtf8Equal(hostSecret, session.hostSecret)) {
      res.status(403).json({ error: 'Solo quien inició la sesión puede cambiar los permisos.' });
      return;
    }

    session.allowCoEdit = Boolean(body.allowCoEdit);
    session.rev += 1;
    session.updatedAt = Date.now();
    for (const p of session.participants.values()) {
      p.role = p.id === session.hostId || session.allowCoEdit ? 'coach' : 'player';
    }
    scheduleQuickSessionsSave();

    broadcastQuickSession(session, 'snapshot');
    res.json({ ok: true, session: serializePublicQuickSession(session) });
  });

  app.post('/api/quick-sessions/:code/leave', (req: Request, res: Response) => {
    const code = normalizeQuickCode(req.params.code);
    const session = quickLiveSessions.get(code);
    if (!session) {
      res.json({ ok: true });
      return;
    }

    const body = (req.body || {}) as { participantId?: unknown; hostSecret?: unknown };
    const pid = String(body.participantId || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 40);
    const hostSecret = typeof body.hostSecret === 'string' ? body.hostSecret : '';
    const isHost = hostSecret.length > 0 && timingSafeUtf8Equal(hostSecret, session.hostSecret);

    if (isHost) {
      session.active = false;
      session.rev += 1;
      session.updatedAt = Date.now();
      scheduleQuickSessionsSave();
      broadcastQuickSession(session, 'ended');
      setTimeout(() => {
        quickLiveSessions.delete(code);
        scheduleQuickSessionsSave();
      }, 4000);
    } else if (pid && session.participants.has(pid)) {
      session.participants.delete(pid);
      const bucket = session.sseClients.get(pid);
      if (bucket) {
        for (const clientRes of bucket) {
          try {
            clientRes.end();
          } catch {
            // ignore
          }
        }
        session.sseClients.delete(pid);
      }
      session.updatedAt = Date.now();
      scheduleQuickSessionsSave();
      broadcastQuickSession(session, 'snapshot');
    }

    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Táctika server listening on http://0.0.0.0:${PORT}`);
  });

  const handleShutdown = () => {
    if (saveCacheTimer) {
      clearTimeout(saveCacheTimer);
      saveCacheTimer = null;
    }
    saveQuickSessionsToDiskImmediate();
    process.exit(0);
  };
  process.once('SIGINT', handleShutdown);
  process.once('SIGTERM', handleShutdown);
}

startServer().catch((err) => {
  console.error('Fatal server error:', err);
  process.exit(1);
});
