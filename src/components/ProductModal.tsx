import {
  Icon24CancelOutline,
  Icon24CheckCircleOutline,
  Icon24CheckShieldOutline,
  Icon24ClockOutline,
  Icon24DocumentOutline,
  Icon24DownloadOutline,
  Icon24FlashOutline,
  Icon24StarsOutline,
} from '@vkontakte/icons';
import { ModalPage, ModalPageHeader } from '@vkontakte/vkui';
import type { Product, Review } from '../types';
import { averageRating, formatPrice, reviewStars } from '../utils';

interface ProductModalProps {
  product: Product;
  reviews: Review[];
  onClose: () => void;
  onReceive: (product: Product) => void;
}

export function ProductModal({
  product,
  reviews,
  onClose,
  onReceive,
}: ProductModalProps) {
  const rating = averageRating(reviews.map((review) => review.rating));

  return (
    <ModalPage
      id="product"
      className="lux-modal-page"
      size="l"
      settlingHeight={92}
      hideCloseButton
      header={
        <ModalPageHeader
          noSeparator
          before={<span className="modal-brand">AURUM</span>}
          after={
            <button type="button" className="icon-button" aria-label="Закрыть" onClick={onClose}>
              <Icon24CancelOutline width={22} height={22} />
            </button>
          }
        >
          <span className="modal-header-title">Карточка актива</span>
        </ModalPageHeader>
      }
      onClose={onClose}
      footer={
        <div className="modal-footer">
          <div className="modal-footer__price">
            <span>Стоимость пакета</span>
            <strong>{formatPrice(product.price)}</strong>
          </div>
          <button
            type="button"
            className="gold-button modal-buy-button"
            disabled={!product.fileUrl}
            onClick={() => onReceive(product)}
          >
            <Icon24DownloadOutline width={20} height={20} />
            {product.fileUrl ? 'Получить / Скачать' : 'Файл не добавлен'}
          </button>
        </div>
      }
    >
      <div className="modal-content">
        <div className="modal-cover">
          {product.coverUrl ? (
            <img src={product.coverUrl} alt={product.title} />
          ) : (
            <div className="modal-cover__fallback">{product.title}</div>
          )}
          <div className="modal-cover__shade" />
          <div className="modal-cover__meta">
            <span className="registry-badge">{product.category}</span>
            <span className="registry-badge registry-badge--muted">{product.format}</span>
            {product.badge && <span className="registry-badge registry-badge--gold">{product.badge}</span>}
          </div>
        </div>

        <div className="modal-intro">
          <div className="modal-kicker">
            <Icon24StarsOutline width={16} height={16} />
            PRIVATE DIGITAL ASSET
          </div>
          <h2 className="modal-title">{product.title}</h2>
          <p className="modal-subtitle">{product.shortDescription}</p>
          <div className="modal-meta">
            <span>
              <Icon24DocumentOutline width={16} height={16} />
              {product.size || 'цифровой файл'}
            </span>
            <span>
              <Icon24CheckCircleOutline width={16} height={16} />
              {product.sales > 0 ? `${product.sales} покупок` : 'новый релиз'}
            </span>
            {reviews.length > 0 && (
              <span>
                <span className="modal-stars">{reviewStars(rating)}</span>
                {rating.toFixed(1)} · {reviews.length} отз.
              </span>
            )}
          </div>
        </div>

        <div className="modal-section">
          <h3>Описание</h3>
          <p className="modal-description">{product.description}</p>
        </div>

        <div className="modal-section">
          <h3>Что входит в пакет</h3>
          {product.highlights.length > 0 ? (
            <ul className="feature-list">
              {product.highlights.map((highlight) => (
                <li key={highlight}>
                  <Icon24CheckCircleOutline width={18} height={18} />
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="modal-description">
              Цифровой пакет в формате {product.format}. Состав описан в карточке товара.
            </p>
          )}
        </div>

        <div className="trust-grid">
          <div className="trust-card">
            <Icon24FlashOutline width={22} height={22} />
            <strong>Мгновенная выдача</strong>
            <p>Файл появляется в личном сейфе сразу после подтверждения платежа.</p>
          </div>
          <div className="trust-card">
            <Icon24CheckShieldOutline width={22} height={22} />
            <strong>Гарантия качества</strong>
            <p>Проверенные материалы и поддержка, если файл не открывается.</p>
          </div>
          <div className="trust-card">
            <Icon24ClockOutline width={22} height={22} />
            <strong>Доступ навсегда</strong>
            <p>Ссылка привязана к вашему VK ID и не требует повторной оплаты.</p>
          </div>
        </div>

        <div className="modal-section">
          <h3>Как это работает</h3>
          <ol className="step-list">
            <li>
              <span>01</span>
              Нажмите «Получить / Скачать» в карточке пакета.
            </li>
            <li>
              <span>02</span>
              Файл откроется в новой вкладке из защищённого хранилища.
            </li>
            <li>
              <span>03</span>
              Сохраните пакет на устройство — ссылка останется активной.
            </li>
          </ol>
        </div>

        {reviews.length > 0 && (
          <div className="modal-section">
            <h3>Отзывы участников</h3>
            <div className="modal-reviews">
              {reviews.slice(0, 4).map((review) => (
                <div className="modal-review" key={review.id}>
                  <div className="modal-review__head">
                    <strong>{review.userName}</strong>
                    <span>{reviewStars(review.rating)}</span>
                  </div>
                  <p>{review.text}</p>
                  <small>{review.date}</small>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="modal-guarantee">
          <Icon24CheckShieldOutline width={22} height={22} />
          <div>
            <strong>Безопасная выдача</strong>
            <p>
              Файлы хранятся в защищённом хранилище и открываются по прямой ссылке на товар.
              Данные вашей карты магазин не получает и не хранит.
            </p>
          </div>
        </div>
      </div>
    </ModalPage>
  );
}
