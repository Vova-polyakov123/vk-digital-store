import { useRef, useState, type FormEvent } from 'react';
import type { Product, ProductBadge, ProductCategory, ProductIcon } from '../types';
import { PRODUCT_CATEGORIES, PRODUCT_ICONS } from '../types';
import { PRODUCTS, CATEGORY_ACCENTS } from '../data/products';
import { SUPABASE_MISSING_MESSAGE, isSupabaseConfigured as isConfigured, supabase } from '../lib/supabase';
import { toProductRow } from '../lib/products';
import { formatPrice } from '../lib/format';
import { ProductGlyph } from './ProductGlyph';
import { Database, FileUp, Plus, ServerCrash, ShieldCheck, Trash2, UploadCloud } from 'lucide-react';

interface AdminPanelProps {
  products: Product[];
  userId: number;
  onRefresh: () => Promise<void> | void;
  onNotify: (text: string, kind?: 'success' | 'error' | 'info') => void;
}

interface FormState {
  title: string;
  subtitle: string;
  description: string;
  contents: string;
  price: string;
  oldPrice: string;
  category: ProductCategory;
  badge: '' | ProductBadge;
  icon: ProductIcon;
}

const EMPTY_FORM: FormState = {
  title: '',
  subtitle: '',
  description: '',
  contents: '',
  price: '',
  oldPrice: '',
  category: 'Нейросети',
  badge: '',
  icon: 'sparkles',
};

const describeError = (error: unknown): string => {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return 'неизвестная ошибка';
};

const makeId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `product-${Date.now()}`;
};

export function AdminPanel({ products, userId, onRefresh, onNotify }: AdminPanelProps) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  const uploadGuide = async (selected: File): Promise<string> => {
    if (!supabase) throw new Error(SUPABASE_MISSING_MESSAGE);

    const extension = selected.name.includes('.') ? selected.name.split('.').pop() : 'bin';
    const baseName =
      selected.name
        .replace(/\.[^.]+$/, '')
        .replace(/[^a-zA-Z0-9._-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'guide';
    const path = `${Date.now()}-${baseName}.${extension}`;

    const { error } = await supabase.storage.from('guides').upload(path, selected, {
      cacheControl: '3600',
      upsert: false,
    });

    if (error) throw error;

    return supabase.storage.from('guides').getPublicUrl(path).data.publicUrl;
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!supabase) {
      onNotify(SUPABASE_MISSING_MESSAGE, 'error');
      return;
    }

    const title = form.title.trim();
    const price = Number(form.price.replace(',', '.'));
    const oldPrice = form.oldPrice ? Number(form.oldPrice.replace(',', '.')) : 0;

    if (!title) {
      onNotify('Введите название товара', 'error');
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      onNotify('Укажите корректную цену', 'error');
      return;
    }

    setBusy(true);

    try {
      const fileUrl = file ? await uploadGuide(file) : undefined;

      const product: Product = {
        id: makeId(),
        title,
        subtitle: form.subtitle.trim(),
        description: form.description.trim(),
        contents: form.contents
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        price,
        oldPrice: Number.isFinite(oldPrice) ? oldPrice : 0,
        category: form.category,
        badge: form.badge || undefined,
        icon: form.icon,
        accent: CATEGORY_ACCENTS[form.category],
        fileUrl,
        sortOrder: Date.now(),
      };

      const { error } = await supabase
        .from('products')
        .insert(toProductRow(product, Math.floor(Date.now() / 1000)));

      if (error) throw error;

      onNotify('Товар добавлен в Supabase', 'success');
      resetForm();
      await onRefresh();
    } catch (error) {
      onNotify(`Не удалось добавить товар: ${describeError(error)}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSeed = async () => {
    if (!supabase) {
      onNotify(SUPABASE_MISSING_MESSAGE, 'error');
      return;
    }

    setSeeding(true);

    try {
      const rows = PRODUCTS.map((product, index) => {
        const sortOrder = (index + 1) * 10;
        return toProductRow({ ...product, sortOrder }, sortOrder);
      });

      const { error } = await supabase.from('products').upsert(rows, { onConflict: 'id' });
      if (error) throw error;

      onNotify('6 стартовых товаров загружены в Supabase', 'success');
      await onRefresh();
    } catch (error) {
      onNotify(`Не удалось загрузить товары: ${describeError(error)}`, 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleDelete = async (product: Product) => {
    if (!supabase) {
      onNotify(SUPABASE_MISSING_MESSAGE, 'error');
      return;
    }

    if (!window.confirm(`Удалить товар «${product.title}»? Действие нельзя отменить.`)) return;

    setDeletingId(product.id);

    try {
      const { data, error } = await supabase
        .from('products')
        .delete()
        .eq('id', product.id)
        .select('id');

      if (error) throw error;

      if (!data || data.length === 0) {
        onNotify('Этого товара нет в Supabase — он показывается из демо-каталога', 'info');
      } else {
        onNotify('Товар удалён из Supabase', 'success');
      }

      await onRefresh();
    } catch (error) {
      onNotify(`Не удалось удалить товар: ${describeError(error)}`, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="panel" aria-labelledby="admin-title">
      <div className="page-head">
        <div>
          <h2 id="admin-title" className="page-title">
            Админ-панель
          </h2>
          <p className="page-sub">Управление каталогом, файлами и стартовым наполнением.</p>
        </div>
        <span className="page-badge page-badge--admin">
          <ShieldCheck size={15} /> Администратор
        </span>
      </div>

      <div className={`admin-status ${isConfigured ? 'admin-status--ok' : 'admin-status--off'}`}>
        <span className="admin-status-icon">{isConfigured ? <Database size={18} /> : <ServerCrash size={18} />}</span>
        <div>
          <strong>{isConfigured ? 'Supabase подключён' : 'Supabase не настроен'}</strong>
          <span>
            {isConfigured
              ? 'Таблицы products и purchases, бакет guides'
              : 'Добавьте ключи в .env и выполните supabase_setup.sql'}
          </span>
        </div>
        <span className="admin-user">VK ID: {userId > 0 ? userId : 'гость'}</span>
      </div>

      {!isConfigured && (
        <div className="admin-warning">
          <ServerCrash size={20} />
          <div>
            <strong>Админ-функции требуют Supabase</strong>
            <p>
              Скопируйте <code>.env.example</code> в <code>.env</code>, заполните{' '}
              <code>VITE_SUPABASE_URL</code> и <code>VITE_SUPABASE_ANON_KEY</code>, затем выполните{' '}
              <code>supabase_setup.sql</code> в SQL Editor.
            </p>
          </div>
        </div>
      )}

      <div className="admin-seed">
        <div className="admin-seed-icon">
          <UploadCloud size={22} />
        </div>
        <div>
          <strong>Стартовый каталог</strong>
          <p>Загрузит 6 готовых цифровых товаров в таблицу products. Повторный запуск обновит их.</p>
        </div>
        <button
          type="button"
          className="button button--primary button--sm"
          onClick={handleSeed}
          disabled={!isConfigured || seeding}
        >
          {seeding ? 'Загружаем…' : 'Загрузить 6 стартовых товаров в Supabase'}
        </button>
      </div>

      <form className="admin-form" onSubmit={handleCreate}>
        <div className="admin-form-head">
          <span className="admin-form-icon">
            <Plus size={18} />
          </span>
          <div>
            <strong>Новый товар</strong>
            <p>Заполните карточку и при необходимости прикрепите файл материалов.</p>
          </div>
        </div>

        <div className="form-grid">
          <label className="field field--full">
            <span>Название *</span>
            <input
              value={form.title}
              onChange={(event) => update('title', event.target.value)}
              placeholder="Например: Гайд по продвижению в ВК"
              required
            />
          </label>

          <label className="field field--full">
            <span>Подзаголовок</span>
            <input
              value={form.subtitle}
              onChange={(event) => update('subtitle', event.target.value)}
              placeholder="Короткое описание в одну строку"
            />
          </label>

          <label className="field field--full">
            <span>Подробное описание</span>
            <textarea
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              rows={3}
              placeholder="Что получит покупатель и какие задачи решает материал"
            />
          </label>

          <label className="field field--full">
            <span>Что внутри (каждый пункт с новой строки)</span>
            <textarea
              value={form.contents}
              onChange={(event) => update('contents', event.target.value)}
              rows={4}
              placeholder={'PDF-гайд на 40 страниц\n10 шаблонов\nЧек-лист внедрения'}
            />
          </label>

          <label className="field">
            <span>Цена, ₽ *</span>
            <input
              value={form.price}
              onChange={(event) => update('price', event.target.value)}
              inputMode="numeric"
              placeholder="690"
              required
            />
          </label>

          <label className="field">
            <span>Старая цена, ₽</span>
            <input
              value={form.oldPrice}
              onChange={(event) => update('oldPrice', event.target.value)}
              inputMode="numeric"
              placeholder="1990"
            />
          </label>

          <label className="field">
            <span>Категория</span>
            <select
              value={form.category}
              onChange={(event) => update('category', event.target.value as ProductCategory)}
            >
              {PRODUCT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Бейдж</span>
            <select
              value={form.badge}
              onChange={(event) => update('badge', event.target.value as FormState['badge'])}
            >
              <option value="">Без бейджа</option>
              <option value="ХИТ">ХИТ</option>
              <option value="НОВИНКА">НОВИНКА</option>
            </select>
          </label>

          <label className="field">
            <span>Иконка</span>
            <select
              value={form.icon}
              onChange={(event) => update('icon', event.target.value as ProductIcon)}
            >
              {PRODUCT_ICONS.map((icon) => (
                <option key={icon} value={icon}>
                  {icon}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Файл материалов</span>
            <span className="file-field">
              <FileUp size={16} />
              <span>{file ? file.name : 'Выбрать файл'}</span>
              <input
                ref={fileInputRef}
                type="file"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
            </span>
            <small>Файл загрузится в бакет guides и будет привязан к товару.</small>
          </label>
        </div>

        <div className="admin-form-actions">
          <button type="submit" className="button button--primary" disabled={!isConfigured || busy}>
            {busy ? 'Сохраняем…' : 'Добавить товар'}
          </button>
          <button type="button" className="button button--ghost" onClick={resetForm} disabled={busy}>
            Очистить
          </button>
        </div>
      </form>

      <div className="admin-list-card">
        <div className="admin-list-head">
          <strong>Товары в каталоге</strong>
          <span>{products.length}</span>
        </div>

        {products.length === 0 ? (
          <p className="admin-empty">Каталог пуст. Загрузите стартовые товары или добавьте первый вручную.</p>
        ) : (
          <div className="admin-list">
            {products.map((product) => (
              <div key={product.id} className="admin-item">
                <span
                  className="admin-item-icon"
                  style={{
                    background: `linear-gradient(135deg, ${product.accent}, ${product.accent}b0)`,
                  }}
                >
                  <ProductGlyph icon={product.icon} size={18} />
                </span>

                <div className="admin-item-body">
                  <strong>{product.title}</strong>
                  <span>
                    {formatPrice(product.price)} · {product.category}
                    {product.badge ? ` · ${product.badge}` : ''}
                    {product.fileUrl ? ' · файл загружен' : ''}
                  </span>
                </div>

                <button
                  type="button"
                  className="admin-delete"
                  onClick={() => handleDelete(product)}
                  disabled={deletingId === product.id}
                  aria-label={`Удалить ${product.title}`}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="admin-footnote">
        Политики доступа из <code>supabase_setup.sql</code> рассчитаны на быстрый запуск Mini App. Для
        продакшена перенесите проверку VK-подписи в Supabase Edge Function и закройте запись anon-ключом.
      </p>
    </section>
  );
}
