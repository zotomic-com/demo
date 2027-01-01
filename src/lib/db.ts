import type { SupabaseClient } from '@supabase/supabase-js';
import {
  INITIAL_DELIVERY_PARTNERS,
  INITIAL_FOOTER_CMS,
  INITIAL_HEADER_CMS,
  INITIAL_LANDING_CMS,
  INITIAL_PAYMENT_GATEWAYS,
  INITIAL_TRACKING,
} from '../data/seed';
import type {
  DeliveryPartner,
  FooterCMS,
  HeaderCMS,
  LandingCMS,
  Order,
  OrderStatus,
  OrderTimelineEvent,
  PaymentGatewayConfig,
  Product,
  ProductComment,
  Review,
  TrackingConfig,
  TrackingEventLog,
} from '../types/store';

type Row = Record<string, unknown>;

export const toNumber = (value: unknown): number => {
  const n = typeof value === 'number' ? value : Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
};

export const toText = (value: unknown): string =>
  typeof value === 'string' ? value : value == null ? '' : String(value);

const asArray = <T,>(value: unknown, fallback: T[] = []): T[] =>
  Array.isArray(value) ? (value as T[]) : fallback;

// ---------------------------------------------------------------------------
// Row -> frontend type mappers
// ---------------------------------------------------------------------------

export function mapProductRow(row: Row): Product {
  return {
    id: toText(row.id),
    slug: toText(row.slug),
    name: toText(row.name),
    category: toText(row.category),
    sku: toText(row.sku),
    price: toNumber(row.price),
    cost: toNumber(row.cost),
    stock: toNumber(row.stock),
    shortDescription: toText(row.short_description),
    description: toText(row.description),
    image: toText(row.image),
    gallery: asArray<string>(row.gallery),
    finishes: asArray<Product['finishes'][number]>(row.finishes),
    sizes: asArray<Product['sizes'][number]>(row.sizes),
    specs: asArray<{ key: string; value: string }>(row.specs),
    featured: Boolean(row.featured),
    published: Boolean(row.published),
    createdAt: toText(row.created_at),
  };
}

export function productToRow(product: Product): Row {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    category: product.category,
    sku: product.sku,
    price: product.price,
    cost: product.cost,
    stock: product.stock,
    short_description: product.shortDescription,
    description: product.description,
    image: product.image,
    gallery: product.gallery,
    finishes: product.finishes,
    sizes: product.sizes,
    specs: product.specs,
    featured: product.featured,
    published: product.published,
    created_at: product.createdAt,
  };
}

export function productPatchToRow(patch: Partial<Product>): Row {
  const row: Row = {};
  if (patch.slug !== undefined) row.slug = patch.slug;
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.category !== undefined) row.category = patch.category;
  if (patch.sku !== undefined) row.sku = patch.sku;
  if (patch.price !== undefined) row.price = patch.price;
  if (patch.cost !== undefined) row.cost = patch.cost;
  if (patch.stock !== undefined) row.stock = patch.stock;
  if (patch.shortDescription !== undefined) row.short_description = patch.shortDescription;
  if (patch.description !== undefined) row.description = patch.description;
  if (patch.image !== undefined) row.image = patch.image;
  if (patch.gallery !== undefined) row.gallery = patch.gallery;
  if (patch.finishes !== undefined) row.finishes = patch.finishes;
  if (patch.sizes !== undefined) row.sizes = patch.sizes;
  if (patch.specs !== undefined) row.specs = patch.specs;
  if (patch.featured !== undefined) row.featured = patch.featured;
  if (patch.published !== undefined) row.published = patch.published;
  return row;
}

export function mapReviewRow(row: Row): Review {
  return {
    id: toText(row.id),
    productId: toText(row.product_id),
    userId: row.user_id ? toText(row.user_id) : undefined,
    authorName: toText(row.author_name),
    rating: toNumber(row.rating),
    title: toText(row.title),
    body: toText(row.body),
    verifiedPurchase: Boolean(row.verified_purchase),
    helpfulCount: toNumber(row.helpful_count),
    createdAt: toText(row.created_at),
  };
}

export function mapCommentRow(row: Row): ProductComment {
  return {
    id: toText(row.id),
    productId: toText(row.product_id),
    authorName: toText(row.author_name),
    isAdmin: Boolean(row.is_admin),
    body: toText(row.body),
    parentId: row.parent_id ? toText(row.parent_id) : null,
    createdAt: toText(row.created_at),
  };
}

export function mapGatewayRow(row: Row): PaymentGatewayConfig {
  return {
    id: toText(row.id) as PaymentGatewayConfig['id'],
    name: toText(row.name),
    description: toText(row.description),
    published: Boolean(row.published),
    mode: toText(row.mode) === 'live' ? 'live' : 'sandbox',
    accountLabel: toText(row.account_label),
    accountValue: toText(row.account_value),
    instructions: toText(row.instructions),
    extraFee: toNumber(row.extra_fee),
    requiresTrxId: Boolean(row.requires_trx_id),
  };
}

export function gatewayPatchToRow(patch: Partial<PaymentGatewayConfig>): Row {
  const row: Row = {};
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.description !== undefined) row.description = patch.description;
  if (patch.published !== undefined) row.published = patch.published;
  if (patch.mode !== undefined) row.mode = patch.mode;
  if (patch.accountLabel !== undefined) row.account_label = patch.accountLabel;
  if (patch.accountValue !== undefined) row.account_value = patch.accountValue;
  if (patch.instructions !== undefined) row.instructions = patch.instructions;
  if (patch.extraFee !== undefined) row.extra_fee = patch.extraFee;
  if (patch.requiresTrxId !== undefined) row.requires_trx_id = patch.requiresTrxId;
  return row;
}

export function mapDeliveryRow(row: Row): DeliveryPartner {
  return {
    id: toText(row.id),
    name: toText(row.name),
    fee: toNumber(row.fee),
    eta: toText(row.eta),
    coverage: toText(row.coverage),
    trackingUrlTemplate: toText(row.tracking_url_template),
    active: Boolean(row.active),
  };
}

export function deliveryToRow(partner: DeliveryPartner): Row {
  return {
    id: partner.id,
    name: partner.name,
    fee: partner.fee,
    eta: partner.eta,
    coverage: partner.coverage,
    tracking_url_template: partner.trackingUrlTemplate,
    active: partner.active,
  };
}

export function deliveryPatchToRow(patch: Partial<DeliveryPartner>): Row {
  const row: Row = {};
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.fee !== undefined) row.fee = patch.fee;
  if (patch.eta !== undefined) row.eta = patch.eta;
  if (patch.coverage !== undefined) row.coverage = patch.coverage;
  if (patch.trackingUrlTemplate !== undefined) row.tracking_url_template = patch.trackingUrlTemplate;
  if (patch.active !== undefined) row.active = patch.active;
  return row;
}

export function mapOrderRow(
  row: Row,
  itemRows: Row[],
  timelineRows: Row[],
  slugByProductId: Map<string, string>
): Order {
  const status = toText(row.status) as OrderStatus;
  return {
    id: toText(row.id),
    orderNumber: toText(row.order_number),
    trackingCode: toText(row.tracking_code),
    userId: row.user_id ? toText(row.user_id) : null,
    customer: {
      name: toText(row.customer_name),
      email: toText(row.customer_email),
      phone: toText(row.customer_phone),
      address: toText(row.shipping_address),
      city: toText(row.shipping_city),
      postalCode: toText(row.shipping_postal_code),
      country: toText(row.shipping_country),
      notes: toText(row.notes),
    },
    items: itemRows.map((item) => {
      const productId = item.product_id ? toText(item.product_id) : '';
      return {
        productId,
        slug: slugByProductId.get(productId) ?? '',
        name: toText(item.name),
        image: toText(item.image),
        finishId: toText(item.finish_id),
        finishName: toText(item.finish_name),
        sizeLabel: toText(item.size_label),
        price: toNumber(item.unit_price),
        cost: toNumber(item.unit_cost),
        qty: toNumber(item.qty),
      };
    }),
    subtotal: toNumber(row.subtotal),
    deliveryFee: toNumber(row.delivery_fee),
    paymentFee: toNumber(row.payment_fee),
    total: toNumber(row.total),
    totalCost: toNumber(row.total_cost),
    paymentMethod: toText(row.payment_method) as Order['paymentMethod'],
    paymentMethodName: toText(row.payment_method_name),
    paymentReference: toText(row.payment_reference) || undefined,
    deliveryPartnerId: row.delivery_partner_id ? toText(row.delivery_partner_id) : '',
    deliveryPartnerName: toText(row.delivery_partner_name),
    status,
    timeline: timelineRows.map(
      (ev): OrderTimelineEvent => ({
        status: toText(ev.status) as OrderStatus,
        note: toText(ev.note),
        timestamp: toText(ev.created_at),
      })
    ),
    createdAt: toText(row.created_at),
    updatedAt: toText(row.updated_at),
  };
}

export function mapTrackingLogRow(row: Row): TrackingEventLog {
  return {
    id: toText(row.id),
    channel: toText(row.channel) as TrackingEventLog['channel'],
    eventName: toText(row.event_name),
    detail: toText(row.detail),
    timestamp: toText(row.created_at),
  };
}

// ---------------------------------------------------------------------------
// JSONB settings merging (tolerates missing keys from older rows)
// ---------------------------------------------------------------------------

export function mergeLandingCms(raw: unknown): LandingCMS {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<LandingCMS>;
  return {
    ...INITIAL_LANDING_CMS,
    ...r,
    showcaseSlides: Array.isArray(r.showcaseSlides)
      ? r.showcaseSlides
      : INITIAL_LANDING_CMS.showcaseSlides,
    bentoTiles: Array.isArray(r.bentoTiles) ? r.bentoTiles : INITIAL_LANDING_CMS.bentoTiles,
    orderSpecs: Array.isArray(r.orderSpecs) ? r.orderSpecs : INITIAL_LANDING_CMS.orderSpecs,
  };
}

export function sanitizePublicMenus(headerCms: HeaderCMS, footerCms: FooterCMS) {
  return {
    headerCms: {
      ...headerCms,
      menuItems: (headerCms.menuItems ?? []).filter((item) => item.target !== 'admin'),
    },
    footerCms: {
      ...footerCms,
      links: (footerCms.links ?? []).filter((link) => link.target !== 'admin'),
    },
  };
}

export function mergeHeaderCms(raw: unknown): HeaderCMS {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<HeaderCMS>;
  return {
    ...INITIAL_HEADER_CMS,
    ...r,
    menuItems: Array.isArray(r.menuItems) ? r.menuItems : INITIAL_HEADER_CMS.menuItems,
  };
}

export function mergeFooterCms(raw: unknown): FooterCMS {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<FooterCMS>;
  return {
    ...INITIAL_FOOTER_CMS,
    ...r,
    links: Array.isArray(r.links) ? r.links : INITIAL_FOOTER_CMS.links,
    socialLinks: Array.isArray(r.socialLinks) ? r.socialLinks : INITIAL_FOOTER_CMS.socialLinks,
  };
}

export function mergeTrackingConfig(raw: unknown): TrackingConfig {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<TrackingConfig>;
  return {
    ...INITIAL_TRACKING,
    ...r,
    fbEvents: { ...INITIAL_TRACKING.fbEvents, ...(r.fbEvents ?? {}) },
    tiktokEvents: { ...INITIAL_TRACKING.tiktokEvents, ...(r.tiktokEvents ?? {}) },
  };
}

// ---------------------------------------------------------------------------
// Full store snapshot loader (Supabase is the single source of truth)
// ---------------------------------------------------------------------------

export interface StoreDataSnapshot {
  products: Product[];
  reviews: Review[];
  comments: ProductComment[];
  orders: Order[];
  paymentGateways: PaymentGatewayConfig[];
  deliveryPartners: DeliveryPartner[];
  landingCms: LandingCMS;
  headerCms: HeaderCMS;
  footerCms: FooterCMS;
  tracking: TrackingConfig;
  trackingLogs: TrackingEventLog[];
}

export async function loadStoreData(
  client: SupabaseClient,
  opts: { isAdmin: boolean; userId: string | null }
): Promise<StoreDataSnapshot> {
  const noRows = Promise.resolve({ data: [] as Row[], error: null });

  const [productsRes, settingsRes, gatewaysRes, deliveryRes, reviewsRes, commentsRes, ordersRes, logsRes] =
    await Promise.all([
      opts.isAdmin
        ? client.from('products').select('*').order('created_at', { ascending: true })
        : client.from('catalog_public').select('*').order('created_at', { ascending: true }),
      client.from('site_settings').select('key, value'),
      client.from('payment_gateways').select('*').order('id', { ascending: true }),
      client.from('delivery_partners').select('*').order('created_at', { ascending: true }),
      client.from('reviews').select('*').order('created_at', { ascending: false }),
      client.from('product_comments').select('*').order('created_at', { ascending: true }),
      opts.userId
        ? client.from('orders').select('*').order('created_at', { ascending: false })
        : noRows,
      opts.isAdmin
        ? client.from('tracking_logs').select('*').order('created_at', { ascending: false }).limit(60)
        : noRows,
    ]);

  const products = productsRes.error
    ? []
    : ((productsRes.data ?? []) as Row[]).map(mapProductRow);

  const orders: Order[] = [];
  if (!ordersRes.error && Array.isArray(ordersRes.data) && ordersRes.data.length > 0) {
    const orderRows = ordersRes.data as Row[];
    const orderIds = orderRows.map((o) => toText(o.id)).filter(Boolean);
    const [itemsRes, timelineRes] = await Promise.all([
      client.from('order_items').select('*').in('order_id', orderIds),
      client.from('order_timeline').select('*').in('order_id', orderIds).order('created_at', { ascending: true }),
    ]);
    const itemsByOrder = new Map<string, Row[]>();
    for (const row of ((itemsRes.data ?? []) as Row[])) {
      const key = toText(row.order_id);
      itemsByOrder.set(key, [...(itemsByOrder.get(key) ?? []), row]);
    }
    const timelineByOrder = new Map<string, Row[]>();
    for (const row of ((timelineRes.data ?? []) as Row[])) {
      const key = toText(row.order_id);
      timelineByOrder.set(key, [...(timelineByOrder.get(key) ?? []), row]);
    }
    const slugByProductId = new Map(products.map((p) => [p.id, p.slug]));
    for (const row of orderRows) {
      const id = toText(row.id);
      orders.push(
        mapOrderRow(row, itemsByOrder.get(id) ?? [], timelineByOrder.get(id) ?? [], slugByProductId)
      );
    }
  }

  const settings = new Map<string, unknown>();
  if (!settingsRes.error) {
    for (const row of ((settingsRes.data ?? []) as Row[])) {
      settings.set(toText(row.key), row.value);
    }
  }

  return {
    products,
    reviews: reviewsRes.error ? [] : ((reviewsRes.data ?? []) as Row[]).map(mapReviewRow),
    comments: commentsRes.error ? [] : ((commentsRes.data ?? []) as Row[]).map(mapCommentRow),
    orders,
    paymentGateways: gatewaysRes.error
      ? INITIAL_PAYMENT_GATEWAYS
      : ((gatewaysRes.data ?? []) as Row[]).map(mapGatewayRow),
    deliveryPartners: deliveryRes.error
      ? INITIAL_DELIVERY_PARTNERS
      : ((deliveryRes.data ?? []) as Row[]).map(mapDeliveryRow),
    ...(() => {
      const cleaned = sanitizePublicMenus(
        mergeHeaderCms(settings.get('header_cms')),
        mergeFooterCms(settings.get('footer_cms'))
      );
      return {
        landingCms: mergeLandingCms(settings.get('landing_cms')),
        headerCms: cleaned.headerCms,
        footerCms: cleaned.footerCms,
        tracking: mergeTrackingConfig(settings.get('tracking_config')),
      };
    })(),
    trackingLogs: logsRes.error ? [] : ((logsRes.data ?? []) as Row[]).map(mapTrackingLogRow),
  };
}
