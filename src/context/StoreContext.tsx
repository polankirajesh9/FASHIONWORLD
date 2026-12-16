import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import type {
  CartItem,
  Category,
  Coupon,
  Order,
  Product,
  UserProfile,
  WebsiteSettings,
} from '../types';

export type AppView =
  | 'home'
  | 'shop'
  | 'product'
  | 'checkout'
  | 'account'
  | 'track'
  | 'admin';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface StorefrontResponse {
  settings: WebsiteSettings;
  categories: Category[];
  products: Product[];
  promos: Pick<
    Coupon,
    'id' | 'code' | 'discountType' | 'discountValue' | 'minOrderAmount' | 'expiryDate'
  >[];
}

interface StoreContextValue {
  view: AppView;
  navigate: (view: AppView, opts?: { productId?: string; categorySlug?: string; section?: string }) => void;
  selectedProductId: string | null;
  shopCategoryFilter: string;
  setShopCategoryFilter: (slug: string) => void;
  shopSearchQuery: string;
  setShopSearchQuery: (q: string) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (p: Product | null) => void;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;

  loading: boolean;
  error: string | null;
  settings: WebsiteSettings | null;
  categories: Category[];
  products: Product[];
  promos: StorefrontResponse['promos'];
  refreshStorefront: () => Promise<void>;

  cart: CartItem[];
  addToCart: (product: Product, size: string, color: string, quantity?: number) => void;
  updateCartQuantity: (productId: string, size: string, color: string, delta: number) => void;
  removeFromCart: (productId: string, size: string, color: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;

  appliedCouponCode: string | null;
  appliedDiscount: number;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => void;

  wishlist: string[];
  toggleWishlist: (productId: string) => void;

  // Customer Auth (token held strictly in React memory)
  customerToken: string | null;
  customerUser: UserProfile | null;
  setCustomerSession: (token: string, user: UserProfile, serverWishlist?: string[], serverCart?: CartItem[]) => void;
  updateCustomerProfileState: (user: UserProfile) => void;
  logoutCustomer: () => void;

  // Admin Auth (token held strictly in React memory)
  adminToken: string | null;
  adminUser: UserProfile | null;
  setAdminSession: (token: string, user: UserProfile) => void;
  logoutAdmin: () => void;

  lastPlacedOrder: Order | null;
  setLastPlacedOrder: (order: Order | null) => void;

  toasts: ToastMessage[];
  notify: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'mfw_cart_v1';
const WISHLIST_STORAGE_KEY = 'mfw_wishlist_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [view, setView] = useState<AppView>(() => {
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
      return 'admin';
    }
    return 'home';
  });
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [shopCategoryFilter, setShopCategoryFilter] = useState<string>('all');
  const [shopSearchQuery, setShopSearchQuery] = useState<string>('');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [promos, setPromos] = useState<StorefrontResponse['promos']>([]);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [appliedDiscount, setAppliedDiscount] = useState<number>(0);

  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customerUser, setCustomerUser] = useState<UserProfile | null>(null);

  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<UserProfile | null>(null);

  const [lastPlacedOrder, setLastPlacedOrder] = useState<Order | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (text: string, type: ToastMessage['type'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const refreshStorefront = useCallback(async () => {
    try {
      setError(null);
      const data = await apiFetch<StorefrontResponse>('/api/storefront');
      setSettings(data.settings);
      setCategories(data.categories);
      setProducts(data.products);
      setPromos(data.promos);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load storefront catalog.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStorefront();
  }, [refreshStorefront]);

  // Persist local cart & wishlist
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
    if (customerToken) {
      apiFetch('/api/user/cart', { method: 'PUT', body: JSON.stringify({ cart }) }, customerToken).catch(
        () => {}
      );
    }
  }, [cart, customerToken]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore storage errors
    }
    if (customerToken) {
      apiFetch(
        '/api/user/wishlist',
        { method: 'PUT', body: JSON.stringify({ wishlist }) },
        customerToken
      ).catch(() => {});
    }
  }, [wishlist, customerToken]);

  const navigate = useCallback(
    (
      nextView: AppView,
      opts?: { productId?: string; categorySlug?: string; section?: string }
    ) => {
      if (opts?.productId) {
        setSelectedProductId(opts.productId);
      }
      if (opts?.categorySlug !== undefined) {
        setShopCategoryFilter(opts.categorySlug);
      }
      setView(nextView);
      if (typeof window !== 'undefined') {
        const targetPath = nextView === 'admin' ? '/admin' : '/';
        if (window.location.pathname !== targetPath) {
          window.history.pushState({}, '', targetPath);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  useEffect(() => {
    const onPopState = () => {
      if (window.location.pathname.startsWith('/admin')) {
        setView('admin');
      } else {
        setView('home');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const cartSubtotal =
    Math.round(
      cart.reduce((sum, item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return sum;
        const unit =
          product.discountPrice !== null && product.discountPrice < product.price
            ? product.discountPrice
            : product.price;
        return sum + unit * item.quantity;
      }, 0) * 100
    ) / 100;

  // Revalidate applied coupon whenever subtotal changes
  useEffect(() => {
    if (!appliedCouponCode) {
      setAppliedDiscount(0);
      return;
    }
    if (cartSubtotal <= 0) {
      setAppliedCouponCode(null);
      setAppliedDiscount(0);
      return;
    }
    apiFetch<{ coupon: { code: string; discountAmount: number } }>('/api/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code: appliedCouponCode, subtotal: cartSubtotal }),
    })
      .then((res) => setAppliedDiscount(res.coupon.discountAmount))
      .catch(() => {
        setAppliedCouponCode(null);
        setAppliedDiscount(0);
      });
  }, [cartSubtotal, appliedCouponCode]);

  const addToCart = useCallback(
    (product: Product, size: string, color: string, quantity = 1) => {
      if (product.stock <= 0) {
        notify(`${product.name} is currently out of stock.`, 'error');
        return;
      }
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && i.size === size && i.color === color
        );
        if (idx >= 0) {
          const next = [...prev];
          const updatedQty = Math.min(product.stock, next[idx].quantity + quantity);
          next[idx] = { ...next[idx], quantity: updatedQty };
          return next;
        }
        return [
          ...prev,
          {
            productId: product.id,
            size,
            color,
            quantity: Math.min(product.stock, quantity),
          },
        ];
      });
      notify(`Added ${product.name} (${size}) to your bag.`, 'success');
      setCartDrawerOpen(true);
    },
    [notify]
  );

  const updateCartQuantity = useCallback(
    (productId: string, size: string, color: string, delta: number) => {
      const product = products.find((p) => p.id === productId);
      const maxStock = product ? product.stock : 50;
      setCart((prev) =>
        prev
          .map((item) => {
            if (item.productId === productId && item.size === size && item.color === color) {
              const nextQty = Math.min(maxStock, item.quantity + delta);
              return nextQty > 0 ? { ...item, quantity: nextQty } : null;
            }
            return item;
          })
          .filter((x): x is CartItem => x !== null)
      );
    },
    [products]
  );

  const removeFromCart = useCallback((productId: string, size: string, color: string) => {
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && i.size === size && i.color === color))
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCouponCode(null);
    setAppliedDiscount(0);
  }, []);

  const applyCoupon = useCallback(
    async (code: string) => {
      const res = await apiFetch<{ coupon: { code: string; discountAmount: number } }>(
        '/api/coupons/validate',
        {
          method: 'POST',
          body: JSON.stringify({ code: code.trim().toUpperCase(), subtotal: cartSubtotal }),
        }
      );
      setAppliedCouponCode(res.coupon.code);
      setAppliedDiscount(res.coupon.discountAmount);
      notify(`Promo code ${res.coupon.code} applied (-$${res.coupon.discountAmount.toFixed(2)}).`, 'success');
    },
    [cartSubtotal, notify]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCouponCode(null);
    setAppliedDiscount(0);
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        notify(
          exists ? 'Removed from Wishlist.' : 'Saved to your Wishlist.',
          'info'
        );
        return next;
      });
    },
    [notify]
  );

  const setCustomerSession = useCallback(
    (token: string, user: UserProfile, serverWishlist?: string[], serverCart?: CartItem[]) => {
      setCustomerToken(token);
      setCustomerUser(user);
      if (serverWishlist && serverWishlist.length > 0) {
        setWishlist((prev) => Array.from(new Set([...prev, ...serverWishlist])));
      }
      if (serverCart && serverCart.length > 0 && cart.length === 0) {
        setCart(serverCart);
      }
    },
    [cart.length]
  );

  const updateCustomerProfileState = useCallback((user: UserProfile) => {
    setCustomerUser(user);
  }, []);

  const logoutCustomer = useCallback(() => {
    setCustomerToken(null);
    setCustomerUser(null);
    notify('You have signed out.', 'info');
  }, [notify]);

  const setAdminSession = useCallback((token: string, user: UserProfile) => {
    setAdminToken(token);
    setAdminUser(user);
  }, []);

  const logoutAdmin = useCallback(() => {
    setAdminToken(null);
    setAdminUser(null);
    notify('Signed out of Admin Console.', 'info');
  }, [notify]);

  return (
    <StoreContext.Provider
      value={{
        view,
        navigate,
        selectedProductId,
        shopCategoryFilter,
        setShopCategoryFilter,
        shopSearchQuery,
        setShopSearchQuery,
        quickViewProduct,
        setQuickViewProduct,
        cartDrawerOpen,
        setCartDrawerOpen,
        loading,
        error,
        settings,
        categories,
        products,
        promos,
        refreshStorefront,
        cart,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotal,
        appliedCouponCode,
        appliedDiscount,
        applyCoupon,
        removeCoupon,
        wishlist,
        toggleWishlist,
        customerToken,
        customerUser,
        setCustomerSession,
        updateCustomerProfileState,
        logoutCustomer,
        adminToken,
        adminUser,
        setAdminSession,
        logoutAdmin,
        lastPlacedOrder,
        setLastPlacedOrder,
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
