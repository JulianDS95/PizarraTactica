import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_APP_URL = (process.env.PUBLIC_APP_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');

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
    usdMonthly: 12,
    usdAnnualMonthly: 10,
    arsMonthly: 14900,
    arsAnnualMonthly: 11900,
    maxCoaches: 1
  },
  club: {
    id: 'club',
    name: 'Táctika Club & Staff',
    usdMonthly: 29,
    usdAnnualMonthly: 23,
    arsMonthly: 34900,
    arsAnnualMonthly: 27900,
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

  app.use(express.json({ limit: '1mb' }));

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

    const body = (req.body || {}) as { displayName?: unknown; participantId?: unknown };
    const requestedId = String(body.participantId || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 40);
    const existing = requestedId ? session.participants.get(requestedId) : undefined;
    if (!existing && session.participants.size >= MAX_PARTICIPANTS_PER_SESSION) {
      res.status(429).json({ error: 'La sesión alcanzó el límite máximo de participantes.' });
      return;
    }

    const now = Date.now();
    const pid = existing ? existing.id : crypto.randomBytes(8).toString('hex');
    const name = sanitizeDisplayName(body.displayName, 'Participante');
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
