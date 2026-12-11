import { Icon24Like, Icon24LikeOutline, Icon24Add, Icon24CheckCircleOn } from '@vkontakte/icons';
import type { Product } from '../types';
import { formatPrice } from '../utils';

interface Props {
  product: Product;
  isFavorite: boolean;
  inCart: boolean;
  onOpen: (p: Product) => void;
  onToggleFavorite: (id: string) => void;
  onToggleCart: (id: string) => void;
}

export function ProductCard({ product, isFavorite, inCart, onOpen, onToggleFavorite, onToggleCart }: Props) {
  const discount = product.oldPrice && product.oldPrice > product.price
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;

  return (
    <article className="product-card" onClick={() => onOpen(product)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onOpen(product)}>
      <div className="product-card__cover">
        {product.coverUrl ? (
          <img src={product.coverUrl} alt={product.title} loading="lazy" />
        ) : (
          <div className="product-card__cover-fallback">{product.category}</div>
        )}
        <div className="product-card__badges">
          {product.badge && <span className="badge badge--gold">{product.badge}</span>}
          {discount > 0 && <span className="badge badge--sale">-{discount}%</span>}
          {product.stockLeft ? <span className="badge badge--ghost">Осталось {product.stockLeft}</span> : null}
        </div>
        <button
          type="button"
          className={`fav-btn ${isFavorite ? 'fav-btn--active' : ''}`}
          aria-label={isFavorite ? 'Убрать из избранного' : 'В избранное'}
          onClick={(e) => { e.stopPropagation(); onToggleFavorite(product.id); }}
        >
          {isFavorite ? <Icon24Like /> : <Icon24LikeOutline />}
        </button>
      </div>

      <div className="product-card__body">
        <div className="product-card__meta">
          <span className="product-card__category">{product.category}</span>
          {product.rating ? <span className="product-card__rating">★ {product.rating.toFixed(1)}</span> : null}
        </div>
        <h3 className="product-card__title">{product.title}</h3>
        <p className="product-card__desc">{product.shortDescription || product.description}</p>

        <div className="product-card__footer">
          <div className="price-block">
            <span className="price-current">{formatPrice(product.price)}</span>
            {product.oldPrice ? <span className="price-old">{formatPrice(product.oldPrice)}</span> : null}
          </div>
          <div className="product-card__actions">
            <button
              type="button"
              className={`btn btn-small ${inCart ? 'btn-secondary' : 'btn-ghost'}`}
              onClick={(e) => { e.stopPropagation(); onToggleCart(product.id); }}
            >
              {inCart ? <><Icon24CheckCircleOn width={16} height={16} /> В корзине</> : <><Icon24Add width={16} height={16} /> В корзину</>}
            </button>
            <button
              type="button"
              className="btn btn-small btn-primary"
              onClick={(e) => { e.stopPropagation(); onOpen(product); }}
            >
              Открыть
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
