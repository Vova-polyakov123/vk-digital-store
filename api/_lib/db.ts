import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { HttpError } from './http.js';
import { createInitialDb, DEFAULT_PROMOS } from './seed.js';
import type { Category, Product, Purchase, Review, StoreDb, StorageMode } from './types.js';

const KV_KEY = 'vk-digital-store:db';
const LOCK_KEY = 'vk-digital-store:lock';
const LOCK_TTL_MS = 12_000;
const LOCK_RETRY_DELAY_MS = 120;
const LOCK_ATTEMPTS = 30;

const kvUrl = String(
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '',
).replace(/\/+$/, '');
const kvToken = String(
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '',
).trim();
const redisUrl = String(process.env.REDIS_URL || process.env.KV_URL || '').trim();
const isVercel = Boolean(process.env.VERCEL);

type RedisLike = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<unknown>;
  eval(script: string, opts: { keys: string[]; arguments: string[] }): Promise<unknown>;
};

let redisClient: RedisLike | null = null;
let redisConnecting: Promise<RedisLike> | null = null;

async function getRedisClient(): Promise<RedisLike> {
  if (redisClient) return redisClient;
  if (redisConnecting) return redisConnecting;
  redisConnecting = (async () => {
    const mod: any = await import('redis');
    const client = mod.createClient({ url: redisUrl });
    client.on('error', (err: any) => console.error('[store] redis error', err?.message || err));
    await client.connect();
    redisClient = client as RedisLike;
    return redisClient;
  })().finally(() => {
    redisConnecting = null;
  });
  return redisConnecting;
}

let cache: StoreDb | null = null;
let loading: Promise<StoreDb> | null = null;
let localQueue: Promise<unknown> = Promise.resolve();
let warnedAboutEphemeralStorage = false;

const LOCK_SCRIPT = `
if redis.call("GET", KEYS[1]) == false then
  redis.call("SET", KEYS[1], ARGV[1], "PX", ARGV[2])
  return 1
end
return 0
`;

const UNLOCK_SCRIPT = `
if redis.call("GET", KEYS[1]) == ARGV[1] then
  return redis.call("DEL", KEYS[1])
end
return 0
`;

function kvAvailable(): boolean {
  return Boolean((kvUrl && kvToken) || redisUrl);
}

function kvRestAvailable(): boolean {
  return Boolean(kvUrl && kvToken);
}

function storageFile(): string {
  if (isVercel) return path.join(os.tmpdir(), 'vk-digital-store-db.json');
  return path.join(process.cwd(), '.data', 'store.json');
}

function toNumber(value: unknown, fallback = 0): number {
  const result = Number(value);
  return Number.isFinite(result) ? result : fallback;
}

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

const KNOWN_CATEGORIES: Category[] = ['Гайды', 'Чек-листы', 'Пресеты', 'Шаблоны', 'Нейросети', 'Автоматизация', 'Продуктивность'];

function normalizeProduct(raw: any): Product | null {
  if (!raw || typeof raw !== 'object') return null;
  const id = toText(raw.id).trim();
  const title = toText(raw.title).trim();
  if (!id || !title) return null;
  const category: Category = KNOWN_CATEGORIES.includes(raw.category)
    ? raw.category
    : 'Гайды';
  return {
    id,
    title,
    category,
    description: toText(raw.description),
    shortDescription: toText(raw.shortDescription || raw.description).slice(0, 220),
    highlights: Array.isArray(raw.highlights)
      ? raw.highlights.filter((item: unknown): item is string => typeof item === 'string').slice(0, 20)
      : [],
    price: Math.max(1, Math.round(toNumber(raw.price, 1))),
    format: toText(raw.format, 'PDF').toUpperCase().slice(0, 16),
    size: toText(raw.size).slice(0, 40),
    coverUrl: toText(raw.coverUrl),
    fileUrl: toText(raw.fileUrl),
    badge: typeof raw.badge === 'string' ? raw.badge.slice(0, 24) : undefined,
    createdAt: toNumber(raw.createdAt, Date.now()),
    updatedAt: raw.updatedAt ? toNumber(raw.updatedAt) : undefined,
  };
}

function normalizePurchase(raw: any): Purchase | null {
  if (!raw || typeof raw !== 'object' || typeof raw.orderId !== 'string') return null;
  return {
    orderId: raw.orderId,
    userId: Math.round(toNumber(raw.userId)),
    productId: toText(raw.productId),
    title: toText(raw.title, 'Цифровой товар'),
    format: toText(raw.format, 'FILE'),
    coverUrl: toText(raw.coverUrl),
    fileUrl: toText(raw.fileUrl),
    amount: Math.max(0, toNumber(raw.amount)),
    date: toText(raw.date, new Date().toLocaleDateString('ru-RU')),
    status: raw.status === 'paid' ? 'paid' : 'pending',
    token: toText(raw.token),
    refId: raw.refId ? Math.round(toNumber(raw.refId)) : undefined,
    promoCode: raw.promoCode ? toText(raw.promoCode).slice(0, 24) : undefined,
    discountPercent: raw.discountPercent ? Math.max(0, Math.round(toNumber(raw.discountPercent))) : undefined,
    transactionId: raw.transactionId ? toText(raw.transactionId) : undefined,
    createdAt: toNumber(raw.createdAt, Date.now()),
    paidAt: raw.paidAt ? toNumber(raw.paidAt) : undefined,
  };
}

function normalizeReview(raw: any): Review | null {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || typeof raw.text !== 'string') {
    return null;
  }
  return {
    id: raw.id,
    productId: toText(raw.productId),
    userId: Math.round(toNumber(raw.userId)),
    userName: toText(raw.userName, 'Участник клуба').slice(0, 60),
    text: raw.text.slice(0, 800),
    rating: Math.min(5, Math.max(1, Math.round(toNumber(raw.rating, 5)))),
    date: toText(raw.date, new Date().toLocaleDateString('ru-RU')),
    createdAt: toNumber(raw.createdAt, Date.now()),
  };
}

function normalizeDb(raw: any): StoreDb {
  if (!raw || typeof raw !== 'object') return createInitialDb();

  const products = Array.isArray(raw.products)
    ? raw.products
        .map(normalizeProduct)
        .filter((item: Product | null): item is Product => Boolean(item))
        .slice(0, 500)
    : [];

  const promos = Array.isArray(raw.promos)
    ? raw.promos
        .filter((promo: any) => promo && typeof promo.code === 'string')
        .map((promo: any) => ({
          code: promo.code.toUpperCase().slice(0, 24),
          discountPercent: Math.min(90, Math.max(1, Math.round(toNumber(promo.discountPercent, 10)))),
          createdAt: toNumber(promo.createdAt, Date.now()),
        }))
        .slice(0, 200)
    : [];

  const purchases = Array.isArray(raw.purchases)
    ? raw.purchases
        .map(normalizePurchase)
        .filter((item: Purchase | null): item is Purchase => Boolean(item))
        .slice(-5000)
    : [];

  const reviews = Array.isArray(raw.reviews)
    ? raw.reviews
        .map(normalizeReview)
        .filter((item: Review | null): item is Review => Boolean(item))
        .slice(0, 5000)
    : [];

  const referrals: Record<string, number> = {};
  if (raw.referrals && typeof raw.referrals === 'object' && !Array.isArray(raw.referrals)) {
    for (const [key, value] of Object.entries(raw.referrals)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
      referrals[key] = Math.max(0, Math.round(toNumber(value)));
    }
  }

  const notifications = Array.isArray(raw.notifications)
    ? raw.notifications
        .filter((item: any) => item && typeof item === 'object')
        .slice(0, 100)
        .map((item: any) => ({
          receivedAt: toNumber(item.receivedAt, Date.now()),
          orderId: item.orderId ? toText(item.orderId) : undefined,
          transactionId: item.transactionId ? toText(item.transactionId) : undefined,
          amount: item.amount !== undefined ? toNumber(item.amount) : undefined,
          status: toText(item.status, 'unknown'),
          message: item.message ? toText(item.message).slice(0, 300) : undefined,
        }))
    : [];

  return {
    version: 1,
    seeded: raw.seeded === true || products.length > 0,
    products,
    promos,
    purchases,
    reviews,
    referrals,
    notifications,
    updatedAt: toNumber(raw.updatedAt, Date.now()),
  };
}

function mergeSeeds(db: StoreDb): boolean {
  if (db.seeded) return false;
  const promoCodes = new Set(db.promos.map((promo) => promo.code));
  for (const promo of DEFAULT_PROMOS) {
    if (!promoCodes.has(promo.code)) db.promos.push({ ...promo });
  }
  db.seeded = true;
  db.updatedAt = Date.now();
  return true;
}

async function kvEval(script: string, keys: string[], args: string[]): Promise<any> {
  if (kvRestAvailable()) {
    const response = await fetch(`${kvUrl}/eval`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kvToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['EVAL', script, String(keys.length), ...keys, ...args]),
      cache: 'no-store',
    });
    if (!response.ok) {
      throw new HttpError(503, 'Хранилище недоступно. Попробуйте позже.');
    }
    const payload: any = await response.json();
    if (payload?.error) {
      throw new HttpError(503, 'Хранилище недоступно. Попробуйте позже.');
    }
    return payload?.result;
  }
  const client = await getRedisClient();
  return client.eval(script, { keys, arguments: args });
}

async function kvGet(): Promise<any | null> {
  if (kvRestAvailable()) {
    const response = await fetch(`${kvUrl}/get/${encodeURIComponent(KV_KEY)}`, {
      headers: { Authorization: `Bearer ${kvToken}` },
      cache: 'no-store',
    });
    if (!response.ok) {
      throw new HttpError(503, 'Хранилище недоступно. Попробуйте позже.');
    }
    const payload: any = await response.json();
    if (payload?.error) {
      throw new HttpError(503, 'Хранилище недоступно. Попробуйте позже.');
    }
    if (payload?.result === null || payload?.result === undefined) return null;
    if (typeof payload.result !== 'string') {
      throw new HttpError(503, 'Ошибка формата данных в хранилище.');
    }
    try {
      return JSON.parse(payload.result);
    } catch {
      throw new HttpError(503, 'Данные хранилища повреждены. Обратитесь к владельцу.');
    }
  }
  const client = await getRedisClient();
  const raw = await client.get(KV_KEY);
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'string') throw new HttpError(503, 'Ошибка формата данных в хранилище.');
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(503, 'Данные хранилища повреждены. Обратитесь к владельцу.');
  }
}

async function kvSet(db: StoreDb): Promise<void> {
  if (kvRestAvailable()) {
    const response = await fetch(`${kvUrl}/set/${encodeURIComponent(KV_KEY)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kvToken}`,
        'Content-Type': 'text/plain;charset=UTF-8',
      },
      body: JSON.stringify(db),
    });
    if (!response.ok) {
      throw new HttpError(503, 'Не удалось сохранить данные. Попробуйте позже.');
    }
    const payload: any = await response.json().catch(() => null);
    if (payload?.error) {
      throw new HttpError(503, 'Не удалось сохранить данные. Попробуйте позже.');
    }
    return;
  }
  const client = await getRedisClient();
  await client.set(KV_KEY, JSON.stringify(db));
}

function fileGet(): any | null {
  const filename = storageFile();
  try {
    if (!fs.existsSync(filename)) return null;
    return JSON.parse(fs.readFileSync(filename, 'utf8'));
  } catch {
    throw new HttpError(503, 'Локальная база данных повреждена. Проверьте файл .data/store.json.');
  }
}

function fileSet(db: StoreDb): void {
  try {
    const filename = storageFile();
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    const tmp = `${filename}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmp, filename);
  } catch {
    throw new HttpError(500, 'Не удалось сохранить данные на диск.');
  }
}

async function readRaw(): Promise<any | null> {
  if (kvAvailable()) {
    try {
      return await kvGet();
    } catch (err) {
      console.error('[store] kv read failed, fallback', err);
      if (!isVercel) return fileGet();
      return null;
    }
  }
  if (isVercel && !warnedAboutEphemeralStorage) {
    warnedAboutEphemeralStorage = true;
    console.warn('[store] Постоянное хранилище не настроено: данные временные.');
  }
  return fileGet();
}

async function persist(db: StoreDb): Promise<void> {
  if (kvAvailable()) {
    try {
      await kvSet(db);
      return;
    } catch (err) {
      console.error('[store] kv write failed, fallback', err);
      if (!isVercel) { fileSet(db); return; }
      return;
    }
  }
  if (isVercel) return;
  fileSet(db);
}

async function loadDb(forceFresh = false): Promise<StoreDb> {
  if (!forceFresh && cache) return cache;
  const raw = await readRaw();
  const db = normalizeDb(raw);
  const seededNow = mergeSeeds(db);
  if (!raw || seededNow) await persist(db);
  cache = db;
  return db;
}

export async function getDb(fresh = false): Promise<StoreDb> {
  if (!fresh && cache) return cache;
  if (loading) return loading;
  loading = loadDb(fresh).finally(() => {
    loading = null;
  });
  return loading;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function acquireKvLock(): Promise<string> {
  const token = crypto.randomBytes(16).toString('hex');
  for (let attempt = 0; attempt < LOCK_ATTEMPTS; attempt += 1) {
    const result = await kvEval(LOCK_SCRIPT, [LOCK_KEY], [token, String(LOCK_TTL_MS)]);
    if (result === 1 || result === '1') return token;
    await delay(LOCK_RETRY_DELAY_MS);
  }
  throw new HttpError(503, 'Магазин занят обработкой заказа. Попробуйте через пару секунд.');
}

async function releaseKvLock(token: string): Promise<void> {
  try {
    await kvEval(UNLOCK_SCRIPT, [LOCK_KEY], [token]);
  } catch {
    // Блокировка истечёт сама по TTL.
  }
}

/**
 * Атомарно изменяет базу данных. Для Vercel KV используется распределённая блокировка.
 */
export async function mutateDb<T>(mutator: (db: StoreDb) => T | Promise<T>): Promise<T> {
  if (kvAvailable()) {
    const lock = await acquireKvLock();
    try {
      const db = await loadDb(true);
      const result = await mutator(db);
      await persist(db);
      cache = db;
      return result;
    } finally {
      await releaseKvLock(lock);
    }
  }

  const run = async () => {
    const db = await loadDb();
    const result = await mutator(db);
    await persist(db);
    cache = db;
    return result;
  };
  const operation = localQueue.then(run, run);
  localQueue = operation.then(
    () => undefined,
    () => undefined,
  );
  return operation;
}

export function getStorageMode(): StorageMode {
  if (kvAvailable()) return 'kv';
  if (isVercel) return 'memory';
  return 'file';
}

export function isPersistentStorage(): boolean {
  return kvAvailable() || !isVercel;
}
