import { Trash2, X } from 'lucide-react';
import { useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { formatCurrency } from '../lib/crypto';

export function BagDrawer() {
  const {
    state,
    drawerOpen,
    setDrawerOpen,
    updateBagQty,
    removeBagItem,
    bagSubtotal,
    navigate,
    trackEvent,
  } = useStore();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawerOpen) setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, setDrawerOpen]);

  const handleProceedCheckout = () => {
    trackEvent('InitiateCheckout', `${state.bag.length} item(s) · ${formatCurrency(bagSubtotal)}`);
    navigate('checkout');
  };

  return (
    <>
      <div
        className="drawer-backdrop"
        id="drawer-backdrop"
        hidden={!drawerOpen}
        onClick={() => setDrawerOpen(false)}
      />
      <aside
        className="bag-drawer"
        id="bag-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        hidden={!drawerOpen}
      >
        <div className="drawer-header">
          <h2 id="drawer-title" className="drawer-title">
            Bag ({state.bag.reduce((sum, i) => sum + i.qty, 0)})
          </h2>
          <button
            type="button"
            className="icon-btn"
            id="drawer-close"
            aria-label="Close bag"
            onClick={() => setDrawerOpen(false)}
          >
            <X size={18} strokeWidth={1.8} />
          </button>
        </div>

        <div className="drawer-body" id="drawer-body">
          {state.bag.length === 0 ? (
            <div className="drawer-empty" id="drawer-empty">
              <p>Your bag is empty.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => navigate('shop')}
              >
                Browse Shop
              </button>
            </div>
          ) : (
            <div className="drawer-items" id="drawer-items">
              {state.bag.map((item, idx) => (
                <div
                  key={`${item.productId}-${item.finishId}-${item.sizeLabel}`}
                  className="bag-item"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="bag-item-thumb"
                    data-finish={item.finishId}
                    referrerPolicy="no-referrer"
                  />
                  <div className="bag-item-info">
                    <div className="bag-item-top-row">
                      <button
                        type="button"
                        className="bag-item-name bag-item-link"
                        onClick={() => navigate('product', { slug: item.slug })}
                      >
                        {item.name}
                      </button>
                      <button
                        type="button"
                        className="bag-remove-btn"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => removeBagItem(idx)}
                      >
                        <Trash2 size={14} strokeWidth={1.8} />
                      </button>
                    </div>
                    <div className="bag-item-meta">
                      {item.finishName} · {item.sizeLabel} · {formatCurrency(item.price)}
                    </div>
                    <div className="bag-qty-row">
                      <button
                        type="button"
                        className="qty-btn"
                        aria-label="Decrease quantity"
                        onClick={() => updateBagQty(idx, -1)}
                      >
                        -
                      </button>
                      <span className="bag-qty tabular-nums">{item.qty}</span>
                      <button
                        type="button"
                        className="qty-btn"
                        aria-label="Increase quantity"
                        onClick={() => updateBagQty(idx, 1)}
                      >
                        +
                      </button>
                      <span className="bag-line-total tabular-nums">
                        {formatCurrency(item.price * item.qty)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {state.bag.length > 0 && (
          <div className="drawer-footer" id="drawer-footer">
            <div className="drawer-total-row">
              <span>Subtotal</span>
              <span className="drawer-total tabular-nums" id="drawer-total">
                {formatCurrency(bagSubtotal)}
              </span>
            </div>
            <p className="drawer-shipping-note">
              Delivery partner & payment gateway selected at checkout.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-full"
              id="checkout-btn"
              onClick={handleProceedCheckout}
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
