import {
  BarChart3,
  CreditCard,
  Eye,
  EyeOff,
  Globe,
  Layout,
  Menu,
  Package,
  PanelBottom,
  Pencil,
  Plus,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { ImageField } from '../components/ImageField';
import { AdminCmsTab } from '../components/admin/AdminCmsTab';
import { AdminTrackingTab } from '../components/admin/AdminTrackingTab';
import { useStore } from '../context/StoreContext';
import { formatCurrency } from '../lib/crypto';
import type { DeliveryPartner, Order, OrderStatus, Product } from '../types/store';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'payments'
  | 'delivery'
  | 'cms-landing'
  | 'cms-header'
  | 'cms-footer'
  | 'tracking';

const ORDER_STATUSES: OrderStatus[] = [
  'new',
  'pending',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export function AdminDashboard() {
  const {
    state,
    currentUser,
    navigate,
    addProduct,
    updateProduct,
    deleteProduct,
    updateOrder,
    updatePaymentGateway,
    addDeliveryPartner,
    updateDeliveryPartner,
    deleteDeliveryPartner,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Product modal editor
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState('Bottles');
  const [pSku, setPSku] = useState('');
  const [pPrice, setPPrice] = useState(48);
  const [pCost, setPCost] = useState(19);
  const [pStock, setPStock] = useState(25);
  const [pShortDesc, setPShortDesc] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pImages, setPImages] = useState<string[]>(['']);
  const [pPublished, setPPublished] = useState(true);
  const [productError, setProductError] = useState('');

  // Delivery partner quick add
  const [dpName, setDpName] = useState('');
  const [dpFee, setDpFee] = useState(5);
  const [dpEta, setDpEta] = useState('2–4 business days');
  const [dpCoverage, setDpCoverage] = useState('Nationwide');

  const metrics = useMemo(() => {
    const validOrders = state.orders.filter((o) => o.status !== 'cancelled');
    const revenue = validOrders.reduce((s, o) => s + o.total, 0);
    const cost = validOrders.reduce((s, o) => s + o.totalCost, 0);
    const profit = revenue - cost;
    const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;
    const newCount = state.orders.filter((o) => o.status === 'new').length;
    const pendingCount = state.orders.filter((o) => o.status === 'pending' || o.status === 'processing').length;
    const deliveredCount = state.orders.filter((o) => o.status === 'delivered').length;
    const totalStockUnits = state.products.reduce((s, p) => s + p.stock, 0);
    const lowStock = state.products.filter((p) => p.stock <= 10);
    return {
      revenue,
      cost,
      profit,
      margin,
      newCount,
      pendingCount,
      deliveredCount,
      totalStockUnits,
      lowStock,
    };
  }, [state.orders, state.products]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return state.orders.filter((o) => {
      const statusOk = orderFilter === 'all' || o.status === orderFilter;
      const searchOk =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.trackingCode.toLowerCase().includes(q) ||
        o.customer.name.toLowerCase().includes(q) ||
        o.customer.phone.toLowerCase().includes(q);
      return statusOk && searchOk;
    });
  }, [state.orders, orderFilter, orderSearch]);

  // Enforce strict role gate: only authenticated admins may view or operate the dashboard
  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <section className="page-shell">
        <div className="container narrow-container empty-panel">
          <h1>Access restricted</h1>
          <p>Please sign in with an authorized account to continue.</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('auth')}>
            Sign In
          </button>
        </div>
      </section>
    );
  }

  const openNewProduct = () => {
    setEditingProductId(null);
    setPName('');
    setPCategory('Bottles');
    setPSku(`MF-${Math.floor(100 + Math.random() * 900)}`);
    setPPrice(48);
    setPCost(18);
    setPStock(20);
    setPShortDesc('');
    setPDesc('');
    setPImages(['']);
    setPPublished(true);
    setProductError('');
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setPName(p.name);
    setPCategory(p.category);
    setPSku(p.sku);
    setPPrice(p.price);
    setPCost(p.cost);
    setPStock(p.stock);
    setPShortDesc(p.shortDescription);
    setPDesc(p.description);
    const images = [...p.gallery].map((img) => img.trim()).filter(Boolean);
    if (p.image.trim()) {
      const existingIdx = images.indexOf(p.image.trim());
      if (existingIdx > 0) images.splice(existingIdx, 1);
      if (existingIdx !== 0) images.unshift(p.image.trim());
    }
    setPImages(images.length > 0 ? images : ['']);
    setPPublished(p.published);
    setProductError('');
    setProductModalOpen(true);
  };

  const updateProductImage = (index: number, url: string) => {
    setPImages((prev) => prev.map((img, i) => (i === index ? url : img)));
  };

  const addProductImage = () => {
    setPImages((prev) => [...prev, '']);
  };

  const removeProductImage = (index: number) => {
    setPImages((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length > 0 ? next : [''];
    });
  };

  const makeCoverImage = (index: number) => {
    setPImages((prev) => {
      if (index <= 0 || index >= prev.length) return prev;
      const next = [...prev];
      const [picked] = next.splice(index, 1);
      next.unshift(picked);
      return next;
    });
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    setProductError('');
    const slug = pName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const cleanedImages = Array.from(
      new Set(pImages.map((img) => img.trim()).filter(Boolean))
    );
    const mainImage = cleanedImages[0] ?? '';

    if (editingProductId) {
      const ok = await updateProduct(editingProductId, {
        name: pName.trim(),
        category: pCategory.trim(),
        sku: pSku.trim(),
        price: Number(pPrice),
        cost: Number(pCost),
        stock: Number(pStock),
        shortDescription: pShortDesc.trim(),
        description: pDesc.trim(),
        image: mainImage,
        gallery: cleanedImages,
        published: pPublished,
      });
      if (!ok) {
        setProductError('Could not save the product. Check that the SKU and slug are unique.');
        return;
      }
    } else {
      const created = await addProduct({
        slug: slug || `product-${Date.now()}`,
        name: pName.trim(),
        category: pCategory.trim() || 'Bottles',
        sku: pSku.trim() || `MF-${Date.now().toString().slice(-4)}`,
        price: Number(pPrice),
        cost: Number(pCost),
        stock: Number(pStock),
        shortDescription: pShortDesc.trim() || 'Double-wall insulated stainless gear.',
        description: pDesc.trim() || pShortDesc.trim() || 'Built for trail days and everyday carry.',
        image: mainImage,
        gallery: cleanedImages,
        finishes: [
          { id: 'sage', name: 'Alpine Sage', hex: '#48634B' },
          { id: 'basalt', name: 'Basalt Black', hex: '#222624' },
        ],
        sizes: [
          { label: 'Standard', price: Number(pPrice), cost: Number(pCost), scale: 1.0, heightCm: 24, diameterCm: 8, weightG: 420, cupHolderFit: true },
        ],
        specs: [
          { key: 'Material', value: '18/8 Stainless Steel' },
          { key: 'Warranty', value: 'Lifetime replacement' },
        ],
        featured: false,
        published: pPublished,
      });
      if (!created) {
        setProductError('Could not create the product. Check that the SKU and slug are unique.');
        return;
      }
    }
    setProductModalOpen(false);
  };

  const handleAddDelivery = (e: FormEvent) => {
    e.preventDefault();
    if (!dpName.trim()) return;
    addDeliveryPartner({
      name: dpName.trim(),
      fee: Number(dpFee),
      eta: dpEta.trim() || '2–4 business days',
      coverage: dpCoverage.trim() || 'Nationwide',
      trackingUrlTemplate: '',
      active: true,
    });
    setDpName('');
    setDpFee(5);
  };

  // Build simple inline SVG revenue/cost chart data from orders
  const chartOrders = state.orders.slice(0, 6).reverse();
  const maxBar = Math.max(100, ...chartOrders.map((o) => o.total));

  return (
    <section className="page-shell">
      <div className="container">
        <div className="dash-layout admin-layout">
          <aside className="dash-sidebar">
            <div className="dash-user-head">
              <div className="dash-user-name">Store Admin</div>
              <div className="muted-caption">Inventory · Orders · CMS</div>
            </div>

            <nav className="dash-nav" aria-label="Admin sections">
              <button
                type="button"
                className={`dash-nav-btn${tab === 'overview' ? ' is-active' : ''}`}
                onClick={() => setTab('overview')}
              >
                <BarChart3 size={16} /> Overview
              </button>
              <button
                type="button"
                className={`dash-nav-btn${tab === 'orders' ? ' is-active' : ''}`}
                onClick={() => setTab('orders')}
              >
                <ShoppingCart size={16} /> Orders ({state.orders.length})
              </button>
              <button
                type="button"
                className={`dash-nav-btn${tab === 'products' ? ' is-active' : ''}`}
                onClick={() => setTab('products')}
              >
                <Package size={16} /> Products ({state.products.length})
              </button>
              <button
                type="button"
                className={`dash-nav-btn${tab === 'payments' ? ' is-active' : ''}`}
                onClick={() => setTab('payments')}
              >
                <CreditCard size={16} /> Payment Gateways
              </button>
              <button
                type="button"
                className={`dash-nav-btn${tab === 'delivery' ? ' is-active' : ''}`}
                onClick={() => setTab('delivery')}
              >
                <Truck size={16} /> Delivery Partners
              </button>
              <div className="dash-nav-divider">Site Content</div>
              <button
                type="button"
                className={`dash-nav-btn${tab === 'cms-landing' ? ' is-active' : ''}`}
                onClick={() => setTab('cms-landing')}
              >
                <Layout size={16} /> Landing Page CMS
              </button>
              <button
                type="button"
                className={`dash-nav-btn${tab === 'cms-header' ? ' is-active' : ''}`}
                onClick={() => setTab('cms-header')}
              >
                <Menu size={16} /> Header &amp; Logo
              </button>
              <button
                type="button"
                className={`dash-nav-btn${tab === 'cms-footer' ? ' is-active' : ''}`}
                onClick={() => setTab('cms-footer')}
              >
                <PanelBottom size={16} /> Footer &amp; Socials
              </button>
              <button
                type="button"
                className={`dash-nav-btn${tab === 'tracking' ? ' is-active' : ''}`}
                onClick={() => setTab('tracking')}
              >
                <Globe size={16} /> SEO &amp; Tracking
              </button>
            </nav>
          </aside>

          <div className="dash-content">
            {/* OVERVIEW */}
            {tab === 'overview' && (
              <div>
                <h1 className="dash-title">Store Overview</h1>
                <div className="kpi-grid kpi-grid-4">
                  <div className="kpi-card">
                    <span className="kpi-label">Revenue</span>
                    <span className="kpi-value tabular-nums">{formatCurrency(metrics.revenue)}</span>
                  </div>
                  <div className="kpi-card">
                    <span className="kpi-label">Cost</span>
                    <span className="kpi-value tabular-nums">{formatCurrency(metrics.cost)}</span>
                  </div>
                  <div className="kpi-card">
                    <span className="kpi-label">Net Profit</span>
                    <span className="kpi-value tabular-nums">
                      {formatCurrency(metrics.profit)}
                    </span>
                    <span className="kpi-sub tabular-nums">{metrics.margin}% margin</span>
                  </div>
                  <div className="kpi-card">
                    <span className="kpi-label">Store Stock</span>
                    <span className="kpi-value tabular-nums">{metrics.totalStockUnits} units</span>
                    <span className="kpi-sub tabular-nums">{metrics.lowStock.length} low stock</span>
                  </div>
                </div>

                <div className="kpi-grid kpi-grid-3 mt-md">
                  <div className="kpi-card">
                    <span className="kpi-label">New Orders</span>
                    <span className="kpi-value tabular-nums">{metrics.newCount}</span>
                  </div>
                  <div className="kpi-card">
                    <span className="kpi-label">Pending / Processing</span>
                    <span className="kpi-value tabular-nums">{metrics.pendingCount}</span>
                  </div>
                  <div className="kpi-card">
                    <span className="kpi-label">Delivered</span>
                    <span className="kpi-value tabular-nums">{metrics.deliveredCount}</span>
                  </div>
                </div>

                {/* Inline SVG Revenue vs Cost Chart */}
                <div className="surface-section mt-md">
                  <h2 className="section-heading-sm">Revenue vs Cost by Recent Order</h2>
                  <div className="chart-wrap">
                    <svg viewBox="0 0 600 180" className="mini-bar-chart" role="img" aria-label="Revenue vs cost chart">
                      {chartOrders.map((ord, idx) => {
                        const slot = 600 / Math.max(1, chartOrders.length);
                        const x = idx * slot + slot * 0.2;
                        const revH = Math.max(6, (ord.total / maxBar) * 125);
                        const costH = Math.max(4, (ord.totalCost / maxBar) * 125);
                        return (
                          <g key={ord.id}>
                            <rect
                              x={x}
                              y={145 - revH}
                              width={slot * 0.26}
                              height={revH}
                              rx={4}
                              fill="var(--accent)"
                            />
                            <rect
                              x={x + slot * 0.3}
                              y={145 - costH}
                              width={slot * 0.26}
                              height={costH}
                              rx={4}
                              fill="var(--border-strong)"
                            />
                            <text
                              x={x + slot * 0.28}
                              y={166}
                              textAnchor="middle"
                              fontSize="11"
                              fill="var(--text-secondary)"
                            >
                              {ord.orderNumber}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                    <div className="chart-legend">
                      <span><i className="legend-dot rev" /> Revenue</span>
                      <span><i className="legend-dot cost" /> Cost</span>
                    </div>
                  </div>
                </div>

                {metrics.lowStock.length > 0 && (
                  <div className="surface-section mt-md">
                    <h2 className="section-heading-sm">Low Stock Alerts</h2>
                    <div className="table-scroll">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Product</th>
                            <th>SKU</th>
                            <th className="num">Remaining</th>
                            <th className="num">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {metrics.lowStock.map((p) => (
                            <tr key={p.id}>
                              <td>{p.name}</td>
                              <td className="mono-text">{p.sku}</td>
                              <td className="num tabular-nums">{p.stock}</td>
                              <td className="num">
                                <button
                                  type="button"
                                  className="inline-text-btn"
                                  onClick={() => openEditProduct(p)}
                                >
                                  Restock
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ORDERS */}
            {tab === 'orders' && (
              <div>
                <div className="dash-head-row">
                  <h1 className="dash-title">Order Management</h1>
                  <input
                    type="text"
                    className="field-input admin-search"
                    placeholder="Search order #, customer, phone..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                  />
                </div>

                <div className="filter-bar">
                  {(['all', ...ORDER_STATUSES] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`filter-tab-btn${orderFilter === s ? ' is-active' : ''}`}
                      onClick={() => setOrderFilter(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>

                <div className="table-scroll mt-sm">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Customer</th>
                        <th>Payment</th>
                        <th>Status</th>
                        <th className="num">Total</th>
                        <th className="num">Profit</th>
                        <th className="num">Manage</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((ord) => (
                        <tr key={ord.id}>
                          <td>
                            <div className="mono-text">{ord.orderNumber}</div>
                            <div className="muted-caption mono-text">{ord.trackingCode}</div>
                          </td>
                          <td>
                            <div>{ord.customer.name}</div>
                            <div className="muted-caption">{ord.customer.phone}</div>
                          </td>
                          <td>
                            <div>{ord.paymentMethodName}</div>
                            {ord.paymentReference && (
                              <div className="muted-caption mono-text">{ord.paymentReference}</div>
                            )}
                          </td>
                          <td>
                            <select
                              className="field-input compact-select"
                              value={ord.status}
                              onChange={(e) =>
                                updateOrder(ord.id, { status: e.target.value as OrderStatus })
                              }
                            >
                              {ORDER_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="num tabular-nums">{formatCurrency(ord.total)}</td>
                          <td className="num tabular-nums">
                            {formatCurrency(ord.total - ord.totalCost)}
                          </td>
                          <td className="num">
                            <button
                              type="button"
                              className="inline-text-btn"
                              onClick={() => setSelectedOrder(ord)}
                            >
                              Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PRODUCTS */}
            {tab === 'products' && (
              <div>
                <div className="dash-head-row">
                  <h1 className="dash-title">Products &amp; Inventory</h1>
                  <button type="button" className="btn btn-primary btn-sm" onClick={openNewProduct}>
                    <Plus size={15} /> Add New Product
                  </button>
                </div>

                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Category</th>
                        <th className="num">Price</th>
                        <th className="num">Cost</th>
                        <th className="num">Stock</th>
                        <th>Visibility</th>
                        <th className="num">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.products.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <div className="table-product-cell">
                              {p.image ? (
                                <img src={p.image} alt={p.name} className="table-thumb" referrerPolicy="no-referrer" />
                              ) : (
                                <div className="table-thumb-placeholder" />
                              )}
                              <div>
                                <div><strong>{p.name}</strong></div>
                                <div className="muted-caption mono-text">{p.sku}</div>
                              </div>
                            </div>
                          </td>
                          <td>{p.category}</td>
                          <td className="num tabular-nums">{formatCurrency(p.price)}</td>
                          <td className="num tabular-nums">{formatCurrency(p.cost)}</td>
                          <td className="num tabular-nums">{p.stock}</td>
                          <td>
                            <button
                              type="button"
                              className={`toggle-pill-btn${p.published ? ' is-on' : ''}`}
                              onClick={() => updateProduct(p.id, { published: !p.published })}
                            >
                              {p.published ? 'Published' : 'Hidden'}
                            </button>
                          </td>
                          <td className="num">
                            <div className="row-actions end">
                              <button
                                type="button"
                                className="icon-btn-sm"
                                aria-label={`Edit ${p.name}`}
                                onClick={() => openEditProduct(p)}
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn-sm danger"
                                aria-label={`Delete ${p.name}`}
                                onClick={() => deleteProduct(p.id)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PAYMENT GATEWAYS */}
            {tab === 'payments' && (
              <div className="cms-stack">
                <div>
                  <h1 className="dash-title">Payment Gateways</h1>
                  <p className="muted-caption">
                    Hide or publish PayPal, Stripe, bKash, Nagad, and Cash on Delivery. Changes appear immediately on Checkout.
                  </p>
                </div>

                {state.paymentGateways.map((gw) => (
                  <div key={gw.id} className="surface-section">
                    <div className="section-head-split">
                      <div>
                        <h2 className="section-heading-sm">{gw.name}</h2>
                        <p className="muted-caption">{gw.description}</p>
                      </div>
                      <button
                        type="button"
                        className={`toggle-pill-btn${gw.published ? ' is-on' : ''}`}
                        onClick={() => updatePaymentGateway(gw.id, { published: !gw.published })}
                      >
                        {gw.published ? <Eye size={14} /> : <EyeOff size={14} />}
                        {gw.published ? 'Published' : 'Hidden'}
                      </button>
                    </div>

                    <div className="form-row-3 mt-sm">
                      <div className="field-group">
                        <label className="field-label">{gw.accountLabel}</label>
                        <input
                          type="text"
                          className="field-input mono-text"
                          value={gw.accountValue}
                          onChange={(e) =>
                            updatePaymentGateway(gw.id, { accountValue: e.target.value })
                          }
                        />
                      </div>
                      <div className="field-group">
                        <label className="field-label">Extra Fee ($)</label>
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          className="field-input tabular-nums"
                          value={gw.extraFee}
                          onChange={(e) =>
                            updatePaymentGateway(gw.id, { extraFee: Number(e.target.value) })
                          }
                        />
                      </div>
                      <div className="field-group">
                        <label className="field-label">Mode</label>
                        <select
                          className="field-input"
                          value={gw.mode}
                          onChange={(e) =>
                            updatePaymentGateway(gw.id, {
                              mode: e.target.value as 'sandbox' | 'live',
                            })
                          }
                        >
                          <option value="sandbox">Sandbox / Demo</option>
                          <option value="live">Live</option>
                        </select>
                      </div>
                    </div>

                    <div className="field-group">
                      <label className="field-label">Checkout Instructions</label>
                      <input
                        type="text"
                        className="field-input"
                        value={gw.instructions}
                        onChange={(e) =>
                          updatePaymentGateway(gw.id, { instructions: e.target.value })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* DELIVERY PARTNERS */}
            {tab === 'delivery' && (
              <div className="cms-stack">
                <div>
                  <h1 className="dash-title">Delivery Partners</h1>
                  <p className="muted-caption">
                    Configure shipping couriers, fees, and estimated delivery windows displayed on Checkout.
                  </p>
                </div>

                <form className="surface-section" onSubmit={handleAddDelivery}>
                  <h2 className="section-heading-sm">Add Delivery Partner</h2>
                  <div className="form-row-4">
                    <div className="field-group">
                      <label className="field-label">Courier Name</label>
                      <input
                        type="text"
                        className="field-input"
                        required
                        value={dpName}
                        onChange={(e) => setDpName(e.target.value)}
                        placeholder="RedX Express"
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Fee ($)</label>
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        className="field-input tabular-nums"
                        value={dpFee}
                        onChange={(e) => setDpFee(Number(e.target.value))}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">ETA</label>
                      <input
                        type="text"
                        className="field-input"
                        value={dpEta}
                        onChange={(e) => setDpEta(e.target.value)}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Coverage</label>
                      <input
                        type="text"
                        className="field-input"
                        value={dpCoverage}
                        onChange={(e) => setDpCoverage(e.target.value)}
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary btn-xs">
                    <Plus size={14} /> Add Partner
                  </button>
                </form>

                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Partner</th>
                        <th>ETA</th>
                        <th>Coverage</th>
                        <th className="num">Fee</th>
                        <th>Status</th>
                        <th className="num">Remove</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.deliveryPartners.map((dp: DeliveryPartner) => (
                        <tr key={dp.id}>
                          <td>
                            <input
                              type="text"
                              className="field-input compact-input"
                              value={dp.name}
                              onChange={(e) => updateDeliveryPartner(dp.id, { name: e.target.value })}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="field-input compact-input"
                              value={dp.eta}
                              onChange={(e) => updateDeliveryPartner(dp.id, { eta: e.target.value })}
                            />
                          </td>
                          <td>{dp.coverage}</td>
                          <td className="num">
                            <input
                              type="number"
                              min={0}
                              step={0.5}
                              className="field-input compact-input num-input tabular-nums"
                              value={dp.fee}
                              onChange={(e) =>
                                updateDeliveryPartner(dp.id, { fee: Number(e.target.value) })
                              }
                            />
                          </td>
                          <td>
                            <button
                              type="button"
                              className={`toggle-pill-btn${dp.active ? ' is-on' : ''}`}
                              onClick={() => updateDeliveryPartner(dp.id, { active: !dp.active })}
                            >
                              {dp.active ? 'Active' : 'Paused'}
                            </button>
                          </td>
                          <td className="num">
                            <button
                              type="button"
                              className="icon-btn-sm danger"
                              aria-label={`Delete ${dp.name}`}
                              onClick={() => deleteDeliveryPartner(dp.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'cms-landing' && <AdminCmsTab section="landing" />}
            {tab === 'cms-header' && <AdminCmsTab section="header" />}
            {tab === 'cms-footer' && <AdminCmsTab section="footer" />}
            {tab === 'tracking' && <AdminTrackingTab />}
          </div>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setProductModalOpen(false)}
        >
          <form
            className="modal-card modal-card-lg"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveProduct}
          >
            <div className="modal-header">
              <h2 className="modal-title">{editingProductId ? 'Edit Product' : 'Add New Product'}</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setProductModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="form-row-2">
              <div className="field-group">
                <label className="field-label">Product Name</label>
                <input
                  type="text"
                  className="field-input"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label">Category</label>
                <input
                  type="text"
                  className="field-input"
                  required
                  value={pCategory}
                  onChange={(e) => setPCategory(e.target.value)}
                />
              </div>
            </div>

            <div className="form-row-4">
              <div className="field-group">
                <label className="field-label">SKU</label>
                <input
                  type="text"
                  className="field-input mono-text"
                  value={pSku}
                  onChange={(e) => setPSku(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label">Price ($)</label>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  className="field-input tabular-nums"
                  value={pPrice}
                  onChange={(e) => setPPrice(Number(e.target.value))}
                />
              </div>
              <div className="field-group">
                <label className="field-label">Cost ($)</label>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  className="field-input tabular-nums"
                  value={pCost}
                  onChange={(e) => setPCost(Number(e.target.value))}
                />
              </div>
              <div className="field-group">
                <label className="field-label">Stock Qty</label>
                <input
                  type="number"
                  min={0}
                  className="field-input tabular-nums"
                  value={pStock}
                  onChange={(e) => setPStock(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="field-group">
              <label className="field-label">Short Description</label>
              <input
                type="text"
                className="field-input"
                value={pShortDesc}
                onChange={(e) => setPShortDesc(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label">Full Description</label>
              <textarea
                className="field-input field-textarea"
                rows={3}
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
              />
            </div>

            <div className="product-gallery-editor">
              <div className="product-gallery-editor-head">
                <div>
                  <label className="field-label">Product Images</label>
                  <p className="muted-caption">
                    The first image is the shop cover. Every image here appears in the product page gallery.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={addProductImage}
                >
                  <Plus size={14} strokeWidth={1.8} />
                  Add Image
                </button>
              </div>

              {pImages.map((img, idx) => (
                <div key={idx} className="product-gallery-item">
                  <div className="product-gallery-item-head">
                    <span className="product-gallery-item-title">
                      {idx === 0 ? 'Cover Image (Main)' : `Gallery Image ${idx + 1}`}
                    </span>
                    <div className="product-gallery-item-tools">
                      {idx > 0 && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={() => makeCoverImage(idx)}
                        >
                          Make Cover
                        </button>
                      )}
                      {pImages.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs btn-danger-ghost"
                          onClick={() => removeProductImage(idx)}
                        >
                          <Trash2 size={14} strokeWidth={1.8} />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <ImageField
                    value={img}
                    onChange={(url) => updateProductImage(idx, url)}
                    placeholder={
                      idx === 0
                        ? 'https://... cover image URL or upload an image'
                        : 'https://... gallery image URL or upload an image'
                    }
                    hideRemove
                  />
                </div>
              ))}
            </div>

            {productError && <div className="inline-error">{productError}</div>}

            <label className="checkbox-label mt-sm">
              <input
                type="checkbox"
                checked={pPublished}
                onChange={(e) => setPPublished(e.target.checked)}
              />
              <span>Publish immediately to Shop</span>
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setProductModalOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedOrder(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title mono-text">{selectedOrder.orderNumber}</h2>
                <p className="muted-caption">
                  {selectedOrder.customer.name} · {selectedOrder.customer.phone}
                </p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setSelectedOrder(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="receipt-grid">
              <div>
                <span className="receipt-label">Shipping Address</span>
                <strong>
                  {selectedOrder.customer.address}, {selectedOrder.customer.city}{' '}
                  {selectedOrder.customer.postalCode}
                </strong>
              </div>
              <div>
                <span className="receipt-label">Payment</span>
                <strong>
                  {selectedOrder.paymentMethodName}
                  {selectedOrder.paymentReference ? ` (${selectedOrder.paymentReference})` : ''}
                </strong>
              </div>
              <div>
                <span className="receipt-label">Tracking Code</span>
                <input
                  type="text"
                  className="field-input compact-input mono-text mt-xs"
                  defaultValue={selectedOrder.trackingCode}
                  onBlur={(e) => updateOrder(selectedOrder.id, { trackingCode: e.target.value })}
                />
              </div>
              <div>
                <span className="receipt-label">Delivery Partner</span>
                <select
                  className="field-input compact-input mt-xs"
                  value={selectedOrder.deliveryPartnerId}
                  onChange={(e) => {
                    updateOrder(selectedOrder.id, { deliveryPartnerId: e.target.value });
                    setSelectedOrder({
                      ...selectedOrder,
                      deliveryPartnerId: e.target.value,
                    });
                  }}
                >
                  {state.deliveryPartners.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="receipt-items">
              {selectedOrder.items.map((item) => (
                <div key={`${item.productId}-${item.sizeLabel}`} className="receipt-item-row">
                  <span>
                    {item.name} ({item.finishName}, {item.sizeLabel}) × {item.qty}
                  </span>
                  <span className="tabular-nums">{formatCurrency(item.price * item.qty)}</span>
                </div>
              ))}
              <div className="receipt-item-row">
                <span className="muted-caption">Estimated Cost</span>
                <span className="tabular-nums muted-caption">
                  {formatCurrency(selectedOrder.totalCost)}
                </span>
              </div>
              <div className="receipt-item-row receipt-total">
                <strong>Order Total / Profit</strong>
                <strong className="tabular-nums">
                  {formatCurrency(selectedOrder.total)} / {formatCurrency(selectedOrder.total - selectedOrder.totalCost)}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
