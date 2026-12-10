# AURUM · Private Digital Club

VK Mini App для продажи цифровых товаров: гайдов, чек-листов, пресетов и шаблонов. Интерфейс — Luxury Dark & Gold, оплата — VK Pay, выдача файлов — только после подтверждения платежа на сервере.

## Возможности

- **Витрина** — поиск, категории, промокоды, премиальные карточки товаров и модальное окно с составом пакета.
- **Мои покупки** — защищённый сейф с персональными ссылками на скачивание и отзывами.
- **Управление** — доступно только `ADMIN_VK_ID`: товары, заказы, промокоды, отзывы и статистика.
- **Помощь и оферта** — поддержка, публичная оферта, политика конфиденциальности, шаринг.
- **VK Pay** — сервер формирует цену, `merchant_data` и подписи; callback проверяет RSA-подпись.
- **Демо-режим** — включается автоматически, если не заданы боевые ключи VK Pay. Деньги не списываются.
- **Хранение** — Vercel KV / Upstash REST; локально — `.data/store.json`; в крайнем случае — память процесса.

## Стек

React 19, TypeScript, VKUI 8, VK Bridge 3, Vite 8, Vercel Functions, Vercel KV (Upstash Redis REST).

## Структура

```
api/
  _lib/            типы, БД, HTTP, подписи VK и VK Pay
  store.ts         витрина, покупки, отзывы, админ-мутации
  create-payment.ts создание заказа и параметров VK Pay
  demo-pay.ts      демо-подтверждение (только без боевых ключей)
  download.ts      защищённая выдача файла по токену
  vk-pay-callback.ts callback VK Pay с проверкой RSA
src/
  api.ts           клиент API, launch params, VK Bridge
  types.ts         типы клиента
  components/      VipHeader, Storefront, ProductModal, PurchasesPanel, AdminPanel, HelpPanel
  App.tsx          состояние приложения, оплата, навигация
scripts/
  generate-assets.mjs демо-обложки, PDF, ZIP и favicon
```

## Переменные окружения

Скопируйте `.env.example` в `.env` для локальной разработки и добавьте те же значения в Vercel → Project → Settings → Environment Variables.

| Переменная | Назначение |
| --- | --- |
| `VITE_VK_APP_ID` | ID мини-приложения для клиентских ссылок |
| `VK_APP_ID` | ID приложения на сервере |
| `VK_GROUP_ID` | ID сообщества клуба |
| `VK_APP_SECRET` | Секрет приложения: проверка launch params |
| `VK_MERCHANT_ID` | ID мерчанта VK Pay |
| `VK_MERCHANT_PRIVATE_KEY` | Приватный ключ мерчанта для `merchant_sign` |
| `VK_PAY_PUBLIC_KEY` | Публичный ключ VK Pay для проверки callback |
| `ADMIN_VK_ID` | VK ID владельца — доступ к «Управлению» |
| `SUPPORT_GROUP_LINK` | Ссылка на сообщество поддержки |
| `SUPPORT_EMAIL` | Необязательный e-mail поддержки |
| `SELLER_INFO` | Реквизиты продавца в оферте |
| `KV_REST_API_URL` | URL Vercel KV / Upstash REST |
| `KV_REST_API_TOKEN` | Токен Vercel KV / Upstash REST |

`VK_MERCHANT_PRIVATE_KEY` и `VK_PAY_PUBLIC_KEY` можно передавать многострочным PEM-текстом или одной строкой с `\n`. Секреты доступны только серверным функциям и не попадают в клиентский бандл.

## Локальный запуск

```bash
npm install
npm run dev
```

Откройте `http://localhost:5173`. Вне ВКонтакте приложение работает в демо-режиме: VK Bridge недоступен, используется демо-VK ID. Параметр `?demo_user_id=123456` переключает демо-пользователя, `#ref=...` фиксирует реферала.

Vite-плагин `devApi()` загружает обработчики из `api/` через `ssrLoadModule`, поэтому `fetch('/api/store')`, демо-оплата и скачивание работают без отдельного сервера.

Проверка сборки:

```bash
npm run lint
npm run build
```

## Настройка VK Pay

1. Подключите VK Pay в кабинете приложения и получите `merchant_id`, приватный ключ мерчанта и публичный ключ VK Pay.
2. Укажите `VK_MERCHANT_ID`, `VK_MERCHANT_PRIVATE_KEY`, `VK_PAY_PUBLIC_KEY` и `VK_APP_SECRET` в Vercel.
3. В настройках мерчанта укажите callback URL:

```
https://<ваш-домен>/api/vk-pay-callback
```

4. Проверьте, что домен мини-приложения добавлен в VK и приложение открывается в iframe.

Пока ключи не заданы, сервер работает в демо-режиме: `/api/demo-pay` подтверждает заказ без реального платежа. В боевом режиме этот эндпоинт возвращает `403`.

## Безопасность

- Подпись launch params проверяется на сервере через `HMAC-SHA256`.
- Цена и промокод берутся только из БД; клиентский `amount` игнорируется.
- `merchant_sign` — SHA-1 от `merchant_data + private_key`, `sign` — MD5-подпись приложения по официальному алгоритму.
- Callback VK Pay проверяет RSA-подпись (`SHA-1` или `SHA-256`), идемпотентен и отвечает в формате VK Pay.
- `/api/download` выдаёт только файл из оплаченного заказа; произвольный `fileUrl` из query не принимается.
- Токены скачивания случайные и привязаны к заказу и VK ID.
- Админ-мутации требуют `ADMIN_VK_ID` и валидную сессию.
- Пользовательские строки очищаются от управляющих символов и угловых скобок.

### Защита товаров в Supabase

Запись в таблицу `products` (добавление, редактирование, удаление) закрыта
политиками RLS и доступна **только вошедшему владельцу**:

- Публичный ключ в приложении даёт только чтение активных товаров витриной.
- Панель управления показывает форму входа; без входа кнопки «Редактировать»,
  «Удалить» и форма публикации недоступны.
- На клиенте перед записью дополнительно проверяется сессия Supabase Auth
  (второй рубеж; основная защита — политики на стороне базы).
- Ссылки `file_url` и `cover_url` проверяются функцией `safeFileUrl`:
  открываются только `http(s)://` и относительные пути (защита от `javascript:`).

SQL-скрипт политик (выполнить в SQL Editor Supabase):

```sql
-- Чтение — всем, запись и удаление — только вошедшему владельцу.
alter table public.products enable row level security;

drop policy if exists "products_select_all" on public.products;
drop policy if exists "products_write_owner" on public.products;

create policy "products_select_all" on public.products
  for select using (true);

create policy "products_write_owner" on public.products
  for all to authenticated
  using (true) with check (true);
```

Создание аккаунта владельца: **Authentication → Users → Add user**
(email и пароль, галочка «Auto confirm user»). Регистрацию через приложение
отключите: **Authentication → Sign In / Providers → Email → Enable sign ups = off** —
тогда войти сможете только вы.

## Деплой

Проект рассчитан на Vercel: статическая сборка Vite + серверные функции из `api/`.

```bash
git push origin main
```

После пуша Vercel собирает проект. Для постоянного хранения данных подключите Vercel KV (или Upstash Redis) и добавьте `KV_REST_API_URL` / `KV_REST_API_TOKEN`. Без них данные живут в памяти функции и могут исчезнуть после холодного старта.

## Скрипты

| Команда | Действие |
| --- | --- |
| `npm run dev` | Vite dev-сервер с локальным API |
| `npm run build` | Проверка типов и production-сборка |
| `npm run lint` | Oxlint |
| `npm run preview` | Просмотр production-сборки |
| `node scripts/generate-assets.mjs` | Пересоздать демо-обложки, PDF, ZIP и favicon |

## Лицензия

Частный проект. Все материалы и дизайн принадлежат владельцу клуба AURUM.
