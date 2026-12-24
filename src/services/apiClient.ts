/**
 * Real REST API client for the MESS MANAGER Node.js / Express + PostgreSQL backend.
 *
 * Security invariant:
 * - Auth tokens are read from an in-memory provider (NEVER stored in localStorage).
 * - Non-OK responses throw ApiError with the sanitized server message so UI never fakes success.
 */

export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || '';

export const isRestApiConfigured = true;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type TokenGetter = () => Promise<string | null> | string | null;

let tokenProvider: TokenGetter = () => null;

export function setApiTokenProvider(getter: TokenGetter): void {
  tokenProvider = getter;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  idempotencyKey?: string;
  skipAuth?: boolean;
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (options.idempotencyKey) {
    headers['Idempotency-Key'] = options.idempotencyKey;
  }

  if (!options.skipAuth) {
    const token = await tokenProvider();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: options.method ?? 'GET',
    headers,
    credentials: 'include',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    let message = response.statusText || 'Request failed';
    try {
      const data = (await response.json()) as { error?: string; message?: string };
      message = data.error || data.message || message;
    } catch {
      const text = await response.text().catch(() => '');
      if (text) message = text;
    }
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as T;
}

export async function fetchAuthenticatedBlob(
  endpoint: string,
  options: { headers?: Record<string, string> } = {},
): Promise<{ blob: Blob; filename: string | null }> {
  const headers: Record<string, string> = { ...options.headers };
  const token = await tokenProvider();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'GET',
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    let message = response.statusText || 'Download failed';
    try {
      const data = (await response.json()) as { error?: string; message?: string };
      message = data.error || data.message || message;
    } catch {
      // Ignore JSON parse errors for non-JSON error responses
    }
    throw new ApiError(response.status, message);
  }

  const disp = response.headers.get('content-disposition') ?? '';
  const match = /filename="?([^";]+)"?/i.exec(disp);
  const blob = await response.blob();
  return { blob, filename: match?.[1] ?? null };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

