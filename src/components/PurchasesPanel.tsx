import { useState } from 'react';
import { Icon24DownloadOutline, Icon24Write } from '@vkontakte/icons';
import type { Purchase, Review } from '../types';
import { formatPrice } from '../utils';

interface Props {
  purchases: Purchase[];
  reviews: Review[];
  mode: 'demo' | 'live';
  busyOrderId: string | null;
  onDownload: (p: Purchase) => void;
  onRefresh: () => Promise<void>;
  onReview: (productId: string, text: string, rating: number) => Promise<boolean>;
}

export function PurchasesPanel({ purchases, reviews, mode, busyOrderId, onDownload, onRefresh, onReview }: Props) {
  const [reviewText, setReviewText] = useState<Record<string, string>>({});
  const [reviewRating, setReviewRating] = useState<Record<string, number>>({});
  const [sending, setSending] = useState<string | null>(null);

  const paid = purchases.filter((p) => p.status === 'paid');
  const pending = purchases.filter((p) => p.status !== 'paid');

  const submitReview = async (productId: string) => {
    const text = (reviewText[productId] || '').trim();
    if (text.length < 3) return;
    setSending(productId);
    const ok = await onReview(productId, text, reviewRating[productId] || 5);
    setSending(null);
    if (ok) setReviewText((prev) => ({ ...prev, [productId]: '' }));
  };

  return (
    <div className="page">
      <div className="section-head">
        <div>
          <div className="eyebrow">ВАША БИБЛИОТЕКА</div>
          <h1 className="page-title">Мои покупки</h1>
          <p className="section-sub">Мгновенный доступ к купленным PDF-файлам. Режим: {mode === 'demo' ? 'демо' : 'боевой'}.</p>
        </div>
        <button className="btn btn-secondary" type="button" onClick={() => void onRefresh()}>Обновить</button>
      </div>

      {purchases.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📦</div>
          <h3>Покупок пока нет</h3>
          <p>После оплаты цифровые товары появятся здесь с кнопкой скачивания.</p>
        </div>
      ) : (
        <>
          {paid.length > 0 && (
            <div className="purchases-list">
              {paid.map((p) => {
                const hasReview = reviews.some((r) => r.productId === p.productId);
                return (
                  <div className="purchase-card glass" key={p.orderId}>
                    <div className="purchase-card__main">
                      {p.coverUrl ? <img className="purchase-card__cover" src={p.coverUrl} alt={p.title} /> : <div className="purchase-card__cover purchase-card__cover--fallback">PDF</div>}
                      <div className="purchase-card__info">
                        <div className="purchase-card__status purchase-card__status--paid">Оплачено</div>
                        <h3>{p.title}</h3>
                        <p className="muted">{p.date} · {p.format} · {formatPrice(p.amount)}</p>
                      </div>
                    </div>
                    <div className="purchase-card__actions">
                      {p.downloadUrl ? (
                        <a className="btn btn-primary" href={p.downloadUrl} target="_blank" rel="noreferrer" onClick={(e) => { e.preventDefault(); void onDownload(p); }}>
                          <Icon24DownloadOutline width={18} height={18} /> {busyOrderId === p.orderId ? 'Открываем…' : 'Открыть / Скачать'}
                        </a>
                      ) : (
                        <span className="muted">Файл привязывается администратором</span>
                      )}
                    </div>

                    {!hasReview && (
                      <div className="review-form">
                        <div className="review-form__title"><Icon24Write width={16} height={16} /> Оставить отзыв</div>
                        <div className="rating-pick">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button key={n} type="button" className={`star-btn ${(reviewRating[p.productId] || 5) >= n ? 'star-btn--active' : ''}`} onClick={() => setReviewRating((prev) => ({ ...prev, [p.productId]: n }))}>★</button>
                          ))}
                        </div>
                        <textarea
                          className="input textarea"
                          placeholder="Что понравилось? Кому подойдёт этот материал?"
                          value={reviewText[p.productId] || ''}
                          onChange={(e) => setReviewText((prev) => ({ ...prev, [p.productId]: e.target.value }))}
                        />
                        <button className="btn btn-secondary" type="button" disabled={sending === p.productId || (reviewText[p.productId] || '').trim().length < 3} onClick={() => void submitReview(p.productId)}>
                          {sending === p.productId ? 'Отправка…' : 'Опубликовать отзыв'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {pending.length > 0 && (
            <div className="purchases-list">
              <h3 className="subsection-title">Ожидают подтверждения</h3>
              {pending.map((p) => (
                <div className="purchase-card glass purchase-card--pending" key={p.orderId}>
                  <div className="purchase-card__main">
                    <div className="purchase-card__info">
                      <div className="purchase-card__status">Ожидает оплаты</div>
                      <h3>{p.title}</h3>
                      <p className="muted">{p.date} · {formatPrice(p.amount)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
