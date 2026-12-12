import { Check, Download, Share2, ShieldCheck, Sparkles } from 'lucide-react';
import type { Product } from '../types';
import { discountPercent, formatPrice } from '../lib/format';
import { ProductGlyph } from './ProductGlyph';

interface ProductDetailsProps {
  product: Product;
  purchased: boolean;
  buying: boolean;
  onBuy: (product: Product) => void;
  onShare: () => void;
  onOpenMaterials: (product: Product) => void;
}

export function ProductDetails({
  product,
  purchased,
  buying,
  onBuy,
  onShare,
  onOpenMaterials,
}: ProductDetailsProps) {
  const discount = discountPercent(product.price, product.oldPrice);

  return (
    <div className="modal-product">
      <div
        className="modal-cover"
        style={{ background: `linear-gradient(135deg, ${product.accent} 0%, ${product.accent}aa 100%)` }}
      >
        <span className="cover-pattern" aria-hidden />
        <span className="modal-cover-category">{product.category}</span>
        {product.badge && (
          <span className={`cover-badge cover-badge--${product.badge === 'ХИТ' ? 'hit' : 'new'}`}>
            {product.badge}
          </span>
        )}
        <span className="modal-cover-glyph">
          <ProductGlyph icon={product.icon} size={46} strokeWidth={1.4} />
        </span>
      </div>

      <div className="modal-scroll">
        <h2 className="modal-title">{product.title}</h2>
        <p className="modal-subtitle">{product.subtitle}</p>

        <div className="modal-chips">
          <span>
            <Sparkles size={13} /> Цифровой товар
          </span>
          <span>
            <ShieldCheck size={13} /> Доступ навсегда
          </span>
        </div>

        <p className="modal-description">{product.description}</p>

        <div className="contents-block">
          <h3>Что внутри</h3>
          <ul>
            {product.contents.map((item) => (
              <li key={item}>
                <span className="contents-check">
                  <Check size={12} strokeWidth={3} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="modal-footer">
        <div className="modal-prices">
          <strong>{formatPrice(product.price)}</strong>
          {product.oldPrice > product.price && <s>{formatPrice(product.oldPrice)}</s>}
          {discount > 0 && <span className="modal-discount">−{discount}%</span>}
        </div>

        <div className="modal-actions">
          {purchased ? (
            <button
              type="button"
              className="button button--primary button--stretch"
              onClick={() => onOpenMaterials(product)}
            >
              <Download size={17} />
              Открыть материалы
            </button>
          ) : (
            <button
              type="button"
              className="button button--primary button--stretch"
              onClick={() => onBuy(product)}
              disabled={buying}
            >
              {buying ? 'Оформляем…' : 'Купить / Получить'}
            </button>
          )}

          <button type="button" className="button button--ghost button--share" onClick={onShare}>
            <Share2 size={17} />
            Поделиться
          </button>
        </div>

        <p className="modal-note">
          Доступ откроется сразу после покупки и сохранится в разделе «Мои покупки».
        </p>
      </div>
    </div>
  );
}
