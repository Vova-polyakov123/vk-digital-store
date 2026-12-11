import { ModalPage, ModalPageHeader, PanelHeaderClose } from '@vkontakte/vkui';
import { Icon24DownloadOutline, Icon24Like, Icon24LikeOutline } from '@vkontakte/icons';
import type { Product, Review } from '../types';
import { formatPrice } from '../utils';

interface Props {
  id: string;
  product: Product;
  reviews: Review[];
  isFavorite: boolean;
  inCart: boolean;
  onClose: () => void;
  onReceive: (p: Product) => void;
  onFreePreview: (p: Product) => void;
  onToggleFavorite: (id: string) => void;
  onToggleCart: (id: string) => void;
}

export function ProductModal({ id, product, reviews, isFavorite, inCart, onClose, onReceive, onFreePreview, onToggleFavorite, onToggleCart }: Props) {
  const discount = product.oldPrice && product.oldPrice > product.price
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;

  return (
    <ModalPage
      id={id}
      onClose={onClose}
      header={<ModalPageHeader before={<PanelHeaderClose onClick={onClose} />}>{product.title}</ModalPageHeader>}
      settlingHeight={100}
    >
      <div className="modal-product">
        <div className="modal-product__hero">
          {product.coverUrl ? (
            <img src={product.coverUrl} alt={product.title} className="modal-product__cover" />
          ) : (
            <div className="modal-product__cover modal-product__cover--fallback">{product.category}</div>
          )}
          <div className="modal-product__hero-overlay">
            {product.badge && <span className="badge badge--gold">{product.badge}</span>}
            {discount > 0 && <span className="badge badge--sale">Скидка -{discount}%</span>}
          </div>
        </div>

        <div className="modal-product__body">
          <div className="modal-product__meta">
            <span className="product-card__category">{product.category}</span>
            {product.rating ? <span className="product-card__rating">★ {product.rating.toFixed(1)}</span> : null}
            {product.stockLeft ? <span className="stock-pill">Осталось {product.stockLeft} шт.</span> : null}
          </div>

          <h2 className="modal-product__title">{product.title}</h2>
          <p className="modal-product__desc">{product.description}</p>

          <div className="price-block price-block--lg">
            <span className="price-current">{formatPrice(product.price)}</span>
            {product.oldPrice ? <span className="price-old">{formatPrice(product.oldPrice)}</span> : null}
            {discount > 0 ? <span className="price-save">Экономия {formatPrice(product.oldPrice! - product.price)}</span> : null}
          </div>

          <div className="modal-product__actions">
            <button type="button" className="btn btn-primary btn-full" onClick={() => onReceive(product)}>
              Получить материал
            </button>
            <div className="modal-product__actions-row">
              <button type="button" className={`btn btn-secondary ${inCart ? 'btn-secondary--active' : ''}`} onClick={() => onToggleCart(product.id)}>
                {inCart ? 'В корзине' : 'В корзину'}
              </button>
              <button type="button" className={`btn btn-secondary ${isFavorite ? 'btn-secondary--active' : ''}`} onClick={() => onToggleFavorite(product.id)}>
                {isFavorite ? <Icon24Like /> : <Icon24LikeOutline />} {isFavorite ? 'В избранном' : 'В избранное'}
              </button>
            </div>
            <button type="button" className="btn btn-ghost btn-full" onClick={() => onFreePreview(product)}>
              <Icon24DownloadOutline width={18} height={18} /> Скачать бесплатный фрагмент
            </button>
          </div>

          <div className="modal-section">
            <h3>Что внутри PDF</h3>
            <ul className="check-list">
              {(product.highlights?.length ? product.highlights : ['Практические шаги и шаблоны', 'Чек-листы для внедрения', 'Структурированный план действий']).map((h) => (
                <li key={h}><span className="check">✓</span>{h}</li>
              ))}
            </ul>
          </div>

          <div className="modal-section">
            <h3>Превью страниц</h3>
            <div className="preview-pages">
              {(product.previewPages?.length ? product.previewPages : ['/covers/preview-1.svg', '/covers/preview-2.svg', '/covers/preview-3.svg']).map((src, i) => (
                <div className="preview-page" key={src + i}>
                  <img src={src} alt={`Превью страницы ${i + 1}`} loading="lazy" />
                  <span>Стр. {i + 1}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="modal-section">
            <h3>Отзывы покупателей</h3>
            {reviews.length === 0 ? (
              <p className="muted">Пока нет отзывов. Будьте первым после покупки!</p>
            ) : (
              <div className="reviews-list">
                {reviews.map((r) => (
                  <div className="review-card" key={r.id}>
                    <div className="review-card__head">
                      <strong>{r.userName}</strong>
                      <span className="review-card__rating">{'★'.repeat(Math.max(1, Math.min(5, r.rating)))}{'☆'.repeat(5 - Math.max(1, Math.min(5, r.rating)))}</span>
                    </div>
                    <p>{r.text}</p>
                    <span className="review-card__date">{r.date}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="modal-section modal-section--note">
            <strong>Как получить товар</strong>
            <p>После оплаты файл будет доступен в разделе «Покупки». В демо-режиме можно открыть привязанный PDF напрямую.</p>
          </div>
        </div>
      </div>
    </ModalPage>
  );
}
