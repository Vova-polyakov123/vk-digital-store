import { useMemo, useState } from 'react';
import { Search } from '@vkontakte/vkui';
import {
  Icon24CheckShieldOutline,
  Icon24FlashOutline,
  Icon24RefreshOutline,
  Icon24TagOutline,
  Icon24WalletOutline,
} from '@vkontakte/icons';
import type { Product, Promo, Review, VkUser, Viewer } from '../types';
import { plural } from '../utils';
import { ProductCard } from './ProductCard';
import { VipHeader } from './VipHeader';

interface StorefrontProps {
  user: VkUser;
  viewer: Viewer;
  mode: 'demo' | 'live';
  products: Product[];
  reviews: Review[];
  promos: Promo[];
  activePromo: Promo | null;
  promoInput: string;
  category: string;
  search: string;
  referralCount: number;
  purchasesCount: number;
  onPromoInput: (value: string) => void;
  onApplyPromo: () => void;
  onClearPromo: () => void;
  onCategory: (value: string) => void;
  onSearch: (value: string) => void;
  onOpenProduct: (product: Product) => void;
  onReceive: (product: Product) => void;
  onInvite: () => void;
  onShare: () => void;
  onRefresh: () => void;
}

export function Storefront({
  user,
  viewer,
  mode,
  products,
  reviews,
  promos,
  activePromo,
  promoInput,
  category,
  search,
  referralCount,
  purchasesCount,
  onPromoInput,
  onApplyPromo,
  onClearPromo,
  onCategory,
  onSearch,
  onOpenProduct,
  onReceive,
  onInvite,
  onShare,
  onRefresh,
}: StorefrontProps) {
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = category === 'Все' || product.category === category;
      if (!matchesCategory) return false;
      if (!query) return true;
      return `${product.title} ${product.shortDescription} ${product.description} ${product.category}`
        .toLowerCase()
        .includes(query);
    });
  }, [products, category, search]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      window.setTimeout(() => setRefreshing(false), 350);
    }
  };

  // Категории строятся из товаров Supabase, чтобы новые категории сразу появились в фильтре.
  const categories = useMemo(() => {
    const list = ['Все'];
    for (const product of products) {
      if (product.category && !list.includes(product.category)) list.push(product.category);
    }
    return list;
  }, [products]);

  return (
    <div className="page page--store">
      <VipHeader
        user={user}
        viewer={viewer}
        purchasesCount={purchasesCount}
        referralCount={referralCount}
        mode={mode}
        onInvite={onInvite}
        onShare={onShare}
      />

      <section className="hero" aria-label="О клубе">
        <div className="hero__halo" />
        <div className="hero__eyebrow">AURUM · PRIVATE DIGITAL CLUB</div>
        <h2 className="hero__title">
          Активы, которые
          <br />
          <span>работают на вас</span>
        </h2>
        <p className="hero__subtitle">
          Закрытая витрина цифровых инструментов для капитала, эстетики и бизнеса. Без подписок,
          без шума — только проверенные пакеты с мгновенной выдачей.
        </p>
        <div className="hero__stats">
          <div>
            <strong>{products.length}</strong>
            <span>{plural(products.length, 'актив', 'актива', 'активов')}</span>
          </div>
          <div>
            <strong>{reviews.length}</strong>
            <span>{plural(reviews.length, 'отзыв', 'отзыва', 'отзывов')}</span>
          </div>
          <div>
            <strong>{promos.length}</strong>
            <span>{plural(promos.length, 'промокод', 'промокода', 'промокодов')}</span>
          </div>
        </div>
      </section>

      <section className="catalog" aria-label="Каталог">
        <div className="section-heading">
          <div>
            <span className="section-eyebrow">THE COLLECTION</span>
            <h2 className="section-title">Витрина активов</h2>
          </div>
          <button type="button" className="ghost-button ghost-button--compact" onClick={handleRefresh}>
            <Icon24RefreshOutline width={17} height={17} className={refreshing ? 'spin' : undefined} />
            {refreshing ? 'Обновляем' : 'Обновить'}
          </button>
        </div>

        <div className="catalog-toolbar">
          <Search
            className="lux-search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Найти актив: капитал, LUT, питч-дек…"
          />
          <div className="promo-field">
            <Icon24TagOutline width={18} height={18} />
            <input
              type="text"
              value={promoInput}
              onChange={(event) => onPromoInput(event.target.value.toUpperCase())}
              onKeyDown={(event) => {
                if (event.key === 'Enter') onApplyPromo();
              }}
              placeholder="Промокод"
              maxLength={24}
              aria-label="Промокод"
            />
            <button type="button" className="promo-apply" onClick={onApplyPromo}>
              Применить
            </button>
          </div>
        </div>

        {activePromo && (
          <div className="promo-banner">
            <div>
              <Icon24TagOutline width={20} height={20} />
              <span>
                Промокод <strong>{activePromo.code}</strong> активен: скидка {activePromo.discountPercent}%
              </span>
            </div>
            <button type="button" className="promo-clear" onClick={onClearPromo}>
              Сбросить
            </button>
          </div>
        )}

        <div className="chip-row" role="tablist" aria-label="Категории">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={category === item}
              className={category === item ? 'chip chip--active' : 'chip'}
              onClick={() => onCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon">
              <Icon24WalletOutline width={28} height={28} />
            </div>
            <h3>Ничего не найдено</h3>
            <p>
              {products.length === 0
                ? 'Витрина пока пуста. Владелец клуба может добавить первый актив в разделе «Управление».'
                : 'Попробуйте другой запрос или сбросьте фильтр категории.'}
            </p>
            <button type="button" className="ghost-button" onClick={() => onCategory('Все')}>
              Показать все активы
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {filtered.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onOpen={onOpenProduct}
                onReceive={onReceive}
              />
            ))}
          </div>
        )}
      </section>

      <section className="trust-strip" aria-label="Преимущества">
        <div className="trust-strip__item">
          <Icon24CheckShieldOutline width={22} height={22} />
          <div>
            <strong>Без лишних шагов</strong>
            <span>Каталог подключён к базе Supabase и всегда показывает актуальные товары.</span>
          </div>
        </div>
        <div className="trust-strip__item">
          <Icon24FlashOutline width={22} height={22} />
          <div>
            <strong>Мгновенная выдача</strong>
            <span>Файл открывается в новой вкладке сразу после нажатия кнопки.</span>
          </div>
        </div>
        <div className="trust-strip__item">
          <Icon24TagOutline width={22} height={22} />
          <div>
            <strong>Приватные условия</strong>
            <span>Промокоды и предложения доступны участникам клуба.</span>
          </div>
        </div>
      </section>

      <footer className="lux-footer">
        <span>AURUM · PRIVATE DIGITAL CLUB</span>
        <span>Цифровые товары · VK Mini App</span>
      </footer>
    </div>
  );
}
