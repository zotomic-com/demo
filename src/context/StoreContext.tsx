import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  INITIAL_COMMENTS,
  INITIAL_DELIVERY_PARTNERS,
  INITIAL_FOOTER_CMS,
  INITIAL_HEADER_CMS,
  INITIAL_LANDING_CMS,
  INITIAL_ORDERS,
  INITIAL_PAYMENT_GATEWAYS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_TRACKING,
} from '../data/seed';
import {
  createSalt,
  generateId,
  hashPassword,
  isValidFbPixelId,
  isValidGscToken,
  isValidGtmId,
  isValidTikTokPixelId,
} from '../lib/crypto';
import { toPoliteError } from '../lib/errors';
import { checkRateLimit } from '../lib/rateLimit';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  BagItem,
  DeliveryPartner,
  FooterCMS,
  HeaderCMS,
  LandingCMS,
  Order,
  OrderCustomer,
  OrderStatus,
  PaymentGatewayConfig,
  PaymentGatewayId,
  Product,
  ProductComment,
  Review,
  RouteName,
  StoreState,
  TrackingConfig,
  TrackingEventLog,
  UserProfile,
} from '../types/store';

const STORAGE_KEY = 'material_flask_store_v1';
const SESSION_KEY = 'material_flask_session_v1';

const DEFAULT_STATE: StoreState = {
  products: INITIAL_PRODUCTS,
  reviews: INITIAL_REVIEWS,
  comments: INITIAL_COMMENTS,
  orders: INITIAL_ORDERS,
  users: [],
  paymentGateways: INITIAL_PAYMENT_GATEWAYS,
  deliveryPartners: INITIAL_DELIVERY_PARTNERS,
  landingCms: INITIAL_LANDING_CMS,
  headerCms: INITIAL_HEADER_CMS,
  footerCms: INITIAL_FOOTER_CMS,
  tracking: INITIAL_TRACKING,
  trackingLogs: [],
  bag: [],
};

function sanitizePublicMenus(headerCms: HeaderCMS, footerCms: FooterCMS) {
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

function loadInitialState(): StoreState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    const mergedHeader: HeaderCMS = { ...INITIAL_HEADER_CMS, ...(parsed.headerCms ?? {}) };
    const mergedFooter: FooterCMS = { ...INITIAL_FOOTER_CMS, ...(parsed.footerCms ?? {}) };
    const cleaned = sanitizePublicMenus(mergedHeader, mergedFooter);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      landingCms: { ...INITIAL_LANDING_CMS, ...(parsed.landingCms ?? {}) },
      headerCms: cleaned.headerCms,
      footerCms: cleaned.footerCms,
      tracking: {
        ...INITIAL_TRACKING,
        ...(parsed.tracking ?? {}),
        fbEvents: { ...INITIAL_TRACKING.fbEvents, ...(parsed.tracking?.fbEvents ?? {}) },
        tiktokEvents: { ...INITIAL_TRACKING.tiktokEvents, ...(parsed.tracking?.tiktokEvents ?? {}) },
      },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function loadInitialSessionUserId(): string | null {
  try {
    return (
      window.localStorage.getItem(SESSION_KEY) ||
      window.sessionStorage.getItem(SESSION_KEY) ||
      null
    );
  } catch {
    return null;
  }
}

export interface StoreContextValue {
  state: StoreState;
  route: RouteName;
  activeProductSlug: string;
  activeAccountTab: string;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  navigate: (route: RouteName, opts?: { slug?: string; hash?: string; accountTab?: string }) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  isSupabaseReady: boolean;

  // Auth
  currentUser: UserProfile | null;
  hasAdminAccount: boolean;
  login: (
    email: string,
    password: string,
    remember: boolean
  ) => Promise<{ ok: boolean; role?: 'customer' | 'admin'; error?: string }>;
  signup: (
    data: { name: string; email: string; phone?: string; password: string },
    remember: boolean
  ) => Promise<{ ok: boolean; role?: 'customer' | 'admin'; error?: string }>;
  logout: () => void;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; code?: string; error?: string }>;
  completePasswordReset: (email: string, code: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  updateProfile: (
    patch: Partial<
      Pick<UserProfile, 'name' | 'email' | 'phone' | 'address' | 'city' | 'postalCode' | 'country'>
    >
  ) => Promise<{ ok: boolean; error?: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;

  // Wishlist
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;

  // Bag
  addToBag: (item: BagItem, openDrawer?: boolean) => void;
  updateBagQty: (index: number, delta: number) => void;
  removeBagItem: (index: number) => void;
  clearBag: () => void;
  bagCount: number;
  bagSubtotal: number;

  // Products (Admin only)
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => Product | null;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;

  // Reviews & Comments
  addReview: (review: Omit<Review, 'id' | 'helpfulCount' | 'createdAt'>) => { ok: boolean; error?: string };
  markReviewHelpful: (reviewId: string) => void;
  addComment: (comment: Omit<ProductComment, 'id' | 'createdAt'>) => { ok: boolean; error?: string };

  // Orders
  placeOrder: (params: {
    customer: OrderCustomer;
    paymentMethod: PaymentGatewayId;
    paymentReference?: string;
    deliveryPartnerId: string;
    items?: BagItem[];
  }) => { ok: boolean; order?: Order; error?: string };
  updateOrder: (
    id: string,
    patch: { status?: OrderStatus; trackingCode?: string; deliveryPartnerId?: string; note?: string }
  ) => void;

  // Gateways & Delivery (Admin only)
  updatePaymentGateway: (id: PaymentGatewayId, patch: Partial<PaymentGatewayConfig>) => void;
  addDeliveryPartner: (partner: Omit<DeliveryPartner, 'id'>) => void;
  updateDeliveryPartner: (id: string, patch: Partial<DeliveryPartner>) => void;
  deleteDeliveryPartner: (id: string) => void;

  // CMS (Admin only)
  updateLandingCms: (patch: Partial<LandingCMS>) => void;
  resetLandingCms: () => void;
  updateHeaderCms: (patch: Partial<HeaderCMS>) => void;
  updateFooterCms: (patch: Partial<FooterCMS>) => void;

  // Tracking & SEO (Admin only)
  updateTracking: (patch: Partial<TrackingConfig>) => void;
  trackEvent: (eventName: string, detail: string) => void;
  clearTrackingLogs: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoreState>(loadInitialState);
  const [sessionUserId, setSessionUserId] = useState<string | null>(loadInitialSessionUserId);
  const [supabaseUser, setSupabaseUser] = useState<UserProfile | null>(null);
  const [route, setRoute] = useState<RouteName>('home');
  const [activeProductSlug, setActiveProductSlug] = useState<string>('material-flask');
  const [activeAccountTab, setActiveAccountTab] = useState<string>('overview');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [resetCodes, setResetCodes] = useState<Record<string, string>>({});

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues quietly
    }
  }, [state]);

  // Listen to Supabase Auth when public env vars are configured
  useEffect(() => {
    if (!supabase) return;
    let active = true;

    const loadProfile = async (userId: string, email: string) => {
      const { data, error } = await supabase!
        .from('profiles')
        .select('id, email, name, phone, address, city, postal_code, country, role, created_at')
        .eq('id', userId)
        .maybeSingle();

      if (!active || error || !data) return;

      const { data: wishRows } = await supabase!
        .from('wishlists')
        .select('product_id')
        .eq('user_id', userId);

      if (!active) return;

      setSupabaseUser({
        id: data.id,
        email: data.email || email,
        name: data.name || email.split('@')[0],
        phone: data.phone || '',
        address: data.address || '',
        city: data.city || '',
        postalCode: data.postal_code || '',
        country: data.country || '',
        role: data.role === 'admin' ? 'admin' : 'customer',
        passwordHash: '',
        salt: '',
        wishlist: (wishRows ?? []).map((w) => String(w.product_id)),
        createdAt: data.created_at || new Date().toISOString(),
      });
    };

    supabase.auth.getSession().then(({ data }) => {
      const sUser = data.session?.user;
      if (sUser) loadProfile(sUser.id, sUser.email ?? '');
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        loadProfile(session.user.id, session.user.email ?? '');
      } else {
        setSupabaseUser(null);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Safely apply SEO & verification meta tags in document.head
  useEffect(() => {
    const { gscVerificationToken, allowIndexing } = state.tracking;
    const setMeta = (name: string, content: string) => {
      let tag = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
      if (!content) {
        if (tag) tag.remove();
        return;
      }
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('name', name);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    if (gscVerificationToken && isValidGscToken(gscVerificationToken)) {
      setMeta('google-site-verification', gscVerificationToken.trim());
    } else {
      setMeta('google-site-verification', '');
    }

    setMeta('robots', allowIndexing ? 'index, follow' : 'noindex, nofollow');
  }, [state.tracking.gscVerificationToken, state.tracking.allowIndexing]);

  const currentUser = useMemo(() => {
    if (isSupabaseConfigured) return supabaseUser;
    return state.users.find((u) => u.id === sessionUserId) ?? null;
  }, [supabaseUser, state.users, sessionUserId]);

  const isAdmin = currentUser?.role === 'admin';

  const hasAdminAccount = useMemo(
    () => (isSupabaseConfigured ? true : state.users.some((u) => u.role === 'admin')),
    [state.users]
  );

  // Guard helper preventing unauthorized client-side mutations (paired with DB RLS in Supabase)
  const requireAdmin = useCallback(() => {
    if (!currentUser || currentUser.role !== 'admin') {
      return false;
    }
    return true;
  }, [currentUser]);

  const trackEvent = useCallback((eventName: string, detail: string) => {
    setState((prev) => {
      const t = prev.tracking;
      const now = new Date().toISOString();
      const newLogs: TrackingEventLog[] = [];

      if (t.gtmEnabled && isValidGtmId(t.gtmContainerId) && t.gtmContainerId) {
        newLogs.push({ id: generateId('ev'), channel: 'GTM', eventName, detail, timestamp: now });
      }
      if (t.fbPixelEnabled && isValidFbPixelId(t.fbPixelId) && t.fbPixelId) {
        const allow =
          (eventName === 'PageView' && t.fbEvents.pageView) ||
          (eventName === 'ViewContent' && t.fbEvents.viewContent) ||
          (eventName === 'AddToCart' && t.fbEvents.addToCart) ||
          (eventName === 'InitiateCheckout' && t.fbEvents.initiateCheckout) ||
          (eventName === 'Purchase' && t.fbEvents.purchase);
        if (allow) {
          newLogs.push({ id: generateId('ev'), channel: 'Meta Pixel', eventName, detail, timestamp: now });
        }
      }
      if (t.tiktokEnabled && isValidTikTokPixelId(t.tiktokPixelId) && t.tiktokPixelId) {
        const allow =
          (eventName === 'PageView' && t.tiktokEvents.pageView) ||
          (eventName === 'ViewContent' && t.tiktokEvents.viewContent) ||
          (eventName === 'AddToCart' && t.tiktokEvents.addToCart) ||
          (eventName === 'InitiateCheckout' && t.tiktokEvents.initiateCheckout) ||
          (eventName === 'Purchase' && t.tiktokEvents.completePayment);
        if (allow) {
          newLogs.push({
            id: generateId('ev'),
            channel: 'TikTok Pixel',
            eventName: eventName === 'Purchase' ? 'CompletePayment' : eventName,
            detail,
            timestamp: now,
          });
        }
      }

      if (newLogs.length === 0) return prev;
      return { ...prev, trackingLogs: [...newLogs, ...prev.trackingLogs].slice(0, 60) };
    });
  }, []);

  const navigate = useCallback(
    (nextRoute: RouteName, opts?: { slug?: string; hash?: string; accountTab?: string }) => {
      // Prevent unauthorized navigation into admin view
      if (nextRoute === 'admin' && (!currentUser || currentUser.role !== 'admin')) {
        setRoute('auth');
        setDrawerOpen(false);
        return;
      }
      if (opts?.slug) setActiveProductSlug(opts.slug);
      if (opts?.accountTab) setActiveAccountTab(opts.accountTab);
      setRoute(nextRoute);
      setDrawerOpen(false);
      trackEvent('PageView', nextRoute === 'product' ? `product/${opts?.slug ?? ''}` : nextRoute);

      if (opts?.hash && nextRoute === 'home') {
        window.setTimeout(() => {
          const target = document.querySelector(opts.hash!);
          target?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [currentUser, trackEvent]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const persistSession = (userId: string, remember: boolean) => {
    try {
      window.localStorage.removeItem(SESSION_KEY);
      window.sessionStorage.removeItem(SESSION_KEY);
      if (remember) {
        window.localStorage.setItem(SESSION_KEY, userId);
      } else {
        window.sessionStorage.setItem(SESSION_KEY, userId);
      }
    } catch {
      // Ignore storage error
    }
    setSessionUserId(userId);
  };

  const login = useCallback(
    async (email: string, password: string, remember: boolean) => {
      const limit = checkRateLimit('auth_login', 5, 60_000);
      if (!limit.allowed) {
        return { ok: false, error: `Too many sign-in attempts. Please wait ${limit.waitSeconds}s and try again.` };
      }

      const normalized = email.trim().toLowerCase();

      if (supabase) {
        try {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: normalized,
            password,
          });
          if (error || !data.user) {
            return { ok: false, error: toPoliteError(error, 'We could not sign you in. Please check your email and password.') };
          }
          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', data.user.id)
            .maybeSingle();

          const role: 'customer' | 'admin' = profile?.role === 'admin' ? 'admin' : 'customer';
          return { ok: true, role };
        } catch (err) {
          return { ok: false, error: toPoliteError(err, 'Unable to sign in right now. Please try again.') };
        }
      }

      const user = state.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user) {
        return { ok: false, error: 'We could not sign you in. Please check your email and password.' };
      }
      const computed = await hashPassword(password, user.salt);
      if (computed !== user.passwordHash) {
        return { ok: false, error: 'We could not sign you in. Please check your email and password.' };
      }
      persistSession(user.id, remember);
      return { ok: true, role: user.role };
    },
    [state.users]
  );

  const signup = useCallback(
    async (
      data: { name: string; email: string; phone?: string; password: string },
      remember: boolean
    ) => {
      const limit = checkRateLimit('auth_signup', 4, 120_000);
      if (!limit.allowed) {
        return { ok: false, error: `Too many requests. Please wait ${limit.waitSeconds}s and try again.` };
      }

      const normalized = data.email.trim().toLowerCase();
      if (!normalized || !normalized.includes('@')) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (data.password.length < 6) {
        return { ok: false, error: 'Please choose a password with at least 6 characters.' };
      }

      if (supabase) {
        try {
          const { data: created, error } = await supabase.auth.signUp({
            email: normalized,
            password: data.password,
            options: { data: { name: data.name.trim() } },
          });
          if (error || !created.user) {
            return { ok: false, error: toPoliteError(error, 'We could not create your account right now. Please try again.') };
          }
          return { ok: true, role: 'customer' as const };
        } catch (err) {
          return { ok: false, error: toPoliteError(err, 'We could not create your account right now. Please try again.') };
        }
      }

      if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'An account with this email already exists. Please sign in instead.' };
      }

      const salt = createSalt();
      const passwordHash = await hashPassword(data.password, salt);
      // Public signup ALWAYS assigns customer role (never accepts client role injection)
      const user: UserProfile = {
        id: generateId('usr'),
        name: data.name.trim() || normalized.split('@')[0],
        email: normalized,
        phone: data.phone?.trim() ?? '',
        address: '',
        city: '',
        postalCode: '',
        country: '',
        role: 'customer',
        passwordHash,
        salt,
        wishlist: [],
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, users: [...prev.users, user] }));
      persistSession(user.id, remember);
      return { ok: true, role: 'customer' as const };
    },
    [state.users]
  );

  const logout = useCallback(() => {
    if (supabase) {
      supabase.auth.signOut().catch(() => {});
      setSupabaseUser(null);
    }
    try {
      window.localStorage.removeItem(SESSION_KEY);
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
    setSessionUserId(null);
  }, []);

  const requestPasswordReset = useCallback(
    async (email: string) => {
      const limit = checkRateLimit('auth_reset', 3, 120_000);
      if (!limit.allowed) {
        return { ok: false, error: `Please wait ${limit.waitSeconds}s before requesting another reset code.` };
      }

      const normalized = email.trim().toLowerCase();
      if (supabase) {
        try {
          const { error } = await supabase.auth.resetPasswordForEmail(normalized);
          if (error) {
            return { ok: false, error: toPoliteError(error, 'We could not send a reset email right now. Please try again.') };
          }
          return { ok: true };
        } catch (err) {
          return { ok: false, error: toPoliteError(err) };
        }
      }

      const user = state.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user) {
        // Polite generic message so account enumeration is prevented
        return { ok: true, code: undefined };
      }
      const code = String(Math.floor(100000 + Math.random() * 900000));
      setResetCodes((prev) => ({ ...prev, [normalized]: code }));
      return { ok: true, code };
    },
    [state.users]
  );

  const completePasswordReset = useCallback(
    async (email: string, code: string, newPassword: string) => {
      const normalized = email.trim().toLowerCase();
      if (!resetCodes[normalized] || resetCodes[normalized] !== code.trim()) {
        return { ok: false, error: 'The verification code is invalid or expired. Please try again.' };
      }
      if (newPassword.length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters.' };
      }
      const salt = createSalt();
      const passwordHash = await hashPassword(newPassword, salt);
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.email.toLowerCase() === normalized ? { ...u, salt, passwordHash } : u
        ),
      }));
      setResetCodes((prev) => {
        const next = { ...prev };
        delete next[normalized];
        return next;
      });
      return { ok: true };
    },
    [resetCodes]
  );

  const updateProfile = useCallback(
    async (
      patch: Partial<
        Pick<UserProfile, 'name' | 'email' | 'phone' | 'address' | 'city' | 'postalCode' | 'country'>
      >
    ) => {
      if (!currentUser) return { ok: false, error: 'Please sign in to update your profile.' };

      if (supabase) {
        try {
          const { error } = await supabase
            .from('profiles')
            .update({
              name: patch.name,
              phone: patch.phone,
              address: patch.address,
              city: patch.city,
              postal_code: patch.postalCode,
              country: patch.country,
            })
            .eq('id', currentUser.id);
          if (error) return { ok: false, error: toPoliteError(error) };
          setSupabaseUser((prev) => (prev ? { ...prev, ...patch } : prev));
          return { ok: true };
        } catch (err) {
          return { ok: false, error: toPoliteError(err) };
        }
      }

      if (patch.email) {
        const normalized = patch.email.trim().toLowerCase();
        const conflict = state.users.find(
          (u) => u.id !== currentUser.id && u.email.toLowerCase() === normalized
        );
        if (conflict) return { ok: false, error: 'That email address is already in use.' };
        patch = { ...patch, email: normalized };
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, ...patch } : u)),
      }));
      return { ok: true };
    },
    [currentUser, state.users]
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!currentUser) return { ok: false, error: 'Please sign in to change your password.' };
      if (newPassword.length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters.' };
      }

      if (supabase) {
        try {
          const { error } = await supabase.auth.updateUser({ password: newPassword });
          if (error) return { ok: false, error: toPoliteError(error) };
          return { ok: true };
        } catch (err) {
          return { ok: false, error: toPoliteError(err) };
        }
      }

      const check = await hashPassword(currentPassword, currentUser.salt);
      if (check !== currentUser.passwordHash) {
        return { ok: false, error: 'Your current password did not match. Please try again.' };
      }
      const salt = createSalt();
      const passwordHash = await hashPassword(newPassword, salt);
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id ? { ...u, salt, passwordHash } : u
        ),
      }));
      return { ok: true };
    },
    [currentUser]
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      if (!currentUser) {
        navigate('auth');
        return;
      }
      if (supabase) {
        const exists = currentUser.wishlist.includes(productId);
        if (exists) {
          supabase
            .from('wishlists')
            .delete()
            .eq('user_id', currentUser.id)
            .eq('product_id', productId)
            .then(() => {});
        } else {
          supabase
            .from('wishlists')
            .insert({ user_id: currentUser.id, product_id: productId })
            .then(() => {});
        }
        setSupabaseUser((prev) =>
          prev
            ? {
                ...prev,
                wishlist: exists
                  ? prev.wishlist.filter((id) => id !== productId)
                  : [...prev.wishlist, productId],
              }
            : prev
        );
        return;
      }
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => {
          if (u.id !== currentUser.id) return u;
          const exists = u.wishlist.includes(productId);
          return {
            ...u,
            wishlist: exists
              ? u.wishlist.filter((id) => id !== productId)
              : [...u.wishlist, productId],
          };
        }),
      }));
    },
    [currentUser, navigate]
  );

  const isWishlisted = useCallback(
    (productId: string) => Boolean(currentUser?.wishlist.includes(productId)),
    [currentUser]
  );

  const addToBag = useCallback(
    (item: BagItem, openDrawer = true) => {
      setState((prev) => {
        const idx = prev.bag.findIndex(
          (b) =>
            b.productId === item.productId &&
            b.finishId === item.finishId &&
            b.sizeLabel === item.sizeLabel
        );
        const nextBag = [...prev.bag];
        if (idx >= 0) {
          nextBag[idx] = { ...nextBag[idx], qty: nextBag[idx].qty + item.qty };
        } else {
          nextBag.push(item);
        }
        return { ...prev, bag: nextBag };
      });
      trackEvent('AddToCart', `${item.name} (${item.sizeLabel}) x${item.qty}`);
      if (openDrawer) setDrawerOpen(true);
    },
    [trackEvent]
  );

  const updateBagQty = useCallback((index: number, delta: number) => {
    setState((prev) => {
      const nextBag = [...prev.bag];
      const nextQty = nextBag[index].qty + delta;
      if (nextQty <= 0) nextBag.splice(index, 1);
      else nextBag[index] = { ...nextBag[index], qty: nextQty };
      return { ...prev, bag: nextBag };
    });
  }, []);

  const removeBagItem = useCallback((index: number) => {
    setState((prev) => ({ ...prev, bag: prev.bag.filter((_, i) => i !== index) }));
  }, []);

  const clearBag = useCallback(() => {
    setState((prev) => ({ ...prev, bag: [] }));
  }, []);

  const bagCount = useMemo(
    () => state.bag.reduce((sum, item) => sum + item.qty, 0),
    [state.bag]
  );
  const bagSubtotal = useMemo(
    () => state.bag.reduce((sum, item) => sum + item.price * item.qty, 0),
    [state.bag]
  );

  // Admin-only mutations (enforced in UI + strictly enforced by PostgreSQL RLS on Supabase)
  const addProduct = useCallback(
    (product: Omit<Product, 'id' | 'createdAt'>) => {
      if (!requireAdmin()) return null;
      const newProduct: Product = {
        ...product,
        id: generateId('prod'),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, products: [newProduct, ...prev.products] }));
      return newProduct;
    },
    [requireAdmin]
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Product>) => {
      if (!requireAdmin()) return;
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
    },
    [requireAdmin]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      if (!requireAdmin()) return;
      setState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
      }));
    },
    [requireAdmin]
  );

  const addReview = useCallback((review: Omit<Review, 'id' | 'helpfulCount' | 'createdAt'>) => {
    const limit = checkRateLimit('review_create', 5, 300_000);
    if (!limit.allowed) {
      return { ok: false, error: `Please wait ${limit.waitSeconds}s before posting another review.` };
    }
    const newReview: Review = {
      ...review,
      id: generateId('rev'),
      helpfulCount: 0,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, reviews: [newReview, ...prev.reviews] }));
    return { ok: true };
  }, []);

  const markReviewHelpful = useCallback((reviewId: string) => {
    const limit = checkRateLimit('review_helpful', 20, 60_000);
    if (!limit.allowed) return;
    setState((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) =>
        r.id === reviewId ? { ...r, helpfulCount: r.helpfulCount + 1 } : r
      ),
    }));
  }, []);

  const addComment = useCallback(
    (comment: Omit<ProductComment, 'id' | 'createdAt'>) => {
      const limit = checkRateLimit('comment_create', 8, 300_000);
      if (!limit.allowed) {
        return { ok: false, error: `Please wait ${limit.waitSeconds}s before posting another comment.` };
      }
      const newComment: ProductComment = {
        ...comment,
        isAdmin: isAdmin ? Boolean(comment.isAdmin) : false,
        id: generateId('cmt'),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, comments: [...prev.comments, newComment] }));
      return { ok: true };
    },
    [isAdmin]
  );

  const placeOrder = useCallback(
    (params: {
      customer: OrderCustomer;
      paymentMethod: PaymentGatewayId;
      paymentReference?: string;
      deliveryPartnerId: string;
      items?: BagItem[];
    }) => {
      const limit = checkRateLimit('checkout_order', 5, 300_000);
      if (!limit.allowed) {
        return { ok: false, error: `Too many order attempts. Please wait ${limit.waitSeconds}s and try again.` };
      }

      const orderItems = params.items ?? state.bag;
      if (orderItems.length === 0) {
        return { ok: false, error: 'Your bag is empty.' };
      }
      const gateway = state.paymentGateways.find((g) => g.id === params.paymentMethod && g.published);
      if (!gateway) {
        return { ok: false, error: 'The selected payment method is currently unavailable.' };
      }
      const partner = state.deliveryPartners.find((d) => d.id === params.deliveryPartnerId && d.active);
      if (!partner) {
        return { ok: false, error: 'The selected delivery partner is currently unavailable.' };
      }

      // Recompute authoritative unit price & cost from catalog (never trust tampered item payloads)
      const verifiedItems: BagItem[] = [];
      for (const item of orderItems) {
        const prod = state.products.find((p) => p.id === item.productId && p.published);
        if (!prod || prod.stock < item.qty) {
          return { ok: false, error: 'One or more items in your bag are out of stock.' };
        }
        const matchedSize = prod.sizes.find((s) => s.label === item.sizeLabel);
        verifiedItems.push({
          ...item,
          qty: Math.max(1, Math.min(100, Math.floor(item.qty))),
          price: matchedSize ? matchedSize.price : prod.price,
          cost: matchedSize ? matchedSize.cost : prod.cost,
        });
      }

      const subtotal = verifiedItems.reduce((sum, i) => sum + i.price * i.qty, 0);
      const totalCost = verifiedItems.reduce((sum, i) => sum + i.cost * i.qty, 0);
      const total = subtotal + partner.fee + gateway.extraFee;
      const now = new Date().toISOString();
      const orderNumber = `MF-${1044 + state.orders.length}`;
      const trackingCode = `TRK-${Math.floor(100000 + Math.random() * 900000)}`;

      const order: Order = {
        id: generateId('ord'),
        orderNumber,
        trackingCode,
        userId: currentUser?.id ?? null,
        customer: params.customer,
        items: verifiedItems,
        subtotal,
        deliveryFee: partner.fee,
        paymentFee: gateway.extraFee,
        total,
        totalCost,
        paymentMethod: gateway.id,
        paymentMethodName: gateway.name,
        paymentReference: params.paymentReference?.trim() || undefined,
        deliveryPartnerId: partner.id,
        deliveryPartnerName: partner.name,
        status: 'new',
        timeline: [{ status: 'new', note: `Order placed via ${gateway.name}.`, timestamp: now }],
        createdAt: now,
        updatedAt: now,
      };

      setState((prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
        bag: params.items ? prev.bag : [],
        products: prev.products.map((p) => {
          const orderedQty = verifiedItems
            .filter((item) => item.productId === p.id)
            .reduce((sum, item) => sum + item.qty, 0);
          return orderedQty > 0 ? { ...p, stock: Math.max(0, p.stock - orderedQty) } : p;
        }),
      }));

      trackEvent('Purchase', `${orderNumber} · $${total} · ${gateway.name}`);
      return { ok: true, order };
    },
    [state.bag, state.paymentGateways, state.deliveryPartners, state.orders.length, state.products, currentUser?.id, trackEvent]
  );

  const updateOrder = useCallback(
    (
      id: string,
      patch: { status?: OrderStatus; trackingCode?: string; deliveryPartnerId?: string; note?: string }
    ) => {
      if (!requireAdmin()) return;
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((ord) => {
          if (ord.id !== id) return ord;
          const now = new Date().toISOString();
          const partner = patch.deliveryPartnerId
            ? prev.deliveryPartners.find((d) => d.id === patch.deliveryPartnerId)
            : undefined;
          const nextStatus = patch.status ?? ord.status;
          const timeline =
            patch.status && patch.status !== ord.status
              ? [
                  ...ord.timeline,
                  {
                    status: patch.status,
                    note: patch.note?.trim() || `Status updated to ${patch.status}.`,
                    timestamp: now,
                  },
                ]
              : ord.timeline;
          return {
            ...ord,
            status: nextStatus,
            trackingCode: patch.trackingCode ?? ord.trackingCode,
            deliveryPartnerId: partner ? partner.id : ord.deliveryPartnerId,
            deliveryPartnerName: partner ? partner.name : ord.deliveryPartnerName,
            timeline,
            updatedAt: now,
          };
        }),
      }));
    },
    [requireAdmin]
  );

  const updatePaymentGateway = useCallback(
    (id: PaymentGatewayId, patch: Partial<PaymentGatewayConfig>) => {
      if (!requireAdmin()) return;
      setState((prev) => ({
        ...prev,
        paymentGateways: prev.paymentGateways.map((g) => (g.id === id ? { ...g, ...patch } : g)),
      }));
    },
    [requireAdmin]
  );

  const addDeliveryPartner = useCallback(
    (partner: Omit<DeliveryPartner, 'id'>) => {
      if (!requireAdmin()) return;
      setState((prev) => ({
        ...prev,
        deliveryPartners: [...prev.deliveryPartners, { ...partner, id: generateId('dp') }],
      }));
    },
    [requireAdmin]
  );

  const updateDeliveryPartner = useCallback(
    (id: string, patch: Partial<DeliveryPartner>) => {
      if (!requireAdmin()) return;
      setState((prev) => ({
        ...prev,
        deliveryPartners: prev.deliveryPartners.map((d) => (d.id === id ? { ...d, ...patch } : d)),
      }));
    },
    [requireAdmin]
  );

  const deleteDeliveryPartner = useCallback(
    (id: string) => {
      if (!requireAdmin()) return;
      setState((prev) => ({
        ...prev,
        deliveryPartners: prev.deliveryPartners.filter((d) => d.id !== id),
      }));
    },
    [requireAdmin]
  );

  const updateLandingCms = useCallback(
    (patch: Partial<LandingCMS>) => {
      if (!requireAdmin()) return;
      setState((prev) => ({ ...prev, landingCms: { ...prev.landingCms, ...patch } }));
    },
    [requireAdmin]
  );

  const resetLandingCms = useCallback(() => {
    if (!requireAdmin()) return;
    setState((prev) => ({ ...prev, landingCms: INITIAL_LANDING_CMS }));
  }, [requireAdmin]);

  const updateHeaderCms = useCallback(
    (patch: Partial<HeaderCMS>) => {
      if (!requireAdmin()) return;
      setState((prev) => {
        const nextHeader = { ...prev.headerCms, ...patch };
        return {
          ...prev,
          headerCms: {
            ...nextHeader,
            menuItems: (nextHeader.menuItems ?? []).filter((m) => m.target !== 'admin'),
          },
        };
      });
    },
    [requireAdmin]
  );

  const updateFooterCms = useCallback(
    (patch: Partial<FooterCMS>) => {
      if (!requireAdmin()) return;
      setState((prev) => {
        const nextFooter = { ...prev.footerCms, ...patch };
        return {
          ...prev,
          footerCms: {
            ...nextFooter,
            links: (nextFooter.links ?? []).filter((l) => l.target !== 'admin'),
          },
        };
      });
    },
    [requireAdmin]
  );

  const updateTracking = useCallback(
    (patch: Partial<TrackingConfig>) => {
      if (!requireAdmin()) return;
      setState((prev) => ({ ...prev, tracking: { ...prev.tracking, ...patch } }));
    },
    [requireAdmin]
  );

  const clearTrackingLogs = useCallback(() => {
    if (!requireAdmin()) return;
    setState((prev) => ({ ...prev, trackingLogs: [] }));
  }, [requireAdmin]);

  const value: StoreContextValue = {
    state,
    route,
    activeProductSlug,
    activeAccountTab,
    drawerOpen,
    setDrawerOpen,
    navigate,
    theme,
    toggleTheme,
    isSupabaseReady: isSupabaseConfigured,
    currentUser,
    hasAdminAccount,
    login,
    signup,
    logout,
    requestPasswordReset,
    completePasswordReset,
    updateProfile,
    changePassword,
    toggleWishlist,
    isWishlisted,
    addToBag,
    updateBagQty,
    removeBagItem,
    clearBag,
    bagCount,
    bagSubtotal,
    addProduct,
    updateProduct,
    deleteProduct,
    addReview,
    markReviewHelpful,
    addComment,
    placeOrder,
    updateOrder,
    updatePaymentGateway,
    addDeliveryPartner,
    updateDeliveryPartner,
    deleteDeliveryPartner,
    updateLandingCms,
    resetLandingCms,
    updateHeaderCms,
    updateFooterCms,
    updateTracking,
    trackEvent,
    clearTrackingLogs,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
