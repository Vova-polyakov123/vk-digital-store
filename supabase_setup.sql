-- ============================================================
--  VK Mini App «Цифровой магазин» — схема Supabase
--  Выполните этот скрипт целиком в Supabase → SQL Editor.
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- Товары ----------
create table if not exists public.products (
  id          text primary key,
  title       text        not null,
  subtitle    text        not null default '',
  description text        not null default '',
  contents    jsonb       not null default '[]'::jsonb,
  price       numeric(10, 2) not null default 0,
  old_price   numeric(10, 2) not null default 0,
  category    text        not null default 'Нейросети',
  badge       text,
  icon        text        not null default 'sparkles',
  accent      text        not null default '#6d5efc',
  file_url    text,
  sort_order  integer     not null default 100,
  created_at  timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category);
create index if not exists products_sort_order_idx on public.products (sort_order);

-- ---------- Покупки ----------
create table if not exists public.purchases (
  id            uuid primary key default gen_random_uuid(),
  user_id       bigint      not null,
  product_id    text        not null,
  product_title text        not null default '',
  amount        numeric(10, 2) not null default 0,
  status        text        not null default 'paid',
  created_at    timestamptz not null default now(),
  constraint purchases_user_product_unique unique (user_id, product_id)
);

create index if not exists purchases_user_id_idx on public.purchases (user_id);
create index if not exists purchases_created_at_idx on public.purchases (created_at desc);

-- ---------- RLS ----------
alter table public.products enable row level security;
alter table public.purchases enable row level security;

-- Товары: читают все, изменяют авторизованные клиенты приложения.
-- ВНИМАНИЕ: это упрощённая схема для Mini App без серверной авторизации.
-- Для продакшена замените политики на проверку VK-подписи через Edge Function
-- и выдавайте anon-ключу только права на чтение.
drop policy if exists "products_select_public" on public.products;
create policy "products_select_public"
  on public.products for select
  using (true);

drop policy if exists "products_insert_public" on public.products;
create policy "products_insert_public"
  on public.products for insert
  to anon, authenticated
  with check (true);

drop policy if exists "products_update_public" on public.products;
create policy "products_update_public"
  on public.products for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "products_delete_public" on public.products;
create policy "products_delete_public"
  on public.products for delete
  to anon, authenticated
  using (true);

-- Покупки: клиент пишет свою покупку и читает историю по user_id.
drop policy if exists "purchases_select_public" on public.purchases;
create policy "purchases_select_public"
  on public.purchases for select
  to anon, authenticated
  using (true);

drop policy if exists "purchases_insert_public" on public.purchases;
create policy "purchases_insert_public"
  on public.purchases for insert
  to anon, authenticated
  with check (true);

drop policy if exists "purchases_update_public" on public.purchases;
create policy "purchases_update_public"
  on public.purchases for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "purchases_delete_public" on public.purchases;
create policy "purchases_delete_public"
  on public.purchases for delete
  to anon, authenticated
  using (true);

-- ---------- Storage: бакет для файлов гайдов ----------
insert into storage.buckets (id, name, public)
values ('guides', 'guides', true)
on conflict (id) do update set public = true;

drop policy if exists "guides_public_read" on storage.objects;
create policy "guides_public_read"
  on storage.objects for select
  using (bucket_id = 'guides');

drop policy if exists "guides_public_insert" on storage.objects;
create policy "guides_public_insert"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'guides');

drop policy if exists "guides_public_update" on storage.objects;
create policy "guides_public_update"
  on storage.objects for update
  to anon, authenticated
  using (bucket_id = 'guides')
  with check (bucket_id = 'guides');

drop policy if exists "guides_public_delete" on storage.objects;
create policy "guides_public_delete"
  on storage.objects for delete
  to anon, authenticated
  using (bucket_id = 'guides');

-- ============================================================
--  Готово. Теперь запустите приложение и в админ-панели нажмите
--  «Загрузить 6 стартовых товаров в Supabase».
-- ============================================================
