import { createClient, type Session } from '@supabase/supabase-js';
import type { Product } from './types';

/**
 * Ключи Supabase берутся из окружения.
 * Если они не заданы, используем безопасный fallback на локальный каталог,
 * чтобы витрина всегда открывалась.
 */
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase = createClient(
  SUPABASE_URL || 'https://placeholder.supabase.co',
  SUPABASE_ANON_KEY || 'public-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: 'aurum_admin_session',
    },
  },
);

/** Локальный каталог (fallback), чтобы магазин работал даже без Supabase. */
export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: '1',
    title: 'Нейросети и промптинг: рабочая система',
    category: 'Нейросети',
    description: 'Практический гайд по промптингу: формула РКЦОФ, готовые шаблоны для контента, продаж и рутины, библиотека промптов и план внедрения на 7 дней. Подходит для предпринимателей, специалистов и создателей контента.',
    shortDescription: 'Готовые промпты, структура РКЦОФ и план внедрения ИИ в ежедневную работу.',
    highlights: ['Формула РКЦОФ для сильных промптов', 'Шаблоны для контента, продаж и рутины', 'План внедрения на 7 дней'],
    price: 990,
    oldPrice: 1990,
    format: 'PDF',
    size: '0.2 MB',
    coverUrl: '/covers/ai-prompts.svg',
    fileUrl: '/guides/ai-prompts-guide.pdf',
    freePreviewUrl: '/guides/free-guide.pdf',
    previewPages: ['/covers/preview-1.svg', '/covers/preview-2.svg', '/covers/preview-3.svg'],
    badge: 'Хит',
    isActive: true,
    createdAt: Date.now(),
    sales: 128,
    rating: 4.9,
    stockLeft: 12,
  },
  {
    id: '2',
    title: 'Автоматизация ВК: контент, продажи, рутина',
    category: 'Автоматизация',
    description: 'Система автоматизации сообщества и личной работы в ВК: контент-сетка на месяц, воронка, шаблоны ответов, лид-магнит, метрики и еженедельная оптимизация.',
    shortDescription: 'Контент-сетка, воронка и шаблоны, которые экономят часы ручной работы в ВК.',
    highlights: ['Контент-план на 4 недели', 'Воронка ВК: пост → заявка → продажа', 'Таблица метрик и оптимизация'],
    price: 790,
    oldPrice: 1490,
    format: 'PDF',
    size: '0.2 MB',
    coverUrl: '/covers/vk-automation.svg',
    fileUrl: '/guides/vk-automation-guide.pdf',
    freePreviewUrl: '/guides/free-guide.pdf',
    previewPages: ['/covers/preview-1.svg', '/covers/preview-2.svg', '/covers/preview-3.svg'],
    badge: 'Новинка',
    isActive: true,
    createdAt: Date.now() - 1000,
    sales: 84,
    rating: 4.8,
  },
  {
    id: '3',
    title: 'Создание и запуск VK Mini App-магазина',
    category: 'Гайды',
    description: 'Пошаговый план запуска VK Mini App: архитектура, VK Bridge, безопасная проверка подписи, каталог, выдача файлов, деплой на Vercel и чек-лист перед публикацией.',
    shortDescription: 'От идеи до опубликованного мини-приложения с каталогом и оплатой.',
    highlights: ['Архитектура VK Mini App', 'Проверка launch params и безопасность', 'Деплой и чек-лист запуска'],
    price: 1490,
    oldPrice: 3980,
    format: 'PDF',
    size: '0.2 MB',
    coverUrl: '/covers/vk-miniapp.svg',
    fileUrl: '/guides/vk-miniapp-launch-guide.pdf',
    freePreviewUrl: '/guides/free-guide.pdf',
    previewPages: ['/covers/preview-1.svg', '/covers/preview-2.svg', '/covers/preview-3.svg'],
    badge: 'Скидка -50%',
    isActive: true,
    createdAt: Date.now() - 2000,
    sales: 56,
    rating: 4.9,
    stockLeft: 7,
  },
  {
    id: '4',
    title: 'Монетизация контента: от аудитории к продажам',
    category: 'Гайды',
    description: 'Практическая система монетизации: продуктовая линейка, оффер, продающий контент, работа с возражениями, промокоды, реферальная механика и повторные продажи.',
    shortDescription: 'Понятная система: контент → доверие → продажа → повторные покупки.',
    highlights: ['Продуктовая линейка и оффер', 'Контент, который ведёт к покупке', 'Промокоды и реферальный рост'],
    price: 690,
    oldPrice: 990,
    format: 'PDF',
    size: '0.2 MB',
    coverUrl: '/covers/content-money.svg',
    fileUrl: '/guides/content-monetization-guide.pdf',
    freePreviewUrl: '/guides/free-guide.pdf',
    previewPages: ['/covers/preview-1.svg', '/covers/preview-2.svg', '/covers/preview-3.svg'],
    badge: 'Хит',
    isActive: true,
    createdAt: Date.now() - 3000,
    sales: 102,
    rating: 4.8,
  },
  {
    id: '5',
    title: 'Личная продуктивность: система без выгорания',
    category: 'Продуктивность',
    description: 'Система планирования без перегруза: правило 1-2-1, недельный обзор, фокус-спринты, энергия, привычки и план внедрения на 7 дней.',
    shortDescription: 'Планирование, фокус и энергия — без перегруза и чувства вины.',
    highlights: ['Правило 1-2-1 на день', 'Фокус-спринты 45/10', 'План внедрения на 7 дней'],
    price: 590,
    oldPrice: 1490,
    format: 'PDF',
    size: '0.2 MB',
    coverUrl: '/covers/productivity.svg',
    fileUrl: '/guides/productivity-system-guide.pdf',
    freePreviewUrl: '/guides/free-guide.pdf',
    previewPages: ['/covers/preview-1.svg', '/covers/preview-2.svg', '/covers/preview-3.svg'],
    badge: 'Новинка',
    isActive: true,
    createdAt: Date.now() - 4000,
    sales: 73,
    rating: 4.7,
  },
];

/**
 * Вход владельца по логину и паролю Supabase Auth.
 * После входа запросы идут с токеном сессии и проходят RLS-политику записи.
 */
export async function signInAdmin(email: string, password: string): Promise<void> {
  if (!hasSupabase) throw new Error('Supabase не настроен. Укажите VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.');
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
  if (!hasSupabase) return;
  await supabase.auth.signOut();
}

/** Текущая сессия владельца (null — вход не выполнен). */
export async function getAdminSession(): Promise<Session | null> {
  if (!hasSupabase) return null;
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

async function safeFetchProducts(activeOnly: boolean): Promise<Product[]> {
  if (!hasSupabase) return DEFAULT_PRODUCTS.filter((p) => (activeOnly ? p.isActive : true));
  try {
    let query = supabase.from('products').select('*').order('created_at', { ascending: false });
    if (activeOnly) query = query.eq('is_active', true);
    const { data, error } = await query;
    if (error) throw new Error(error.message || 'Не удалось загрузить каталог товаров.');
    const rows: ProductRow[] = Array.isArray(data) ? data : [];
    const mapped = rows.map(toProduct).filter((item): item is Product => item !== null);
    // Если таблица пустая — показываем локальный каталог, чтобы витрина не была пустой.
    return mapped.length > 0 ? mapped : DEFAULT_PRODUCTS.filter((p) => (activeOnly ? p.isActive : true));
  } catch {
    // Fallback: локальный каталог, чтобы магазин не пустовал.
    return DEFAULT_PRODUCTS.filter((p) => (activeOnly ? p.isActive : true));
  }
}

/** Загружает активные товары из Supabase: свежие сверху. */
export async function fetchProducts(): Promise<Product[]> {
  return safeFetchProducts(true);
}

/** Загружает все товары, включая скрытые — для панели управления. */
export async function fetchAllProducts(): Promise<Product[]> {
  return safeFetchProducts(false);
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
 */
async function requireOwnerSession(): Promise<void> {
  if (!hasSupabase) throw new Error('Supabase не настроен. Добавьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.');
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
 * Подписывается на изменения таблицы products в реальном времени.
 * Возвращает функцию отписки.
 */
export function subscribeToProducts(onChange: () => void): () => void {
  if (!hasSupabase) return () => {};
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
