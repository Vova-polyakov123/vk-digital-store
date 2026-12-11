# VK Digital Store — магазин цифровых товаров (VK Mini App)

Премиальный VK Mini App для продажи цифровых гайдов и материалов: витрина, избранное, корзина, промокоды, отзывы, выдача PDF, кабинет владельца.

## Что реализовано

- **VK Bridge**: `VKWebAppInit` + `VKWebAppGetUserInfo` при старте, безопасный fallback в браузере (приложение не зависает на загрузке).
- **Витрина**: баннер-карусель акций, живой поиск, категории, бейджи (Хит/Новинка/Скидка), счётчик ограниченного предложения.
- **Карточка товара**: модальное окно с описанием, блоком «Что внутри PDF», превью страниц, отзывами, кнопкой «Скачать бесплатный фрагмент».
- **Избранное и корзина**: сохраняются в `localStorage`.
- **Промокоды**: например `START20` (скидка 20%).
- **Реферал**: кнопка «Поделиться в ВК» (`VKWebAppShare`) + бонусные баллы.
- **Мои покупки**: доступ к купленным PDF (открыть/скачать).
- **Кабинет владельца**: только для `ADMIN_VK_ID` (статистика, товары, заказы, проверка API, промокоды).
- **PDF-материалы**: 5 реальных гайдов + 1 бесплатный демо-PDF в `public/guides/`.
- **Темы**: тёмная (glassmorphism) + светлая, с учётом темы ВКонтакте.

## Быстрый старт (локально)

```bash
npm install
npm run dev
```

Откройте `http://localhost:5173`.

## Сборка

```bash
npm run build
```

## Переменные окружения (Vercel / Netlify)

Добавьте эти переменные в настройках хостинга (Project → Settings → Environment Variables). Шаблон — в `.env.example`.

### Клиент (обязательно для полноценной работы каталога)

| Переменная | Что указать |
|---|---|
| `VITE_SUPABASE_URL` | URL проекта Supabase (`https://xxx.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Публичный anon/publishable ключ Supabase |
| `VITE_VK_APP_ID` | ID VK Mini App (число) |
| `VITE_BASE` | Базовый путь. Для Vercel/Netlify: `/` (по умолчанию). Для GitHub Pages: `/имя-репо/` |

### Сервер (API / платежи / безопасность)

| Переменная | Что указать |
|---|---|
| `VK_APP_ID` | ID VK приложения (как у `VITE_VK_APP_ID`) |
| `VK_APP_SECRET` | Защищённый ключ VK (проверка подписи launch params) |
| `ADMIN_VK_ID` | Ваш числовой VK ID (доступ к кабинету владельца) |
| `VK_GROUP_ID` | ID сообщества (для кнопки вступления), опционально |
| `SUPPORT_GROUP_LINK` | Ссылка на поддержку (https://vk.com/...) |
| `SUPPORT_EMAIL` | Email поддержки (опционально) |
| `SELLER_INFO` | Реквизиты/название продавца для блока помощи |

### VK Pay (боевой режим, опционально)

Если не заданы — магазин работает в безопасном демо-режиме (деньги не списываются).

| Переменная | Что указать |
|---|---|
| `VK_MERCHANT_ID` | ID мерчанта VK Pay |
| `VK_MERCHANT_PRIVATE_KEY` | Приватный ключ мерчанта (PEM) |
| `VK_PAY_PUBLIC_KEY` | Публичный ключ VK Pay для проверки callback |

### Хранилище заказов (рекомендуется для Vercel)

| Переменная | Что указать |
|---|---|
| `KV_REST_API_URL` | URL Vercel KV / Upstash Redis REST |
| `KV_REST_API_TOKEN` | Токен Vercel KV / Upstash |

Без KV на Vercel заказы хранятся в памяти функции (непостоянно). Локально используется `.data/store.json`.

### Supabase (сервер, опционально)

| Переменная | Что указать |
|---|---|
| `SUPABASE_URL` | URL проекта Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role ключ (**только сервер**, не в клиент) |

## Supabase: таблица товаров

1. Откройте Supabase → SQL Editor.
2. Выполните скрипт `supabase/init.sql`.
3. В таблице `products` появятся 5 готовых товаров с ценами и ссылками на PDF из `public/guides/`.

> Если Supabase не настроен, приложение автоматически показывает локальный fallback-каталог (те же 5 товаров), чтобы витрина не была пустой.

## PDF-материалы

Сгенерированные файлы:
- `public/guides/ai-prompts-guide.pdf`
- `public/guides/vk-automation-guide.pdf`
- `public/guides/vk-miniapp-launch-guide.pdf`
- `public/guides/content-monetization-guide.pdf`
- `public/guides/productivity-system-guide.pdf`
- `public/guides/free-guide.pdf` (бесплатный демо)

Перегенерация:

```bash
node scripts/generate-guides.mjs
node scripts/generate-covers.mjs
```

## Деплой

### Vercel
1. Импортируйте репозиторий в Vercel.
2. Добавьте переменные окружения из таблицы выше.
3. Деплой. `vercel.json` уже содержит SPA-rewrite и заголовки безопасности.

### Netlify
1. Build command: `npm run build`
2. Publish directory: `dist`
3. Добавьте переменные окружения.
4. Для SPA добавьте redirect: `/* /index.html 200` (или через Netlify UI).

## Структура

```text
api/                 # serverless API (store, create-payment, demo-pay, download, vk-pay-callback)
public/guides/       # реальные PDF-гайды
public/covers/       # обложки и превью
scripts/             # генерация PDF и обложек
src/                 # React + TypeScript + VKUI
supabase/init.sql    # SQL инициализация товаров
```
