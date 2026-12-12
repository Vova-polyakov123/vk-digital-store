import { ArrowRight, BookOpen, Check } from 'lucide-react';
import type { Product } from '../types';
import { discountPercent, formatPrice, plural } from '../lib/format';
import { ProductGlyph } from './ProductGlyph';

interface ProductCardProps {
  product: Product;
  purchased: boolean;
  onOpen: (product: Product) => void;
}

export function ProductCard({ product, purchased, onOpen }: ProductCardProps) {
  const discount = discountPercent(product.price, product.oldPrice);

  return (
    <article className="product-card">
      <div
        className="product-cover"
        style={{ background: `linear-gradient(135deg, ${product.accent} 0%, ${product.accent}b8 100%)` }}
      >
        <span className="cover-pattern" aria-hidden />
        <span className="cover-category">{product.category}</span>

        {product.badge && (
          <span className={`cover-badge cover-badge--${product.badge === 'ХИТ' ? 'hit' : 'new'}`}>
            {product.badge}
          </span>
        )}

        <span className="cover-glyph">
          <ProductGlyph icon={product.icon} size={34} strokeWidth={1.6} />
        </span>

        {purchased && (
          <span className="cover-owned">
            <Check size={12} strokeWidth={3} /> Куплено
          </span>
        )}
      </div>

      <div className="product-body">
        <h3 className="product-title">{product.title}</h3>
        <p className="product-subtitle">{product.subtitle}</p>

        <div className="product-meta">
          <span>
            <BookOpen size={14} />
            {product.contents.length}{' '}
            {plural(product.contents.length, 'материал', 'материала', 'материалов')}
          </span>
          {discount > 0 && <span className="product-discount">−{discount}%</span>}
        </div>

        <div className="product-footer">
          <div className="product-prices">
            <strong>{formatPrice(product.price)}</strong>
            {product.oldPrice > product.price && <s>{formatPrice(product.oldPrice)}</s>}
          </div>

          <button type="button" className="product-open" onClick={() => onOpen(product)}>
            Подробнее
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}
