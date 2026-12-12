import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import bridge from '@vkontakte/vk-bridge';
import { AppRoot, ConfigProvider, ModalRoot, Snackbar, Spinner, Tabbar, TabbarItem } from '@vkontakte/vkui';
import {
  Icon24CancelOutline,
  Icon24CheckCircleOutline,
  Icon24InfoCircleOutline,
  Icon28BookmarkOutline,
  Icon28HelpCircleOutline,
  Icon28SettingsOutline,
  Icon28ShoppingCartOutline,
  Icon28StorefrontOutline,
} from '@vkontakte/icons';
import {
  copyText,
  fetchVkUser,
  getAppLink,
  getLaunchString,
  getReferralLink,
  loadStore,
  postAction,
  resolveAppId,
  setDemoUserId,
  shareLink,
  taptic,
  withBridgeTimeout,
} from './api';
import { fetchAllProducts, fetchProducts, subscribeToProducts } from './supabase';
import { safeFileUrl } from './utils';
import { addBonusPoints, cartTotal, clearCart, loadBonusPoints, loadCart, loadFavorites, loadTheme, saveTheme, toggleCart, toggleFavorite } from './storage';
import type { Product, Purchase, StorePayload, ThemeMode, VkUser } from './types';
import { AdminPanel } from './components/AdminPanel';
import { FavoritesPanel } from './components/FavoritesPanel';
import { HelpPanel } from './components/HelpPanel';
import { ProductModal } from './components/ProductModal';
import { PurchasesPanel } from './components/PurchasesPanel';
import { Storefront } from './components/Storefront';

type Tab = 'store' | 'favorites' | 'purchases' | 'admin' | 'help';
type ToastKind = 'success' | 'error' | 'info';

interface ToastState {
  id: number;
  message: string;
  kind: ToastKind;
}

const GUEST: VkUser = { id: 0, name: 'Гость', photo: '' };
const BOOT_TIMEOUT_MS = 7000;

// ID владельцев (доступ к админ-панели). Можно дополнить через VITE_ADMIN_IDS="id1,id2".
const OWNER_IDS = [265845175, 324093528, 749317070];

function getOwnerIds(): number[] {
  const raw = String(import.meta.env.VITE_ADMIN_IDS || '');
  const fromEnv = raw
    .split(/[^0-9]+/)
    .map((v) => Number(v))
    .filter((v) => Number.isFinite(v) && v > 0)
    .map((v) => Math.round(v));
  return Array.from(new Set([...OWNER_IDS, ...fromEnv]));
}

function isOwnerId(id: number): boolean {
  return getOwnerIds().includes(Math.round(Number(id) || 0));
}

/** Дополняет товары из Supabase маркетинговыми данными для витрины. */
function enrichProduct(product: Product): Product {
  const badgeByIndex: Record<string, string> = {
    '1': 'Хит',
    '2': 'Новинка',
    '3': 'Скидка -50%',
    '4': 'Хит',
    '5': 'Новинка',
  };
  const oldPriceByIndex: Record<string, number> = {
    '1': 1990,
    '2': 1490,
    '3': 3980,
    '4': 990,
    '5': 1490,
  };
  const highlightsByIndex: Record<string, string[]> = {
    '1': ['Готовые промпты под реальные задачи', 'Чек-листы для ежедневной работы', 'Пошаговые сценарии внедрения ИИ'],
    '2': ['Схемы автоматизации постинга', 'Шаблоны контент-плана на месяц', 'Готовые цепочки прогрева'],
    '3': ['Архитектура мини-приложения', 'Чек-лист запуска и публикации', 'Примеры монетизации и воронки'],
    '4': ['Формулы продающих постов', 'План монетизации на 30 дней', 'Готовые шаблоны офферов'],
    '5': ['Система планирования без перегруза', 'Шаблон недельного спринта', 'Чек-лист фокуса и привычек'],
  };
  const previews = product.previewPages?.length
    ? product.previewPages
    : ['/covers/preview-1.svg', '/covers/preview-2.svg', '/covers/preview-3.svg'];

  const enriched: Product = {
    ...product,
    badge: product.badge || badgeByIndex[product.id],
    oldPrice: product.oldPrice || oldPriceByIndex[product.id],
    highlights: product.highlights?.length ? product.highlights : (highlightsByIndex[product.id] || []),
    previewPages: previews,
    freePreviewUrl: product.freePreviewUrl || '/guides/free-guide.pdf',
    stockLeft: product.stockLeft ?? (product.id === '3' ? 7 : product.id === '1' ? 12 : undefined),
    rating: product.rating ?? (product.id === '2' ? 4.9 : 4.8),
  };
  return enriched;
}

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function makeFallbackStore(viewerId = 0): StorePayload {
  const id = Math.round(Number(viewerId) || 0);
  const isAdmin = isOwnerId(id);
  return {
    mode: 'demo',
    viewer: { id, isAdmin, demo: true, verified: false },
    appId: Number(import.meta.env.VITE_VK_APP_ID || 0),
    groupId: 0,
    support: { link: 'https://vk.com/im', email: '', seller: '' },
    products: [],
    promos: [{ code: 'START20', discountPercent: 20 }],
    reviews: [],
    purchases: [],
    referralCount: 0,
    admin: isAdmin
      ? {
          stats: { sales: 0, revenue: 0, averageCheck: 0, pending: 0, products: 0, reviews: 0, customers: 0 },
          orders: [],
          referrals: {},
          notifications: [],
          storage: 'memory',
          persistent: false,
        }
      : undefined,
    serverTime: Date.now(),
  };
}

function applyOwnerAccess(data: StorePayload, viewerId: number): StorePayload {
  const id = Math.round(Number(viewerId || data.viewer.id) || 0);
  const isAdmin = data.viewer.isAdmin || isOwnerId(id);
  if (!isAdmin) return { ...data, viewer: { ...data.viewer, id: id || data.viewer.id } };
  return {
    ...data,
    viewer: { ...data.viewer, id: id || data.viewer.id, isAdmin: true },
    admin:
      data.admin || {
        stats: { sales: 0, revenue: 0, averageCheck: 0, pending: 0, products: 0, reviews: 0, customers: 0 },
        orders: [],
        referrals: {},
        notifications: [],
        storage: 'memory',
        persistent: false,
      },
  };
}

function withHardTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    const timer = window.setTimeout(() => resolve(fallback), ms);
    promise
      .then((value) => {
        window.clearTimeout(timer);
        resolve(value);
      })
      .catch(() => {
        window.clearTimeout(timer);
        resolve(fallback);
      });
  });
}

export default function App() {
  const [store, setStore] = useState<StorePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [fatalError, setFatalError] = useState('');
  const [tab, setTab] = useState<Tab>('store');
  const [user, setUser] = useState<VkUser>(GUEST);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastId = useRef(1);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [activePromoCode, setActivePromoCode] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [category, setCategory] = useState('Все');
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [cart, setCart] = useState<string[]>(() => loadCart());
  const [bonusPoints, setBonusPoints] = useState<number>(() => loadBonusPoints());
  const [ownerLoginOpen, setOwnerLoginOpen] = useState(false);
  const [ownerLoginValue, setOwnerLoginValue] = useState('');
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = loadTheme();
    if (saved) return saved;
    const vkScheme = document.documentElement.dataset.vkScheme || '';
    return vkScheme.includes('light') ? 'light' : 'dark';
  });

  const notify = useCallback((message: string, kind: ToastKind = 'info') => {
    setToast({ id: toastId.current, message, kind });
    toastId.current += 1;
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.body.dataset.theme = theme;
    saveTheme(theme);
  }, [theme]);

  // Адаптация под тему ВКонтакте при первом запуске, если пользователь не выбирал вручную.
  useEffect(() => {
    const saved = loadTheme();
    if (saved) return;
    const scheme = document.documentElement.dataset.vkScheme || '';
    if (scheme.includes('light')) setTheme('light');
  }, []);

  /** Каталог берётся только из таблицы products в Supabase. */
  const loadProducts = useCallback(
    async (silent = false): Promise<void> => {
      try {
        const list = await fetchProducts();
        setProducts(list.map(enrichProduct));
      } catch (error) {
        if (!silent) {
          notify(errorMessage(error, 'Не удалось загрузить каталог товаров.'), 'error');
        }
      }
    },
    [notify],
  );

  /** Полный список товаров (включая скрытые) — для панели управления. */
  const loadAdminProducts = useCallback(async (): Promise<void> => {
    try {
      setAdminProducts((await fetchAllProducts()).map(enrichProduct));
    } catch {
      // Ошибки списка управления покажутся при следующем действии.
    }
  }, []);

  const reload = useCallback(
    async (silent = false): Promise<StorePayload | null> => {
      try {
        const data = await loadStore();
        const patched = applyOwnerAccess(data, user.id || data.viewer.id);
        setStore(patched);
        setFatalError('');
        void loadProducts(silent);
        return patched;
      } catch (error) {
        const message = errorMessage(error, 'Не удалось загрузить данные магазина.');
        if (!silent) notify(message, 'error');
        // Fallback: даже без сервера показываем витрину и кабинет владельца (по VK ID).
        setStore((prev) => prev ? applyOwnerAccess(prev, user.id) : makeFallbackStore(user.id));
        setFatalError('');
        return null;
      }
    },
    [loadProducts, notify, user.id],
  );

  useEffect(() => {
    let cancelled = false;

    const boot = async () => {
      try {
        const launch = await withHardTimeout(getLaunchString(), 2500, '');
        const vkUser = await withHardTimeout(fetchVkUser(), 2500, null);
        const viewerId = vkUser?.id || 0;
        if (vkUser && !launch) setDemoUserId(vkUser.id);
        if (vkUser && !cancelled) setUser(vkUser);

        const data = await withHardTimeout(loadStore(), BOOT_TIMEOUT_MS, null);
        if (cancelled) return;
        if (data) {
          setStore(applyOwnerAccess(data, viewerId));
          setFatalError('');
        } else {
          // Безопасный fallback: витрина работает даже без API (GitHub Pages).
          setStore(makeFallbackStore(viewerId));
        }
        void loadProducts(true);
        void loadAdminProducts();
      } catch (error) {
        if (cancelled) return;
        // Никогда не зависаем на загрузке: показываем fallback.
        const viewerId = 0;
        setStore(makeFallbackStore(viewerId));
        setFatalError(errorMessage(error, ''));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void boot();
    return () => {
      cancelled = true;
    };
  }, [loadAdminProducts, loadProducts]);

  // Товары обновляются в реальном времени при любых изменениях таблицы products.
  useEffect(() => {
    const unsubscribe = subscribeToProducts(() => {
      void loadProducts(true);
      void loadAdminProducts();
    });
    return unsubscribe;
  }, [loadAdminProducts, loadProducts]);

  useEffect(() => {
    // Если пользователь не админ — не пускаем в кабинет.
    if (tab === 'admin' && store && !store.viewer.isAdmin) setTab('store');
  }, [tab, store]);

  useEffect(() => {
    // Сбрасываем неактивный промокод.
    if (!activePromoCode || !store) return;
    if (!store.promos.some((promo) => promo.code === activePromoCode)) setActivePromoCode('');
  }, [activePromoCode, store]);

  const activePromo = useMemo(
    () => store?.promos.find((promo) => promo.code === activePromoCode) || null,
    [activePromoCode, store],
  );

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === selectedProductId) || null,
    [products, selectedProductId],
  );

  const paidPurchases = store?.purchases.filter((purchase) => purchase.status === 'paid') || [];

  /** Открывает PDF-файл товара (или купленный файл) в новой вкладке. */
  const openFile = useCallback((url: string | undefined, successMessage: string) => {
    const fileUrl = safeFileUrl(url);
    if (!fileUrl) {
      notify('Файл недоступен или ссылка некорректна.', 'error');
      return;
    }
    const anchor = document.createElement('a');
    anchor.href = fileUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    taptic('success');
    notify(successMessage, 'success');
  }, [notify]);

  const handleReceive = useCallback((product: Product) => {
    openFile(product.fileUrl, 'Файл открывается в новой вкладке.');
  }, [openFile]);

  const handleFreePreview = useCallback((product: Product) => {
    openFile(product.freePreviewUrl || '/guides/free-guide.pdf', 'Бесплатный фрагмент открыт.');
  }, [openFile]);

  const handleDownload = useCallback(
    async (purchase: Purchase) => {
      if (!purchase.downloadUrl) {
        notify('Файл ещё не привязан к заказу. Напишите в поддержку.', 'error');
        return;
      }
      setBusyOrderId(purchase.orderId);
      const url = new URL(purchase.downloadUrl, window.location.origin).toString();
      const filename = `${purchase.title.replace(/[^\wа-яА-ЯёЁ\- ]+/g, '').trim() || 'guide'}.pdf`;
      try {
        await withBridgeTimeout(bridge.send('VKWebAppDownloadFile', { url, filename }), 3000);
        notify('Загрузка файла началась.', 'success');
      } catch {
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        notify('Защищённая ссылка на файл открыта.', 'info');
      } finally {
        setBusyOrderId(null);
      }
    },
    [notify],
  );

  const handleInvite = useCallback(async () => {
    const appId = resolveAppId(store?.appId || 0);
    const link = getReferralLink(appId, store?.viewer.id || 0);
    await copyText(link);
    notify('Реферальная ссылка скопирована. Отправьте её другу.', 'success');
  }, [notify, store]);

  const handleShare = useCallback(async () => {
    const appId = resolveAppId(store?.appId || 0);
    const link = getAppLink(appId);
    const before = loadBonusPoints();
    const result = await shareLink(link);
    // Начисляем бонусные баллы за шаринг (локально, с синхронизацией в профиле через storage).
    const after = addBonusPoints(50);
    setBonusPoints(after);
    if (result === 'shared_external' || result === 'copied') {
      notify('Ссылка скопирована. Открылось окно «Поделиться ВКонтакте».', 'success');
    } else if (after > before) {
      notify('Ссылка отправлена. +50 бонусных баллов начислено!', 'success');
    } else {
      notify('Ссылка на магазин готова к отправке.', 'success');
    }
  }, [notify, store]);

  const handleOwnerAccess = useCallback(() => {
    setOwnerLoginValue('');
    setOwnerLoginOpen(true);
  }, []);

  const submitOwnerAccess = useCallback(() => {
    const id = Number(ownerLoginValue.trim());
    if (!Number.isFinite(id) || id <= 0) {
      notify('Некорректный ID.', 'error');
      return;
    }
    if (!isOwnerId(id)) {
      notify('Этот ID не входит в список владельцев.', 'error');
      return;
    }
    setDemoUserId(id);
    setUser((prev) => ({ ...prev, id, name: prev.name === 'Гость' ? 'Владелец' : prev.name }));
    setStore((prev) => (prev ? applyOwnerAccess(prev, id) : makeFallbackStore(id)));
    setOwnerLoginOpen(false);
    setTab('admin');
    notify('Доступ владельца открыт.', 'success');
  }, [notify, ownerLoginValue]);

  const handleJoinGroup = useCallback(async () => {
    if (!store?.groupId) {
      notify('Сообщество клуба пока не настроено.', 'info');
      return;
    }
    try {
      await withBridgeTimeout(bridge.send('VKWebAppJoinGroup', { group_id: store.groupId }), 4000);
      await withBridgeTimeout(
        bridge.send('VKWebAppAllowMessagesFromGroup', { group_id: store.groupId }),
        3000,
      ).catch(() => {
        // Разрешение на сообщения необязательно.
      });
      taptic('success');
      notify('Вы вступили в сообщество. Добро пожаловать!', 'success');
    } catch {
      notify('Не удалось вступить в сообщество. Попробуйте позже.', 'error');
    }
  }, [notify, store]);

  const handleReview = useCallback(
    async (productId: string, text: string, rating: number): Promise<boolean> => {
      try {
        await postAction('add_review', { productId, text, rating, userName: user.name });
        await reload(true);
        notify('Спасибо! Отзыв опубликован.', 'success');
        return true;
      } catch (error) {
        notify(errorMessage(error, 'Не удалось опубликовать отзыв.'), 'error');
        return false;
      }
    },
    [notify, reload, user.name],
  );

  const handleAdminAction = useCallback(
    async (action: string, payload: Record<string, unknown> = {}): Promise<boolean> => {
      try {
        await postAction(action, payload);
        await reload(true);
        notify('Изменения сохранены.', 'success');
        return true;
      } catch (error) {
        notify(errorMessage(error, 'Не удалось сохранить изменения.'), 'error');
        return false;
      }
    },
    [notify, reload],
  );

  const applyPromo = useCallback(() => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    const promo = store?.promos.find((item) => item.code === code);
    if (!promo) {
      notify('Промокод не найден или уже не действует.', 'error');
      return;
    }
    setActivePromoCode(promo.code);
    setPromoInput('');
    notify(`Промокод ${promo.code} активирован: скидка ${promo.discountPercent}%.`, 'success');
  }, [notify, promoInput, store]);

  const refreshStore = useCallback(async () => {
    await reload(true);
    await loadAdminProducts();
  }, [loadAdminProducts, reload]);

  const onToggleFavorite = useCallback((productId: string) => {
    setFavorites((prev) => {
      const next = toggleFavorite(prev, productId);
      return next;
    });
    taptic('success');
  }, []);

  const onToggleCart = useCallback((productId: string) => {
    setCart((prev) => {
      const next = toggleCart(prev, productId);
      return next;
    });
    taptic('success');
  }, []);

  const onClearCart = useCallback(() => {
    clearCart();
    setCart([]);
  }, []);

  const cartCount = cart.length;
  const cartSum = useMemo(() => cartTotal(products, cart, activePromo?.discountPercent || 0), [products, cart, activePromo]);

  if (loading) {
    return (
      <ConfigProvider colorScheme={theme}>
        <AppRoot className="app-root">
          <div className="app-bg" aria-hidden="true" />
          <div className="boot-screen">
            <div className="boot-monogram">VK</div>
            <h1>Digital Store</h1>
            <p>Загружаем витрину…</p>
            <Spinner size="l" />
            <div className="boot-skeleton">
              <div className="sk sk-banner" />
              <div className="sk sk-row" />
              <div className="sk sk-card" />
              <div className="sk sk-card" />
            </div>
          </div>
        </AppRoot>
      </ConfigProvider>
    );
  }

  // Этот экран показывается только при критической ошибке рендера (почти недостижим из-за fallback).
  if (!store) {
    return (
      <ConfigProvider colorScheme={theme}>
        <AppRoot className="app-root">
          <div className="app-bg" aria-hidden="true" />
          <div className="boot-screen">
            <div className="boot-monogram">VK</div>
            <h1>Digital Store</h1>
            <p>Не удалось открыть магазин</p>
            <span className="boot-error">{fatalError || 'Проверьте соединение и попробуйте снова.'}</span>
            <button type="button" className="gold-button" onClick={() => window.location.reload()}>
              Повторить
            </button>
          </div>
        </AppRoot>
      </ConfigProvider>
    );
  }

  const toastIcon =
    toast?.kind === 'success' ? (
      <Icon24CheckCircleOutline width={20} height={20} />
    ) : toast?.kind === 'error' ? (
      <Icon24CancelOutline width={20} height={20} />
    ) : (
      <Icon24InfoCircleOutline width={20} height={20} />
    );

  return (
    <ConfigProvider colorScheme={theme}>
      <AppRoot className="app-root">
        <div className="app-bg" aria-hidden="true" />
        <div className="app-content">
          {store.viewer.invalid && (
            <div className="session-banner">
              <Icon24InfoCircleOutline width={18} height={18} />
              <span>Сессия ВКонтакте не подтверждена. Покупки и кабинет могут быть недоступны.</span>
              <button type="button" onClick={() => window.location.reload()}>
                Перезагрузить
              </button>
            </div>
          )}

          {tab === 'store' && (
            <Storefront
              user={user}
              viewer={store.viewer}
              mode={store.mode}
              products={products}
              reviews={store.reviews}
              promos={store.promos}
              activePromo={activePromo}
              promoInput={promoInput}
              category={category}
              search={search}
              referralCount={store.referralCount}
              purchasesCount={paidPurchases.length}
              favorites={favorites}
              cart={cart}
              cartSum={cartSum}
              bonusPoints={bonusPoints}
              theme={theme}
              onPromoInput={setPromoInput}
              onApplyPromo={applyPromo}
              onClearPromo={() => setActivePromoCode('')}
              onCategory={setCategory}
              onSearch={setSearch}
              onOpenProduct={(product) => setSelectedProductId(product.id)}
              onToggleFavorite={onToggleFavorite}
              onToggleCart={onToggleCart}
              onClearCart={onClearCart}
              onInvite={handleInvite}
              onShare={handleShare}
              onRefresh={refreshStore}
              onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            />
          )}

          {tab === 'favorites' && (
            <FavoritesPanel
              products={products.filter((p) => favorites.includes(p.id))}
              favorites={favorites}
              cart={cart}
              onOpenProduct={(product) => setSelectedProductId(product.id)}
              onToggleFavorite={onToggleFavorite}
              onToggleCart={onToggleCart}
            />
          )}

          {tab === 'purchases' && (
            <PurchasesPanel
              purchases={store.purchases}
              reviews={store.reviews}
              mode={store.mode}
              busyOrderId={busyOrderId}
              onDownload={handleDownload}
              onRefresh={refreshStore}
              onReview={handleReview}
            />
          )}

          {tab === 'admin' && store.viewer.isAdmin && store.admin && (
            <AdminPanel
              admin={store.admin}
              products={adminProducts.length ? adminProducts : products}
              promos={store.promos}
              reviews={store.reviews}
              viewer={store.viewer}
              mode={store.mode}
              onAction={handleAdminAction}
              onReload={refreshStore}
              onNotify={notify}
            />
          )}

          {tab === 'help' && (
            <HelpPanel
              support={store.support}
              viewer={store.viewer}
              mode={store.mode}
              appId={store.appId}
              groupId={store.groupId}
              onShare={handleShare}
              onCopy={handleInvite}
              onJoinGroup={handleJoinGroup}
              onOwnerAccess={handleOwnerAccess}
            />
          )}
        </div>

        <Tabbar className="lux-tabbar">
          <TabbarItem selected={tab === 'store'} onClick={() => setTab('store')} label="Витрина">
            <Icon28StorefrontOutline />
          </TabbarItem>
          <TabbarItem
            selected={tab === 'favorites'}
            onClick={() => setTab('favorites')}
            label={favorites.length > 0 ? `Избранное (${favorites.length})` : 'Избранное'}
          >
            <Icon28BookmarkOutline />
          </TabbarItem>
          <TabbarItem
            selected={tab === 'purchases'}
            onClick={() => setTab('purchases')}
            label={paidPurchases.length > 0 ? `Покупки (${paidPurchases.length})` : 'Покупки'}
          >
            <Icon28ShoppingCartOutline />
          </TabbarItem>
          <TabbarItem
            selected={tab === 'admin'}
            onClick={() => (store.viewer.isAdmin ? setTab('admin') : handleOwnerAccess())}
            label="Кабинет владельца"
          >
            <Icon28SettingsOutline />
          </TabbarItem>
          <TabbarItem selected={tab === 'help'} onClick={() => setTab('help')} label="Помощь">
            <Icon28HelpCircleOutline />
          </TabbarItem>
        </Tabbar>

        {selectedProduct && (
          <ModalRoot activeModal="product" onClose={() => setSelectedProductId(null)}>
            <ProductModal
              id="product"
              product={selectedProduct}
              reviews={store.reviews.filter((review) => review.productId === selectedProduct.id)}
              isFavorite={favorites.includes(selectedProduct.id)}
              inCart={cart.includes(selectedProduct.id)}
              onClose={() => setSelectedProductId(null)}
              onReceive={handleReceive}
              onFreePreview={handleFreePreview}
              onToggleFavorite={onToggleFavorite}
              onToggleCart={onToggleCart}
            />
          </ModalRoot>
        )}

        {ownerLoginOpen && (
          <div className="lux-modal-overlay" role="dialog" aria-modal="true">
            <div className="glass help-card" style={{ maxWidth: 420, margin: '10vh auto', padding: 20 }}>
              <h3 style={{ marginTop: 0 }}>Вход для владельца</h3>
              <p className="muted">Введите VK ID владельца, чтобы открыть кабинет и управление товарами.</p>
              <input
                className="input"
                type="text"
                inputMode="numeric"
                placeholder="Например: 265845175"
                value={ownerLoginValue}
                onChange={(e) => setOwnerLoginValue(e.target.value)}
              />
              <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" type="button" onClick={submitOwnerAccess}>Войти</button>
                <button className="btn btn-secondary" type="button" onClick={() => setOwnerLoginOpen(false)}>Отмена</button>
              </div>
              <p className="muted" style={{ marginTop: 10, fontSize: 12 }}>Доступные ID владельцев: 265845175, 324093528, 749317070</p>
            </div>
          </div>
        )}

        {toast && (
          <Snackbar
            key={toast.id}
            className={`lux-snackbar lux-snackbar--${toast.kind}`}
            before={toastIcon}
            duration={4200}
            onClosed={() => setToast(null)}
          >
            {toast.message}
          </Snackbar>
        )}

        {/* Плавающая корзина */}
        {cartCount > 0 && tab === 'store' && (
          <button className="floating-cart" type="button" onClick={() => {
            const first = products.find((p) => cart.includes(p.id));
            if (first) setSelectedProductId(first.id);
            notify(`В корзине ${cartCount} товар(ов) на ${cartSum.toLocaleString('ru-RU')} ₽. Откройте товар для покупки.`, 'info');
          }}>
            <Icon28ShoppingCartOutline width={20} height={20} />
            <span>Корзина · {cartCount}</span>
            <strong>{cartSum.toLocaleString('ru-RU')} ₽</strong>
          </button>
        )}
      </AppRoot>
    </ConfigProvider>
  );
}
