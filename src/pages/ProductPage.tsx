import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  MessageSquare,
  Ruler,
  Star,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { formatCurrency } from '../lib/crypto';

export function ProductPage() {
  const {
    state,
    activeProductSlug,
    navigate,
    addToBag,
    toggleWishlist,
    isWishlisted,
    addReview,
    markReviewHelpful,
    addComment,
    currentUser,
    trackEvent,
  } = useStore();

  const product =
    state.products.find((p) => p.slug === activeProductSlug) ?? state.products[0];

  const [selectedFinishIdx, setSelectedFinishIdx] = useState(0);
  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);
  const [activeImage, setActiveImage] = useState(product?.image ?? '');
  const [qty, setQty] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'reviews' | 'comments'>('reviews');

  // Review form
  const [revName, setRevName] = useState(currentUser?.name ?? '');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revBody, setRevBody] = useState('');
  const [revSaved, setRevSaved] = useState(false);
  const [revError, setRevError] = useState('');
  const [cmtError, setCmtError] = useState('');

  // Comment form
  const [cmtName, setCmtName] = useState(currentUser?.name ?? '');
  const [cmtBody, setCmtBody] = useState('');
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);

  useEffect(() => {
    if (!product) return;
    setActiveImage(product.image);
    setSelectedFinishIdx(0);
    setSelectedSizeIdx(0);
    setQty(1);
    trackEvent('ViewContent', `${product.name} · ${formatCurrency(product.price)}`);
  }, [product?.id]);

  useEffect(() => {
    if (currentUser?.name) {
      setRevName((prev) => prev || currentUser.name);
      setCmtName((prev) => prev || currentUser.name);
    }
  }, [currentUser?.name]);

  const reviews = useMemo(
    () => state.reviews.filter((r) => r.productId === product?.id),
    [state.reviews, product?.id]
  );
  const comments = useMemo(
    () => state.comments.filter((c) => c.productId === product?.id),
    [state.comments, product?.id]
  );

  if (!product) {
    return (
      <section className="page-shell">
        <div className="container empty-panel">
          <h2>Product not found</h2>
          <button type="button" className="btn btn-primary" onClick={() => navigate('shop')}>
            Return to Shop
          </button>
        </div>
      </section>
    );
  }

  const finish = product.finishes[selectedFinishIdx] ?? product.finishes[0];
  const size = product.sizes[selectedSizeIdx] ?? product.sizes[0];
  const gallery = product.gallery.length > 0 ? product.gallery : [product.image];
  const wishlisted = isWishlisted(product.id);

  const avgRating =
    reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  const ratingCounts = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviews.filter((r) => r.rating === stars).length,
    pct:
      reviews.length > 0
        ? Math.round((reviews.filter((r) => r.rating === stars).length / reviews.length) * 100)
        : 0,
  }));

  const related = state.products
    .filter((p) => p.published && p.id !== product.id)
    .slice(0, 3);

  const handleAdd = (goCheckout = false) => {
    addToBag(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.image,
        finishId: finish?.id ?? 'sage',
        finishName: finish?.name ?? 'Standard',
        sizeLabel: size?.label ?? 'Standard',
        price: size?.price ?? product.price,
        cost: size?.cost ?? product.cost,
        qty,
      },
      !goCheckout
    );
    if (goCheckout) navigate('checkout');
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    setRevError('');
    if (!revTitle.trim() || !revBody.trim()) return;
    const res = await addReview({
      productId: product.id,
      userId: currentUser?.id,
      authorName: revName.trim() || 'Guest Hiker',
      rating: revRating,
      title: revTitle.trim(),
      body: revBody.trim(),
      verifiedPurchase: Boolean(currentUser),
    });
    if (!res.ok) {
      setRevError(res.error ?? 'Could not publish your review right now.');
      return;
    }
    setRevTitle('');
    setRevBody('');
    setRevRating(5);
    setRevSaved(true);
    window.setTimeout(() => setRevSaved(false), 3000);
  };

  const handleSubmitComment = async (e: FormEvent) => {
    e.preventDefault();
    setCmtError('');
    if (!cmtBody.trim()) return;
    const res = await addComment({
      productId: product.id,
      authorName: cmtName.trim() || (currentUser?.role === 'admin' ? 'Material Support' : 'Guest'),
      isAdmin: currentUser?.role === 'admin',
      body: cmtBody.trim(),
      parentId: replyTargetId,
    });
    if (!res.ok) {
      setCmtError(res.error ?? 'Could not post your comment right now.');
      return;
    }
    setCmtBody('');
    setReplyTargetId(null);
  };

  const topComments = comments.filter((c) => !c.parentId);

  return (
    <section className="page-shell">
      <div className="container">
        <button
          type="button"
          className="back-link-btn"
          onClick={() => navigate('shop')}
        >
          <ArrowLeft size={16} strokeWidth={1.8} />
          Back to Shop
        </button>

        {/* Main PDP split */}
        <div className="pdp-grid">
          <div className="pdp-gallery-col">
            <div className="pdp-main-media">
              <img
                src={activeImage || product.image}
                alt={product.name}
                className="pdp-main-img"
                data-finish={activeImage === product.image ? finish?.id : undefined}
                referrerPolicy="no-referrer"
              />
            </div>

            {gallery.length > 1 && (
              <div className="pdp-thumb-row">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    className={`pdp-thumb-btn${activeImage === imgUrl ? ' is-active' : ''}`}
                    onClick={() => setActiveImage(imgUrl)}
                  >
                    <img src={imgUrl} alt={`${product.name} view ${idx + 1}`} referrerPolicy="no-referrer" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pdp-info-col">
            <div className="pdp-kicker">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">SKU {product.sku}</span>
              <span aria-hidden="true">·</span>
              <span>{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</span>
            </div>

            <h1 className="pdp-title">{product.name}</h1>

            <div className="pdp-rating-row">
              <div className="stars-row" aria-label={`${avgRating.toFixed(1)} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    size={16}
                    strokeWidth={1.6}
                    fill={s <= Math.round(avgRating) ? 'currentColor' : 'none'}
                  />
                ))}
              </div>
              <span className="tabular-nums">{avgRating.toFixed(1)}</span>
              <span className="muted-sep">·</span>
              <button
                type="button"
                className="inline-text-btn"
                onClick={() => {
                  setActiveTab('reviews');
                  document.getElementById('pdp-community')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
              </button>
              <span className="muted-sep">·</span>
              <button
                type="button"
                className="inline-text-btn"
                onClick={() => {
                  setActiveTab('comments');
                  document.getElementById('pdp-community')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                {comments.length} Q&amp;A
              </button>
            </div>

            <p className="pdp-price tabular-nums">{formatCurrency(size?.price ?? product.price)}</p>
            <p className="pdp-desc">{product.description}</p>

            {/* Finishes */}
            {product.finishes.length > 0 && (
              <div className="config-group">
                <span className="config-label">Finish — {finish?.name}</span>
                <div className="option-row">
                  {product.finishes.map((f, idx) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`pill-option${selectedFinishIdx === idx ? ' is-active' : ''}`}
                      onClick={() => {
                        setSelectedFinishIdx(idx);
                        setActiveImage(f.image || product.image);
                      }}
                    >
                      <span className="dot" style={{ background: f.hex }} />
                      {f.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sizes + Size Guide trigger */}
            {product.sizes.length > 0 && (
              <div className="config-group">
                <div className="config-label-row">
                  <span className="config-label">Size / Capacity</span>
                  <button
                    type="button"
                    className="size-guide-trigger"
                    onClick={() => setSizeGuideOpen(true)}
                  >
                    <Ruler size={14} strokeWidth={1.8} />
                    Size Guide
                  </button>
                </div>
                <div className="option-row">
                  {product.sizes.map((s, idx) => (
                    <button
                      key={s.label}
                      type="button"
                      className={`pill-option${selectedSizeIdx === idx ? ' is-active' : ''}`}
                      onClick={() => setSelectedSizeIdx(idx)}
                    >
                      {s.label} · {formatCurrency(s.price)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & Purchase CTA */}
            <div className="pdp-buy-row">
              <div className="qty-stepper">
                <button
                  type="button"
                  className="qty-stepper-btn"
                  aria-label="Decrease quantity"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                >
                  -
                </button>
                <span className="qty-stepper-val tabular-nums">{qty}</span>
                <button
                  type="button"
                  className="qty-stepper-btn"
                  aria-label="Increase quantity"
                  onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                >
                  +
                </button>
              </div>

              <button
                type="button"
                className="btn btn-primary pdp-add-btn"
                disabled={product.stock <= 0}
                onClick={() => handleAdd(false)}
              >
                Add to Bag · {formatCurrency((size?.price ?? product.price) * qty)}
              </button>

              <button
                type="button"
                className={`icon-btn pdp-wish-btn${wishlisted ? ' is-active' : ''}`}
                aria-label="Toggle wishlist"
                onClick={() => toggleWishlist(product.id)}
              >
                <Heart size={18} strokeWidth={1.8} fill={wishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-full"
              disabled={product.stock <= 0}
              onClick={() => handleAdd(true)}
            >
              Buy Now
            </button>

            <div className="spec-list">
              {product.specs.map((spec, idx) => (
                <div key={`${spec.key}-${idx}`} className="spec-row">
                  <span className="spec-key">{spec.key}</span>
                  <span className="spec-val">{spec.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Reviews & Comments Section */}
        <section id="pdp-community" className="pdp-community">
          <div className="community-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'reviews'}
              className={`filter-tab-btn${activeTab === 'reviews' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('reviews')}
            >
              Reviews ({reviews.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'comments'}
              className={`filter-tab-btn${activeTab === 'comments' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('comments')}
            >
              Comments &amp; Q&amp;A ({comments.length})
            </button>
          </div>

          {activeTab === 'reviews' ? (
            <div className="reviews-layout">
              <div className="reviews-summary-col">
                <div className="rating-big-row">
                  <span className="rating-big tabular-nums">{avgRating.toFixed(1)}</span>
                  <div>
                    <div className="stars-row">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={16}
                          fill={s <= Math.round(avgRating) ? 'currentColor' : 'none'}
                          strokeWidth={1.6}
                        />
                      ))}
                    </div>
                    <p className="muted-caption">
                      Based on {reviews.length} customer {reviews.length === 1 ? 'review' : 'reviews'}
                    </p>
                  </div>
                </div>

                <div className="rating-bars">
                  {ratingCounts.map((row) => (
                    <div key={row.stars} className="rating-bar-row">
                      <span className="rating-bar-label tabular-nums">{row.stars}★</span>
                      <div className="rating-bar-track">
                        <div className="rating-bar-fill" style={{ width: `${row.pct}%` }} />
                      </div>
                      <span className="rating-bar-count tabular-nums">{row.count}</span>
                    </div>
                  ))}
                </div>

                <form className="review-form" onSubmit={handleSubmitReview}>
                  <h3>Write a Review</h3>
                  <div className="field-group">
                    <label className="field-label">Rating</label>
                    <div className="star-picker">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          className={`star-pick-btn${s <= revRating ? ' is-active' : ''}`}
                          aria-label={`Rate ${s} stars`}
                          onClick={() => setRevRating(s)}
                        >
                          <Star size={20} fill={s <= revRating ? 'currentColor' : 'none'} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="field-group">
                    <label className="field-label">Your Name</label>
                    <input
                      type="text"
                      className="field-input"
                      value={revName}
                      onChange={(e) => setRevName(e.target.value)}
                      placeholder="Alex Mercer"
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Headline</label>
                    <input
                      type="text"
                      className="field-input"
                      required
                      value={revTitle}
                      onChange={(e) => setRevTitle(e.target.value)}
                      placeholder="Summary of your experience"
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Review</label>
                    <textarea
                      className="field-input field-textarea"
                      rows={3}
                      required
                      value={revBody}
                      onChange={(e) => setRevBody(e.target.value)}
                      placeholder="Share thermal hold, durability, or sizing feedback..."
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Publish Review
                  </button>
                  {revSaved && (
                    <span className="inline-success">
                      <CheckCircle2 size={14} /> Review published
                    </span>
                  )}
                  {revError && <div className="inline-error">{revError}</div>}
                </form>
              </div>

              <div className="reviews-list-col">
                {reviews.length === 0 ? (
                  <div className="empty-panel">
                    <h3>No reviews yet</h3>
                    <p>Be the first to review the {product.name}.</p>
                  </div>
                ) : (
                  reviews.map((rev) => (
                    <article key={rev.id} className="review-item">
                      <div className="review-item-head">
                        <div className="stars-row">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              size={14}
                              fill={s <= rev.rating ? 'currentColor' : 'none'}
                            />
                          ))}
                        </div>
                        <span className="review-meta-text">
                          {rev.authorName}
                          {rev.verifiedPurchase ? ' · Verified Buyer' : ''} ·{' '}
                          {new Date(rev.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h4 className="review-item-title">{rev.title}</h4>
                      <p className="review-item-body">{rev.body}</p>
                      <button
                        type="button"
                        className="helpful-btn"
                        onClick={() => markReviewHelpful(rev.id)}
                      >
                        <ThumbsUp size={13} strokeWidth={1.8} />
                        Helpful ({rev.helpfulCount})
                      </button>
                    </article>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="comments-layout">
              <form className="comment-form" onSubmit={handleSubmitComment}>
                <h3>
                  {replyTargetId ? 'Post a Reply' : 'Ask a Question or Leave a Comment'}
                </h3>
                {replyTargetId && (
                  <div className="reply-banner">
                    <span>Replying to comment</span>
                    <button
                      type="button"
                      className="inline-text-btn"
                      onClick={() => setReplyTargetId(null)}
                    >
                      Cancel reply
                    </button>
                  </div>
                )}
                <div className="form-row-2">
                  <div className="field-group">
                    <label className="field-label">Your Name</label>
                    <input
                      type="text"
                      className="field-input"
                      value={cmtName}
                      onChange={(e) => setCmtName(e.target.value)}
                      placeholder="Your name"
                    />
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">Comment</label>
                  <textarea
                    className="field-input field-textarea"
                    rows={3}
                    required
                    value={cmtBody}
                    onChange={(e) => setCmtBody(e.target.value)}
                    placeholder="Ask about compatibility, care, shipping, or sizing..."
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm">
                  <MessageSquare size={15} />
                  Post Comment
                </button>
                {cmtError && <div className="inline-error">{cmtError}</div>}
              </form>

              <div className="comments-list">
                {topComments.length === 0 ? (
                  <div className="empty-panel">
                    <h3>No comments yet</h3>
                    <p>Start a conversation or ask a question about this product.</p>
                  </div>
                ) : (
                  topComments.map((cmt) => {
                    const replies = comments.filter((r) => r.parentId === cmt.id);
                    return (
                      <article key={cmt.id} className="comment-thread">
                        <div className="comment-card">
                          <div className="comment-meta">
                            <strong>{cmt.authorName}</strong>
                            {cmt.isAdmin && <span> · Official Support</span>}
                            <span> · {new Date(cmt.createdAt).toLocaleDateString()}</span>
                          </div>
                          <p className="comment-body">{cmt.body}</p>
                          <button
                            type="button"
                            className="inline-text-btn"
                            onClick={() => setReplyTargetId(cmt.id)}
                          >
                            Reply
                          </button>
                        </div>

                        {replies.map((rep) => (
                          <div key={rep.id} className="comment-reply">
                            <div className="comment-meta">
                              <strong>{rep.authorName}</strong>
                              {rep.isAdmin && <span> · Official Support</span>}
                              <span> · {new Date(rep.createdAt).toLocaleDateString()}</span>
                            </div>
                            <p className="comment-body">{rep.body}</p>
                          </div>
                        ))}
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </section>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="related-section">
            <h2 className="section-heading-md">Pair it with</h2>
            <div className="product-grid">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Product Size Guide"
          onClick={() => setSizeGuideOpen(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Size &amp; Fit Guide</h2>
                <p className="muted-caption">{product.name} exact physical measurements</p>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close size guide"
                onClick={() => setSizeGuideOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Capacity</th>
                    <th className="num">Height</th>
                    <th className="num">Diameter</th>
                    <th className="num">Empty Weight</th>
                    <th>Cup Holder</th>
                    <th className="num">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {product.sizes.map((s) => (
                    <tr key={s.label}>
                      <td><strong>{s.label}</strong></td>
                      <td className="num tabular-nums">{s.heightCm ? `${s.heightCm} cm` : '—'}</td>
                      <td className="num tabular-nums">{s.diameterCm ? `${s.diameterCm} cm` : '—'}</td>
                      <td className="num tabular-nums">{s.weightG ? `${s.weightG} g` : '—'}</td>
                      <td>{s.cupHolderFit ? 'Fits standard' : 'Wide base'}</td>
                      <td className="num tabular-nums">{formatCurrency(s.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="modal-note">
              Measurements include the standard lid attached. Standard automotive cup holders accommodate diameters up to 7.8 cm (3.07 in).
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
