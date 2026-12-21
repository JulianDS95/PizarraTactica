import crypto from 'crypto';
import dotenv from 'dotenv';
import ffmpegStatic from 'ffmpeg-static';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import path from 'path';

dotenv.config();

export const FFMPEG_BIN =
  typeof ffmpegStatic === 'string' && ffmpegStatic.trim() && fs.existsSync(ffmpegStatic)
    ? ffmpegStatic
    : 'ffmpeg';

export const PORT = Number(process.env.PORT || 3000);
export const PUBLIC_APP_URL = (process.env.PUBLIC_APP_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');

// Shared Gemini text/reasoning client (server-side only)
export const ai = process.env.GEMINI_API_KEY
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
export const mediaImportAi = process.env.GEMINI_API_KEY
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

// Dedicated v1beta client for Gemini TTS (SDK >=3.0 defaults to v1 where TTS models return 404)
export const audioAi = process.env.GEMINI_API_KEY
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

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

const ADMIN_BOOTSTRAP_EMAIL = 'juliandossantos95@gmail.com';

export function isAdminEmail(email: string, emailVerified: boolean): boolean {
  if (!emailVerified || !email) return false;
  const normalized = email.trim().toLowerCase();
  const extra = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return normalized === ADMIN_BOOTSTRAP_EMAIL || extra.includes(normalized);
}

export function readFirebaseWebApiKey(): string {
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

export async function verifyFirebaseBearerToken(
  authHeader: string | undefined
): Promise<VerifiedFirebaseUser | null> {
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

export function timingSafeHexEqual(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    if (bufA.length === 0 || bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

export function timingSafeUtf8Equal(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length === 0 || bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

// Lightweight in-memory sliding-window rate limiter for media imports (per IP/user)
const IMPORT_MEDIA_WINDOW_MS = 10 * 60 * 1000;
const IMPORT_MEDIA_MAX_REQUESTS = 8;
const importMediaBuckets = new Map<string, number[]>();

export function checkImportMediaRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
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

export function detectMediaMime(
  buf: Buffer
): 'image/png' | 'image/jpeg' | 'image/webp' | 'application/pdf' | null {
  if (buf.length < 12) return null;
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
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  if (buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }
  return null;
}
