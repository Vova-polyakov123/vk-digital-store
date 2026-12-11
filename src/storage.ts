import type { Product } from './types';

const FAV_KEY = 'vkds_favorites';
const CART_KEY = 'vkds_cart';
const THEME_KEY = 'vkds_theme';
const BONUS_KEY = 'vkds_bonus_points';

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Приватный режим или переполнение хранилища.
  }
}

export function loadFavorites(): string[] {
  const data = safeRead<unknown>(FAV_KEY, []);
  return Array.isArray(data) ? data.filter((x): x is string => typeof x === 'string') : [];
}

export function saveFavorites(ids: string[]): void {
  safeWrite(FAV_KEY, Array.from(new Set(ids)));
}

export function toggleFavorite(ids: string[], productId: string): string[] {
  const set = new Set(ids);
  if (set.has(productId)) set.delete(productId);
  else set.add(productId);
  const next = Array.from(set);
  saveFavorites(next);
  return next;
}

export function loadCart(): string[] {
  const data = safeRead<unknown>(CART_KEY, []);
  return Array.isArray(data) ? data.filter((x): x is string => typeof x === 'string') : [];
}

export function saveCart(ids: string[]): void {
  safeWrite(CART_KEY, Array.from(new Set(ids)));
}

export function toggleCart(ids: string[], productId: string): string[] {
  const set = new Set(ids);
  if (set.has(productId)) set.delete(productId);
  else set.add(productId);
  const next = Array.from(set);
  saveCart(next);
  return next;
}

export function clearCart(): void {
  saveCart([]);
}

export function loadTheme(): 'dark' | 'light' | null {
  const v = safeRead<unknown>(THEME_KEY, null);
  return v === 'light' || v === 'dark' ? v : null;
}

export function saveTheme(theme: 'dark' | 'light'): void {
  safeWrite(THEME_KEY, theme);
}

export function loadBonusPoints(): number {
  const v = safeRead<unknown>(BONUS_KEY, 0);
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : 0;
}

export function addBonusPoints(delta: number): number {
  const next = Math.max(0, loadBonusPoints() + Math.round(delta));
  safeWrite(BONUS_KEY, next);
  return next;
}

/** Синхронизация локального состояния с профилем (мягкая): объединяем избранное/корзину. */
export function mergeStringLists(local: string[], remote: string[]): string[] {
  return Array.from(new Set([...local, ...remote].filter(Boolean)));
}

export function cartTotal(products: Product[], cartIds: string[], discountPercent: number): number {
  const set = new Set(cartIds);
  const sum = products.filter((p) => set.has(p.id)).reduce((acc, p) => acc + p.price, 0);
  const discounted = Math.round(sum * (1 - Math.max(0, Math.min(90, discountPercent)) / 100));
  return Math.max(0, discounted);
}
