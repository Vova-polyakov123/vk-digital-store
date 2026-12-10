import { useState } from 'react';
import { Icon24ChevronRightOutline, Icon24DownloadOutline } from '@vkontakte/icons';
import type { Product } from '../types';
import { formatPrice } from '../utils';

interface ProductCardProps {
  product: Product;
  onOpen: (product: Product) => void;
  onReceive: (product: Product) => void;
}

export function ProductCard({ product, onOpen, onReceive }: ProductCardProps) {
  const [coverFailed, setCoverFailed] = useState(false);

  return (
    <article
      className="product-card"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(product)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen(product);
        }
      }}
      aria-label={`Открыть ${product.title}`}
    >
      <div className="product-cover">
        {coverFailed || !product.coverUrl ? (
          <div className="product-cover__fallback">
            <span>{product.category.toUpperCase()}</span>
            <strong>{product.title}</strong>
          </div>
        ) : (
          <img
            src={product.coverUrl}
            alt={product.title}
            loading="lazy"
            onError={() => setCoverFailed(true)}
          />
        )}
        <div className="product-cover__shade" />
        {product.badge && <span className="product-badge">{product.badge}</span>}
        <span className="product-format">{product.format}</span>
      </div>

      <div className="product-body">
        <div className="product-kicker">
          <span>{product.category}</span>
          <span>PDF-файл</span>
        </div>
        <h3 className="product-title">{product.title}</h3>
        <p className="product-description">{product.description}</p>

        <div className="product-footer">
          <div className="product-price">
            <span className="product-price__label">Стоимость</span>
            <div className="product-price__row">
              <strong>{formatPrice(product.price)}</strong>
            </div>
          </div>
          <button
            type="button"
            className="gold-button gold-button--small"
            disabled={!product.fileUrl}
            onClick={(event) => {
              event.stopPropagation();
              onReceive(product);
            }}
          >
            <Icon24DownloadOutline width={18} height={18} />
            {product.fileUrl ? 'Получить / Скачать' : 'Файл не добавлен'}
          </button>
        </div>

        <button
          type="button"
          className="product-more"
          onClick={(event) => {
            event.stopPropagation();
            onOpen(product);
          }}
        >
          Подробнее о пакете
          <Icon24ChevronRightOutline width={16} height={16} />
        </button>
      </div>
    </article>
  );
}
