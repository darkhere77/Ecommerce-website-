import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { calculateCartTotals } from '../lib/format';
import { authService } from '../services/authService';
import { catalogService } from '../services/catalogService';
import { orderService } from '../services/orderService';
import { DB_KEYS, readStore, writeStore } from '../services/storage';
import type { CartItem, CartTotals, Category, Coupon, Product, User } from '../types';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AppContextValue {
  user: User | null;
  authLoading: boolean;
  products: Product[];
  categories: Category[];
  catalogLoading: boolean;
  cart: CartItem[];
  wishlist: string[];
  recentlyViewed: string[];
  appliedCoupon: Coupon | null;
  cartTotals: CartTotals;
  activeCartCount: number;
  isCartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  toasts: ToastMessage[];
  showToast: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  refreshCatalog: () => Promise<void>;
  refreshUser: () => Promise<void>;
  signInWithGoogle: () => Promise<{ success: boolean; error?: string; user?: User }>;
  logoutUser: () => Promise<void>;
  addToCart: (productId: string, variantId: string, quantity?: number, openDrawer?: boolean) => void;
  updateCartQuantity: (itemId: string, quantity: number) => void;
  removeCartItem: (itemId: string) => void;
  toggleSaveForLater: (itemId: string) => void;
  clearActiveCart: () => void;
  applyCouponCode: (code: string) => Promise<{ success: boolean; error?: string }>;
  removeCoupon: () => void;
  toggleWishlist: (productId: string) => void;
  recordRecentlyViewed: (productId: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() =>
    readStore<string[]>(DB_KEYS.recentlyViewed, [])
  );
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [isCartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = window.localStorage.getItem(DB_KEYS.theme);
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem(DB_KEYS.theme, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const showToast = useCallback((text: string, type: ToastMessage['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    const [pRes, cRes] = await Promise.all([
      catalogService.getAllProducts(),
      catalogService.getCategories(),
    ]);
    if (pRes.success && pRes.data) setProducts(pRes.data);
    if (cRes.success && cRes.data) setCategories(cRes.data);
    setCatalogLoading(false);
  }, []);

  const syncUserFromServer = useCallback(async () => {
    const res = await authService.getCurrentUser();
    if (!res.success || !res.data) {
      setUser(null);
      setCart(orderService.loadGuestCart());
      setWishlist(orderService.loadGuestWishlist());
      if (!res.success && res.error) {
        await authService.logout();
        showToast(res.error, 'error');
      }
      return;
    }

    setUser(res.data);
    const [cartRes, wishRes] = await Promise.all([
      orderService.mergeGuestCartToServer(),
      orderService.loadServerWishlist(),
    ]);
    if (cartRes.success && cartRes.data) {
      setCart(cartRes.data);
    }

    const guestWish = orderService.loadGuestWishlist();
    const serverWish = wishRes.success && wishRes.data ? wishRes.data : [];
    if (guestWish.length > 0) {
      for (const pid of guestWish) {
        if (!serverWish.includes(pid)) {
          await orderService.toggleServerWishlist(pid);
        }
      }
      orderService.saveGuestWishlist([]);
      const refreshedWish = await orderService.loadServerWishlist();
      setWishlist(refreshedWish.success && refreshedWish.data ? refreshedWish.data : serverWish);
    } else {
      setWishlist(serverWish);
    }
  }, [showToast]);

  const refreshUser = useCallback(async () => {
    setAuthLoading(true);
    await syncUserFromServer();
    setAuthLoading(false);
  }, [syncUserFromServer]);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    const fallbackTimer = setTimeout(() => {
      setAuthLoading(false);
    }, 3000);

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      clearTimeout(fallbackTimer);
      setAuthLoading(true);
      try {
        if (fbUser) {
          await syncUserFromServer();
        } else {
          setUser(null);
          setCart(orderService.loadGuestCart());
          setWishlist(orderService.loadGuestWishlist());
        }
      } finally {
        setAuthLoading(false);
      }
    });
    return () => {
      clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, [syncUserFromServer]);

  const signInWithGoogle = useCallback(async () => {
    const res = await authService.signInWithGoogle();
    if (!res.success || !res.data) {
      return { success: false, error: res.error };
    }
    showToast(`Welcome back, ${res.data.name}.`, 'success');
    return { success: true, user: res.data };
  }, [showToast]);

  const logoutUser = useCallback(async () => {
    await authService.logout();
    setUser(null);
    setAppliedCoupon(null);
    setCart(orderService.loadGuestCart());
    setWishlist(orderService.loadGuestWishlist());
    showToast('Signed out successfully.', 'info');
  }, [showToast]);

  const addToCart = useCallback(
    async (productId: string, variantId: string, quantity = 1, openDrawer = true) => {
      const prod = products.find((p) => p.id === productId);
      const variant = prod?.variants.find((v) => v.id === variantId);
      if (!prod || !variant) {
        showToast('Selected item is unavailable.', 'error');
        return;
      }
      if (variant.stock <= 0) {
        showToast('This variant is currently out of stock.', 'error');
        return;
      }

      if (user) {
        const res = await orderService.upsertServerCartItem({
          productId,
          variantId,
          quantity,
          savedForLater: false,
        });
        if (!res.success) {
          showToast(res.error || 'Could not add item to bag.', 'error');
          return;
        }
        const refreshed = await orderService.loadServerCart();
        if (refreshed.success && refreshed.data) {
          setCart(refreshed.data);
        }
        showToast(`Added ${prod.name} to bag.`, 'success');
        if (openDrawer) setCartDrawerOpen(true);
        return;
      }

      const existingIdx = cart.findIndex(
        (c) => c.productId === productId && c.variantId === variantId && !c.savedForLater
      );
      let next: CartItem[];
      if (existingIdx !== -1) {
        const nextQty = Math.min(variant.stock, cart[existingIdx].quantity + quantity);
        if (nextQty === cart[existingIdx].quantity && cart[existingIdx].quantity >= variant.stock) {
          showToast(`Maximum available stock (${variant.stock}) already in bag.`, 'info');
          return;
        }
        next = cart.map((item, idx) =>
          idx === existingIdx ? { ...item, quantity: nextQty } : item
        );
      } else {
        const capped = Math.min(variant.stock, Math.max(1, quantity));
        next = [
          ...cart,
          {
            id: `${productId}-${variantId}-${Date.now().toString(36)}`,
            productId,
            variantId,
            quantity: capped,
            savedForLater: false,
          },
        ];
      }

      setCart(next);
      orderService.saveGuestCart(next);
      showToast(`Added ${prod.name} to bag.`, 'success');
      if (openDrawer) setCartDrawerOpen(true);
    },
    [cart, products, showToast, user]
  );

  const updateCartQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      const target = cart.find((i) => i.id === itemId);
      if (!target) return;

      const prod = products.find((p) => p.id === target.productId);
      const variant = prod?.variants.find((v) => v.id === target.variantId);
      const maxStock = variant ? Math.max(1, variant.stock) : 99;
      const capped = quantity <= 0 ? 0 : Math.min(maxStock, quantity);
      if (quantity > maxStock) {
        showToast(`Only ${maxStock} left in stock.`, 'info');
      }

      if (user) {
        const res = await orderService.updateServerCartItem(itemId, { quantity: capped });
        if (!res.success) {
          showToast(res.error || 'Could not update bag.', 'error');
          return;
        }
        if (res.data?.deleted || capped <= 0) {
          setCart((prev) => prev.filter((i) => i.id !== itemId));
        } else if (res.data?.item) {
          setCart((prev) => prev.map((i) => (i.id === itemId ? res.data!.item! : i)));
        }
        return;
      }

      const next =
        capped <= 0
          ? cart.filter((i) => i.id !== itemId)
          : cart.map((i) => (i.id === itemId ? { ...i, quantity: capped } : i));
      setCart(next);
      orderService.saveGuestCart(next);
    },
    [cart, products, showToast, user]
  );

  const removeCartItem = useCallback(
    async (itemId: string) => {
      if (user) {
        const res = await orderService.deleteServerCartItem(itemId);
        if (!res.success) {
          showToast(res.error || 'Could not remove item.', 'error');
          return;
        }
        setCart((prev) => prev.filter((i) => i.id !== itemId));
        showToast('Removed item from bag.', 'info');
        return;
      }
      const next = cart.filter((i) => i.id !== itemId);
      setCart(next);
      orderService.saveGuestCart(next);
      showToast('Removed item from bag.', 'info');
    },
    [cart, showToast, user]
  );

  const toggleSaveForLater = useCallback(
    async (itemId: string) => {
      const target = cart.find((i) => i.id === itemId);
      if (!target) return;
      if (user) {
        const res = await orderService.updateServerCartItem(itemId, {
          savedForLater: !target.savedForLater,
        });
        if (!res.success) {
          showToast(res.error || 'Could not update item.', 'error');
          return;
        }
        const refreshed = await orderService.loadServerCart();
        if (refreshed.success && refreshed.data) {
          setCart(refreshed.data);
        }
        return;
      }
      const next = cart.map((i) =>
        i.id === itemId ? { ...i, savedForLater: !i.savedForLater } : i
      );
      setCart(next);
      orderService.saveGuestCart(next);
    },
    [cart, showToast, user]
  );

  const clearActiveCart = useCallback(() => {
    const remainingSaved = cart.filter((i) => i.savedForLater);
    setCart(remainingSaved);
    if (!user) {
      orderService.saveGuestCart(remainingSaved);
    }
    setAppliedCoupon(null);
  }, [cart, user]);

  const activeLineItems = useMemo(() => {
    return cart
      .filter((i) => !i.savedForLater)
      .map((item) => {
        const prod = products.find((p) => p.id === item.productId);
        const variant = prod?.variants.find((v) => v.id === item.variantId);
        const unitPrice = prod ? prod.basePrice + (variant?.priceDelta ?? 0) : 0;
        return { unitPrice, quantity: item.quantity };
      });
  }, [cart, products]);

  const cartTotals = useMemo(
    () =>
      calculateCartTotals({
        items: activeLineItems,
        coupon: appliedCoupon,
        shippingMethod: 'standard',
      }),
    [activeLineItems, appliedCoupon]
  );

  const activeCartCount = useMemo(
    () => cart.filter((i) => !i.savedForLater).reduce((sum, i) => sum + i.quantity, 0),
    [cart]
  );

  const applyCouponCode = useCallback(
    async (code: string) => {
      const res = await catalogService.validateCoupon(code, cartTotals.subtotal);
      if (!res.success || !res.data) {
        return { success: false, error: res.error };
      }
      setAppliedCoupon(res.data.coupon);
      showToast(`Coupon ${res.data.coupon.code} applied.`, 'success');
      return { success: true };
    },
    [cartTotals.subtotal, showToast]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    showToast('Coupon removed.', 'info');
  }, [showToast]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (user) {
        const res = await orderService.toggleServerWishlist(productId);
        if (!res.success || !res.data) {
          showToast(res.error || 'Could not update wishlist.', 'error');
          return;
        }
        const wishlisted = res.data.wishlisted;
        setWishlist((prev) =>
          wishlisted ? Array.from(new Set([productId, ...prev])) : prev.filter((id) => id !== productId)
        );
        showToast(wishlisted ? 'Saved to wishlist.' : 'Removed from wishlist.', 'info');
        return;
      }

      const exists = wishlist.includes(productId);
      const next = exists
        ? wishlist.filter((id) => id !== productId)
        : [productId, ...wishlist];
      setWishlist(next);
      orderService.saveGuestWishlist(next);
      showToast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.', 'info');
    },
    [showToast, user, wishlist]
  );

  const recordRecentlyViewed = useCallback((productId: string) => {
    setRecentlyViewed((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
      writeStore(DB_KEYS.recentlyViewed, next);
      return next;
    });
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        products,
        categories,
        catalogLoading,
        cart,
        wishlist,
        recentlyViewed,
        appliedCoupon,
        cartTotals,
        activeCartCount,
        isCartDrawerOpen,
        setCartDrawerOpen,
        theme,
        toggleTheme,
        toasts,
        showToast,
        dismissToast,
        refreshCatalog,
        refreshUser,
        signInWithGoogle,
        logoutUser,
        addToCart,
        updateCartQuantity,
        removeCartItem,
        toggleSaveForLater,
        clearActiveCart,
        applyCouponCode,
        removeCoupon,
        toggleWishlist,
        recordRecentlyViewed,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
