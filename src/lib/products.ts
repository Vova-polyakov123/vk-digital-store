import type { Product, ProductBadge, ProductCategory, ProductIcon } from '../types';
import { PRODUCT_CATEGORIES, PRODUCT_ICONS } from '../types';
import { CATEGORY_ACCENTS } from '../data/products';

export interface ProductRow {
  id: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  contents: unknown;
  price: number | string | null;
  old_price: number | string | null;
  category: string | null;
  badge: string | null;
  icon: string | null;
  accent: string | null;
  file_url: string | null;
  sort_order: number | null;
}

const isCategory = (value: string | null): value is ProductCategory =>
  value !== null && (PRODUCT_CATEGORIES as readonly string[]).includes(value);

const isIcon = (value: string | null): value is ProductIcon =>
  value !== null && (PRODUCT_ICONS as readonly string[]).includes(value);

const isBadge = (value: string | null): value is ProductBadge => value === 'ХИТ' || value === 'НОВИНКА';

export const parseContents = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string');
  }

  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed: unknown = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === 'string');
      }
    } catch {
      return value
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
    }
  }

  return [];
};

export const mapProductRow = (row: ProductRow): Product => {
  const category = isCategory(row.category) ? row.category : 'Нейросети';

  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle ?? '',
    description: row.description ?? '',
    contents: parseContents(row.contents),
    price: Number(row.price ?? 0) || 0,
    oldPrice: Number(row.old_price ?? 0) || 0,
    category,
    badge: isBadge(row.badge) ? row.badge : undefined,
    icon: isIcon(row.icon) ? row.icon : 'sparkles',
    accent: row.accent || CATEGORY_ACCENTS[category],
    fileUrl: row.file_url ?? undefined,
    sortOrder: Number(row.sort_order ?? 100) || 100,
  };
};

export const toProductRow = (product: Product, index = product.sortOrder) => ({
  id: product.id,
  title: product.title,
  subtitle: product.subtitle,
  description: product.description,
  contents: product.contents,
  price: product.price,
  old_price: product.oldPrice,
  category: product.category,
  badge: product.badge ?? null,
  icon: product.icon,
  accent: product.accent,
  file_url: product.fileUrl ?? null,
  sort_order: index,
});
