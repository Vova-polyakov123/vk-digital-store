import { useEffect, useMemo, useState } from 'react';
import { Header } from '@vkontakte/vkui';
import {
  Icon24AddOutline,
  Icon24CheckCircleOutline,
  Icon24ClockOutline,
  Icon24CrownOutline,
  Icon24DeleteOutline,
  Icon24DocumentOutline,
  Icon24InfoCircleOutline,
  Icon24MoneyCircleOutline,
  Icon24RefreshOutline,
  Icon24TagOutline,
  Icon24UsersOutline,
  Icon24WalletOutline,
  Icon24WriteOutline,
} from '@vkontakte/icons';
import type { AdminData, Product, Promo, Review, Viewer } from '../types';
import {
  getAdminSession,
  insertProduct,
  removeProductFromDb,
  signInAdmin,
  signOutAdmin,
  updateProduct,
} from '../supabase';
import { formatDateTime, formatNumber, formatPrice, plural } from '../utils';

interface AdminPanelProps {
  admin: AdminData;
  products: Product[];
  promos: Promo[];
  reviews: Review[];
  viewer: Viewer;
  mode: 'demo' | 'live';
  onAction: (action: string, payload?: Record<string, unknown>) => Promise<boolean>;
  onReload: () => Promise<void>;
  onNotify: (message: string, kind?: 'success' | 'error' | 'info') => void;
}

type AdminTab = 'overview' | 'products' | 'orders' | 'promos' | 'reviews';

const EMPTY_FORM = {
  title: '',
  category: 'Гайды',
  price: '290',
  coverUrl: '',
  fileUrl: '',
  description: '',
  isActive: 'true',
};

type ProductForm = typeof EMPTY_FORM;

export function AdminPanel({
  admin,
  products,
  promos,
  reviews,
  viewer,
  mode,
  onAction,
  onReload,
  onNotify,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [promoPercent, setPromoPercent] = useState('10');
  const [savingPromo, setSavingPromo] = useState(false);
  const [orderFilter, setOrderFilter] = useState<'all' | 'pending' | 'paid'>('all');
  const [orderBusyId, setOrderBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // Вход владельца: защищает запись и удаление товаров в Supabase.
  const [ownerAuth, setOwnerAuth] = useState<'unknown' | 'in' | 'out'>('unknown');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  // При открытии панели проверяем, есть ли сохранённая сессия владельца.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const session = await getAdminSession();
      if (!cancelled) setOwnerAuth(session ? 'in' : 'out');
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSignIn = async () => {
    if (!loginEmail.trim() || !loginPassword) return;
    setSigningIn(true);
    try {
      await signInAdmin(loginEmail.trim(), loginPassword);
      setOwnerAuth('in');
      setLoginPassword('');
      onNotify('Вы вошли как владелец — запись в базу разрешена.', 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Не удалось войти.', 'error');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    setOwnerAuth('out');
    resetForm();
    onNotify('Вы вышли — запись в базу закрыта.', 'info');
  };

  const setField = <K extends keyof ProductForm>(key: K, value: ProductForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const startEdit = (product: Product) => {
    setEditingId(product.id);
    setForm({
      title: product.title,
      category: product.category,
      price: String(product.price),
      coverUrl: product.coverUrl,
      fileUrl: product.fileUrl || '',
      description: product.description,
      isActive: product.isActive ? 'true' : 'false',
    });
    setTab('products');
  };

  const submitProduct = async () => {
    if (!form.title.trim() || !form.fileUrl.trim()) return;
    setSavingProduct(true);
    const payload = {
      title: form.title.trim(),
      category: form.category.trim() || 'Гайды',
      description: form.description.trim(),
      price: Math.max(0, Math.round(Number(form.price) || 0)),
      cover_url: form.coverUrl.trim(),
      file_url: form.fileUrl.trim(),
      is_active: form.isActive === 'true',
    };
    const wasEditing = Boolean(editingId);
    try {
      if (editingId) await updateProduct(editingId, payload);
      else await insertProduct(payload);
      resetForm();
      await onReload();
      onNotify(
        wasEditing ? 'Товар обновлён — витрина уже показывает изменения.' : 'Товар добавлен в витрину.',
        'success',
      );
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : 'Не удалось сохранить товар в Supabase.',
        'error',
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const submitPromo = async () => {
    if (!promoCode.trim()) return;
    setSavingPromo(true);
    const ok = await onAction('add_promo', {
      code: promoCode.trim().toUpperCase(),
      discountPercent: Number(promoPercent) || 10,
    });
    setSavingPromo(false);
    if (ok) {
      setPromoCode('');
      setPromoPercent('10');
    }
  };

  const removeProduct = async (product: Product) => {
    if (!window.confirm(`Удалить «${product.title}» из базы Supabase? Действие необратимо.`)) return;
    try {
      await removeProductFromDb(product.id);
      await onReload();
      onNotify('Товар удалён из базы.', 'success');
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : 'Не удалось удалить товар.',
        'error',
      );
    }
  };

  const removePromo = async (promo: Promo) => {
    if (!window.confirm(`Удалить промокод ${promo.code}?`)) return;
    await onAction('delete_promo', { code: promo.code });
  };

  const removeReview = async (review: Review) => {
    if (!window.confirm('Удалить этот отзыв?')) return;
    await onAction('delete_review', { id: review.id });
  };

  const confirmOrder = async (orderId: string) => {
    if (!window.confirm('Подтвердить оплату вручную? Покупатель сразу получит доступ к файлу.')) return;
    setOrderBusyId(orderId);
    await onAction('confirm_order', { orderId });
    setOrderBusyId(null);
  };

  const handleReload = async () => {
    setRefreshing(true);
    try {
      await onReload();
    } finally {
      window.setTimeout(() => setRefreshing(false), 350);
    }
  };

  const visibleOrders = useMemo(() => {
    if (orderFilter === 'all') return admin.orders;
    return admin.orders.filter((order) => order.status === orderFilter);
  }, [admin.orders, orderFilter]);

  const referralEntries = useMemo(
    () => Object.entries(admin.referrals).sort((a, b) => b[1] - a[1]).slice(0, 12),
    [admin.referrals],
  );

  // Категории формы: известные + те, что уже есть в базе товаров.
  const categoryOptions = useMemo(() => {
    const list = ['Гайды', 'Чек-листы', 'Пресеты', 'Шаблоны'];
    for (const product of products) {
      if (product.category && !list.includes(product.category)) list.push(product.category);
    }
    return list;
  }, [products]);

  const tabs: Array<[AdminTab, string, number]> = [
    ['overview', 'Обзор', 0],
    ['products', 'Товары', products.length],
    ['orders', 'Заказы', admin.orders.length],
    ['promos', 'Промокоды', promos.length],
    ['reviews', 'Отзывы', reviews.length],
  ];

  return (
    <div className="page page--admin">
      <header className="page-header">
        <div>
          <span className="section-eyebrow">OWNER&apos;S DESK</span>
          <h1 className="page-title">Управление клубом</h1>
          <p className="page-subtitle">
            Закрытая панель владельца. Доступ подтверждён для VK ID {viewer.id}.
          </p>
        </div>
        <button type="button" className="ghost-button" onClick={handleReload} disabled={refreshing}>
          <Icon24RefreshOutline width={18} height={18} className={refreshing ? 'spin' : undefined} />
          {refreshing ? 'Обновляем' : 'Обновить'}
        </button>
      </header>

      <div className="admin-mode-bar">
        <span className={mode === 'demo' ? 'mode-pill mode-pill--demo' : 'mode-pill mode-pill--live'}>
          {mode === 'demo' ? 'DEMO' : 'LIVE'}
        </span>
        <span>
          {mode === 'demo'
            ? 'Демо-оплата: деньги не списываются, заказы можно подтверждать вручную.'
            : 'Боевой режим VK Pay: заказы подтверждаются платёжным callback.'}
        </span>
        <span className={admin.persistent ? 'storage-pill storage-pill--ok' : 'storage-pill storage-pill--warning'}>
          <Icon24InfoCircleOutline width={14} height={14} />
          {admin.storage === 'kv' ? 'KV' : admin.storage === 'file' ? 'FILE' : 'MEMORY'}
        </span>
      </div>

      {!admin.persistent && (
        <div className="warning-banner">
          <Icon24InfoCircleOutline width={20} height={20} />
          <p>
            Постоянное хранилище не настроено. На Vercel данные могут исчезнуть после перезапуска
            функции. Подключите <code>KV_REST_API_URL</code> и <code>KV_REST_API_TOKEN</code>.
          </p>
        </div>
      )}

      <div className="chip-row chip-row--compact" role="tablist" aria-label="Разделы управления">
        {tabs.map(([value, label, count]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            className={tab === value ? 'chip chip--active' : 'chip'}
            onClick={() => setTab(value)}
          >
            {label}
            {count > 0 && <span className="chip__count">{count}</span>}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <section className="admin-section">
          <Header size="m" subtitle="Ключевые показатели магазина">
            Обзор
          </Header>
          <div className="stats-grid">
            <div className="stat-card stat-card--gold">
              <Icon24MoneyCircleOutline width={22} height={22} />
              <span>Выручка</span>
              <strong>{formatPrice(admin.stats.revenue)}</strong>
              <small>{admin.stats.sales} оплаченных заказов</small>
            </div>
            <div className="stat-card">
              <Icon24WalletOutline width={22} height={22} />
              <span>Средний чек</span>
              <strong>{formatPrice(admin.stats.averageCheck)}</strong>
              <small>по оплаченным заказам</small>
            </div>
            <div className="stat-card">
              <Icon24UsersOutline width={22} height={22} />
              <span>Покупатели</span>
              <strong>{formatNumber(admin.stats.customers)}</strong>
              <small>уникальных VK ID</small>
            </div>
            <div className="stat-card">
              <Icon24ClockOutline width={22} height={22} />
              <span>В ожидании</span>
              <strong>{formatNumber(admin.stats.pending)}</strong>
              <small>заказов без оплаты</small>
            </div>
            <div className="stat-card">
              <Icon24DocumentOutline width={22} height={22} />
              <span>Товары</span>
              <strong>{formatNumber(admin.stats.products)}</strong>
              <small>{admin.stats.reviews} отзывов</small>
            </div>
          </div>

          <div className="admin-two-col">
            <div className="admin-card">
              <Header size="s" subtitle="Последние события платёжного шлюза">
                Уведомления
              </Header>
              {admin.notifications.length === 0 ? (
                <p className="muted-text">Пока нет платёжных событий.</p>
              ) : (
                <div className="event-list">
                  {admin.notifications.slice(0, 8).map((item, index) => (
                    <div className="event-row" key={`${item.receivedAt}-${index}`}>
                      <span className={item.status.includes('paid') ? 'event-dot event-dot--ok' : 'event-dot'} />
                      <div>
                        <strong>{item.status}</strong>
                        <span>
                          {item.orderId || 'без заказа'}
                          {item.amount ? ` · ${formatPrice(item.amount)}` : ''}
                        </span>
                      </div>
                      <time>{formatDateTime(item.receivedAt)}</time>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="admin-card">
              <Header size="s" subtitle="Кто приглашает участников">
                Рефералы
              </Header>
              {referralEntries.length === 0 ? (
                <p className="muted-text">Приглашений пока нет.</p>
              ) : (
                <div className="event-list">
                  {referralEntries.map(([userId, count]) => (
                    <div className="event-row" key={userId}>
                      <span className="event-dot event-dot--gold" />
                      <div>
                        <strong>VK ID {userId}</strong>
                        <span>
                          {count} {plural(count, 'приглашение', 'приглашения', 'приглашений')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {tab === 'products' && (
        <section className="admin-section">
          <Header
            size="m"
            subtitle={
              ownerAuth !== 'in'
                ? 'Изменение товаров защищено входом владельца'
                : editingId
                  ? 'Правки сразу уходят в таблицу products (Supabase)'
                  : 'Новая запись в таблицу products (Supabase)'
            }
          >
            {ownerAuth !== 'in'
              ? 'Доступ к товарам'
              : editingId
                ? 'Редактирование товара'
                : 'Новый товар'}
          </Header>

          {/* Вход владельца: без него форма и кнопки управления недоступны. */}
          {ownerAuth !== 'in' && (
            <div className="admin-form">
              <p className="admin-note">
                Добавлять, редактировать и удалять товары может только владелец.
                Войдите по логину и паролю Supabase Auth — посторонним запись в базу закрыта.
              </p>
              <div className="admin-form__grid">
                <label className="field">
                  <span>Логин (email)</span>
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(event) => setLoginEmail(event.target.value)}
                    placeholder="owner@example.com"
                    autoComplete="username"
                  />
                </label>
                <label className="field">
                  <span>Пароль</span>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(event) => setLoginPassword(event.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') void handleSignIn();
                    }}
                  />
                </label>
              </div>
              <div className="admin-form__actions">
                <button
                  type="button"
                  className="gold-button"
                  onClick={() => void handleSignIn()}
                  disabled={signingIn || !loginEmail.trim() || !loginPassword}
                >
                  <Icon24CrownOutline width={18} height={18} />
                  {signingIn ? 'Проверяем…' : 'Войти как владелец'}
                </button>
              </div>
            </div>
          )}

          {ownerAuth === 'in' && (
            <div className="admin-form">
              <div className="admin-form__grid">
              <label className="field">
                <span>Название</span>
                <input
                  value={form.title}
                  onChange={(event) => setField('title', event.target.value)}
                  placeholder="Быстрый старт в нейросетях"
                  maxLength={120}
                />
              </label>
              <label className="field">
                <span>Категория</span>
                <input
                  list="admin-categories"
                  value={form.category}
                  onChange={(event) => setField('category', event.target.value)}
                  placeholder="Гайды"
                  maxLength={40}
                />
                <datalist id="admin-categories">
                  {categoryOptions.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </label>
              <label className="field">
                <span>Цена, ₽</span>
                <input
                  type="number"
                  min={0}
                  value={form.price}
                  onChange={(event) => setField('price', event.target.value)}
                />
              </label>
              <label className="field">
                <span>Видимость</span>
                <select
                  value={form.isActive}
                  onChange={(event) => setField('isActive', event.target.value)}
                >
                  <option value="true">В витрине</option>
                  <option value="false">Скрыт</option>
                </select>
              </label>
              <label className="field field--wide">
                <span>Обложка (URL или /covers/…)</span>
                <input
                  value={form.coverUrl}
                  onChange={(event) => setField('coverUrl', event.target.value)}
                  placeholder="https://… или /covers/…"
                />
              </label>
              <label className="field field--wide">
                <span>Ссылка на PDF-файл (file_url)</span>
                <input
                  value={form.fileUrl}
                  onChange={(event) => setField('fileUrl', event.target.value)}
                  placeholder="https://…/storage/v1/object/public/…/файл.pdf"
                />
              </label>
              <label className="field field--wide">
                <span>Описание</span>
                <textarea
                  value={form.description}
                  onChange={(event) => setField('description', event.target.value)}
                  rows={4}
                  maxLength={4000}
                  placeholder="Что внутри пакета и кому подойдёт"
                />
              </label>
            </div>
            <div className="admin-form__actions">
              <button
                type="button"
                className="gold-button"
                onClick={submitProduct}
                disabled={savingProduct || !form.title.trim() || !form.fileUrl.trim()}
              >
                <Icon24AddOutline width={18} height={18} />
                {savingProduct ? 'Сохраняем…' : editingId ? 'Сохранить изменения' : 'Опубликовать товар'}
              </button>
              {editingId && (
                <button type="button" className="ghost-button" onClick={resetForm}>
                  Отменить редактирование
                </button>
              )}
            </div>
            </div>
          )}

          <Header size="s" subtitle={`${products.length} активов в каталоге`}>
            Каталог
          </Header>
          {ownerAuth === 'in' && (
            <div className="admin-form admin-form--inline">
              <div className="admin-form__actions">
                <button type="button" className="ghost-button" onClick={() => void handleSignOut()}>
                  Выйти из аккаунта владельца
                </button>
              </div>
            </div>
          )}
          <div className="admin-list">
            {products.map((product) => (
              <div className="admin-row" key={product.id}>
                <div className="admin-row__thumb">
                  {product.coverUrl ? (
                    <img src={product.coverUrl} alt="" loading="lazy" />
                  ) : (
                    <span>{product.title.slice(0, 2).toUpperCase()}</span>
                  )}
                </div>
                <div className="admin-row__main">
                  <strong>{product.title}</strong>
                  <span>
                    {product.category} · {formatPrice(product.price)} ·{' '}
                    {product.isActive ? 'в витрине' : 'скрыт'} ·{' '}
                    {product.fileUrl ? 'PDF' : 'файл не привязан'}
                  </span>
                  {product.fileUrl && <small>{product.fileUrl}</small>}
                </div>
                {ownerAuth === 'in' && (
                  <div className="admin-row__actions">
                    <button type="button" className="icon-button" onClick={() => startEdit(product)} aria-label="Редактировать">
                      <Icon24WriteOutline width={20} height={20} />
                    </button>
                    <button type="button" className="icon-button icon-button--danger" onClick={() => removeProduct(product)} aria-label="Удалить">
                      <Icon24DeleteOutline width={20} height={20} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'orders' && (
        <section className="admin-section">
          <Header size="m" subtitle="Ручное подтверждение доступно только владельцу">
            Заказы
          </Header>
          <div className="chip-row chip-row--compact">
            {(
              [
                ['all', 'Все', admin.orders.length],
                ['pending', 'Ожидают', admin.orders.filter((order) => order.status === 'pending').length],
                ['paid', 'Оплачены', admin.orders.filter((order) => order.status === 'paid').length],
              ] as Array<['all' | 'pending' | 'paid', string, number]>
            ).map(([value, label, count]) => (
              <button
                key={value}
                type="button"
                className={orderFilter === value ? 'chip chip--active' : 'chip'}
                onClick={() => setOrderFilter(value)}
              >
                {label} <span className="chip__count">{count}</span>
              </button>
            ))}
          </div>
          {visibleOrders.length === 0 ? (
            <div className="empty-state empty-state--compact">
              <Icon24ClockOutline width={26} height={26} />
              <p>Заказов в этом фильтре нет.</p>
            </div>
          ) : (
            <div className="admin-list">
              {visibleOrders.map((order) => (
                <div className="admin-row admin-row--order" key={order.orderId}>
                  <div className="admin-row__main">
                    <div className="order-line">
                      <span className={order.status === 'paid' ? 'status-badge status-badge--paid' : 'status-badge status-badge--pending'}>
                        {order.status === 'paid' ? (
                          <>
                            <Icon24CheckCircleOutline width={14} height={14} /> Оплачен
                          </>
                        ) : (
                          <>
                            <Icon24ClockOutline width={14} height={14} /> Ожидает
                          </>
                        )}
                      </span>
                      <strong>{formatPrice(order.amount)}</strong>
                    </div>
                    <h4>{order.title}</h4>
                    <span>
                      VK ID {order.userId} · {order.date} · заказ {order.orderId}
                    </span>
                    <small>
                      {order.transactionId ? `Транзакция ${order.transactionId}` : 'Транзакция ещё не подтверждена'}
                      {order.promoCode ? ` · промокод ${order.promoCode}` : ''}
                    </small>
                  </div>
                  {order.status === 'pending' && (
                    <button
                      type="button"
                      className="gold-button gold-button--small"
                      onClick={() => confirmOrder(order.orderId)}
                      disabled={orderBusyId === order.orderId}
                    >
                      <Icon24CheckCircleOutline width={17} height={17} />
                      {orderBusyId === order.orderId ? 'Подтверждаем…' : 'Подтвердить'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'promos' && (
        <section className="admin-section">
          <Header size="m" subtitle="Скидка применяется только на сервере">
            Промокоды
          </Header>
          <div className="admin-form admin-form--inline">
            <label className="field">
              <span>Код</span>
              <input
                value={promoCode}
                onChange={(event) => setPromoCode(event.target.value.toUpperCase())}
                placeholder="PRIVATE10"
                maxLength={24}
              />
            </label>
            <label className="field field--small">
              <span>Скидка, %</span>
              <input
                type="number"
                min={1}
                max={90}
                value={promoPercent}
                onChange={(event) => setPromoPercent(event.target.value)}
              />
            </label>
            <button
              type="button"
              className="gold-button"
              onClick={submitPromo}
              disabled={savingPromo || !promoCode.trim()}
            >
              <Icon24TagOutline width={18} height={18} />
              {savingPromo ? 'Создаём…' : 'Создать промокод'}
            </button>
          </div>
          <div className="admin-list">
            {promos.map((promo) => (
              <div className="admin-row" key={promo.code}>
                <div className="admin-row__badge">{promo.discountPercent}%</div>
                <div className="admin-row__main">
                  <strong>{promo.code}</strong>
                  <span>Скидка {promo.discountPercent}% на любой актив</span>
                </div>
                <button type="button" className="icon-button icon-button--danger" onClick={() => removePromo(promo)} aria-label="Удалить промокод">
                  <Icon24DeleteOutline width={20} height={20} />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'reviews' && (
        <section className="admin-section">
          <Header size="m" subtitle="Публичные отзывы покупателей">
            Отзывы
          </Header>
          {reviews.length === 0 ? (
            <div className="empty-state empty-state--compact">
              <Icon24CrownOutline width={26} height={26} />
              <p>Отзывов пока нет.</p>
            </div>
          ) : (
            <div className="admin-list">
              {reviews.map((review) => (
                <div className="admin-row admin-row--review" key={review.id}>
                  <div className="admin-row__main">
                    <div className="order-line">
                      <strong>{review.userName}</strong>
                      <span className="review-stars">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span>
                    </div>
                    <p>{review.text}</p>
                    <small>
                      {review.date} · товар {review.productId}
                    </small>
                  </div>
                  <button type="button" className="icon-button icon-button--danger" onClick={() => removeReview(review)} aria-label="Удалить отзыв">
                    <Icon24DeleteOutline width={20} height={20} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
