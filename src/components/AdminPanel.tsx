import { useEffect, useState } from 'react';
import { Icon24AddOutline, Icon24DeleteOutline, Icon24Write, Icon24CheckCircleOutline, Icon24ClockOutline, Icon24RefreshOutline } from '@vkontakte/icons';
import type { AdminData, Product, Promo, Review, Viewer } from '../types';
import { getAdminSession, insertProduct, removeProductFromDb, signInAdmin, signOutAdmin, updateProduct } from '../supabase';
import { formatDateTime, formatPrice } from '../utils';

interface Props {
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

type AdminTab = 'overview' | 'products' | 'orders' | 'promos';

const EMPTY = {
  title: '',
  category: 'Гайды',
  price: '490',
  coverUrl: '',
  fileUrl: '',
  description: '',
  isActive: 'true',
};

export function AdminPanel({ admin, products, promos, viewer, mode, onAction, onReload, onNotify }: Props) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [promoPercent, setPromoPercent] = useState('20');
  const [ownerAuth, setOwnerAuth] = useState<'unknown' | 'in' | 'out'>('unknown');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [health, setHealth] = useState<'idle' | 'ok' | 'error'>('idle');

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

  const setField = (key: keyof typeof EMPTY, value: string) => setForm((c) => ({ ...c, [key]: value }));
  const resetForm = () => {
    setForm(EMPTY);
    setEditingId(null);
  };

  const startEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      category: p.category,
      price: String(p.price),
      coverUrl: p.coverUrl,
      fileUrl: p.fileUrl || '',
      description: p.description,
      isActive: p.isActive ? 'true' : 'false',
    });
    setTab('products');
  };

  const submitProduct = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      category: form.category.trim() || 'Гайды',
      description: form.description.trim(),
      price: Math.max(0, Math.round(Number(form.price) || 0)),
      cover_url: form.coverUrl.trim(),
      file_url: form.fileUrl.trim(),
      is_active: form.isActive === 'true',
    };
    try {
      if (editingId) await updateProduct(editingId, payload);
      else await insertProduct(payload);
      resetForm();
      await onReload();
      onNotify(editingId ? 'Товар обновлён.' : 'Товар добавлен в каталог.', 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Не удалось сохранить товар.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const removeProduct = async (p: Product) => {
    if (!window.confirm(`Удалить товар «${p.title}»?`)) return;
    try {
      await removeProductFromDb(p.id);
      await onReload();
      onNotify('Товар удалён.', 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Не удалось удалить товар.', 'error');
    }
  };

  const handleSignIn = async () => {
    if (!loginEmail.trim() || !loginPassword) return;
    setSigningIn(true);
    try {
      await signInAdmin(loginEmail.trim(), loginPassword);
      setOwnerAuth('in');
      setLoginPassword('');
      onNotify('Вход выполнен. Управление товарами доступно.', 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Не удалось войти.', 'error');
    } finally {
      setSigningIn(false);
    }
  };

  const checkApi = async () => {
    try {
      const res = await fetch('/api/store', { cache: 'no-store' });
      setHealth(res.ok ? 'ok' : 'error');
      onNotify(res.ok ? 'API магазина отвечает нормально.' : `API вернул статус ${res.status}.`, res.ok ? 'success' : 'error');
    } catch {
      setHealth('error');
      onNotify('API недоступно. Проверьте деплой /api функций.', 'error');
    }
  };

  const stats = admin.stats;
  const recentOrders = admin.orders.slice(0, 10);
  const recentNotifications = admin.notifications.slice(0, 8);

  return (
    <div className="page">
      <div className="section-head">
        <div>
          <div className="eyebrow">ТОЛЬКО ДЛЯ ВЛАДЕЛЬЦА</div>
          <h1 className="page-title">Панель администратора</h1>
          <p className="section-sub">Выкладывайте товары и смотрите статистику магазина. Доступ по VK ID: {viewer.id}.</p>
        </div>
        <button className="btn btn-secondary" type="button" onClick={() => void onReload()}>
          <Icon24RefreshOutline width={16} height={16} /> Обновить
        </button>
      </div>

      <div className="admin-tabs">
        {([
          ['overview', 'Статистика'],
          ['products', 'Товары'],
          ['orders', 'Заказы'],
          ['promos', 'Промокоды'],
        ] as Array<[AdminTab, string]>).map(([key, label]) => (
          <button key={key} type="button" className={`chip ${tab === key ? 'chip--active' : ''}`} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="admin-grid">
          <div className="stat-card glass"><span className="stat-label">Выручка</span><strong className="stat-value">{formatPrice(stats.revenue)}</strong></div>
          <div className="stat-card glass"><span className="stat-label">Продажи</span><strong className="stat-value">{stats.sales}</strong></div>
          <div className="stat-card glass"><span className="stat-label">Средний чек</span><strong className="stat-value">{formatPrice(stats.averageCheck)}</strong></div>
          <div className="stat-card glass"><span className="stat-label">Ожидают оплаты</span><strong className="stat-value">{stats.pending}</strong></div>
          <div className="stat-card glass"><span className="stat-label">Покупатели</span><strong className="stat-value">{stats.customers}</strong></div>
          <div className="stat-card glass"><span className="stat-label">Товары в каталоге</span><strong className="stat-value">{stats.products}</strong></div>
          <div className="stat-card glass"><span className="stat-label">Отзывы</span><strong className="stat-value">{stats.reviews}</strong></div>
          <div className="stat-card glass"><span className="stat-label">Промокоды</span><strong className="stat-value">{promos.length}</strong></div>

          <div className="glass help-card admin-wide">
            <h3>Статус системы</h3>
            <div className="status-list">
              <div className="status-row"><span>Режим оплат</span><strong className={mode === 'demo' ? 'status-warn' : 'status-ok'}>{mode === 'demo' ? 'Демо (без списаний)' : 'Боевой (VK Pay)'}</strong></div>
              <div className="status-row"><span>Хранилище</span><strong>{admin.storage} {admin.persistent ? '(постоянное)' : '(временное)'}</strong></div>
              <div className="status-row"><span>API магазина</span><strong className={health === 'ok' ? 'status-ok' : health === 'error' ? 'status-err' : 'muted'}>{health === 'ok' ? 'OK' : health === 'error' ? 'Ошибка' : 'Не проверено'}</strong></div>
              <div className="status-row"><span>Ваш VK ID</span><strong>{viewer.id}</strong></div>
            </div>
            <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-secondary" type="button" onClick={() => void checkApi()}>Проверить API</button>
              <button className="btn btn-ghost" type="button" onClick={() => void onReload()}>Обновить данные</button>
            </div>
            {!admin.persistent && (
              <p className="muted" style={{ marginTop: 10 }}>
                Внимание: хранилище временное. Для постоянных заказов на Vercel добавьте <code>KV_REST_API_URL</code> и <code>KV_REST_API_TOKEN</code>.
              </p>
            )}
          </div>

          <div className="glass help-card admin-wide">
            <h3>Последние заказы</h3>
            <div className="admin-list">
              {recentOrders.length === 0 ? (
                <p className="muted">Заказов пока нет.</p>
              ) : recentOrders.map((o) => (
                <div className="admin-row" key={o.orderId}>
                  <div className="admin-row__main">
                    <strong>{o.title}</strong>
                    <span className="muted">{formatPrice(o.amount)} · VK {o.userId} · {formatDateTime(o.createdAt)}</span>
                  </div>
                  <div className="admin-row__actions">
                    <span className={o.status === 'paid' ? 'status-ok' : 'status-warn'}>{o.status === 'paid' ? 'Оплачен' : 'Ожидает'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass help-card admin-wide">
            <h3>Последние события</h3>
            <div className="admin-list">
              {recentNotifications.length === 0 ? (
                <p className="muted">Событий пока нет.</p>
              ) : recentNotifications.map((n, i) => (
                <div className="admin-row" key={`${n.receivedAt}-${i}`}>
                  <div className="admin-row__main">
                    <strong>{n.status}</strong>
                    <span className="muted">{n.message || n.orderId || '—'} · {formatDateTime(n.receivedAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="admin-stack">
          {ownerAuth !== 'in' ? (
            <div className="glass help-card">
              <h3>Вход владельца (Supabase)</h3>
              <p className="muted">
                Для добавления и редактирования товаров в Supabase войдите под аккаунтом владельца.
                Это защищает каталог через RLS-политики.
              </p>
              <div className="form-grid">
                <label className="field">
                  <span>Email</span>
                  <input className="input" type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="owner@example.com" />
                </label>
                <label className="field">
                  <span>Пароль</span>
                  <input className="input" type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="Пароль" onKeyDown={(e) => e.key === 'Enter' && void handleSignIn()} />
                </label>
              </div>
              <button className="btn btn-primary" type="button" disabled={signingIn || !loginEmail.trim() || !loginPassword} onClick={() => void handleSignIn()}>
                {signingIn ? 'Входим…' : 'Войти'}
              </button>
              {ownerAuth === 'unknown' && <p className="muted" style={{ marginTop: 8 }}>Проверяем сессию…</p>}
            </div>
          ) : (
            <div className="glass help-card">
              <div className="section-head" style={{ marginBottom: 12 }}>
                <h3 style={{ margin: 0 }}>{editingId ? 'Редактирование товара' : 'Добавить новый товар'}</h3>
                <button className="btn btn-ghost btn-small" type="button" onClick={() => { void signOutAdmin(); setOwnerAuth('out'); resetForm(); }}>Выйти</button>
              </div>
              <div className="form-grid">
                <label className="field">
                  <span>Название</span>
                  <input className="input" value={form.title} onChange={(e) => setField('title', e.target.value)} placeholder="Название гайда" />
                </label>
                <label className="field">
                  <span>Категория</span>
                  <input className="input" value={form.category} onChange={(e) => setField('category', e.target.value)} placeholder="Гайды" />
                </label>
                <label className="field">
                  <span>Цена (₽)</span>
                  <input className="input" type="number" min={0} value={form.price} onChange={(e) => setField('price', e.target.value)} />
                </label>
                <label className="field">
                  <span>Статус</span>
                  <select className="input" value={form.isActive} onChange={(e) => setField('isActive', e.target.value)}>
                    <option value="true">Активен (виден в витрине)</option>
                    <option value="false">Скрыт</option>
                  </select>
                </label>
                <label className="field field--full">
                  <span>Обложка (URL)</span>
                  <input className="input" value={form.coverUrl} onChange={(e) => setField('coverUrl', e.target.value)} placeholder="/covers/my-cover.svg или https://..." />
                </label>
                <label className="field field--full">
                  <span>Файл PDF (URL)</span>
                  <input className="input" value={form.fileUrl} onChange={(e) => setField('fileUrl', e.target.value)} placeholder="/guides/my-guide.pdf или https://..." />
                </label>
                <label className="field field--full">
                  <span>Описание</span>
                  <textarea className="input textarea" value={form.description} onChange={(e) => setField('description', e.target.value)} placeholder="Коротко: что получит покупатель после оплаты" />
                </label>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" type="button" disabled={saving || !form.title.trim()} onClick={() => void submitProduct()}>
                  <Icon24AddOutline width={16} height={16} /> {saving ? 'Сохраняем…' : editingId ? 'Сохранить изменения' : 'Опубликовать товар'}
                </button>
                {editingId && <button className="btn btn-ghost" type="button" onClick={resetForm}>Отмена</button>}
              </div>
            </div>
          )}

          <div className="glass help-card">
            <h3>Товары в каталоге ({products.length})</h3>
            <div className="admin-list">
              {products.map((p) => (
                <div className="admin-row" key={p.id}>
                  <div className="admin-row__main">
                    <strong>{p.title}</strong>
                    <span className="muted">{p.category} · {formatPrice(p.price)} · {p.isActive ? 'активен' : 'скрыт'}</span>
                  </div>
                  <div className="admin-row__actions">
                    <button className="icon-btn" type="button" aria-label="Редактировать" onClick={() => startEdit(p)}><Icon24Write width={18} height={18} /></button>
                    {ownerAuth === 'in' && <button className="icon-btn icon-btn--danger" type="button" aria-label="Удалить" onClick={() => void removeProduct(p)}><Icon24DeleteOutline width={18} height={18} /></button>}
                  </div>
                </div>
              ))}
              {products.length === 0 && <p className="muted">Каталог пуст. Добавьте первый товар или выполните SQL-инициализацию (`supabase/init.sql`).</p>}
            </div>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="glass help-card">
          <h3>Заказы</h3>
          <div className="admin-list">
            {admin.orders.length === 0 ? <p className="muted">Заказов пока нет.</p> : admin.orders.map((o) => (
              <div className="admin-row" key={o.orderId}>
                <div className="admin-row__main">
                  <strong>{o.title}</strong>
                  <span className="muted">{o.orderId} · {formatDateTime(o.createdAt)} · {formatPrice(o.amount)} · VK {o.userId}</span>
                </div>
                <div className="admin-row__actions">
                  {o.status === 'paid' ? <span className="status-ok"><Icon24CheckCircleOutline width={16} height={16} /> Оплачен</span> : (
                    <button className="btn btn-small btn-secondary" type="button" onClick={() => void onAction('confirm_order', { orderId: o.orderId })}>
                      <Icon24ClockOutline width={14} height={14} /> Подтвердить
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'promos' && (
        <div className="glass help-card">
          <h3>Промокоды</h3>
          <div className="form-grid" style={{ marginBottom: 12 }}>
            <label className="field">
              <span>Код</span>
              <input className="input" value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} placeholder="START20" />
            </label>
            <label className="field">
              <span>Скидка %</span>
              <input className="input" type="number" min={1} max={90} value={promoPercent} onChange={(e) => setPromoPercent(e.target.value)} />
            </label>
          </div>
          <button className="btn btn-primary" type="button" onClick={async () => {
            const code = promoCode.trim().toUpperCase();
            const discountPercent = Math.round(Number(promoPercent) || 0);
            if (!code) return;
            const ok = await onAction('add_promo', { code, discountPercent });
            if (ok) {
              setPromoCode('');
              onNotify(`Промокод ${code} сохранён.`, 'success');
            }
          }}>Сохранить промокод</button>

          <div className="admin-list" style={{ marginTop: 12 }}>
            {promos.map((promo) => (
              <div className="admin-row" key={promo.code}>
                <div className="admin-row__main">
                  <strong>{promo.code}</strong>
                  <span className="muted">Скидка {promo.discountPercent}%</span>
                </div>
                <div className="admin-row__actions">
                  <button className="icon-btn icon-btn--danger" type="button" onClick={() => void onAction('delete_promo', { code: promo.code })}>
                    <Icon24DeleteOutline width={18} height={18} />
                  </button>
                </div>
              </div>
            ))}
            {promos.length === 0 && <p className="muted">Промокодов пока нет.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
