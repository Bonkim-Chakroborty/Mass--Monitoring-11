import dotenv from 'dotenv';
dotenv.config();

import path from 'node:path';
import fs from 'node:fs';
import express, { type Request, type Response, type NextFunction } from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { authRouter } from './src/server/routes/authRoutes.ts';
import { messRouter } from './src/server/routes/messRoutes.ts';
import { phase4Router } from './src/server/routes/phase4Routes.ts';
import { checkDatabaseReady, closePool, isSqlConfigured } from './src/db/index.ts';
import { getDhakaDateStr, getDhakaTimeHHMM, MESS_TIMEZONE } from './src/server/domain.ts';
import { isAllowedOrigin } from './src/server/origin.ts';

const PORT = Number(process.env['PORT'] || 3000);
const isProduction = process.env['NODE_ENV'] === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Secure HTTP headers (allow Google Fonts, Firebase Auth popup, and iframe embedding where used)
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    }),
  );

  // Strict origin-checked CORS (never wildcard '*' for authenticated endpoints)
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin && isAllowedOrigin(origin, req)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Authorization, Content-Type, Idempotency-Key, X-Requested-With',
      );
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  // General API rate limiter
  app.use(
    '/api',
    rateLimit({
      windowMs: 60 * 1000,
      max: 180,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many requests. Please slow down.' },
    }),
  );

  // Lightweight liveness endpoint for Cloud Run startup/liveness probes (no DB query)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'mess-manager-api',
      databaseConfigured: isSqlConfigured(),
      timezone: MESS_TIMEZONE,
      serverDate: getDhakaDateStr(),
      serverTime: getDhakaTimeHHMM(),
    });
  });

  // Readiness endpoint verifying live PostgreSQL connectivity (safe, leaks zero credentials)
  app.get('/api/health/ready', async (_req: Request, res: Response) => {
    if (!isSqlConfigured()) {
      res.status(503).json({ ok: false, database: 'unconfigured' });
      return;
    }
    const ready = await checkDatabaseReady();
    if (!ready) {
      res.status(503).json({ ok: false, database: 'unavailable' });
      return;
    }
    res.json({
      ok: true,
      database: 'connected',
      timezone: MESS_TIMEZONE,
      serverDate: getDhakaDateStr(),
    });
  });

  // Mount real backend routers
  app.use('/api/auth', authRouter);
  app.use('/api/v1', phase4Router);
  app.use('/api', messRouter);

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Production static assets (monolith mode) OR API-only JSON fallback (Cloud Run backend mode)
  if (isProduction) {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get(/^(?!\/api).*/, (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      app.get('/', (_req: Request, res: Response) => {
        res.json({ ok: true, service: 'mess-manager-api', mode: 'backend-only' });
      });
      app.use((_req: Request, res: Response) => {
        res.status(404).json({ error: 'Not found. Frontend is served separately on Vercel.' });
      });
    }
  } else {
    // Dynamic import keeps Vite out of production Cloud Run startup path
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Centralized sanitized error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`MESS MANAGER server listening on http://0.0.0.0:${PORT}`);
  });

  // Graceful shutdown for Cloud Run container lifecycle
  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

void startServer();
