import crypto from 'node:crypto';
import type { VercelRequest } from '@vercel/node';
import type { SupportConfig, Viewer } from './types.js';

export type HashAlgorithm = 'sha1' | 'sha256';

export function env(name: string): string {
  return String(process.env[name] || '').trim();
}

export function envNumber(name: string, fallback = 0): number {
  const value = Number(env(name));
  return Number.isFinite(value) ? value : fallback;
}

/**
 * Включает демо-режим оплат, когда не настроены боевые ключи VK Pay.
 * В этом режиме деньги не списываются и demo-pay разрешён.
 */
export function isDemoPay(): boolean {
  return !(
    env('VK_MERCHANT_ID') &&
    env('VK_MERCHANT_PRIVATE_KEY') &&
    env('VK_APP_SECRET') &&
    env('VK_PAY_PUBLIC_KEY')
  );
}

export function getAppId(): number {
  return envNumber('VK_APP_ID') || envNumber('VITE_VK_APP_ID');
}

export function getGroupId(): number {
  return envNumber('VK_GROUP_ID') || envNumber('VITE_VK_GROUP_ID');
}

export function getMerchantId(): number {
  return envNumber('VK_MERCHANT_ID');
}

export function getSupportConfig(): SupportConfig {
  const groupId = getGroupId();
  const fallbackLink = groupId ? `https://vk.com/club${Math.abs(groupId)}` : 'https://vk.com/im';
  return {
    link: env('SUPPORT_GROUP_LINK') || fallbackLink,
    email: env('SUPPORT_EMAIL'),
    seller: env('SELLER_INFO') || 'AURUM PRIVATE DIGITAL CLUB',
  };
}

export function getLaunchFromRequest(req: VercelRequest): string {
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    return auth.slice('Bearer '.length).trim().slice(0, 8192);
  }
  const header = req.headers['x-launch-params'];
  const headerValue = Array.isArray(header) ? header[0] : header;
  if (typeof headerValue === 'string' && headerValue) return headerValue.slice(0, 8192);

  const query = req.query?.launch;
  if (typeof query === 'string' && query) return query.slice(0, 8192);

  const body = req.body as Record<string, unknown> | undefined;
  if (body && typeof body.launch === 'string') return body.launch.slice(0, 8192);
  return '';
}

export function parseLaunchString(input: string): URLSearchParams | null {
  if (!input) return null;
  let value = input.trim();
  if (value.startsWith('?')) value = value.slice(1);
  if (value.startsWith('#')) value = value.slice(1);
  try {
    return new URLSearchParams(value);
  } catch {
    return null;
  }
}

function timingSafeEqualStrings(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left, 'utf8');
  const rightBuffer = Buffer.from(right, 'utf8');
  if (leftBuffer.length !== rightBuffer.length) return false;
  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

/**
 * Проверяет подпись параметров запуска VK.
 * Алгоритм: HMAC-SHA256 по отсортированным vk_* параметрам,
 * значения кодируются через encodeURIComponent, подпись сравнивается в base64url.
 */
export function verifyLaunchParams(launch: string, secret: string): boolean {
  if (!launch || !secret) return false;
  const params = parseLaunchString(launch);
  if (!params) return false;
  const sign = params.get('sign') || '';
  if (!sign) return false;

  const entries: Array<[string, string]> = [];
  params.forEach((value, key) => {
    if (key.startsWith('vk_')) entries.push([key, value]);
  });
  if (entries.length === 0) return false;

  entries.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const query = entries.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&');
  const expected = crypto.createHmac('sha256', secret).update(query).digest('base64url');
  return timingSafeEqualStrings(expected, sign);
}

function getDemoUserId(req: VercelRequest): number {
  const header = req.headers['x-demo-user-id'];
  const headerValue = Array.isArray(header) ? header[0] : header;
  const fromHeader = Number(headerValue || 0);
  if (Number.isFinite(fromHeader) && fromHeader > 0) return fromHeader;

  const body = req.body as Record<string, unknown> | undefined;
  const fromBody = Number(body?.demoUserId || 0);
  if (Number.isFinite(fromBody) && fromBody > 0) return fromBody;

  const query = req.query?.demoUserId;
  const queryValue = Array.isArray(query) ? query[0] : query;
  const fromQuery = Number(queryValue || 0);
  return Number.isFinite(fromQuery) && fromQuery > 0 ? fromQuery : 0;
}

function getAdminIds(): number[] {
  // Поддерживаем несколько ID владельцев: ADMIN_VK_IDS="1,2,3" или ADMIN_VK_ID="1".
  const raw = `${env('ADMIN_VK_IDS')} ${env('ADMIN_VK_ID')} ${env('VITE_ADMIN_IDS')}`;
  const ids = raw
    .split(/[^0-9]+/)
    .map((v) => Number(v))
    .filter((v) => Number.isFinite(v) && v > 0)
    .map((v) => Math.round(v));
  return Array.from(new Set(ids));
}

export function resolveViewer(req: VercelRequest): Viewer {
  const launch = getLaunchFromRequest(req);
  const params = parseLaunchString(launch);
  const secret = env('VK_APP_SECRET');
  const adminIds = getAdminIds();
  const demo = isDemoPay();

  if (secret) {
    const valid = launch ? verifyLaunchParams(launch, secret) : false;
    if (!valid) {
      return { id: 0, isAdmin: false, demo, verified: false, invalid: Boolean(launch) };
    }

    const id = Number(params?.get('vk_user_id') || 0);
    const launchAppId = Number(params?.get('vk_app_id') || 0);
    const configuredAppId = getAppId();
    if (!Number.isFinite(id) || id <= 0) {
      return { id: 0, isAdmin: false, demo, verified: true, invalid: true };
    }
    if (configuredAppId && launchAppId && launchAppId !== configuredAppId) {
      return { id: 0, isAdmin: false, demo, verified: true, invalid: true };
    }
    return {
      id,
      isAdmin: adminIds.includes(id),
      demo,
      verified: true,
    };
  }

  // Демо-режим для локальной разработки: без секрета подпись проверить нельзя.
  const demoId = getDemoUserId(req) || Number(params?.get('vk_user_id') || 0) || 0;
  /**
   * В локальном демо-режиме не даём админку по произвольному x-demo-user-id,
   * иначе любой пользователь мог бы подтвердить чужие заказы.
   * В бою доступ администратора определяется только через проверенную подпись VK.
   */
  const allowDemoAdmin = !process.env.VERCEL && process.env.NODE_ENV !== 'production';
  const numericDemoId = Number.isFinite(demoId) ? Math.round(demoId) : 0;
  return {
    id: numericDemoId,
    isAdmin: allowDemoAdmin && numericDemoId > 0 && adminIds.includes(numericDemoId),
    demo: true,
    verified: false,
  };
}

export function createMerchantData(orderId: string, ts: number, amount: number): string {
  return Buffer.from(
    JSON.stringify({
      amount,
      order_id: orderId,
      currency: 'RUB',
      ts,
    }),
    'utf8',
  ).toString('base64');
}

export function createMerchantSign(merchantDataBase64: string, privateKey: string): string {
  return crypto
    .createHash('sha1')
    .update(merchantDataBase64 + privateKey, 'utf8')
    .digest('hex');
}

/**
 * Подпись параметров для VKWebAppOpenPayForm.
 * Алгоритм: ключи сортируются, объекты сериализуются как JSON, затем MD5.
 */
export function createAppSign(
  input: {
    amount: number;
    data: Record<string, unknown>;
    description: string;
    merchant_id: number;
    version?: number;
  },
  appSecret: string,
): string {
  const payload = Object.keys(input)
    .sort()
    .map((key) => {
      const value = input[key as keyof typeof input];
      if (value && typeof value === 'object') return `${key}=${JSON.stringify(value)}`;
      return `${key}=${String(value ?? '')}`;
    })
    .join('');
  return crypto.createHash('md5').update(payload + appSecret, 'utf8').digest('hex');
}

export function paymentDescription(title: string): string {
  const clean = title.replace(/\s+/g, ' ').trim();
  return clean.length > 60 ? `${clean.slice(0, 57)}...` : clean;
}

export function normalizePem(value: string): string {
  let key = value.replace(/\\n/g, '\n').replace(/\r/g, '').trim();
  if (!key) return '';
  if (key.startsWith('"') && key.endsWith('"')) key = key.slice(1, -1).trim();
  if (key.includes('BEGIN')) return key;
  const body = key.replace(/\s+/g, '');
  const lines = body.match(/.{1,64}/g)?.join('\n') || body;
  return `-----BEGIN PUBLIC KEY-----\n${lines}\n-----END PUBLIC KEY-----`;
}

export function getPayPublicKey(): string {
  return normalizePem(env('VK_PAY_PUBLIC_KEY'));
}

/**
 * VK Pay подписывает уведомление RSA-подписью по BASE64-данным.
 * Проверяем SHA-1 (основной) и SHA-256 (совместимость).
 */
export function verifyPayNotification(data: string, signature: string, publicKey: string): boolean {
  if (!data || !signature || !publicKey) return false;
  try {
    const signatureBuffer = Buffer.from(signature, 'base64');
    const dataBuffer = Buffer.from(data, 'utf8');
    for (const algorithm of ['RSA-SHA1', 'RSA-SHA256'] as const) {
      try {
        if (crypto.verify(algorithm, dataBuffer, publicKey, signatureBuffer)) return true;
      } catch {
        // Пробуем следующий алгоритм.
      }
    }
  } catch {
    return false;
  }
  return false;
}

export function decodeBase64Json(data: string): any | null {
  try {
    const normalized = data.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    const decoded = Buffer.from(padded, 'base64').toString('utf8');
    const parsed = JSON.parse(decoded);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function getPayClientId(): number {
  return getMerchantId() || envNumber('VK_PAY_CLIENT_ID') || getAppId();
}
