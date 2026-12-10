import { useMemo, useState } from 'react';
import {
  Icon24CheckCircleOutline,
  Icon24ClockOutline,
  Icon24DownloadOutline,
  Icon24RefreshOutline,
  Icon24ShoppingCartOutline,
  Icon24StarsOutline,
  Icon24WriteOutline,
} from '@vkontakte/icons';
import type { Purchase, Review } from '../types';
import { formatPrice, plural, reviewStars } from '../utils';

interface PurchasesPanelProps {
  purchases: Purchase[];
  reviews: Review[];
  mode: 'demo' | 'live';
  busyOrderId: string | null;
  onDownload: (purchase: Purchase) => void;
  onRefresh: () => Promise<void>;
  onReview: (productId: string, text: string, rating: number) => Promise<boolean>;
}

type PurchaseFilter = 'all' | 'paid' | 'pending';

export function PurchasesPanel({
  purchases,
  reviews,
  mode,
  busyOrderId,
  onDownload,
  onRefresh,
  onReview,
}: PurchasesPanelProps) {
  const [filter, setFilter] = useState<PurchaseFilter>('all');
  const [reviewFor, setReviewFor] = useState<string | null>(null);
  const [reviewText, setReviewText] = useState('');
  const [rating, setRating] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const counts = useMemo(
    () => ({
      all: purchases.length,
      paid: purchases.filter((purchase) => purchase.status === 'paid').length,
      pending: purchases.filter((purchase) => purchase.status === 'pending').length,
    }),
    [purchases],
  );

  const visible = useMemo(() => {
    if (filter === 'all') return purchases;
    return purchases.filter((purchase) => purchase.status === filter);
  }, [purchases, filter]);

  const reviewCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const review of reviews) {
      map.set(review.productId, (map.get(review.productId) || 0) + 1);
    }
    return map;
  }, [reviews]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      window.setTimeout(() => setRefreshing(false), 350);
    }
  };

  const openReview = (productId: string) => {
    setReviewFor(productId);
    setReviewText('');
    setRating(5);
  };

  const submitReview = async (productId: string) => {
    if (reviewText.trim().length < 3) return;
    setSubmitting(true);
    const ok = await onReview(productId, reviewText.trim(), rating);
    setSubmitting(false);
    if (ok) {
      setReviewFor(null);
      setReviewText('');
      setRating(5);
    }
  };

  return (
    <div className="page page--purchases">
      <header className="page-header">
        <div>
          <span className="section-eyebrow">PERSONAL VAULT</span>
          <h1 className="page-title">Мои покупки</h1>
          <p className="page-subtitle">
            Защищённый сейф с приобретёнными активами. Ссылки привязаны к вашему VK ID.
          </p>
        </div>
        <button type="button" className="ghost-button" onClick={handleRefresh} disabled={refreshing}>
          <Icon24RefreshOutline width={18} height={18} className={refreshing ? 'spin' : undefined} />
          {refreshing ? 'Обновляем' : 'Обновить'}
        </button>
      </header>

      <div className="vault-summary">
        <div className="vault-summary__icon">
          <Icon24ShoppingCartOutline width={24} height={24} />
        </div>
        <div>
          <strong>{counts.paid}</strong>
          <span>{plural(counts.paid, 'оплаченный актив', 'оплаченных актива', 'оплаченных активов')}</span>
        </div>
        <div>
          <strong>{counts.pending}</strong>
          <span>{plural(counts.pending, 'ожидает подтверждения', 'ожидают подтверждения', 'ожидают подтверждения')}</span>
        </div>
        <div className="vault-summary__mode">
          {mode === 'demo' ? 'Демо-режим' : 'VK Pay'}
          <small>{mode === 'demo' ? 'без списания средств' : 'боевые платежи'}</small>
        </div>
      </div>

      <div className="chip-row chip-row--compact" role="tablist" aria-label="Фильтр покупок">
        {(
          [
            ['all', 'Все', counts.all],
            ['paid', 'Оплаченные', counts.paid],
            ['pending', 'В ожидании', counts.pending],
          ] as Array<[PurchaseFilter, string, number]>
        ).map(([value, label, count]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={filter === value}
            className={filter === value ? 'chip chip--active' : 'chip'}
            onClick={() => setFilter(value)}
          >
            {label} <span className="chip__count">{count}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">
            <Icon24ShoppingCartOutline width={28} height={28} />
          </div>
          <h3>{purchases.length === 0 ? 'Сейф пока пуст' : 'В этом фильтре нет заказов'}</h3>
          <p>
            {purchases.length === 0
              ? 'Выберите актив на витрине. После подтверждения оплаты файл появится здесь автоматически.'
              : 'Переключите фильтр или обновите список.'}
          </p>
        </div>
      ) : (
        <div className="purchase-list">
          {visible.map((purchase) => {
            const paid = purchase.status === 'paid';
            const reviewCount = reviewCounts.get(purchase.productId) || 0;
            return (
              <article className="purchase-card" key={purchase.orderId}>
                <div className="purchase-cover">
                  {purchase.coverUrl ? (
                    <img src={purchase.coverUrl} alt={purchase.title} loading="lazy" />
                  ) : (
                    <span>{purchase.title.slice(0, 2).toUpperCase()}</span>
                  )}
                </div>
                <div className="purchase-main">
                  <div className="purchase-head">
                    <div>
                      <span className={paid ? 'status-badge status-badge--paid' : 'status-badge status-badge--pending'}>
                        {paid ? (
                          <>
                            <Icon24CheckCircleOutline width={14} height={14} /> Оплачен
                          </>
                        ) : (
                          <>
                            <Icon24ClockOutline width={14} height={14} /> Ожидает
                          </>
                        )}
                      </span>
                      <span className="purchase-format">{purchase.format}</span>
                    </div>
                    <span className="purchase-amount">{formatPrice(purchase.amount)}</span>
                  </div>
                  <h3>{purchase.title}</h3>
                  <div className="purchase-meta">
                    <span>{purchase.date}</span>
                    <span>Заказ {purchase.orderId}</span>
                    {reviewCount > 0 && (
                      <span>
                        <Icon24StarsOutline width={14} height={14} /> {reviewCount} отз.
                      </span>
                    )}
                  </div>

                  <div className="purchase-actions">
                    {paid && purchase.downloadUrl ? (
                      <button
                        type="button"
                        className="gold-button gold-button--small"
                        onClick={() => onDownload(purchase)}
                        disabled={busyOrderId === purchase.orderId}
                      >
                        <Icon24DownloadOutline width={18} height={18} />
                        {busyOrderId === purchase.orderId ? 'Готовим файл…' : 'Скачать файл'}
                      </button>
                    ) : (
                      <div className="purchase-pending">
                        <Icon24ClockOutline width={18} height={18} />
                        <span>
                          {mode === 'demo'
                            ? 'Демо-оплата ещё не подтверждена. Нажмите «Обновить».'
                            : 'Платёж обрабатывается VK Pay. Обычно это занимает несколько секунд.'}
                        </span>
                      </div>
                    )}
                    {paid && (
                      <button
                        type="button"
                        className="ghost-button ghost-button--compact"
                        onClick={() => openReview(purchase.productId)}
                      >
                        <Icon24WriteOutline width={17} height={17} />
                        {reviewCount > 0 ? 'Ещё отзыв' : 'Оставить отзыв'}
                      </button>
                    )}
                  </div>

                  {reviewFor === purchase.productId && (
                    <div className="review-form">
                      <div className="review-form__head">
                        <strong>Ваш отзыв об активе</strong>
                        <div className="rating-picker" aria-label="Оценка">
                          {[1, 2, 3, 4, 5].map((value) => (
                            <button
                              key={value}
                              type="button"
                              className={value <= rating ? 'rating-star rating-star--active' : 'rating-star'}
                              onClick={() => setRating(value)}
                              aria-label={`${value} из 5`}
                            >
                              ★
                            </button>
                          ))}
                          <span>{reviewStars(rating)}</span>
                        </div>
                      </div>
                      <textarea
                        className="lux-textarea"
                        value={reviewText}
                        onChange={(event) => setReviewText(event.target.value.slice(0, 800))}
                        placeholder="Что оказалось полезным? Без спойлеров и ссылок."
                        rows={3}
                      />
                      <div className="review-form__actions">
                        <span>{reviewText.length}/800</span>
                        <button
                          type="button"
                          className="ghost-button ghost-button--compact"
                          onClick={() => setReviewFor(null)}
                        >
                          Отмена
                        </button>
                        <button
                          type="button"
                          className="gold-button gold-button--small"
                          disabled={submitting || reviewText.trim().length < 3}
                          onClick={() => submitReview(purchase.productId)}
                        >
                          {submitting ? 'Публикуем…' : 'Опубликовать'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="info-note">
        <Icon24CheckCircleOutline width={20} height={20} />
        <p>
          Ссылка на скачивание одноразово проверяется на сервере и действует только для оплаченного
          заказа. Не передавайте её третьим лицам.
        </p>
      </div>
    </div>
  );
}
