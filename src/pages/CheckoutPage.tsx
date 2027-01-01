import { CheckCircle2, CreditCard, ShieldCheck, Truck } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useStore } from '../context/StoreContext';
import { formatCurrency } from '../lib/crypto';
import type { Order, PaymentGatewayId } from '../types/store';

export function CheckoutPage() {
  const { state, currentUser, bagSubtotal, updateBagQty, placeOrder, navigate } = useStore();

  const publishedGateways = useMemo(
    () => state.paymentGateways.filter((g) => g.published),
    [state.paymentGateways]
  );
  const activePartners = useMemo(
    () => state.deliveryPartners.filter((d) => d.active),
    [state.deliveryPartners]
  );

  const [name, setName] = useState(currentUser?.name ?? '');
  const [email, setEmail] = useState(currentUser?.email ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [address, setAddress] = useState(currentUser?.address ?? '');
  const [city, setCity] = useState(currentUser?.city ?? '');
  const [postalCode, setPostalCode] = useState(currentUser?.postalCode ?? '');
  const [country, setCountry] = useState(currentUser?.country ?? 'Bangladesh');
  const [notes, setNotes] = useState('');

  const [selectedGatewayId, setSelectedGatewayId] = useState<PaymentGatewayId | ''>(
    publishedGateways[0]?.id ?? ''
  );
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>(
    activePartners[0]?.id ?? ''
  );
  const [paymentRef, setPaymentRef] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  // Sync defaults if admin hides/publishes gateways while user is on page
  useEffect(() => {
    if (!publishedGateways.some((g) => g.id === selectedGatewayId)) {
      setSelectedGatewayId(publishedGateways[0]?.id ?? '');
    }
  }, [publishedGateways, selectedGatewayId]);

  useEffect(() => {
    if (!activePartners.some((d) => d.id === selectedPartnerId)) {
      setSelectedPartnerId(activePartners[0]?.id ?? '');
    }
  }, [activePartners, selectedPartnerId]);

  const activeGateway = publishedGateways.find((g) => g.id === selectedGatewayId);
  const activePartner = activePartners.find((d) => d.id === selectedPartnerId);

  const deliveryFee = activePartner?.fee ?? 0;
  const paymentFee = activeGateway?.extraFee ?? 0;
  const grandTotal = bagSubtotal + deliveryFee + paymentFee;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    if (!selectedGatewayId || !activeGateway) {
      setError('No payment gateway is currently available. Please contact the store administrator.');
      return;
    }
    if (!selectedPartnerId) {
      setError('Please select a delivery partner.');
      return;
    }
    if (activeGateway.requiresTrxId && !paymentRef.trim()) {
      setError(`Please enter your ${activeGateway.name} Transaction ID (TrxID).`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await placeOrder({
        customer: {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
          country: country.trim(),
          notes: notes.trim(),
        },
        paymentMethod: selectedGatewayId,
        paymentReference: paymentRef.trim() || undefined,
        deliveryPartnerId: selectedPartnerId,
      });

      if (!res.ok) {
        setError(res.error ?? 'Could not place order.');
        return;
      }
      setPlacedOrder(res.order ?? null);
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <section className="page-shell">
        <div className="container narrow-container">
          <div className="confirmation-card">
            <CheckCircle2 size={38} strokeWidth={1.6} className="accent-icon" />
            <h1 className="page-title">Order Confirmed</h1>
            <p className="page-sub">
              Thank you, {placedOrder.customer.name}. Your order{' '}
              <strong className="tabular-nums">{placedOrder.orderNumber}</strong> has been received and is preparing for dispatch.
            </p>

            <div className="receipt-grid">
              <div>
                <span className="receipt-label">Order Number</span>
                <strong className="tabular-nums">{placedOrder.orderNumber}</strong>
              </div>
              <div>
                <span className="receipt-label">Tracking Code</span>
                <strong className="tabular-nums">{placedOrder.trackingCode}</strong>
              </div>
              <div>
                <span className="receipt-label">Payment Method</span>
                <strong>{placedOrder.paymentMethodName}</strong>
              </div>
              <div>
                <span className="receipt-label">Delivery Partner</span>
                <strong>{placedOrder.deliveryPartnerName}</strong>
              </div>
            </div>

            <div className="receipt-items">
              {placedOrder.items.map((item) => (
                <div key={`${item.productId}-${item.finishId}-${item.sizeLabel}`} className="receipt-item-row">
                  <span>
                    {item.name} ({item.finishName}, {item.sizeLabel}) × {item.qty}
                  </span>
                  <span className="tabular-nums">{formatCurrency(item.price * item.qty)}</span>
                </div>
              ))}
              <div className="receipt-item-row receipt-total">
                <strong>Total Paid / Due</strong>
                <strong className="tabular-nums">{formatCurrency(placedOrder.total)}</strong>
              </div>
            </div>

            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate('account', { accountTab: 'tracking' })}
              >
                Track Order
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => navigate('shop')}>
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (state.bag.length === 0) {
    return (
      <section className="page-shell">
        <div className="container narrow-container empty-panel">
          <h1>Your bag is empty</h1>
          <p>Add gear from the shop before proceeding to checkout.</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('shop')}>
            Browse Shop
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="page-shell">
      <div className="container">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Checkout</h1>
            <p className="page-sub">
              Complete shipping details, pick a courier, and select from published payment gateways.
            </p>
          </div>
        </div>

        <form className="checkout-grid" onSubmit={handleSubmit}>
          <div className="checkout-main-col">
            {/* Step 1: Contact & Shipping */}
            <section className="surface-section">
              <h2 className="section-heading-sm">1. Shipping Information</h2>
              <div className="form-row-2">
                <div className="field-group">
                  <label className="field-label">Full Name</label>
                  <input
                    type="text"
                    className="field-input"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Mercer"
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Phone Number</label>
                  <input
                    type="tel"
                    className="field-input"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+880 1711-000000"
                  />
                </div>
              </div>

              <div className="field-group">
                <label className="field-label">Email Address</label>
                <input
                  type="email"
                  className="field-input"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>

              <div className="field-group">
                <label className="field-label">Street Address</label>
                <input
                  type="text"
                  className="field-input"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House, Road, Apartment"
                />
              </div>

              <div className="form-row-3">
                <div className="field-group">
                  <label className="field-label">City</label>
                  <input
                    type="text"
                    className="field-input"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Postal Code</label>
                  <input
                    type="text"
                    className="field-input"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Country</label>
                  <input
                    type="text"
                    className="field-input"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                  />
                </div>
              </div>

              <div className="field-group">
                <label className="field-label">Delivery Note (Optional)</label>
                <input
                  type="text"
                  className="field-input"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Gate code, drop-off timing, etc."
                />
              </div>
            </section>

            {/* Step 2: Delivery Partner */}
            <section className="surface-section">
              <div className="section-heading-with-icon">
                <Truck size={18} strokeWidth={1.8} />
                <h2 className="section-heading-sm">2. Delivery Partner</h2>
              </div>
              {activePartners.length === 0 ? (
                <p className="muted-caption">
                  No delivery partners are active right now. Configure them in the Admin Dashboard.
                </p>
              ) : (
                <div className="option-cards-list">
                  {activePartners.map((partner) => {
                    const selected = partner.id === selectedPartnerId;
                    return (
                      <label
                        key={partner.id}
                        className={`choice-card${selected ? ' is-selected' : ''}`}
                      >
                        <input
                          type="radio"
                          name="deliveryPartner"
                          checked={selected}
                          onChange={() => setSelectedPartnerId(partner.id)}
                        />
                        <div className="choice-card-body">
                          <div className="choice-card-title">{partner.name}</div>
                          <div className="choice-card-sub">
                            {partner.eta} · {partner.coverage}
                          </div>
                        </div>
                        <span className="choice-card-price tabular-nums">
                          {formatCurrency(partner.fee)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Step 3: Payment Gateway */}
            <section className="surface-section">
              <div className="section-heading-with-icon">
                <CreditCard size={18} strokeWidth={1.8} />
                <h2 className="section-heading-sm">3. Payment Gateway</h2>
              </div>

              {publishedGateways.length === 0 ? (
                <div className="inline-warning">
                  All payment gateways are currently hidden by the administrator. Enable at least one gateway in Admin → Payment Gateways.
                </div>
              ) : (
                <div className="option-cards-list">
                  {publishedGateways.map((gw) => {
                    const selected = gw.id === selectedGatewayId;
                    return (
                      <div
                        key={gw.id}
                        className={`choice-card-wrap${selected ? ' is-selected' : ''}`}
                      >
                        <label className="choice-card-inner">
                          <input
                            type="radio"
                            name="paymentGateway"
                            checked={selected}
                            onChange={() => {
                              setSelectedGatewayId(gw.id);
                              setPaymentRef('');
                            }}
                          />
                          <div className="choice-card-body">
                            <div className="choice-card-title">
                              {gw.name}
                              {gw.mode === 'sandbox' && (
                                <span className="muted-tag-inline"> · Demo / Sandbox</span>
                              )}
                            </div>
                            <div className="choice-card-sub">{gw.description}</div>
                          </div>
                          {gw.extraFee > 0 && (
                            <span className="choice-card-price tabular-nums">
                              +{formatCurrency(gw.extraFee)}
                            </span>
                          )}
                        </label>

                        {selected && (
                          <div className="gateway-detail-box">
                            <div className="gateway-account-row">
                              <span className="receipt-label">{gw.accountLabel}</span>
                              <strong className="mono-text">{gw.accountValue}</strong>
                            </div>
                            <p className="muted-caption">{gw.instructions}</p>

                            {gw.id === 'bkash' || gw.id === 'nagad' ? (
                              <div className="field-group mt-sm">
                                <label className="field-label">
                                  Transaction ID (TrxID) *
                                </label>
                                <input
                                  type="text"
                                  className="field-input"
                                  required
                                  value={paymentRef}
                                  onChange={(e) => setPaymentRef(e.target.value)}
                                  placeholder={`Enter ${gw.name} TrxID`}
                                />
                              </div>
                            ) : gw.id === 'paypal' ? (
                              <div className="field-group mt-sm">
                                <label className="field-label">PayPal Account Email</label>
                                <input
                                  type="email"
                                  className="field-input"
                                  value={paymentRef}
                                  onChange={(e) => setPaymentRef(e.target.value)}
                                  placeholder="you@paypal-email.example"
                                />
                              </div>
                            ) : gw.id === 'stripe' ? (
                              <div className="field-group mt-sm">
                                <label className="field-label">Demo Card Reference (no real card charged)</label>
                                <input
                                  type="text"
                                  className="field-input"
                                  value={paymentRef}
                                  onChange={(e) => setPaymentRef(e.target.value)}
                                  placeholder="Test ref e.g. VISA-4242"
                                />
                              </div>
                            ) : null}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Right sticky summary */}
          <aside className="checkout-summary-col">
            <div className="summary-card">
              <h2 className="section-heading-sm">Order Summary</h2>
              <div className="summary-items">
                {state.bag.map((item, idx) => (
                  <div
                    key={`${item.productId}-${item.finishId}-${item.sizeLabel}`}
                    className="summary-item"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="summary-thumb"
                      data-finish={item.finishId}
                      referrerPolicy="no-referrer"
                    />
                    <div className="summary-item-info">
                      <div className="summary-item-name">{item.name}</div>
                      <div className="muted-caption">
                        {item.finishName} · {item.sizeLabel}
                      </div>
                      <div className="bag-qty-row summary-qty-row">
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label={`Decrease quantity of ${item.name}`}
                          onClick={() => updateBagQty(idx, -1)}
                        >
                          -
                        </button>
                        <span className="bag-qty tabular-nums">{item.qty}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label={`Increase quantity of ${item.name}`}
                          onClick={() => updateBagQty(idx, 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <span className="tabular-nums">
                      {formatCurrency(item.price * item.qty)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="summary-totals">
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatCurrency(bagSubtotal)}</span>
                </div>
                <div className="summary-row">
                  <span>Delivery ({activePartner?.name ?? '—'})</span>
                  <span className="tabular-nums">{formatCurrency(deliveryFee)}</span>
                </div>
                {paymentFee > 0 && (
                  <div className="summary-row">
                    <span>Gateway Fee</span>
                    <span className="tabular-nums">{formatCurrency(paymentFee)}</span>
                  </div>
                )}
                <div className="summary-row summary-grand-total">
                  <strong>Total</strong>
                  <strong className="tabular-nums">{formatCurrency(grandTotal)}</strong>
                </div>
              </div>

              {error && <div className="inline-error">{error}</div>}

              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={submitting || publishedGateways.length === 0 || activePartners.length === 0}
              >
                {submitting ? 'Placing Order…' : `Place Order · ${formatCurrency(grandTotal)}`}
              </button>

              <div className="checkout-trust-row">
                <ShieldCheck size={15} strokeWidth={1.8} />
                <span>Prices, stock and totals are verified securely on the server when you order.</span>
              </div>
            </div>
          </aside>
        </form>
      </div>
    </section>
  );
}
