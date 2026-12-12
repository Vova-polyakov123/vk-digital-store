import { ArrowRight, ArrowUpRight, Check, ShoppingBag, Zap } from 'lucide-react';
import { ProductGlyph } from './ProductGlyph';
import { formatPrice, plural } from '../lib/format';
import type { Product } from '../types';

interface HeroProps {
  featured?: Product;
  productCount: number;
  onBrowse: () => void;
  onPurchases: () => void;
  onOpenFeatured: (product: Product) => void;
}

export function Hero({ featured, productCount, onBrowse, onPurchases, onOpenFeatured }: HeroProps) {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <span className="hero-orb hero-orb--one" aria-hidden />
      <span className="hero-orb hero-orb--two" aria-hidden />
      <span className="hero-grid" aria-hidden />

      <div className="hero-content">
        <span className="hero-eyebrow">
          <Zap size={13} strokeWidth={2.4} />
          Цифровые товары для создателей
        </span>

        <h1 id="hero-title" className="hero-title">
          Прокачайте контент и продажи в&nbsp;ВК
        </h1>

        <p className="hero-subtitle">
          Гайды, чек-листы, промты и шаблоны по нейросетям. Скачивайте сразу после покупки — доступ
          остаётся навсегда.
        </p>

        <div className="hero-actions">
          <button type="button" className="button button--light" onClick={onBrowse}>
            Смотреть каталог
            <ArrowRight size={18} />
          </button>
          <button type="button" className="button button--glass" onClick={onPurchases}>
            <ShoppingBag size={17} />
            Мои покупки
          </button>
        </div>

        <ul className="hero-stats">
          <li>
            <strong>{productCount}</strong>
            <span>{plural(productCount, 'материал', 'материала', 'материалов')}</span>
          </li>
          <li>
            <strong>PDF + шаблоны</strong>
            <span>готово к работе</span>
          </li>
          <li>
            <strong>Мгновенно</strong>
            <span>доступ после покупки</span>
          </li>
        </ul>
      </div>

      {featured && (
        <button
          type="button"
          className="hero-feature"
          onClick={() => onOpenFeatured(featured)}
          aria-label={`Открыть товар «${featured.title}»`}
        >
          <span
            className="hero-feature-icon"
            style={{ background: `linear-gradient(135deg, ${featured.accent}, ${featured.accent}b0)` }}
          >
            <ProductGlyph icon={featured.icon} size={26} />
          </span>

          <span className="hero-feature-body">
            <span className="hero-feature-label">
              <Check size={12} strokeWidth={3} /> Выбор покупателей
            </span>
            <span className="hero-feature-title">{featured.title}</span>
            <span className="hero-feature-price">
              {formatPrice(featured.price)}
              {featured.oldPrice > featured.price && (
                <s>{formatPrice(featured.oldPrice)}</s>
              )}
            </span>
          </span>

          <span className="hero-feature-arrow" aria-hidden>
            <ArrowUpRight size={20} />
          </span>
        </button>
      )}
    </section>
  );
}
