import bridge from '@vkontakte/vk-bridge';
import type {
  DemoPayResponse,
  PaymentResponse,
  StorePayload,
  VkUser,
} from './types';

const DEMO_STORAGE_KEY = 'aurum_demo_user_id';
const DEMO_FALLBACK_ID = 1000001;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

let cachedLaunch: string | null = null;
let launchPromise: Promise<string> | null = null;

/**
 * VK Bridge вне ВКонтакте может не ответить вовсе. Ограничиваем ожидание,
 * чтобы приложение не зависало на экране загрузки в обычном браузере.
 */
function withTimeout<T>(promise: Promise<T>, ms = 1500): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('VK Bridge timeout')), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        window.clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function readLocationLaunch(): string {
  const query = window.location.search.replace(/^\?/, '');
  if (query.includes('vk_user_id=') && query.includes('sign=')) return query;
  const hash = window.location.hash.replace(/^#/, '');
  if (hash.includes('vk_user_id=') && hash.includes('sign=')) return hash;
  return '';
}

/**
 * Возвращает исходную строку launch-параметров. Именно её проверяет сервер,
 * поэтому не пересобираем параметры вручную, если они уже есть в URL.
 */
export async function getLaunchString(): Promise<string> {
  if (cachedLaunch !== null) return cachedLaunch;

  const local = readLocationLaunch();
  if (local) {
    cachedLaunch = local;
    return local;
  }

  if (!launchPromise) {
    launchPromise = (async () => {
      try {
        const params = await withTimeout(bridge.send('VKWebAppGetLaunchParams'));
        const search = new URLSearchParams();
        for (const [key, value] of Object.entries(params as Record<string, unknown>)) {
          if (value === undefined || value === null || value === '') continue;
          search.set(key, String(value));
        }
        return search.toString();
      } catch {
        return '';
      }
    })().finally(() => {
      launchPromise = null;
    });
  }

  cachedLaunch = await launchPromise;
  return cachedLaunch;
}

export function readDemoUserId(): number {
  const params = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const fromUrl = Number(
    params.get('demo_user_id') ||
      params.get('demoUserId') ||
      hash.get('demo_user_id') ||
      hash.get('demoUserId') ||
      0,
  );
  if (Number.isFinite(fromUrl) && fromUrl > 0) {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, String(fromUrl));
    } catch {
      // Приватный режим может запрещать localStorage.
    }
    return fromUrl;
  }

  try {
    const stored = Number(localStorage.getItem(DEMO_STORAGE_KEY) || 0);
    if (Number.isFinite(stored) && stored > 0) return stored;
  } catch {
    // Игнорируем недоступное хранилище.
  }
  return DEMO_FALLBACK_ID;
}

export function setDemoUserId(id: number): void {
  if (!Number.isFinite(id) || id <= 0) return;
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, String(id));
  } catch {
    // Игнорируем недоступное хранилище.
  }
}

export function readRefId(): number {
  const params = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const value = Number(params.get('ref') || hash.get('ref') || 0);
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

function readAppIdFromLocation(): number {
  const search = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const raw = search.get('vk_app_id') || hash.get('vk_app_id') || import.meta.env.VITE_VK_APP_ID || '0';
  const id = Number(raw);
  return Number.isFinite(id) && id > 0 ? Math.round(id) : 0;
}

/** Определяет ID приложения: launch params -> env -> значение с сервера. */
export function resolveAppId(serverAppId = 0): number {
  return readAppIdFromLocation() || (Number(serverAppId) > 0 ? Math.round(Number(serverAppId)) : 0);
}

export function getAppLink(appId: number, hash = ''): string {
  const resolved = resolveAppId(appId);
  const normalizedHash = hash ? (hash.startsWith('#') ? hash : `#${hash}`) : '';
  if (resolved > 0) return `https://vk.com/app${resolved}${normalizedHash}`;
  // Fallback без домена github.io: если appId неизвестен, используем ссылку на VK Mini Apps.
  return `https://vk.com/apps${normalizedHash}`;
}

export function getReferralLink(appId: number, userId: number): string {
  const ref = Number.isFinite(userId) && userId > 0 ? `ref=${Math.round(userId)}` : '';
  return getAppLink(appId, ref);
}

export function getProductLink(appId: number, productId: string): string {
  const safeId = encodeURIComponent(String(productId || '').trim());
  return getAppLink(appId, safeId ? `product=${safeId}` : '');
}

export function isInsideVk(): boolean {
  const search = window.location.search;
  return search.includes('vk_app_id=') || search.includes('vk_user_id=') || search.includes('vk_platform=');
}

export function getViewerId(): number {
  if (cachedLaunch) {
    const params = new URLSearchParams(cachedLaunch);
    const id = Number(params.get('vk_user_id') || 0);
    if (Number.isFinite(id) && id > 0) return id;
  }
  return readDemoUserId();
}

async function authHeaders(): Promise<Record<string, string>> {
  const launch = await getLaunchString();
  if (launch) return { Authorization: `Bearer ${launch}` };
  return { 'x-demo-user-id': String(readDemoUserId()) };
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const auth = await authHeaders();
  for (const [key, value] of Object.entries(auth)) headers.set(key, value);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(path, { ...init, headers, cache: 'no-store' });
  } catch {
    throw new ApiError('Не удалось связаться с сервером. Проверьте соединение.', 0);
  }

  const raw = await response.text();
  let data: unknown = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : `Ошибка сервера (${response.status})`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export function loadStore(): Promise<StorePayload> {
  return apiRequest<StorePayload>('/api/store');
}

export function postAction(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  return apiRequest<Record<string, unknown>>('/api/store', {
    method: 'POST',
    body: JSON.stringify({ action, payload }),
  });
}

export function createPayment(
  productId: string,
  promoCode: string,
  refId: number,
): Promise<PaymentResponse> {
  return apiRequest<PaymentResponse>('/api/create-payment', {
    method: 'POST',
    body: JSON.stringify({ productId, promoCode, refId }),
  });
}

export function confirmDemoPayment(orderId: string): Promise<DemoPayResponse> {
  return apiRequest<DemoPayResponse>('/api/demo-pay', {
    method: 'POST',
    body: JSON.stringify({ orderId }),
  });
}

export async function fetchVkUser(): Promise<VkUser | null> {
  try {
    const user = await withTimeout(bridge.send('VKWebAppGetUserInfo'));
    const name = `${user.first_name || ''} ${user.last_name || ''}`.trim();
    return {
      id: user.id,
      name: name || 'Участник клуба',
      photo: user.photo_100 || '',
    };
  } catch {
    return null;
  }
}

export async function copyText(text: string): Promise<void> {
  try {
    await withBridgeTimeout(bridge.send('VKWebAppCopyText', { text }), 1500);
    return;
  } catch {
    // VK Bridge недоступен — используем браузерный API.
  }
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    // Последний fallback для старых WebView.
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  document.execCommand('copy');
  document.body.removeChild(area);
}

export type ShareResult = 'shared' | 'shared_external' | 'copied';

export async function shareLink(link: string): Promise<ShareResult> {
  // Внутри ВКонтакте используем нативный шаринг.
  if (isInsideVk()) {
    try {
      await withBridgeTimeout(bridge.send('VKWebAppShare', { link }), 3000);
      return 'shared';
    } catch {
      // Если нативный шаринг недоступен, пробуем fallback ниже.
    }
  }

  // Fallback для браузера: открыть окно шаринга ВК и скопировать ссылку.
  try {
    const shareUrl = `https://vk.com/share.php?url=${encodeURIComponent(link)}`;
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
    await copyText(link);
    return 'shared_external';
  } catch {
    await copyText(link);
    return 'copied';
  }
}

export function taptic(type: 'success' | 'warning' | 'error'): void {
  withBridgeTimeout(bridge.send('VKWebAppTapticNotificationOccurred', { type }), 1200).catch(() => {
    // Тактильная отдача есть не на всех платформах.
  });
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

/** Оборачивает вызов VK Bridge, чтобы интерфейс не зависал вне ВКонтакте. */
export function withBridgeTimeout<T>(promise: Promise<T>, ms = 2000): Promise<T> {
  return withTimeout(promise, ms);
}
