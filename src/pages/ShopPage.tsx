import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

type SortMode = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export function ShopPage() {
  const { state } = useStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState<SortMode>('featured');

  const publishedProducts = useMemo(
    () => state.products.filter((p) => p.published),
    [state.products]
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(publishedProducts.map((p) => p.category)));
    return ['All', ...unique];
  }, [publishedProducts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = publishedProducts.filter((p) => {
      const catMatch = category === 'All' || p.category === category;
      const textMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q);
      return catMatch && textMatch;
    });

    const getAvgRating = (productId: string) => {
      const revs = state.reviews.filter((r) => r.productId === productId);
      if (revs.length === 0) return 0;
      return revs.reduce((s, r) => s + r.rating, 0) / revs.length;
    };

    return [...list].sort((a, b) => {
      if (sort === 'price-asc') return a.price - b.price;
      if (sort === 'price-desc') return b.price - a.price;
      if (sort === 'rating') return getAvgRating(b.id) - getAvgRating(a.id);
      return Number(b.featured) - Number(a.featured);
    });
  }, [publishedProducts, query, category, sort, state.reviews]);

  return (
    <section className="page-shell">
      <div className="container">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Shop Gear</h1>
            <p className="page-sub">
              Double-wall stainless vessels and modular trail carry accessories built to outlast the season.
            </p>
          </div>
          <span className="page-count tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'product' : 'products'}
          </span>
        </div>

        <div className="shop-toolbar">
          <div className="shop-search-wrap">
            <Search size={16} strokeWidth={1.8} className="search-icon" />
            <input
              type="text"
              className="field-input shop-search-input"
              placeholder="Search bottles, tumblers, kits..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="shop-categories" role="tablist" aria-label="Product categories">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={category === cat}
                className={`filter-tab-btn${category === cat ? ' is-active' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <select
            className="field-input shop-sort-select"
            aria-label="Sort products"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortMode)}
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-panel">
            <h3>No products match your search</h3>
            <p>Try clearing filters or searching for another term.</p>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setQuery('');
                setCategory('All');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
