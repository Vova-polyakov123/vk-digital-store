import { CheckCircle2, PackageOpen, ShoppingBag } from 'lucide-react';
import type { MaterialsData, Product, Purchase } from '../types';
import { formatDate, formatPrice, plural } from '../lib/format';
import { downloadMaterials } from '../lib/vk';
import { ProductGlyph } from './ProductGlyph';

interface PurchasesTabProps {
  purchases: Purchase[];
  products: Product[];
  onBrowse: () => void;
  onOpenMaterials: (materials: MaterialsData, productId: string) => void;
  onNotify: (text: string, kind?: 'success' | 'error' | 'info') => void;
}

const getMaterials = (purchase: Purchase, products: Product[]): MaterialsData => {
  const product = products.find((item) => item.id === purchase.productId);

  return {
    title: product?.title ?? purchase.title,
    subtitle: product?.subtitle,
    contents: product?.contents ?? [],
    fileUrl: product?.fileUrl ?? purchase.fileUrl,
  };
};

export function PurchasesTab({ purchases, products, onBrowse, onOpenMaterials, onNotify }: PurchasesTabProps) {
  const total = purchases.reduce((sum, purchase) => sum + purchase.price, 0);

  if (purchases.length === 0) {
    return (
      <section className="panel" aria-labelledby="purchases-title">
        <div className="page-head">
          <div>
            <h2 id="purchases-title" className="page-title">
              Мои покупки
            </h2>
            <p className="page-sub">Здесь появятся все приобретённые материалы.</p>
          </div>
        </div>

        <div className="empty-state empty-state--large">
          <span className="empty-icon">
            <ShoppingBag size={32} />
          </span>
          <h3>Покупок пока нет</h3>
          <p>Выберите гайд, чек-лист или набор шаблонов — доступ откроется сразу после покупки.</p>
          <button type="button" className="button button--primary" onClick={onBrowse}>
            Перейти в витрину
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="panel" aria-labelledby="purchases-title">
      <div className="page-head">
        <div>
          <h2 id="purchases-title" className="page-title">
            Мои покупки
          </h2>
          <p className="page-sub">
            {purchases.length} {plural(purchases.length, 'товар', 'товара', 'товаров')} · на сумму{' '}
            {formatPrice(total)}
          </p>
        </div>

        <span className="page-badge">
          <CheckCircle2 size={15} /> Доступ открыт
        </span>
      </div>

      <div className="purchase-list">
        {purchases.map((purchase) => {
          const product = products.find((item) => item.id === purchase.productId);
          const materials = getMaterials(purchase, products);

          return (
            <article key={purchase.productId} className="purchase-card">
              <div
                className="purchase-icon"
                style={{
                  background: `linear-gradient(135deg, ${product?.accent ?? '#6d5efc'}, ${
                    product?.accent ?? '#6d5efc'
                  }b0)`,
                }}
              >
                <ProductGlyph icon={product?.icon ?? 'sparkles'} size={24} />
              </div>

              <div className="purchase-main">
                <div className="purchase-heading">
                  <h3>{purchase.title}</h3>
                  <span className="purchase-price">{formatPrice(purchase.price)}</span>
                </div>

                <p className="purchase-meta">
                  {product?.category ?? 'Цифровой товар'} · куплено {formatDate(purchase.purchasedAt)}
                </p>

                <div className="purchase-actions">
                  <button
                    type="button"
                    className="button button--primary button--sm"
                    onClick={() => onOpenMaterials(materials, purchase.productId)}
                  >
                    Открыть материалы
                  </button>

                  <button
                    type="button"
                    className="button button--ghost button--sm"
                    onClick={() => {
                      downloadMaterials(materials);
                      onNotify(materials.fileUrl ? 'Открываем файл…' : 'Файл с материалами скачивается…');
                    }}
                  >
                    <PackageOpen size={16} />
                    Скачать
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
