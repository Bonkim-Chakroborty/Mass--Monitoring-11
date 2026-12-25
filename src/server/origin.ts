import type { Request } from 'express';

/**
 * Shared origin allowlist helper for both CORS (server.ts) and CSRF checks (auth middleware).
 * Supports same-origin requests, Vercel reverse-proxy forwarded hosts, APP_URL, and ALLOWED_ORIGINS.
 * Never allows wildcard '*'.
 */
export function getAllowedOrigins(): Set<string> {
  const allowed = new Set<string>();

  const appUrl = process.env['APP_URL']?.trim();
  if (appUrl) {
    try {
      allowed.add(new URL(appUrl).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }

  const extra = process.env['ALLOWED_ORIGINS'] ?? '';
  for (const raw of extra.split(',')) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    try {
      allowed.add(new URL(trimmed).origin);
    } catch {
      // Ignore malformed entry
    }
  }

  return allowed;
}

export function isAllowedOrigin(origin: string | undefined, req: Request): boolean {
  if (!origin) return true; // Non-browser / same-origin server-to-server requests

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    return false;
  }

  // 1. Direct host match (same-origin)
  const rawHost = req.headers.host;
  if (rawHost && parsedOrigin.host === rawHost.trim()) {
    return true;
  }

  // 2. Reverse-proxy forwarded host match (e.g., Vercel /api/* rewrite -> Cloud Run)
  const fwdHost = req.headers['x-forwarded-host'];
  if (typeof fwdHost === 'string') {
    const firstFwd = fwdHost.split(',')[0]?.trim();
    if (firstFwd && parsedOrigin.host === firstFwd) {
      return true;
    }
  }

  // 3. Explicit production allowlist (APP_URL + ALLOWED_ORIGINS)
  const allowed = getAllowedOrigins();
  return allowed.has(parsedOrigin.origin);
}
