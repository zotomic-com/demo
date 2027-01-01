import {
  CheckCircle2,
  Heart,
  LogOut,
  MapPin,
  Package,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  User,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useStore, type PublicOrderTracking } from '../context/StoreContext';
import { formatCurrency } from '../lib/crypto';
import type { OrderStatus } from '../types/store';

type AccountTab = 'overview' | 'orders' | 'tracking' | 'wishlist' | 'profile';

const TRACKING_STEPS: OrderStatus[] = ['new', 'pending', 'processing', 'shipped', 'delivered'];

export function UserDashboard() {
  const {
    state,
    currentUser,
    activeAccountTab,
    navigate,
    logout,
    updateProfile,
    changePassword,
    toggleWishlist,
    addToBag,
    trackOrderPublic,
  } = useStore();

  const [tab, setTab] = useState<AccountTab>(
    (['overview', 'orders', 'tracking', 'wishlist', 'profile'].includes(activeAccountTab)
      ? activeAccountTab
      : 'overview') as AccountTab
  );
  const [trackQuery, setTrackQuery] = useState('');
  const [publicTracked, setPublicTracked] = useState<PublicOrderTracking | null>(null);

  // Profile fields
  const [name, setName] = useState(currentUser?.name ?? '');
  const [email, setEmail] = useState(currentUser?.email ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [address, setAddress] = useState(currentUser?.address ?? '');
  const [city, setCity] = useState(currentUser?.city ?? '');
  const [postalCode, setPostalCode] = useState(currentUser?.postalCode ?? '');
  const [country, setCountry] = useState(currentUser?.country ?? '');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  // Password change
  const [curPwd, setCurPwd] = useState('');
  const [nextPwd, setNextPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  useEffect(() => {
    if (['overview', 'orders', 'tracking', 'wishlist', 'profile'].includes(activeAccountTab)) {
      setTab(activeAccountTab as AccountTab);
    }
  }, [activeAccountTab]);

  useEffect(() => {
    if (!currentUser) return;
    setName(currentUser.name);
    setEmail(currentUser.email);
    setPhone(currentUser.phone);
    setAddress(currentUser.address);
    setCity(currentUser.city);
    setPostalCode(currentUser.postalCode);
    setCountry(currentUser.country);
  }, [currentUser]);

  const userOrders = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') return state.orders;
    return state.orders.filter(
      (o) =>
        o.userId === currentUser.id ||
        o.customer.email.toLowerCase() === currentUser.email.toLowerCase()
    );
  }, [state.orders, currentUser]);

  const wishlistProducts = useMemo(() => {
    if (!currentUser) return [];
    return state.products.filter((p) => currentUser.wishlist.includes(p.id));
  }, [state.products, currentUser]);

  const trackedOrder = useMemo(() => {
    const q = trackQuery.trim().toLowerCase();
    if (!q) return userOrders[0] ?? null;
    // Exact orderNumber or trackingCode match only (never expose lookups by phone substring)
    return (
      state.orders.find(
        (o) =>
          o.orderNumber.toLowerCase() === q ||
          o.trackingCode.toLowerCase() === q
      ) ?? null
    );
  }, [trackQuery, userOrders, state.orders]);

  // Guest tracking uses the rate-limited public RPC (RLS hides other users' orders)
  useEffect(() => {
    if (tab !== 'tracking' || currentUser) {
      setPublicTracked(null);
      return;
    }
    const q = trackQuery.trim();
    if (!q) {
      setPublicTracked(null);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      trackOrderPublic(q)
        .then((res) => {
          if (active) setPublicTracked(res);
        })
        .catch(() => {
          if (active) setPublicTracked(null);
        });
    }, 350);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [tab, trackQuery, currentUser, trackOrderPublic]);

  // Allow guest access specifically to Tracking lookup if not signed in
  if (!currentUser && tab !== 'tracking') {
    return (
      <section className="page-shell">
        <div className="container narrow-container empty-panel">
          <h1>Sign in to view your account</h1>
          <p>Access orders, wishlist, saved shipping addresses, and profile settings.</p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={() => navigate('auth')}>
              Sign In / Sign Up
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setTab('tracking')}>
              Track an Order
            </button>
          </div>
        </div>
      </section>
    );
  }

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    const res = await updateProfile({ name, email, phone, address, city, postalCode, country });
    if (!res.ok) {
      setProfileErr(res.error ?? 'We could not save your profile right now. Please try again.');
      return;
    }
    setProfileMsg('Profile details saved.');
    window.setTimeout(() => setProfileMsg(''), 3000);
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setPwdMsg('');
    setPwdErr('');
    const res = await changePassword(curPwd, nextPwd);
    if (!res.ok) {
      setPwdErr(res.error ?? 'Password update failed.');
      return;
    }
    setCurPwd('');
    setNextPwd('');
    setPwdMsg('Password updated successfully.');
    window.setTimeout(() => setPwdMsg(''), 3000);
  };

  return (
    <section className="page-shell">
      <div className="container">
        <div className="dash-layout">
          <aside className="dash-sidebar">
            {currentUser && (
              <div className="dash-user-head">
                <div className="dash-user-name">{currentUser.name}</div>
                <div className="muted-caption">{currentUser.email}</div>
              </div>
            )}

            <nav className="dash-nav" aria-label="Account navigation">
              {currentUser && (
                <>
                  <button
                    type="button"
                    className={`dash-nav-btn${tab === 'overview' ? ' is-active' : ''}`}
                    onClick={() => setTab('overview')}
                  >
                    <User size={16} /> Overview
                  </button>
                  <button
                    type="button"
                    className={`dash-nav-btn${tab === 'orders' ? ' is-active' : ''}`}
                    onClick={() => setTab('orders')}
                  >
                    <Package size={16} /> Order List ({userOrders.length})
                  </button>
                </>
              )}
              <button
                type="button"
                className={`dash-nav-btn${tab === 'tracking' ? ' is-active' : ''}`}
                onClick={() => setTab('tracking')}
              >
                <Truck size={16} /> Track Order
              </button>
              {currentUser && (
                <>
                  <button
                    type="button"
                    className={`dash-nav-btn${tab === 'wishlist' ? ' is-active' : ''}`}
                    onClick={() => setTab('wishlist')}
                  >
                    <Heart size={16} /> Wishlist ({wishlistProducts.length})
                  </button>
                  <button
                    type="button"
                    className={`dash-nav-btn${tab === 'profile' ? ' is-active' : ''}`}
                    onClick={() => setTab('profile')}
                  >
                    <MapPin size={16} /> Profile &amp; Security
                  </button>
                  {currentUser.role === 'admin' && (
                    <button
                      type="button"
                      className="dash-nav-btn"
                      onClick={() => navigate('admin')}
                    >
                      <ShoppingBag size={16} /> Admin Panel
                    </button>
                  )}
                  <button
                    type="button"
                    className="dash-nav-btn dash-logout"
                    onClick={() => {
                      logout();
                      navigate('home');
                    }}
                  >
                    <LogOut size={16} /> Sign Out
                  </button>
                </>
              )}
            </nav>
          </aside>

          <div className="dash-content">
            {tab === 'overview' && currentUser && (
              <div>
                <h1 className="dash-title">Account Overview</h1>
                <div className="kpi-grid">
                  <div className="kpi-card">
                    <span className="kpi-label">Orders Placed</span>
                    <span className="kpi-value tabular-nums">{userOrders.length}</span>
                  </div>
                  <div className="kpi-card">
                    <span className="kpi-label">Active Shipments</span>
                    <span className="kpi-value tabular-nums">
                      {userOrders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled').length}
                    </span>
                  </div>
                  <div className="kpi-card">
                    <span className="kpi-label">Wishlist Items</span>
                    <span className="kpi-value tabular-nums">{wishlistProducts.length}</span>
                  </div>
                </div>

                <div className="dash-section">
                  <h2 className="section-heading-sm">Recent Orders</h2>
                  {userOrders.length === 0 ? (
                    <div className="empty-panel">
                      <p>You have not placed an order yet.</p>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('shop')}>
                        Start Shopping
                      </button>
                    </div>
                  ) : (
                    <div className="table-scroll">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Order</th>
                            <th>Date</th>
                            <th>Payment</th>
                            <th>Status</th>
                            <th className="num">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {userOrders.slice(0, 5).map((ord) => (
                            <tr key={ord.id}>
                              <td>
                                <button
                                  type="button"
                                  className="inline-text-btn mono-text"
                                  onClick={() => {
                                    setTrackQuery(ord.trackingCode);
                                    setTab('tracking');
                                  }}
                                >
                                  {ord.orderNumber}
                                </button>
                              </td>
                              <td className="tabular-nums">{new Date(ord.createdAt).toLocaleDateString()}</td>
                              <td>{ord.paymentMethodName}</td>
                              <td className="status-text">{ord.status}</td>
                              <td className="num tabular-nums">{formatCurrency(ord.total)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'orders' && (
              <div>
                <h1 className="dash-title">Order History</h1>
                {userOrders.length === 0 ? (
                  <div className="empty-panel">
                    <p>No orders yet. Once you checkout, your orders appear here.</p>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('shop')}>
                      Browse Shop
                    </button>
                  </div>
                ) : (
                  <div className="table-scroll">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Tracking</th>
                          <th>Items</th>
                          <th>Courier</th>
                          <th>Status</th>
                          <th className="num">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {userOrders.map((ord) => (
                          <tr key={ord.id}>
                            <td className="mono-text">{ord.orderNumber}</td>
                            <td>
                              <button
                                type="button"
                                className="inline-text-btn mono-text"
                                onClick={() => {
                                  setTrackQuery(ord.trackingCode);
                                  setTab('tracking');
                                }}
                              >
                                {ord.trackingCode}
                              </button>
                            </td>
                            <td className="tabular-nums">
                              {ord.items.reduce((s, i) => s + i.qty, 0)} item(s)
                            </td>
                            <td>{ord.deliveryPartnerName}</td>
                            <td className="status-text">{ord.status}</td>
                            <td className="num tabular-nums">{formatCurrency(ord.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === 'tracking' && (() => {
              const displayTracked = currentUser ? trackedOrder : publicTracked;
              return (
              <div>
                <h1 className="dash-title">Order Tracking</h1>
                <div className="tracking-search-bar">
                  <Search size={16} className="search-icon" />
                  <input
                    type="text"
                    className="field-input shop-search-input"
                    value={trackQuery}
                    onChange={(e) => setTrackQuery(e.target.value)}
                    placeholder="Search by Order # (MF-1041) or Tracking Code (TRK-882410)"
                  />
                </div>

                {!displayTracked ? (
                  <div className="empty-panel">
                    <h3>Order not found</h3>
                    <p>Check the tracking code or order number and try again.</p>
                  </div>
                ) : (
                  <div className="tracking-card">
                    <div className="tracking-card-head">
                      <div>
                        <div className="mono-text tracking-code">{displayTracked.orderNumber} · {displayTracked.trackingCode}</div>
                        <div className="muted-caption">
                          {displayTracked.deliveryPartnerName} · {displayTracked.paymentMethodName}
                        </div>
                      </div>
                      <span className="tracking-status-label">
                        {displayTracked.status}
                      </span>
                    </div>

                    <div className="tracking-steps">
                      {TRACKING_STEPS.map((step, idx) => {
                        const activeIdx = TRACKING_STEPS.indexOf(displayTracked.status);
                        const done = activeIdx >= idx;
                        return (
                          <div key={step} className={`tracking-step${done ? ' is-done' : ''}`}>
                            <div className="tracking-step-line" />
                            <span className="tracking-step-label">{step}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="tracking-timeline">
                      {displayTracked.timeline.map((ev, i) => (
                        <div key={`${ev.timestamp}-${i}`} className="timeline-row">
                          <span className="mono-text muted-caption">
                            {new Date(ev.timestamp).toLocaleString()}
                          </span>
                          <span className="timeline-note">
                            <strong>{ev.status}</strong> — {ev.note}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              );
            })()}

            {tab === 'wishlist' && (
              <div>
                <h1 className="dash-title">Wishlist</h1>
                {wishlistProducts.length === 0 ? (
                  <div className="empty-panel">
                    <p>Your wishlist is empty. Tap the heart icon on any product to save it here.</p>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('shop')}>
                      Explore Shop
                    </button>
                  </div>
                ) : (
                  <div className="product-grid-2">
                    {wishlistProducts.map((p) => {
                      const defFinish = p.finishes[0];
                      const defSize = p.sizes[0];
                      return (
                        <div key={p.id} className="wish-item-card">
                          <img src={p.image} alt={p.name} className="wish-thumb" referrerPolicy="no-referrer" />
                          <div className="wish-info">
                            <button
                              type="button"
                              className="product-card-title"
                              onClick={() => navigate('product', { slug: p.slug })}
                            >
                              {p.name}
                            </button>
                            <div className="tabular-nums muted-caption">{formatCurrency(p.price)}</div>
                            <div className="wish-actions">
                              <button
                                type="button"
                                className="btn btn-primary btn-xs"
                                onClick={() =>
                                  addToBag({
                                    productId: p.id,
                                    slug: p.slug,
                                    name: p.name,
                                    image: p.image,
                                    finishId: defFinish?.id ?? 'sage',
                                    finishName: defFinish?.name ?? 'Standard',
                                    sizeLabel: defSize?.label ?? 'Standard',
                                    price: defSize?.price ?? p.price,
                                    cost: defSize?.cost ?? p.cost,
                                    qty: 1,
                                  })
                                }
                              >
                                Move to Bag
                              </button>
                              <button
                                type="button"
                                className="icon-btn"
                                aria-label="Remove from wishlist"
                                onClick={() => toggleWishlist(p.id)}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {tab === 'profile' && currentUser && (
              <div className="profile-sections">
                <form className="surface-section" onSubmit={handleSaveProfile}>
                  <h1 className="dash-title">Profile &amp; Address</h1>
                  <div className="form-row-2">
                    <div className="field-group">
                      <label className="field-label">Full Name</label>
                      <input type="text" className="field-input" value={name} onChange={(e) => setName(e.target.value)} required />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Email Address</label>
                      <input type="email" className="field-input" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    </div>
                  </div>
                  <div className="field-group">
                    <label className="field-label">Phone Number</label>
                    <input type="tel" className="field-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Street Address</label>
                    <input type="text" className="field-input" value={address} onChange={(e) => setAddress(e.target.value)} />
                  </div>
                  <div className="form-row-3">
                    <div className="field-group">
                      <label className="field-label">City</label>
                      <input type="text" className="field-input" value={city} onChange={(e) => setCity(e.target.value)} />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Postal Code</label>
                      <input type="text" className="field-input" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Country</label>
                      <input type="text" className="field-input" value={country} onChange={(e) => setCountry(e.target.value)} />
                    </div>
                  </div>

                  {profileErr && <div className="inline-error">{profileErr}</div>}
                  {profileMsg && (
                    <div className="inline-success">
                      <CheckCircle2 size={14} /> {profileMsg}
                    </div>
                  )}
                  <button type="submit" className="btn btn-primary btn-sm">
                    Save Changes
                  </button>
                </form>

                <form className="surface-section" onSubmit={handlePasswordChange}>
                  <h2 className="section-heading-sm">Change Password</h2>
                  <div className="form-row-2">
                    <div className="field-group">
                      <label className="field-label">Current Password</label>
                      <input
                        type="password"
                        className="field-input"
                        required
                        value={curPwd}
                        onChange={(e) => setCurPwd(e.target.value)}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">New Password</label>
                      <input
                        type="password"
                        className="field-input"
                        required
                        minLength={6}
                        value={nextPwd}
                        onChange={(e) => setNextPwd(e.target.value)}
                      />
                    </div>
                  </div>
                  {pwdErr && <div className="inline-error">{pwdErr}</div>}
                  {pwdMsg && (
                    <div className="inline-success">
                      <CheckCircle2 size={14} /> {pwdMsg}
                    </div>
                  )}
                  <button type="submit" className="btn btn-ghost btn-sm">
                    Update Password
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
