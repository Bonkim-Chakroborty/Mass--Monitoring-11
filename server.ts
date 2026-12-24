import dotenv from 'dotenv';
dotenv.config();

import path from 'node:path';
import fs from 'node:fs';
import express, { type Request, type Response, type NextFunction } from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createServer as createViteServer } from 'vite';
import { authRouter } from './src/server/routes/authRoutes.ts';
import { messRouter } from './src/server/routes/messRoutes.ts';
import { phase4Router } from './src/server/routes/phase4Routes.ts';
import { isSqlConfigured } from './src/db/index.ts';
import { getDhakaDateStr, getDhakaTimeHHMM, MESS_TIMEZONE } from './src/server/domain.ts';

const PORT = Number(process.env['PORT'] || 3000);
const isProduction = process.env['NODE_ENV'] === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Secure HTTP headers (allow Google Fonts, Firebase Auth popup, and AI Studio iframe embedding)
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    }),
  );

  // Strict origin-checked CORS (never wildcard '*' for authenticated endpoints)
  const extraOrigins = (process.env['ALLOWED_ORIGINS'] ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
    if (origin) {
      let allowed = false;
      try {
        const originHost = new URL(origin).host;
        if (host && originHost === host) allowed = true;
        if (extraOrigins.includes(origin)) allowed = true;
        if (process.env['APP_URL'] && origin === new URL(process.env['APP_URL']).origin) allowed = true;
      } catch {
        allowed = false;
      }
      if (allowed) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Idempotency-Key');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      }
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

  // Lightweight health endpoint (no eager DB query on boot!)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      databaseConfigured: isSqlConfigured(),
      timezone: MESS_TIMEZONE,
      serverDate: getDhakaDateStr(),
      serverTime: getDhakaTimeHHMM(),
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

  // Production static assets or Vite dev middleware
  if (isProduction) {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get(/^(?!\/api).*/, (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MESS MANAGER server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
