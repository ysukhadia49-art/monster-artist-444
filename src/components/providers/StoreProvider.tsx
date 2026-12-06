'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { CartItemLocal } from '@/types/database';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

interface StoreContextValue {
  cart: CartItemLocal[];
  cartCount: number;
  cartSubtotalPaise: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (item: CartItemLocal) => void;
  updateQuantity: (productId: string, variantId: string | null, quantity: number) => void;
  removeFromCart: (productId: string, variantId: string | null) => void;
  clearCart: () => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  recentlyViewedIds: string[];
  recordProductView: (productId: string) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_KEY = 'ma444_cart_v1';
const WISHLIST_KEY = 'ma444_wishlist_v1';
const RECENT_KEY = 'ma444_recent_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItemLocal[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3000);
  }, []);

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_KEY);
      if (savedCart) setCart(JSON.parse(savedCart));

      const savedWish = localStorage.getItem(WISHLIST_KEY);
      if (savedWish) setWishlistIds(JSON.parse(savedWish));

      const savedRecent = localStorage.getItem(RECENT_KEY);
      if (savedRecent) setRecentlyViewedIds(JSON.parse(savedRecent));
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  // Persist cart to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, hydrated]);

  // Persist wishlist to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds, hydrated]);

  // Sync wishlist with Supabase if authenticated
  useEffect(() => {
    if (!hydrated || !isSupabaseConfigured()) return;
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase
        .from('wishlist_items')
        .select('product_id')
        .eq('user_id', user.id);
      if (data && data.length > 0) {
        const dbIds = data.map((r) => r.product_id);
        setWishlistIds((prev) => Array.from(new Set([...prev, ...dbIds])));
      }
    });
  }, [hydrated]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const syncCartItemToDb = async (
    productId: string,
    variantId: string | null,
    quantity: number
  ) => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    if (quantity <= 0) {
      let query = supabase
        .from('cart_items')
        .delete()
        .eq('user_id', user.id)
        .eq('product_id', productId);
      query = variantId ? query.eq('variant_id', variantId) : query.is('variant_id', null);
      await query;
    } else {
      await supabase.from('cart_items').upsert(
        {
          user_id: user.id,
          product_id: productId,
          variant_id: variantId,
          quantity,
        },
        { onConflict: 'user_id,product_id,variant_id' }
      );
    }
  };

  const addToCart = useCallback(
    (item: CartItemLocal) => {
      if (item.unit_price_paise <= 0) {
        showToast('This artwork is currently awaiting pricing.');
        return;
      }
      if (item.max_stock <= 0) {
        showToast('This item is currently out of stock.');
        return;
      }

      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.product_id === item.product_id && i.variant_id === item.variant_id
        );
        let nextQty = item.quantity;
        let updated: CartItemLocal[];
        if (idx >= 0) {
          nextQty = Math.min(prev[idx].quantity + item.quantity, item.max_stock);
          updated = prev.map((entry, i) =>
            i === idx ? { ...entry, quantity: nextQty } : entry
          );
        } else {
          nextQty = Math.min(item.quantity, item.max_stock);
          updated = [...prev, { ...item, quantity: nextQty }];
        }
        syncCartItemToDb(item.product_id, item.variant_id, nextQty);
        return updated;
      });
      showToast(`Added ${item.title} to bag`);
      setIsCartOpen(true);
    },
    [showToast]
  );

  const updateQuantity = useCallback(
    (productId: string, variantId: string | null, quantity: number) => {
      if (quantity <= 0) {
        setCart((prev) =>
          prev.filter((i) => !(i.product_id === productId && i.variant_id === variantId))
        );
        syncCartItemToDb(productId, variantId, 0);
        return;
      }
      setCart((prev) =>
        prev.map((i) => {
          if (i.product_id === productId && i.variant_id === variantId) {
            const clamped = Math.min(quantity, Math.max(1, i.max_stock));
            syncCartItemToDb(productId, variantId, clamped);
            return { ...i, quantity: clamped };
          }
          return i;
        })
      );
    },
    []
  );

  const removeFromCart = useCallback((productId: string, variantId: string | null) => {
    setCart((prev) =>
      prev.filter((i) => !(i.product_id === productId && i.variant_id === variantId))
    );
    syncCartItemToDb(productId, variantId, 0);
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (user) {
          supabase.from('cart_items').delete().eq('user_id', user.id);
        }
      });
    }
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');

        if (isSupabaseConfigured()) {
          const supabase = createClient();
          supabase.auth.getUser().then(({ data: { user } }) => {
            if (!user) return;
            if (exists) {
              supabase
                .from('wishlist_items')
                .delete()
                .eq('user_id', user.id)
                .eq('product_id', productId);
            } else {
              supabase
                .from('wishlist_items')
                .upsert({ user_id: user.id, product_id: productId }, { onConflict: 'user_id,product_id' });
            }
          });
        }
        return next;
      });
    },
    [showToast]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const recordProductView = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotalPaise = cart.reduce(
    (acc, item) => acc + item.unit_price_paise * item.quantity,
    0
  );

  return (
    <StoreContext.Provider
      value={{
        cart,
        cartCount,
        cartSubtotalPaise,
        isCartOpen,
        openCart,
        closeCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        wishlistIds,
        toggleWishlist,
        isWishlisted,
        recentlyViewedIds,
        recordProductView,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 border border-acid/40 bg-[#141414]/95 backdrop-blur-md px-5 py-3 text-xs font-mono uppercase tracking-widest text-white shadow-2xl"
        >
          <span className="text-acid mr-2">●</span>
          {toast}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
