export type RouteName =
  | 'home'
  | 'shop'
  | 'product'
  | 'checkout'
  | 'auth'
  | 'account'
  | 'admin';

export type FinishId = 'sage' | 'basalt' | 'glacier' | string;

export interface ProductFinish {
  id: string;
  name: string;
  hex: string;
  image?: string;
}

export interface ProductSize {
  label: string;
  price: number;
  cost: number;
  scale?: number;
  heightCm?: number;
  diameterCm?: number;
  weightG?: number;
  cupHolderFit?: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  sku: string;
  price: number;
  cost: number;
  stock: number;
  shortDescription: string;
  description: string;
  image: string;
  gallery: string[];
  finishes: ProductFinish[];
  sizes: ProductSize[];
  specs: { key: string; value: string }[];
  featured: boolean;
  published: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userId?: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  verifiedPurchase: boolean;
  helpfulCount: number;
  createdAt: string;
}

export interface ProductComment {
  id: string;
  productId: string;
  authorName: string;
  isAdmin?: boolean;
  body: string;
  parentId?: string | null;
  createdAt: string;
}

export interface BagItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  finishId: string;
  finishName: string;
  sizeLabel: string;
  price: number;
  cost: number;
  qty: number;
}

export type OrderStatus =
  | 'new'
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentGatewayId = 'paypal' | 'stripe' | 'bkash' | 'nagad' | 'cod';

export interface PaymentGatewayConfig {
  id: PaymentGatewayId;
  name: string;
  description: string;
  published: boolean;
  mode: 'sandbox' | 'live';
  accountLabel: string;
  accountValue: string;
  instructions: string;
  extraFee: number;
  requiresTrxId?: boolean;
}

export interface DeliveryPartner {
  id: string;
  name: string;
  fee: number;
  eta: string;
  coverage: string;
  trackingUrlTemplate: string;
  active: boolean;
}

export interface OrderCustomer {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  notes?: string;
}

export interface OrderTimelineEvent {
  status: OrderStatus;
  note: string;
  timestamp: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  trackingCode: string;
  userId: string | null;
  customer: OrderCustomer;
  items: BagItem[];
  subtotal: number;
  deliveryFee: number;
  paymentFee: number;
  total: number;
  totalCost: number;
  paymentMethod: PaymentGatewayId;
  paymentMethodName: string;
  paymentReference?: string;
  deliveryPartnerId: string;
  deliveryPartnerName: string;
  status: OrderStatus;
  timeline: OrderTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  role: 'customer' | 'admin';
  passwordHash: string;
  salt: string;
  wishlist: string[];
  createdAt: string;
}

export interface ShowcaseSlide {
  id: string;
  src: string;
  alt: string;
  title: string;
  sub: string;
}

export interface BentoTile {
  id: string;
  title: string;
  sub: string;
  badge?: string;
  image: string;
  isSpecsCanvas?: boolean;
}

export interface LandingCMS {
  heroTitle: string;
  heroSub: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroImage: string;
  showcaseSlides: ShowcaseSlide[];
  thermalTitle: string;
  thermalSub: string;
  thermalColdLabel: string;
  thermalHotLabel: string;
  thermalColdValue: string;
  thermalColdCaption: string;
  thermalHotValue: string;
  thermalHotCaption: string;
  thermalColdImage: string;
  thermalHotImage: string;
  craftTitle: string;
  bentoTiles: BentoTile[];
  orderTitle: string;
  orderImage: string;
  orderSpecs: { key: string; value: string }[];
  orderCtaLabel: string;
}

export interface NavMenuItem {
  id: string;
  label: string;
  target: string;
  type: 'route' | 'hash' | 'external';
  visible: boolean;
}

export interface HeaderCMS {
  wordmark: string;
  logoImage: string;
  menuItems: NavMenuItem[];
}

export interface FooterLinkItem {
  id: string;
  label: string;
  target: string;
  type: 'route' | 'hash' | 'external';
}

export interface SocialLinkItem {
  id: string;
  platform: 'instagram' | 'youtube' | 'tiktok' | 'x' | 'facebook' | 'website';
  label: string;
  url: string;
}

export interface FooterCMS {
  brand: string;
  tagline: string;
  description: string;
  copyright: string;
  links: FooterLinkItem[];
  socialLinks: SocialLinkItem[];
}

export interface TrackingConfig {
  gscVerificationToken: string;
  gscDomain: string;
  sitemapPath: string;
  allowIndexing: boolean;
  gtmEnabled: boolean;
  gtmContainerId: string;
  fbPixelEnabled: boolean;
  fbPixelId: string;
  fbEvents: {
    pageView: boolean;
    viewContent: boolean;
    addToCart: boolean;
    initiateCheckout: boolean;
    purchase: boolean;
  };
  tiktokEnabled: boolean;
  tiktokPixelId: string;
  tiktokEvents: {
    pageView: boolean;
    viewContent: boolean;
    addToCart: boolean;
    initiateCheckout: boolean;
    completePayment: boolean;
  };
}

export interface TrackingEventLog {
  id: string;
  channel: 'GTM' | 'Meta Pixel' | 'TikTok Pixel';
  eventName: string;
  detail: string;
  timestamp: string;
}

export interface StoreState {
  products: Product[];
  reviews: Review[];
  comments: ProductComment[];
  orders: Order[];
  users: UserProfile[];
  paymentGateways: PaymentGatewayConfig[];
  deliveryPartners: DeliveryPartner[];
  landingCms: LandingCMS;
  headerCms: HeaderCMS;
  footerCms: FooterCMS;
  tracking: TrackingConfig;
  trackingLogs: TrackingEventLog[];
  bag: BagItem[];
}
