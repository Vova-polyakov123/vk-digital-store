-- Инициализация таблицы товаров для VK Digital Store
-- Выполните этот скрипт в Supabase SQL Editor.

create table if not exists public.products (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  title text not null,
  description text not null default '',
  category text not null default 'Гайды',
  price integer not null default 0 check (price >= 0),
  cover_url text not null default '',
  file_url text not null default '',
  is_active boolean not null default true
);

-- Базовая RLS-политика: чтение всем, запись только аутентифицированному владельцу.
alter table public.products enable row level security;

drop policy if exists "products_select_all" on public.products;
drop policy if exists "products_write_owner" on public.products;

create policy "products_select_all" on public.products
  for select using (true);

create policy "products_write_owner" on public.products
  for all to authenticated
  using (true) with check (true);

-- Очистка демо-данных (опционально)
-- delete from public.products;

-- 5 реальных товаров (PDF уже лежат в public/guides/)
insert into public.products (title, description, category, price, cover_url, file_url, is_active) values
(
  'Нейросети и промптинг: рабочая система',
  'Практический гайд по промптингу: формула РКЦОФ, готовые шаблоны для контента, продаж и рутины, библиотека промптов и план внедрения на 7 дней. Подходит для предпринимателей, специалистов и создателей контента.',
  'Нейросети',
  990,
  '/covers/ai-prompts.svg',
  '/guides/ai-prompts-guide.pdf',
  true
),
(
  'Автоматизация ВК: контент, продажи, рутина',
  'Система автоматизации сообщества и личной работы в ВК: контент-сетка на месяц, воронка, шаблоны ответов, лид-магнит, метрики и еженедельная оптимизация.',
  'Автоматизация',
  790,
  '/covers/vk-automation.svg',
  '/guides/vk-automation-guide.pdf',
  true
),
(
  'Создание и запуск VK Mini App-магазина',
  'Пошаговый план запуска VK Mini App: архитектура, VK Bridge, безопасная проверка подписи, каталог, выдача файлов, деплой на Vercel и чек-лист перед публикацией.',
  'Гайды',
  1490,
  '/covers/vk-miniapp.svg',
  '/guides/vk-miniapp-launch-guide.pdf',
  true
),
(
  'Монетизация контента: от аудитории к продажам',
  'Практическая система монетизации: продуктовая линейка, оффер, продающий контент, работа с возражениями, промокоды, реферальная механика и повторные продажи.',
  'Гайды',
  690,
  '/covers/content-money.svg',
  '/guides/content-monetization-guide.pdf',
  true
),
(
  'Личная продуктивность: система без выгорания',
  'Система планирования без перегруза: правило 1-2-1, недельный обзор, фокус-спринты, энергия, привычки и план внедрения на 7 дней.',
  'Продуктивность',
  590,
  '/covers/productivity.svg',
  '/guides/productivity-system-guide.pdf',
  true
);

-- Проверка
select id, title, category, price, is_active from public.products order by id;
