'use client';

import React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { formatINR } from '@/lib/utils/format';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotalPaise,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeFromCart,
  } = useStore();

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.25 }}
            aria-label="Shopping Bag"
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-white/15 bg-[#080808]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-acid" />
                <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-white">
                  Your Bag ({cartCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={closeCart}
                className="p-1.5 text-muted hover:text-white transition-colors"
                aria-label="Close bag"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag className="mb-4 h-10 w-10 text-white/20" />
                  <p className="font-display text-lg font-bold uppercase tracking-wider text-white">
                    Your bag is empty
                  </p>
                  <p className="mt-2 text-sm text-muted">
                    Explore handcrafted illuminated can art or build your own custom piece.
                  </p>
                  <Link
                    href="/shop"
                    onClick={closeCart}
                    className="mt-6 border border-acid bg-acid px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white transition-colors"
                  >
                    Shop The Drop
                  </Link>
                </div>
              ) : (
                <ul className="space-y-4">
                  {cart.map((item) => (
                    <li
                      key={`${item.product_id}-${item.variant_id || 'default'}`}
                      className="flex gap-4 border border-white/10 bg-[#141414] p-3"
                    >
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={closeCart}
                        className="h-20 w-20 shrink-0 overflow-hidden border border-white/10 bg-[#080808]"
                      >
                        {item.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.image_url}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-muted">
                            NO IMG
                          </div>
                        )}
                      </Link>
                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/products/${item.slug}`}
                              onClick={closeCart}
                              className="font-display text-sm font-bold uppercase tracking-wide text-white hover:text-acid"
                            >
                              {item.title}
                            </Link>
                            {item.variant_label && (
                              <p className="mt-0.5 font-mono text-[11px] uppercase text-muted">
                                Colour: {item.variant_label}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.product_id, item.variant_id)}
                            className="text-muted hover:text-neon-pink transition-colors"
                            aria-label={`Remove ${item.title}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center border border-white/15 bg-[#080808]">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.product_id, item.variant_id, item.quantity - 1)
                              }
                              className="p-1.5 text-silver hover:text-white"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="px-3 font-mono text-xs text-white">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.product_id, item.variant_id, item.quantity + 1)
                              }
                              disabled={item.quantity >= item.max_stock}
                              className="p-1.5 text-silver hover:text-white disabled:opacity-30"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="font-mono text-sm font-bold text-white">
                            {formatINR(item.unit_price_paise * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer */}
            {cart.length > 0 && (
              <div className="border-t border-white/10 bg-[#141414] px-6 py-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-widest text-muted">
                    Subtotal
                  </span>
                  <span className="font-mono text-lg font-bold text-white">
                    {formatINR(cartSubtotalPaise)}
                  </span>
                </div>
                <p className="font-mono text-[11px] text-muted">
                  Shipping &amp; taxes calculated at checkout. Prices verified server-side.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/cart"
                    onClick={closeCart}
                    className="flex items-center justify-center border border-white/20 px-4 py-3 font-mono text-xs uppercase tracking-widest text-white hover:border-white transition-colors"
                  >
                    View Bag
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={closeCart}
                    className="flex items-center justify-center gap-2 bg-acid px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white transition-colors"
                  >
                    Checkout <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
