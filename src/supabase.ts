import { createClient } from '@supabase/supabase-js';
import type { Product } from './types';

/**
 * Ключи Supabase берутся из окружения Vercel, а значения по умолчанию
 * позволяют витрине работать и в локальной сборке без настройки .env.
 */
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://tydcnaaaxuopqekcryrh.supabase.co';
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_ip78Do4dck-VFqX2ZCS3lA_nhmU6tjp';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** Строка таблицы products: колонки названы в snake_case. */
interface ProductRow {
  id: number | string;
  created_at?: string | null;
  title?: string | null;
  description?: string | null;
  category?: string | null;
  price?: number | string | null;
  cover_url?: string | null;
  file_url?: string | null;
  is_active?: boolean | null;
}

/** Переводит строку Supabase в модель товара витрины. */
function toProduct(row: ProductRow): Product | null {
  const title = String(row.title || '').trim();
  if (!title) return null;

  const description = String(row.description || '').trim();
  const price = Number(row.price);
  const createdAt = Date.parse(String(row.created_at || ''));

  return {
    id: String(row.id),
    title,
    category: String(row.category || '').trim() || 'Гайды',
    description,
    shortDescription: description.slice(0, 220),
    highlights: [],
    price: Number.isFinite(price) && price > 0 ? Math.round(price) : 0,
    format: 'PDF',
    size: '',
    coverUrl: String(row.cover_url || ''),
    fileUrl: row.file_url ? String(row.file_url) : undefined,
    createdAt: Number.isFinite(createdAt) ? createdAt : Date.now(),
    sales: 0,
  };
}

/** Загружает активные товары из Supabase: свежие сверху. */
export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message || 'Не удалось загрузить каталог товаров.');

  const rows: ProductRow[] = Array.isArray(data) ? data : [];
  return rows.map(toProduct).filter((item): item is Product => item !== null);
}

/**
 * Подписывается на изменения таблицы products в реальном времени
 * и вызывает callback при добавлении, изменении или удалении товара.
 * Возвращает функцию отписки.
 */
export function subscribeToProducts(onChange: () => void): () => void {
  const channel = supabase
    .channel('products-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'products' },
      () => onChange(),
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
