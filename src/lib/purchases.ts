import type { Purchase, VKUser } from '../types';

const KEY_PREFIX = 'vk-digital-store:purchases:';
const ADMIN_DEMO_KEY = 'vk-digital-store:admin-demo';

const storageKey = (userId: number) => `${KEY_PREFIX}${userId > 0 ? userId : 'guest'}`;

export const readPurchases = (userId: number): Purchase[] => {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((item): item is Purchase => {
      if (!item || typeof item !== 'object') return false;
      const record = item as Record<string, unknown>;
      return typeof record.productId === 'string' && typeof record.title === 'string';
    });
  } catch {
    return [];
  }
};

export const writePurchases = (userId: number, purchases: Purchase[]) => {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(purchases));
  } catch {
    // Приватный режим браузера может запрещать запись — покупка останется в памяти.
  }
};

export const mergePurchases = (base: Purchase[], incoming: Purchase[]): Purchase[] => {
  const map = new Map<string, Purchase>();

  for (const purchase of [...base, ...incoming]) {
    const existing = map.get(purchase.productId);
    if (!existing || new Date(purchase.purchasedAt) > new Date(existing.purchasedAt)) {
      map.set(purchase.productId, purchase);
    }
  }

  return [...map.values()].sort(
    (a, b) => new Date(b.purchasedAt).getTime() - new Date(a.purchasedAt).getTime(),
  );
};

export const isPurchased = (purchases: Purchase[], productId: string) =>
  purchases.some((purchase) => purchase.productId === productId);

export const isAdminDemoEnabled = (): boolean => {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('admin') === '1';
    if (fromUrl) {
      localStorage.setItem(ADMIN_DEMO_KEY, '1');
      return true;
    }
    return localStorage.getItem(ADMIN_DEMO_KEY) === '1';
  } catch {
    return false;
  }
};

export const setAdminDemoEnabled = (enabled: boolean) => {
  try {
    if (enabled) {
      localStorage.setItem(ADMIN_DEMO_KEY, '1');
    } else {
      localStorage.removeItem(ADMIN_DEMO_KEY);
    }
  } catch {
    // Игнорируем недоступность localStorage.
  }
};

export const getAdminStatus = (user: VKUser, adminVkId: string): { isAdmin: boolean; demo: boolean } => {
  const demo = isAdminDemoEnabled();
  const normalizedAdminId = adminVkId.trim();
  const matchesId = normalizedAdminId !== '' && String(user.id) === normalizedAdminId;

  return { isAdmin: demo || matchesId, demo };
};
