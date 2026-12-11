import type { Product } from '../types';
import { ProductCard } from './ProductCard';

interface Props {
  products: Product[];
  favorites: string[];
  cart: string[];
  onOpenProduct: (p: Product) => void;
  onToggleFavorite: (id: string) => void;
  onToggleCart: (id: string) => void;
}

export function FavoritesPanel({ products, favorites, cart, onOpenProduct, onToggleFavorite, onToggleCart }: Props) {
  return (
    <div className="page">
      <div className="section-head">
        <div>
          <div className="eyebrow">ВАШ ВЫБОР</div>
          <h1 className="page-title">Избранное</h1>
          <p className="section-sub">Сохраняйте товары, чтобы вернуться к ним позже.</p>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">💜</div>
          <h3>В избранном пока пусто</h3>
          <p>Нажмите на сердечко на карточке товара, чтобы сохранить его здесь.</p>
        </div>
      ) : (
        <div className="products-grid">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isFavorite={favorites.includes(product.id)}
              inCart={cart.includes(product.id)}
              onOpen={onOpenProduct}
              onToggleFavorite={onToggleFavorite}
              onToggleCart={onToggleCart}
            />
          ))}
        </div>
      )}
    </div>
  );
}
