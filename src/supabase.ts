import { createClient, type Session } from '@supabase/supabase-js';
import type { Product } from './types';

/**
 * Ключи Supabase берутся из окружения Vercel, а значения по умолчанию
 * позволяют витрине работать и в локальной сборке без настройки .env.
 * Это публичный (publishable) ключ — сам по себе он не даёт прав записи:
 * запись открывает только RLS-политика, привязанная к аккаунту Supabase Auth
 * (см. раздел «Безопасность» в README).
 */
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://tydcnaaaxuopqekcryrh.supabase.co';
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_ip78Do4dck-VFqX2ZCS3lA_nhmU6tjp';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storageKey: 'aurum_admin_session',
  },
});

/**
 * Вход владельца по логину и паролю Supabase Auth.
 * После входа запросы идут с токеном сессии и проходят RLS-политику записи,
 * поэтому чужие (без входа) записать или удалить товар не могут.
 */
export async function signInAdmin(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    throw new Error(
      error.message === 'Invalid login credentials'
        ? 'Неверный логин или пароль.'
        : error.message || 'Не удалось войти.',
    );
  }
}

/** Выход владельца: токен удаляется, запись в базу снова закрыта. */
export async function signOutAdmin(): Promise<void> {
  await supabase.auth.signOut();
}

/** Текущая сессия владельца (null — вход не выполнен). */
export async function getAdminSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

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
    isActive: row.is_active !== false,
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

/** Загружает все товары, включая скрытые — для панели управления. */
export async function fetchAllProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message || 'Не удалось загрузить товары из базы.');

  const rows: ProductRow[] = Array.isArray(data) ? data : [];
  return rows.map(toProduct).filter((item): item is Product => item !== null);
}

/** Данные товара в формате колонок таблицы products. */
export interface ProductInput {
  title: string;
  category: string;
  description: string;
  price: number;
  cover_url: string;
  file_url: string;
  is_active: boolean;
}

/** Числовой id приходит строкой — приводим к типу колонки. */
function idKey(id: string): string | number {
  return /^\d+$/.test(id) ? Number(id) : id;
}

/**
 * Проверка перед записью: без входа владельца операция не выполняется.
 * Основная защита — RLS-политики в Supabase, это второй рубеж на стороне клиента.
 */
async function requireOwnerSession(): Promise<void> {
  const session = await getAdminSession();
  if (!session) {
    throw new Error('Сессия владельца не найдена — войдите в панель управления.');
  }
}

/** Добавляет новый товар в таблицу products. */
export async function insertProduct(input: ProductInput): Promise<void> {
  await requireOwnerSession();
  const { error } = await supabase.from('products').insert(input);
  if (error) throw new Error(error.message || 'Не удалось добавить товар.');
}

/** Обновляет поля существующего товара. */
export async function updateProduct(id: string, patch: Partial<ProductInput>): Promise<void> {
  await requireOwnerSession();
  const { error } = await supabase.from('products').update(patch).eq('id', idKey(id));
  if (error) throw new Error(error.message || 'Не удалось обновить товар.');
}

/** Удаляет товар из таблицы products. */
export async function removeProductFromDb(id: string): Promise<void> {
  await requireOwnerSession();
  const { error } = await supabase.from('products').delete().eq('id', idKey(id));
  if (error) throw new Error(error.message || 'Не удалось удалить товар.');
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
