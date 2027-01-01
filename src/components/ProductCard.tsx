import { Heart, Star } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatCurrency } from '../lib/crypto';
import type { Product } from '../types/store';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { state, navigate, addToBag, toggleWishlist, isWishlisted } = useStore();
  const [imgFailed, setImgFailed] = useState(false);

  const productReviews = state.reviews.filter((r) => r.productId === product.id);
  const avgRating =
    productReviews.length > 0
      ? productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length
      : 0;
  const wishlisted = isWishlisted(product.id);
  const defaultFinish = product.finishes[0] ?? { id: 'sage', name: 'Standard', hex: '#48634B' };
  const defaultSize = product.sizes[0] ?? {
    label: 'Standard',
    price: product.price,
    cost: product.cost,
  };

  return (
    <article className="product-card">
      <div
        className="product-card-media"
        role="button"
        tabIndex={0}
        onClick={() => navigate('product', { slug: product.slug })}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            navigate('product', { slug: product.slug });
          }
        }}
      >
        {!imgFailed && product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="product-card-img"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="img-fallback">
            <span>{product.name}</span>
          </div>
        )}

        <button
          type="button"
          className={`wishlist-float-btn${wishlisted ? ' is-active' : ''}`}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
        >
          <Heart size={16} strokeWidth={1.8} fill={wishlisted ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="product-card-body">
        <div className="product-card-meta">
          <span>{product.category}</span>
          <span aria-hidden="true">·</span>
          <span>{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</span>
        </div>

        <button
          type="button"
          className="product-card-title"
          onClick={() => navigate('product', { slug: product.slug })}
        >
          {product.name}
        </button>

        <div className="product-card-rating">
          {productReviews.length > 0 ? (
            <>
              <Star size={13} fill="currentColor" strokeWidth={1.5} />
              <span className="tabular-nums">{avgRating.toFixed(1)}</span>
              <span className="muted-sep">({productReviews.length})</span>
            </>
          ) : (
            <span className="muted-sep">New release</span>
          )}
        </div>

        <div className="product-card-footer">
          <span className="product-card-price tabular-nums">{formatCurrency(product.price)}</span>
          <button
            type="button"
            className="btn btn-primary btn-xs"
            disabled={product.stock <= 0}
            onClick={() =>
              addToBag({
                productId: product.id,
                slug: product.slug,
                name: product.name,
                image: product.image,
                finishId: defaultFinish.id,
                finishName: defaultFinish.name,
                sizeLabel: defaultSize.label,
                price: defaultSize.price,
                cost: defaultSize.cost,
                qty: 1,
              })
            }
          >
            {product.stock > 0 ? 'Add to Bag' : 'Sold Out'}
          </button>
        </div>
      </div>
    </article>
  );
}
