import { useMemo, useState } from 'react';
import { Search } from '@vkontakte/vkui';
import { PackageOpen, Sparkles } from 'lucide-react';
import { PRODUCT_CATEGORIES, type Product, type ProductCategory } from '../types';
import { ProductCard } from './ProductCard';

type CategoryFilter = 'Все' | ProductCategory;

const FILTERS: CategoryFilter[] = ['Все', ...PRODUCT_CATEGORIES];

interface StorefrontProps {
  products: Product[];
  purchasedIds: string[];
  source: 'offline' | 'supabase';
  onOpen: (product: Product) => void;
}

export function Storefront({ products, purchasedIds, source, onOpen }: StorefrontProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('Все');

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return products.filter((product) => {
      const matchesCategory = category === 'Все' || product.category === category;
      if (!matchesCategory) return false;
      if (!normalized) return true;

      return [product.title, product.subtitle, product.description, product.category, ...product.contents]
        .join(' ')
        .toLowerCase()
        .includes(normalized);
    });
  }, [products, query, category]);

  return (
    <section className="catalog" id="catalog" aria-labelledby="catalog-title">
      <div className="section-head">
        <div>
          <h2 id="catalog-title" className="section-title">
            Витрина
          </h2>
          <p className="section-sub">
            {filtered.length} из {products.length} товаров
          </p>
        </div>

        <span className={`source-pill ${source === 'supabase' ? 'source-pill--live' : ''}`}>
          <span className="source-dot" />
          {source === 'supabase' ? 'Supabase' : 'демо-каталог'}
        </span>
      </div>

      <div className="search-row">
        <Search
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Поиск: промты, чек-листы, шаблоны"
          icon={<Sparkles size={18} />}
          iconLabel="Поиск"
          clearLabel="Очистить"
          className="store-search"
        />
      </div>

      <div className="chips" role="tablist" aria-label="Категории товаров">
        {FILTERS.map((filter) => (
          <button
            key={filter}
            type="button"
            role="tab"
            aria-selected={category === filter}
            className={`chip ${category === filter ? 'chip--active' : ''}`}
            onClick={() => setCategory(filter)}
          >
            {filter}
          </button>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div className="product-grid">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              purchased={purchasedIds.includes(product.id)}
              onOpen={onOpen}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-icon">
            <PackageOpen size={30} />
          </span>
          <h3>Ничего не найдено</h3>
          <p>Попробуйте изменить запрос или выбрать другую категорию.</p>
          <button
            type="button"
            className="button button--ghost"
            onClick={() => {
              setQuery('');
              setCategory('Все');
            }}
          >
            Сбросить фильтры
          </button>
        </div>
      )}
    </section>
  );
}
