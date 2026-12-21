import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { createAssistantRouter } from './server/routes/assistant.ts';
import { createBillingRouter, registerBillingWebhookRoutes } from './server/routes/billing.ts';
import { createMediaRouter } from './server/routes/media.ts';
import {
  createQuickSessionsRouter,
  flushQuickSessionsOnShutdown
} from './server/routes/quick-sessions.ts';
import { PORT } from './server/shared.ts';

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', true);

  // Raw body parser only for webhooks that require HMAC signature validation
  registerBillingWebhookRoutes(app);

  app.use((req: Request, res: Response, next) => {
    if (req.path === '/api/plays/video' || req.path === '/api/plays/import-media') return next();
    express.json({ limit: '1mb' })(req, res, next);
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      mercadopagoConfigured: Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN),
      paddleConfigured: Boolean(process.env.PADDLE_API_KEY)
    });
  });

  app.use('/api/billing', createBillingRouter());
  app.use('/api/plays', createMediaRouter());
  app.use('/api/assistant', createAssistantRouter());
  app.use('/api/quick-sessions', createQuickSessionsRouter());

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
    flushQuickSessionsOnShutdown();
    process.exit(0);
  };
  process.once('SIGINT', handleShutdown);
  process.once('SIGTERM', handleShutdown);
}

startServer().catch((err) => {
  console.error('Fatal server error:', err);
  process.exit(1);
});
