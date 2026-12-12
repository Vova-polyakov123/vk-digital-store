import type { Promo, StoreDb } from './types.js';

const now = Date.now();

/**
 * Начальные данные для серверного хранилища.
 * Каталог товаров в витрине берётся из Supabase (src/supabase.ts),
 * но промокоды и демо-структура полезны для API.
 */
export const DEFAULT_PROMOS: Promo[] = [
  { code: 'START20', discountPercent: 20, createdAt: now - 10 * 86400000 },
  { code: 'PRIVATE10', discountPercent: 10, createdAt: now - 5 * 86400000 },
];

export function createInitialDb(): StoreDb {
  return {
    version: 1,
    seeded: true,
    products: [],
    promos: DEFAULT_PROMOS.map((promo) => ({ ...promo })),
    purchases: [],
    reviews: [],
    referrals: {},
    notifications: [],
    updatedAt: Date.now(),
  };
}
