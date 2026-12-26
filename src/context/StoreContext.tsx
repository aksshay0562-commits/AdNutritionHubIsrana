import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  DEFAULT_STORE_SETTINGS,
  STARTER_CATEGORIES,
  STARTER_PRODUCTS,
} from '../data/catalog';
import { ADMIN_EMAIL, auth, db, googleProvider, testConnection } from '../firebase';
import {
  fetchActiveCategories,
  fetchActiveProducts,
  fetchOrCreateUserProfile,
  fetchStoreSettings,
  updateUserProfileFields,
} from '../services/firestoreService';
import {
  CartItem,
  Category,
  Product,
  RouteName,
  StoreSettings,
  UserProfile,
} from '../types';
import { evaluateCoupon } from '../utils/coupons';
import { validateCouponWithServer } from '../services/paymentService';

interface ParsedRoute {
  route: RouteName;
  param?: string;
  query?: string;
}

function parseUrl(pathname: string, search: string): ParsedRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const sp = new URLSearchParams(search);
  const q = sp.get('q') || '';

  if (clean === '/' || clean === '/home') return { route: 'home' };
  if (clean === '/products') return { route: 'products', query: q };
  if (clean === '/categories') return { route: 'categories' };
  if (clean.startsWith('/category/')) {
    return { route: 'category', param: decodeURIComponent(clean.slice('/category/'.length)) };
  }
  if (clean.startsWith('/product/')) {
    return { route: 'product', param: decodeURIComponent(clean.slice('/product/'.length)) };
  }
  if (clean === '/cart') return { route: 'cart' };
  if (clean === '/checkout') return { route: 'checkout' };
  if (clean === '/account') return { route: 'account' };
  if (clean === '/orders') return { route: 'orders' };
  if (clean === '/admin') return { route: 'admin' };
  if (clean === '/about') return { route: 'about' };
  if (clean === '/contact') return { route: 'contact' };
  if (clean === '/privacy-policy') return { route: 'privacy' };
  if (clean === '/terms') return { route: 'terms' };
  if (clean === '/returns') return { route: 'returns' };
  return { route: 'home' };
}

interface ToastMessage {
  id: number;
  text: string;
}

interface StoreContextValue {
  // Navigation
  route: RouteName;
  routeParam?: string;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  navigate: (path: string) => void;

  // Auth & Profile
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  signIn: () => Promise<User | null>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;

  // Catalog
  products: Product[];
  categories: Category[];
  catalogLoading: boolean;
  isLiveFirestoreCatalog: boolean;
  storeSettings: StoreSettings;
  refreshCatalog: () => Promise<void>;

  // Cart & Coupons
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartMrpTotal: number;
  cartSavings: number;
  appliedCoupon: string;
  couponDiscount: number;
  applyCoupon: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
  deliveryFee: number;
  orderTotal: number;
  addToCart: (product: Product, qty?: number) => void;
  updateCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;

  // Wishlist
  wishlist: string[];
  toggleWishlist: (productId: string) => Promise<void>;

  // Toasts
  toast: ToastMessage | null;
  showToast: (text: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'ad_nutrition_hub_cart_v1';
const WISHLIST_STORAGE_KEY = 'ad_nutrition_hub_wishlist_v1';
const COUPON_STORAGE_KEY = 'ad_nutrition_hub_coupon_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [parsed, setParsed] = useState<ParsedRoute>(() =>
    parseUrl(window.location.pathname, window.location.search),
  );
  const [searchQuery, setSearchQuery] = useState<string>(parsed.query || '');

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [products, setProducts] = useState<Product[]>(STARTER_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(STARTER_CATEGORIES);
  const [isLiveFirestoreCatalog, setIsLiveFirestoreCatalog] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(
    DEFAULT_STORE_SETTINGS,
  );

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [localWishlist, setLocalWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState<string>(() => {
    try {
      return localStorage.getItem(COUPON_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string) => {
    setToast({ id: Date.now(), text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist cart locally
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(localWishlist));
    } catch {
      // ignore
    }
  }, [localWishlist]);

  useEffect(() => {
    try {
      if (appliedCoupon) {
        localStorage.setItem(COUPON_STORAGE_KEY, appliedCoupon);
      } else {
        localStorage.removeItem(COUPON_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [appliedCoupon]);

  // Browser history routing
  useEffect(() => {
    const onPopState = () => {
      const next = parseUrl(window.location.pathname, window.location.search);
      setParsed(next);
      if (next.route === 'products' && next.query !== undefined) {
        setSearchQuery(next.query);
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    const url = new URL(path, window.location.origin);
    window.history.pushState({}, '', url.pathname + url.search);
    const next = parseUrl(url.pathname, url.search);
    setParsed(next);
    if (next.route === 'products' && next.query !== undefined) {
      setSearchQuery(next.query);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Firestore startup connectivity check + Catalog fetch
  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [liveProducts, liveCategories, liveSettings] = await Promise.all([
        fetchActiveProducts(),
        fetchActiveCategories(),
        fetchStoreSettings(),
      ]);
      setStoreSettings(liveSettings);
      if (liveProducts.length > 0) {
        setProducts(liveProducts);
        setIsLiveFirestoreCatalog(true);
      } else {
        setProducts(STARTER_PRODUCTS);
        setIsLiveFirestoreCatalog(false);
      }
      if (liveCategories.length > 0) {
        setCategories(liveCategories);
      } else {
        setCategories(STARTER_CATEGORIES);
      }
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    testConnection();
    refreshCatalog();
  }, [refreshCatalog]);

  // Auth listener
  const loadProfileAndAdmin = useCallback(async (u: User | null) => {
    if (!u) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }
    try {
      const p = await fetchOrCreateUserProfile(u);
      setProfile(p);
    } catch (err) {
      console.error('Failed to sync user profile:', err);
    }

    let adminFlag =
      Boolean(u.emailVerified) &&
      u.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    if (!adminFlag) {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', u.uid));
        if (adminSnap.exists()) adminFlag = true;
      } catch {
        // non-admin read denied or missing
      }
    }
    setIsAdmin(adminFlag);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      await loadProfileAndAdmin(u);
      setAuthReady(true);
    });
    return unsub;
  }, [loadProfileAndAdmin]);

  const signIn = useCallback(async (): Promise<User | null> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      showToast(`Signed in as ${result.user.displayName || result.user.email}`);
      return result.user;
    } catch (err) {
      console.error('Google Sign-In failed:', err);
      showToast('Sign-in was cancelled or blocked by popup blocker.');
      return null;
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setIsAdmin(false);
    showToast('Signed out of AD NUTRITION HUB');
  }, [showToast]);

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadProfileAndAdmin(user);
    }
  }, [user, loadProfileAndAdmin]);

  // Cart operations
  const addToCart = useCallback(
    (product: Product, qty = 1) => {
      if (product.stock <= 0) {
        showToast('This item is currently out of stock.');
        return;
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === product.id);
        if (existing) {
          return prev.map((i) =>
            i.productId === product.id
              ? { ...i, quantity: Math.min(10, i.quantity + qty) }
              : i,
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            brand: product.brand,
            image: product.images[0] || '',
            price: product.price,
            mrp: product.mrp,
            shortTag: product.shortTag,
            quantity: Math.min(10, qty),
          },
        ];
      });
      showToast(`Added to cart · ${product.name.slice(0, 36)}...`);
    },
    [showToast],
  );

  const updateCartQty = useCallback((productId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId ? { ...i, quantity: Math.min(10, qty) } : i,
      ),
    );
  }, []);

  const removeFromCart = useCallback(
    (productId: string) => {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      showToast('Removed item from cart');
    },
    [showToast],
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon('');
  }, []);

  // Wishlist (synced to Firestore profile when logged in, localStorage when guest)
  const wishlist = useMemo(
    () => (profile ? profile.wishlist : localWishlist),
    [profile, localWishlist],
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlist.includes(productId);
      const next = exists
        ? wishlist.filter((id) => id !== productId)
        : [...wishlist, productId].slice(0, 50);

      if (user && profile) {
        setProfile({ ...profile, wishlist: next });
        try {
          await updateUserProfileFields(user.uid, { wishlist: next });
        } catch (err) {
          console.error('Wishlist sync error:', err);
        }
      } else {
        setLocalWishlist(next);
      }
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
    },
    [wishlist, user, profile, showToast],
  );

  // Totals & Coupons
  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart],
  );
  const cartSubtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [cart],
  );
  const cartMrpTotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.mrp * item.quantity, 0),
    [cart],
  );
  const couponEval = useMemo(
    () => (appliedCoupon ? evaluateCoupon(appliedCoupon, cartSubtotal) : null),
    [appliedCoupon, cartSubtotal],
  );
  const couponDiscount = couponEval?.valid ? couponEval.discountAmount : 0;
  const cartSavings = Math.max(0, cartMrpTotal - cartSubtotal) + couponDiscount;
  const deliveryFee =
    cart.length === 0 || cartSubtotal >= storeSettings.freeDeliveryThreshold
      ? 0
      : storeSettings.standardDeliveryFee;
  const orderTotal =
    cart.length === 0 ? 0 : Math.max(1, cartSubtotal - couponDiscount + deliveryFee);

  const applyCoupon = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      const res = await validateCouponWithServer(rawCode, cartSubtotal);
      if (res.valid) {
        setAppliedCoupon(res.code);
        showToast(res.message);
        return { ok: true, message: res.message };
      }
      return { ok: false, message: res.message };
    },
    [cartSubtotal, showToast],
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon('');
    showToast('Coupon removed');
  }, [showToast]);

  const value: StoreContextValue = {
    route: parsed.route,
    routeParam: parsed.param,
    searchQuery,
    setSearchQuery,
    navigate,
    authReady,
    user,
    profile,
    isAdmin,
    signIn,
    logout,
    refreshProfile,
    products,
    categories,
    catalogLoading,
    isLiveFirestoreCatalog,
    storeSettings,
    refreshCatalog,
    cart,
    cartCount,
    cartSubtotal,
    cartMrpTotal,
    cartSavings,
    appliedCoupon: couponEval?.valid ? appliedCoupon : '',
    couponDiscount,
    applyCoupon,
    removeCoupon,
    deliveryFee,
    orderTotal,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    wishlist,
    toggleWishlist,
    toast,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
