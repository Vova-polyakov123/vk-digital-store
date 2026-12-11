import { useEffect, useMemo, useState } from 'react';
import { Icon24CheckShieldOutline, Icon24ClockOutline, Icon24Filter, Icon24GiftOutline, Icon24Search, Icon24SunOutline, Icon28MoonOutline } from '@vkontakte/icons';
import type { Product, Promo, Review, ThemeMode, Viewer, VkUser } from '../types';
import { formatPrice } from '../utils';
import { ProductCard } from './ProductCard';
import { VipHeader } from './VipHeader';

interface Props {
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
  favorites: string[];
  cart: string[];
  cartSum: number;
  bonusPoints: number;
  theme: ThemeMode;
  onPromoInput: (v: string) => void;
  onApplyPromo: () => void;
  onClearPromo: () => void;
  onCategory: (v: string) => void;
  onSearch: (v: string) => void;
  onOpenProduct: (p: Product) => void;
  onToggleFavorite: (id: string) => void;
  onToggleCart: (id: string) => void;
  onClearCart: () => void;
  onInvite: () => void;
  onShare: () => void;
  onRefresh: () => void;
  onToggleTheme: () => void;
}

const BANNERS = [
  {
    eyebrow: 'НОВАЯ КОЛЛЕКЦИЯ',
    title: 'Цифровые товары, которые экономят часы работы',
    text: 'Гайды, шаблоны и системы с мгновенной выдачей. Покупка — в пару кликов.',
    cta: 'Смотреть подборку',
    accent: 'gold',
  },
  {
    eyebrow: 'ПРОМОКОД START20',
    title: 'Скидка 20% на первый заказ',
    text: 'Введите START20 в поле промокода и получите скидку прямо сейчас.',
    cta: 'Применить выгоду',
    accent: 'violet',
  },
  {
    eyebrow: 'БЕСПЛАТНЫЙ ФРАГМЕНТ',
    title: 'Попробуйте перед покупкой',
    text: 'У каждого гайда есть бесплатный демо-PDF — скачайте и оцените качество.',
    cta: 'Получить демо',
    accent: 'mint',
  },
];

function useCountdown() {
  // Фиксированный дедлайн акции (конец ближайших суток + 2 дня) для ощущения срочности.
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const base = new Date();
  const deadline = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 2, 23, 59, 59).getTime();
  const diff = Math.max(0, deadline - now);
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return { h, m, s, label: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` };
}

export function Storefront(props: Props) {
  const {
    user, viewer, mode, products, activePromo, promoInput,
    category, search, referralCount, purchasesCount, favorites, cart, cartSum, bonusPoints, theme,
    onPromoInput, onApplyPromo, onClearPromo, onCategory, onSearch, onOpenProduct,
    onToggleFavorite, onToggleCart, onClearCart, onInvite, onShare, onRefresh, onToggleTheme,
  } = props;

  const [bannerIndex, setBannerIndex] = useState(0);
  const countdown = useCountdown();

  useEffect(() => {
    const t = window.setInterval(() => setBannerIndex((i) => (i + 1) % BANNERS.length), 4500);
    return () => window.clearInterval(t);
  }, []);

  const categories = useMemo(() => {
    const base = ['Все'];
    for (const p of products) {
      if (p.category && !base.includes(p.category)) base.push(p.category);
    }
    return base;
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== 'Все' && p.category !== category) return false;
      if (!q) return true;
      const hay = `${p.title} ${p.description} ${p.shortDescription} ${p.category} ${(p.highlights || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [products, category, search]);

  const banner = BANNERS[bannerIndex];

  return (
    <div className="page page-store">
      <div className="topbar">
        <div>
          <div className="eyebrow">VK DIGITAL STORE</div>
          <h1 className="page-title">Магазин цифровых товаров</h1>
        </div>
        <button className="icon-btn" type="button" onClick={onToggleTheme} aria-label="Переключить тему">
          {theme === 'dark' ? <Icon24SunOutline /> : <Icon28MoonOutline width={24} height={24} />}
        </button>
      </div>

      <VipHeader
        user={user}
        viewer={viewer}
        purchasesCount={purchasesCount}
        referralCount={referralCount}
        mode={mode}
        onInvite={onInvite}
        onShare={onShare}
      />

      <section className={`hero-banner hero-banner--${banner.accent}`} onClick={() => {
        if (bannerIndex === 1) { onPromoInput('START20'); onApplyPromo(); }
        if (bannerIndex === 2) { const free = products[0]; if (free) onOpenProduct(free); }
      }} role="button" tabIndex={0}>
        <div className="hero-banner__glow" />
        <div className="hero-banner__eyebrow">{banner.eyebrow}</div>
        <h2 className="hero-banner__title">{banner.title}</h2>
        <p className="hero-banner__text">{banner.text}</p>
        <div className="hero-banner__row">
          <span className="hero-banner__cta">{banner.cta}</span>
          <div className="hero-banner__dots">
            {BANNERS.map((_, i) => (
              <button key={i} type="button" className={`dot ${i === bannerIndex ? 'dot--active' : ''}`} aria-label={`Баннер ${i + 1}`} onClick={(e) => { e.stopPropagation(); setBannerIndex(i); }} />
            ))}
          </div>
        </div>
      </section>

      <div className="metrics-row">
        <div className="metric-card">
          <Icon24ClockOutline width={18} height={18} />
          <div>
            <span className="metric-label">Акция закончится через</span>
            <strong className="metric-value metric-value--accent">{countdown.label}</strong>
          </div>
        </div>
        <div className="metric-card">
          <Icon24GiftOutline width={18} height={18} />
          <div>
            <span className="metric-label">Ваши бонусы</span>
            <strong className="metric-value">{bonusPoints} баллов</strong>
          </div>
        </div>
      </div>

      <div className="search-row">
        <div className="search-input-wrap">
          <Icon24Search className="search-icon" />
          <input
            className="search-input"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Поиск по товарам и гайдам…"
            aria-label="Поиск по товарам"
          />
        </div>
        <button className="icon-btn" type="button" onClick={onRefresh} aria-label="Обновить каталог" title="Обновить">
          <Icon24Filter />
        </button>
      </div>

      <div className="chips-row" aria-label="Категории">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            className={`chip ${category === c ? 'chip--active' : ''}`}
            onClick={() => onCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="promo-row">
        <input
          className="promo-input"
          value={promoInput}
          onChange={(e) => onPromoInput(e.target.value)}
          placeholder="Промокод (например, START20)"
          aria-label="Промокод"
        />
        {activePromo ? (
          <button className="btn btn-secondary" type="button" onClick={onClearPromo}>Сбросить</button>
        ) : (
          <button className="btn btn-primary" type="button" onClick={onApplyPromo}>Применить</button>
        )}
      </div>
      {activePromo && (
        <div className="promo-active">
          <Icon24CheckShieldOutline width={16} height={16} />
          <span>Промокод <strong>{activePromo.code}</strong> активен — скидка {activePromo.discountPercent}%</span>
        </div>
      )}

      <div className="section-head">
        <div>
          <h2 className="section-title">Витрина</h2>
          <p className="section-sub">{filtered.length} товаров · мгновенная выдача после оплаты</p>
        </div>
        {cart.length > 0 && (
          <button className="btn btn-ghost" type="button" onClick={onClearCart}>Очистить корзину ({cart.length})</button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔎</div>
          <h3>Ничего не найдено</h3>
          <p>Попробуйте изменить запрос или выбрать другую категорию.</p>
        </div>
      ) : (
        <div className="products-grid">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isFavorite={favorites.includes(product.id)}
              inCart={cart.includes(product.id)}
              onOpen={onOpenProduct}
              onToggleFavorite={onToggleFavorite}
              onToggleCart={onToggleCart}
            />
          ))}
        </div>
      )}

      {cart.length > 0 && (
        <div className="cart-summary glass">
          <div>
            <div className="cart-summary__title">Корзина</div>
            <div className="cart-summary__sub">{cart.length} товар(ов) {activePromo ? `· скидка ${activePromo.discountPercent}%` : ''}</div>
          </div>
          <div className="cart-summary__right">
            <div className="cart-summary__sum">{formatPrice(cartSum)}</div>
            <div className="cart-summary__hint">Откройте товар для оформления</div>
          </div>
        </div>
      )}

      <div className="trust-grid">
        <div className="trust-card"><span className="trust-emoji">⚡</span><div><strong>Мгновенная выдача</strong><p>Файл доступен сразу после подтверждения оплаты.</p></div></div>
        <div className="trust-card"><span className="trust-emoji">🔒</span><div><strong>Безопасная оплата</strong><p>Платёж и подпись проверяются на сервере.</p></div></div>
        <div className="trust-card"><span className="trust-emoji">💎</span><div><strong>Премиум-качество</strong><p>Структурированные PDF с практикой и чек-листами.</p></div></div>
      </div>
    </div>
  );
}
