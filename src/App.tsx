import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import bridge from '@vkontakte/vk-bridge';
import { AppRoot, ModalRoot, Snackbar, Spinner, Tabbar, TabbarItem } from '@vkontakte/vkui';
import {
  Icon24CancelOutline,
  Icon24CheckCircleOutline,
  Icon24InfoCircleOutline,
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
  setDemoUserId,
  shareLink,
  taptic,
  withBridgeTimeout,
} from './api';
import { fetchAllProducts, fetchProducts, subscribeToProducts } from './supabase';
import { safeFileUrl } from './utils';
import type { Product, Purchase, StorePayload, VkUser } from './types';
import { AdminPanel } from './components/AdminPanel';
import { HelpPanel } from './components/HelpPanel';
import { ProductModal } from './components/ProductModal';
import { PurchasesPanel } from './components/PurchasesPanel';
import { Storefront } from './components/Storefront';

type Tab = 'store' | 'purchases' | 'admin' | 'help';
type ToastKind = 'success' | 'error' | 'info';

interface ToastState {
  id: number;
  message: string;
  kind: ToastKind;
}

const GUEST: VkUser = { id: 0, name: 'Гость клуба', photo: '' };

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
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

  const notify = useCallback((message: string, kind: ToastKind = 'info') => {
    setToast({ id: toastId.current, message, kind });
    toastId.current += 1;
  }, []);

  /** Каталог берётся только из таблицы products в Supabase. */
  const loadProducts = useCallback(
    async (silent = false): Promise<void> => {
      try {
        const list = await fetchProducts();
        setProducts(list);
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
      setAdminProducts(await fetchAllProducts());
    } catch {
      // Ошибки списка управления покажутся при следующем действии.
    }
  }, []);

  const reload = useCallback(
    async (silent = false): Promise<StorePayload | null> => {
      try {
        const data = await loadStore();
        setStore(data);
        setFatalError('');
        void loadProducts(silent);
        return data;
      } catch (error) {
        const message = errorMessage(error, 'Не удалось загрузить данные магазина.');
        if (!silent) notify(message, 'error');
        if (!store) setFatalError(message);
        return null;
      }
    },
    [loadProducts, notify, store],
  );

  useEffect(() => {
    let cancelled = false;

    const boot = async () => {
      try {
        const launch = await getLaunchString();
        const vkUser = await fetchVkUser();
        if (vkUser && !launch) setDemoUserId(vkUser.id);
        if (vkUser && !cancelled) setUser(vkUser);

        const data = await loadStore();
        if (cancelled) return;
        setStore(data);
        setFatalError('');
        void loadProducts();
        void loadAdminProducts();
      } catch (error) {
        if (cancelled) return;
        setFatalError(errorMessage(error, 'Приложение временно недоступно. Попробуйте открыть его заново.'));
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
    // oxlint-disable-next-line react/set-state-in-effect
    if (tab === 'admin' && store && !store.viewer.isAdmin) setTab('store');
  }, [tab, store]);

  useEffect(() => {
    if (!activePromoCode || !store) return;
    // oxlint-disable-next-line react/set-state-in-effect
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

  /** Открывает PDF-файл товара из Supabase Storage в новой вкладке. */
  const handleReceive = useCallback(
    (product: Product) => {
      // Проверка схемы ссылки — защита от опасных URL в поле file_url.
      const fileUrl = safeFileUrl(product.fileUrl);
      if (!fileUrl) {
        notify(
          product.fileUrl
            ? 'Ссылка на файл небезопасна или некорректна. Обратитесь в поддержку.'
            : 'Файл ещё не привязан к товару. Напишите в поддержку.',
          'error',
        );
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
      notify('Файл открывается в новой вкладке.', 'success');
    },
    [notify],
  );

  const handleDownload = useCallback(
    async (purchase: Purchase) => {
      if (!purchase.downloadUrl) {
        notify('Файл ещё не привязан к заказу. Напишите в поддержку.', 'error');
        return;
      }
      setBusyOrderId(purchase.orderId);
      const url = new URL(purchase.downloadUrl, window.location.origin).toString();
      const filename = `${purchase.title.replace(/[^\wа-яА-ЯёЁ\- ]+/g, '').trim() || 'aurum-file'}.${purchase.format.toLowerCase()}`;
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
    const link = store ? getReferralLink(store.appId, store.viewer.id) : window.location.origin;
    await copyText(link);
    notify('Реферальная ссылка скопирована. Отправьте её другу.', 'success');
  }, [notify, store]);

  const handleShare = useCallback(async () => {
    const link = getAppLink(store?.appId || 0);
    await shareLink(link);
    notify('Ссылка на клуб готова к отправке.', 'success');
  }, [notify, store]);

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
      notify('Вы вступили в клуб. Добро пожаловать!', 'success');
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

  if (loading) {
    return (
      <AppRoot className="app-root">
        <div className="app-bg" aria-hidden="true" />
        <div className="boot-screen">
          <div className="boot-monogram">A</div>
          <h1>AURUM</h1>
          <p>PRIVATE DIGITAL CLUB</p>
          <Spinner size="l" />
        </div>
      </AppRoot>
    );
  }

  if (!store) {
    return (
      <AppRoot className="app-root">
        <div className="app-bg" aria-hidden="true" />
        <div className="boot-screen">
          <div className="boot-monogram">A</div>
          <h1>AURUM</h1>
          <p>Не удалось открыть клуб</p>
          <span className="boot-error">{fatalError || 'Проверьте соединение и попробуйте снова.'}</span>
          <button type="button" className="gold-button" onClick={() => window.location.reload()}>
            Повторить
          </button>
        </div>
      </AppRoot>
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
    <AppRoot className="app-root">
      <div className="app-bg" aria-hidden="true" />
      <div className="app-content">
        {store.viewer.invalid && (
          <div className="session-banner">
            <Icon24InfoCircleOutline width={18} height={18} />
            <span>Сессия ВКонтакте не подтверждена. Покупки и управление могут быть недоступны.</span>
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
            onPromoInput={setPromoInput}
            onApplyPromo={applyPromo}
            onClearPromo={() => setActivePromoCode('')}
            onCategory={setCategory}
            onSearch={setSearch}
            onOpenProduct={(product) => setSelectedProductId(product.id)}
            onReceive={handleReceive}
            onInvite={handleInvite}
            onShare={handleShare}
            onRefresh={refreshStore}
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
            products={adminProducts}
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
          />
        )}
      </div>

      <Tabbar className="lux-tabbar">
        <TabbarItem
          selected={tab === 'store'}
          onClick={() => setTab('store')}
          label="Витрина"
        >
          <Icon28StorefrontOutline />
        </TabbarItem>
        <TabbarItem
          selected={tab === 'purchases'}
          onClick={() => setTab('purchases')}
          label="Покупки"
        >
          <Icon28ShoppingCartOutline />
        </TabbarItem>
        {store.viewer.isAdmin && (
          <TabbarItem
            selected={tab === 'admin'}
            onClick={() => setTab('admin')}
            label="Управление"
          >
            <Icon28SettingsOutline />
          </TabbarItem>
        )}
        <TabbarItem
          selected={tab === 'help'}
          onClick={() => setTab('help')}
          label="Помощь"
        >
          <Icon28HelpCircleOutline />
        </TabbarItem>
      </Tabbar>

      {selectedProduct && (
        <ModalRoot activeModal="product" onClose={() => setSelectedProductId(null)}>
          <ProductModal
            product={selectedProduct}
            reviews={store.reviews.filter((review) => review.productId === selectedProduct.id)}
            onClose={() => setSelectedProductId(null)}
            onReceive={handleReceive}
          />
        </ModalRoot>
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
    </AppRoot>
  );
}
