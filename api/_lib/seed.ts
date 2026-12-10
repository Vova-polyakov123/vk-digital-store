import type { Promo, StoreDb } from './types';

const now = Date.now();

/**
 * Товары больше не сидятся в серверную базу: витрина загружает
 * их только из таблицы products в Supabase (см. src/supabase.ts).
 */
export const DEFAULT_PROMOS: Promo[] = [
  { code: 'PRIVATE10', discountPercent: 10, createdAt: now - 10 * 86400000 },
  { code: 'ACCESS20', discountPercent: 20, createdAt: now - 5 * 86400000 },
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
