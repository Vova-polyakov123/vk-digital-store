import type { VercelRequest, VercelResponse } from '@vercel/node';

export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

export function readBody(req: VercelRequest): Record<string, any> {
  const body = req.body;
  if (!body) return {};
  if (typeof body === 'string') {
    const trimmed = body.trim();
    if (!trimmed) return {};
    try {
      const parsed = JSON.parse(trimmed);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      try {
        return Object.fromEntries(new URLSearchParams(trimmed).entries());
      } catch {
        return {};
      }
    }
  }
  if (body instanceof URLSearchParams) {
    return Object.fromEntries(body.entries());
  }
  return typeof body === 'object' ? (body as Record<string, any>) : {};
}

export function noStore(res: VercelResponse): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
}

export function sendError(res: VercelResponse, error: unknown): VercelResponse {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error('[api] unhandled error', error);
  return res.status(500).json({ error: 'Внутренняя ошибка сервера. Попробуйте позже.' });
}

export function methodNotAllowed(res: VercelResponse, allow: string): VercelResponse {
  res.setHeader('Allow', allow);
  return res.status(405).json({ error: 'Метод не поддерживается.' });
}

export function getQueryString(req: VercelRequest, name: string): string {
  const value = req.query?.[name];
  if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0] : '';
  return typeof value === 'string' ? value : '';
}
