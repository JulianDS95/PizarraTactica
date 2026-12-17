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
}

startServer().catch((err) => {
  console.error('Fatal server error:', err);
  process.exit(1);
});
