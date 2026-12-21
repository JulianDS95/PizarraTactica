import crypto from 'crypto';
import express from 'express';
import type { Express, Request, Response, Router } from 'express';
import {
  PUBLIC_APP_URL,
  isAdminEmail,
  timingSafeHexEqual,
  verifyFirebaseBearerToken
} from '../shared.ts';
import type { VerifiedFirebaseUser } from '../shared.ts';

interface BillingPlanMeta {
  id: 'pro' | 'club';
  name: string;
  usdMonthly: number;
  usdAnnualMonthly: number;
  arsMonthly: number;
  arsAnnualMonthly: number;
  maxCoaches: number;
}

export const BILLING_PLANS: Record<'pro' | 'club', BillingPlanMeta> = {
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

function getPaddleApiBase(): string {
  const env = (process.env.PADDLE_ENV || 'sandbox').trim().toLowerCase();
  return env === 'live' || env === 'production'
    ? 'https://api.paddle.com'
    : 'https://sandbox-api.paddle.com';
}

function verifyPaddleSignature(
  rawBody: Buffer,
  sigHeader: string | undefined,
  secret: string
): boolean {
  if (!sigHeader || !secret) return false;
  const parts = sigHeader.split(';');
  let timestamp = '';
  const signatures: string[] = [];
  for (const part of parts) {
    const [k, v] = part.split('=');
    const key = (k || '').trim();
    const val = (v || '').trim();
    if (key === 'ts' && val) timestamp = val;
    if (key === 'h1' && val) signatures.push(val);
  }
  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) return false;
  const tsNum = Number(timestamp);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > 300) return false;
  const signedPayload = `${timestamp}:${rawBody.toString('utf8')}`;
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

async function createPaddleCheckout(
  user: VerifiedFirebaseUser,
  planMeta: BillingPlanMeta,
  cadence: 'monthly' | 'annual'
): Promise<{ checkoutUrl: string } | { error: string; status: number }> {
  const apiKey = (process.env.PADDLE_API_KEY || '').trim();
  if (!apiKey) {
    return {
      status: 501,
      error:
        'Configurá PADDLE_API_KEY en tu archivo .env para habilitar suscripciones internacionales con Paddle.'
    };
  }

  const rawPriceId =
    planMeta.id === 'club'
      ? cadence === 'annual'
        ? process.env.PADDLE_PRICE_CLUB_ANNUAL || process.env.PADDLE_PRICE_CLUB_MONTHLY
        : process.env.PADDLE_PRICE_CLUB_MONTHLY
      : cadence === 'annual'
        ? process.env.PADDLE_PRICE_PRO_ANNUAL || process.env.PADDLE_PRICE_PRO_MONTHLY
        : process.env.PADDLE_PRICE_PRO_MONTHLY;
  const priceId = (rawPriceId || '').trim();

  if (!priceId) {
    return {
      status: 501,
      error:
        'Configurá el PADDLE_PRICE_* correspondiente en tu archivo .env para iniciar el checkout con Paddle.'
    };
  }

  const payload: Record<string, unknown> = {
    collection_mode: 'automatic',
    items: [{ price_id: priceId, quantity: 1 }],
    custom_data: {
      uid: user.uid,
      plan: planMeta.id,
      cadence
    },
    checkout: {
      url: `${PUBLIC_APP_URL}/?billing=paddle_return`
    }
  };
  if (user.email) {
    payload.customer_details = { email: user.email };
  }

  const resp = await fetch(`${getPaddleApiBase()}/transactions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const body = (await resp.json().catch(() => ({}))) as {
    data?: { checkout?: { url?: string } };
    error?: { detail?: string };
  };
  const checkoutUrl = body?.data?.checkout?.url || '';
  if (!resp.ok || !checkoutUrl) {
    return {
      status: 502,
      error: (body.error && body.error.detail) || 'Paddle no devolvió una URL de checkout.'
    };
  }
  return { checkoutUrl };
}

/**
 * Must be registered before global express.json() so Paddle HMAC verification
 * receives the untouched raw request body.
 */
export function registerBillingWebhookRoutes(app: Express): void {
  app.post(
    '/api/billing/webhook/paddle',
    express.raw({ type: 'application/json' }),
    (req: Request, res: Response) => {
      const secret = (process.env.PADDLE_WEBHOOK_SECRET || '').trim();
      if (!secret) {
        res.status(501).json({ error: 'PADDLE_WEBHOOK_SECRET no configurado' });
        return;
      }
      const rawBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.from(String(req.body || ''));
      const sigHeader =
        typeof req.headers['paddle-signature'] === 'string' ? req.headers['paddle-signature'] : '';
      if (!verifyPaddleSignature(rawBuf, sigHeader, secret)) {
        res.status(400).json({ error: 'Firma Paddle inválida' });
        return;
      }
      res.json({ received: true });
    }
  );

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
}

export function createBillingRouter(): Router {
  const router = express.Router();

  router.get('/plans', (_req: Request, res: Response) => {
    res.json({
      trialDays: 14,
      plans: Object.values(BILLING_PLANS),
      providers: {
        mercadopago: Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN),
        paddle: Boolean(process.env.PADDLE_API_KEY)
      }
    });
  });

  router.post('/checkout', async (req: Request, res: Response) => {
    const verifiedUser = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!verifiedUser) {
      res.status(401).json({ error: 'Iniciá sesión para continuar con la suscripción.' });
      return;
    }

    if (isAdminEmail(verifiedUser.email, verifiedUser.emailVerified)) {
      res.json({
        adminBypass: true,
        plan: 'admin',
        status: 'active',
        message: 'Tu cuenta tiene acceso Admin Full activo con todos los deportes habilitados.'
      });
      return;
    }

    const body = (req.body || {}) as {
      provider?: unknown;
      plan?: unknown;
      cadence?: unknown;
    };
    const provider =
      body.provider === 'paddle' ? 'paddle' : body.provider === 'mercadopago' ? 'mercadopago' : '';
    const planKey = body.plan === 'club' ? 'club' : body.plan === 'pro' ? 'pro' : '';
    const cadence = body.cadence === 'annual' ? 'annual' : 'monthly';

    if (!provider || !planKey) {
      res.status(400).json({ error: 'Seleccioná un plan y una pasarela de pago válida.' });
      return;
    }

    const planMeta = BILLING_PLANS[planKey];
    const result =
      provider === 'paddle'
        ? await createPaddleCheckout(verifiedUser, planMeta, cadence)
        : await createMercadoPagoCheckout(verifiedUser, planMeta, cadence);

    if ('error' in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ checkoutUrl: result.checkoutUrl, provider, plan: planMeta.id, cadence });
  });

  router.post('/verify-return', async (req: Request, res: Response) => {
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
      transactionId?: unknown;
      preapprovalId?: unknown;
    };
    const provider =
      body.provider === 'paddle' ? 'paddle' : body.provider === 'mercadopago' ? 'mercadopago' : '';
    if (!provider) {
      res.status(400).json({ error: 'Pasarela de pago inválida.' });
      return;
    }

    if (provider === 'paddle') {
      const apiKey = (process.env.PADDLE_API_KEY || '').trim();
      const transactionId = String(body.transactionId || '').trim();
      if (!apiKey || !/^txn_[a-zA-Z0-9]{10,60}$/.test(transactionId)) {
        res.json({
          ok: true,
          provider: 'paddle',
          paid: false,
          pending: true,
          message:
            'Retorno de Paddle recibido. Si ya completaste el pago, la suscripción se activará al confirmarse el webhook.'
        });
        return;
      }

      try {
        const resp = await fetch(
          `${getPaddleApiBase()}/transactions/${encodeURIComponent(transactionId)}`,
          {
            headers: { Authorization: `Bearer ${apiKey}` }
          }
        );
        const payload = (await resp.json().catch(() => ({}))) as {
          data?: { status?: string; custom_data?: { uid?: string; plan?: string } };
        };
        if (!resp.ok || !payload.data) {
          res.json({
            ok: false,
            provider: 'paddle',
            paid: false,
            pending: true,
            message: 'No pudimos consultar el estado de Paddle todavía. Verificá en unos segundos.'
          });
          return;
        }
        const tx = payload.data;
        if (tx.custom_data?.uid !== verifiedUser.uid) {
          res.status(403).json({ error: 'La transacción de pago no pertenece a esta cuenta.' });
          return;
        }
        const paid = tx.status === 'completed' || tx.status === 'paid' || tx.status === 'billed';
        res.json({
          ok: true,
          provider: 'paddle',
          paid,
          pending: !paid,
          plan: tx.custom_data?.plan || 'pro',
          transactionStatus: tx.status || ''
        });
        return;
      } catch {
        res.json({
          ok: false,
          provider: 'paddle',
          paid: false,
          pending: true,
          message: 'Error temporal consultando Paddle.'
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
        message:
          'Retorno de Mercado Pago registrado. Tu suscripción se reflejará en tu cuenta apenas se confirme el débito.'
      });
      return;
    }

    try {
      const resp = await fetch(
        `https://api.mercadopago.com/preapproval/${encodeURIComponent(preapprovalId)}`,
        {
          headers: { Authorization: `Bearer ${mpToken}` }
        }
      );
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

  return router;
}
