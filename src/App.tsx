import { useCallback, useEffect, useMemo, useState } from 'react';
import { ModalCard, ModalRoot, Snackbar } from '@vkontakte/vkui';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { MaterialsData, Notice, NoticeKind, Product, Purchase, TabId, VKUser } from './types';
import { PRODUCTS } from './data/products';
import { supabase } from './lib/supabase';
import { mapProductRow, type ProductRow } from './lib/products';
import { downloadMaterials, fetchVKUser, getLaunchUserId, shareApp } from './lib/vk';
import {
  isAdminDemoEnabled,
  mergePurchases,
  readPurchases,
  setAdminDemoEnabled,
  writePurchases,
} from './lib/purchases';
import { TopBar } from './components/TopBar';
import { Hero } from './components/Hero';
import { Storefront } from './components/Storefront';
import { PurchasesTab } from './components/PurchasesTab';
import { HelpTab } from './components/HelpTab';
import { AdminPanel } from './components/AdminPanel';
import { TabbarNav } from './components/TabbarNav';
import { ProductDetails } from './components/ProductDetails';
import { MaterialsView } from './components/MaterialsView';

interface ModalState {
  type: 'product' | 'materials';
  productId: string;
}

interface PurchaseRow {
  product_id: string;
  product_title: string;
  amount: number | string | null;
  created_at: string;
}

const GUEST: VKUser = { id: 0, firstName: 'Гость', lastName: '', photo: '' };

const noticeIcon = (kind: NoticeKind) => {
  if (kind === 'success') return <CheckCircle2 size={20} color="var(--vkui--color_icon_positive)" />;
  if (kind === 'error') return <AlertCircle size={20} color="var(--vkui--color_icon_negative)" />;
  return <Info size={20} color="var(--vkui--color_icon_accent)" />;
};

export default function App() {
  const [tab, setTab] = useState<TabId>('store');
  const [user, setUser] = useState<VKUser | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [source, setSource] = useState<'offline' | 'supabase'>('offline');
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [buying, setBuying] = useState(false);
  const [adminDemo, setAdminDemo] = useState(isAdminDemoEnabled);

  const notify = useCallback((text: string, kind: NoticeKind = 'info') => {
    setNotice({ id: Date.now(), kind, text });
  }, []);

  const reloadProducts = useCallback(async () => {
    if (!supabase) {
      setProducts(PRODUCTS);
      setSource('offline');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('sort_order', { ascending: true });

      if (error) throw error;

      const rows = (data ?? []) as unknown as ProductRow[];

      if (rows.length > 0) {
        setProducts(rows.map(mapProductRow));
        setSource('supabase');
      } else {
        setProducts(PRODUCTS);
        setSource('offline');
      }
    } catch {
      setProducts(PRODUCTS);
      setSource('offline');
    }
  }, []);

  useEffect(() => {
    void reloadProducts();
  }, [reloadProducts]);

  useEffect(() => {
    let alive = true;

    void fetchVKUser().then((info) => {
      if (!alive) return;
      const launchId = getLaunchUserId();
      setUser(info ?? { ...GUEST, id: launchId });
      setProfileLoading(false);
    });

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!user) return;

    let alive = true;
    const local = readPurchases(user.id);
    setPurchases(local);

    if (!supabase || user.id <= 0) {
      return () => {
        alive = false;
      };
    }

    void (async () => {
      const { data, error } = await supabase!
        .from('purchases')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (!alive || error) return;

      const remote = ((data ?? []) as PurchaseRow[]).map((row) => ({
        productId: row.product_id,
        title: row.product_title,
        price: Number(row.amount ?? 0) || 0,
        purchasedAt: row.created_at,
      }));

      setPurchases((current) => {
        const merged = mergePurchases(current, remote);
        writePurchases(user.id, merged);
        return merged;
      });
    })();

    return () => {
      alive = false;
    };
  }, [user]);

  const adminVkId = import.meta.env.VITE_ADMIN_VK_ID ?? '';
  const adminById = Boolean(user) && adminVkId.trim() !== '' && String(user?.id) === adminVkId.trim();
  const isAdmin = adminDemo || adminById;

  const purchasedIds = useMemo(() => purchases.map((purchase) => purchase.productId), [purchases]);

  const featured = useMemo(
    () => products.find((product) => product.badge === 'ХИТ') ?? products[0],
    [products],
  );

  const activeProduct = useMemo(
    () => (modal ? products.find((product) => product.id === modal.productId) ?? null : null),
    [modal, products],
  );

  const materialsData = useMemo<MaterialsData | null>(() => {
    if (!modal || modal.type !== 'materials') return null;

    const product = products.find((item) => item.id === modal.productId);
    const purchase = purchases.find((item) => item.productId === modal.productId);

    if (!product && !purchase) return null;

    return {
      title: product?.title ?? purchase?.title ?? 'Материалы',
      subtitle: product?.subtitle,
      contents: product?.contents ?? [],
      fileUrl: product?.fileUrl ?? purchase?.fileUrl,
    };
  }, [modal, products, purchases]);

  const closeModal = () => setModal(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    const frame = window.requestAnimationFrame(() => window.scrollTo(0, 0));
    return () => window.cancelAnimationFrame(frame);
  }, [tab]);

  const goToCatalog = () => {
    setTab('store');
    window.setTimeout(() => {
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleShare = async () => {
    try {
      const result = await shareApp();
      notify(result === 'copied' ? 'Ссылка на приложение скопирована' : 'Спасибо, что делитесь приложением!', 'success');
    } catch {
      notify('Не удалось поделиться. Попробуйте ещё раз.', 'error');
    }
  };

  const handleToggleAdminDemo = () => {
    const next = !adminDemo;
    setAdminDemo(next);
    setAdminDemoEnabled(next);

    if (!next && tab === 'admin') setTab('store');

    notify(
      next ? 'Демо-режим администратора включён' : 'Демо-режим администратора выключен',
      'info',
    );
  };

  const handleBuy = async (product: Product) => {
    if (buying) return;

    if (purchases.some((purchase) => purchase.productId === product.id)) {
      setModal({ type: 'materials', productId: product.id });
      return;
    }

    setBuying(true);

    const purchase: Purchase = {
      productId: product.id,
      title: product.title,
      price: product.price,
      purchasedAt: new Date().toISOString(),
      fileUrl: product.fileUrl,
    };

    const next = mergePurchases(purchases, [purchase]);
    setPurchases(next);
    writePurchases(user?.id ?? 0, next);

    let syncFailed = false;

    if (supabase && user && user.id > 0) {
      const { error } = await supabase.from('purchases').insert({
        user_id: user.id,
        product_id: product.id,
        product_title: product.title,
        amount: product.price,
        status: 'paid',
      });

      if (error && error.code !== '23505') syncFailed = true;
    }

    setBuying(false);
    setModal({ type: 'materials', productId: product.id });

    notify(
      syncFailed
        ? 'Покупка сохранена на устройстве. Синхронизация с Supabase недоступна.'
        : 'Покупка оформлена — доступ к материалам открыт!',
      syncFailed ? 'info' : 'success',
    );
  };

  const openMaterialsFromProduct = (product: Product) => {
    setModal({ type: 'materials', productId: product.id });
  };

  return (
    <div className="app-shell">
      <TopBar user={user} loading={profileLoading} onShare={handleShare} />

      <main className="app-main">
        {tab === 'store' && (
          <>
            <Hero
              featured={featured}
              productCount={products.length}
              onBrowse={goToCatalog}
              onPurchases={() => setTab('purchases')}
              onOpenFeatured={(product) => setModal({ type: 'product', productId: product.id })}
            />

            <Storefront
              products={products}
              purchasedIds={purchasedIds}
              source={source}
              onOpen={(product) => setModal({ type: 'product', productId: product.id })}
            />

            <footer className="store-footer">
              <span>© 2026 Цифровой магазин</span>
              <span className="store-footer-dot" aria-hidden />
              <button type="button" onClick={handleShare}>
                Поделиться приложением
              </button>
            </footer>
          </>
        )}

        {tab === 'purchases' && (
          <PurchasesTab
            purchases={purchases}
            products={products}
            onBrowse={() => setTab('store')}
            onOpenMaterials={(materials, productId) => {
              if (productId) {
                setModal({ type: 'materials', productId });
                return;
              }

              notify(`Материалы «${materials.title}» доступны в списке покупок`, 'info');
            }}
            onNotify={notify}
          />
        )}

        {tab === 'help' && (
          <HelpTab adminDemo={adminDemo} onToggleAdminDemo={handleToggleAdminDemo} onShare={handleShare} />
        )}

        {tab === 'admin' && isAdmin && (
          <AdminPanel
            products={products}
            userId={user?.id ?? 0}
            onRefresh={reloadProducts}
            onNotify={notify}
          />
        )}
      </main>

      <TabbarNav active={tab} isAdmin={isAdmin} purchasesCount={purchases.length} onChange={setTab} />

      {modal && (
        <ModalRoot activeModal={modal.type} onClose={closeModal}>
          {modal.type === 'product' ? (
            <ModalCard id="product" size={560} onClose={closeModal}>
              {activeProduct ? (
                <ProductDetails
                  product={activeProduct}
                  purchased={purchasedIds.includes(activeProduct.id)}
                  buying={buying}
                  onBuy={handleBuy}
                  onShare={handleShare}
                  onOpenMaterials={openMaterialsFromProduct}
                />
              ) : null}
            </ModalCard>
          ) : (
            <ModalCard id="materials" size={560} onClose={closeModal}>
              {materialsData ? (
                <MaterialsView
                  materials={materialsData}
                  onDownload={() => {
                    downloadMaterials(materialsData);
                    notify(
                      materialsData.fileUrl
                        ? 'Открываем файл с материалами…'
                        : 'Файл с материалами скачивается…',
                      'success',
                    );
                  }}
                  onShare={handleShare}
                />
              ) : null}
            </ModalCard>
          )}
        </ModalRoot>
      )}

      {notice && (
        <Snackbar
          key={notice.id}
          onClosed={() => setNotice(null)}
          duration={3400}
          placement="bottom"
          offsetY={96}
          before={noticeIcon(notice.kind)}
        >
          {notice.text}
        </Snackbar>
      )}
    </div>
  );
}
