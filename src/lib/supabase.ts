import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

/**
 * Клиент Supabase создаётся только при наличии обоих ключей.
 * Если переменные окружения не заданы, приложение продолжает работать
 * в локальном режиме и никогда не падает из-за отсутствия конфигурации.
 */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null;

export const isSupabaseConfigured = supabase !== null;

export const SUPABASE_MISSING_MESSAGE =
  'Supabase не настроен. Добавьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в .env и перезапустите сборку.';
