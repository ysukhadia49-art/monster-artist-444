'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { formatINR } from '@/lib/utils/format';

export default function CartPage() {
  const { cart, cartSubtotalPaise, updateQuantity, removeFromCart, showToast } = useStore();
  const [couponCode, setCouponCode] = useState('');
  const [discountPaise, setDiscountPaise] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [shippingConfig, setShippingConfig] = useState({
    shippingRatePaise: 0,
    freeThresholdPaise: 0,
    taxPercentage: 0,
  });

  useEffect(() => {
    fetch('/api/store/config')
      .then((r) => r.json())
      .then((d) => {
        if (d.shippingRatePaise !== undefined) {
          setShippingConfig({
            shippingRatePaise: d.shippingRatePaise,
            freeThresholdPaise: d.freeThresholdPaise,
            taxPercentage: d.taxPercentage,
          });
        }
      })
      .catch(() => {});
  }, []);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode, subtotalPaise: cartSubtotalPaise }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Invalid coupon');
        setDiscountPaise(0);
        setAppliedCoupon(null);
      } else {
        setDiscountPaise(data.discountPaise);
        setAppliedCoupon(data.code);
        showToast(`Coupon ${data.code} applied`);
      }
    } catch {
      showToast('Could not validate coupon');
    }
  };

  const afterDiscount = Math.max(0, cartSubtotalPaise - discountPaise);
  const shippingPaise =
    shippingConfig.freeThresholdPaise > 0 &&
    afterDiscount >= shippingConfig.freeThresholdPaise
      ? 0
      : shippingConfig.shippingRatePaise;
  const taxPaise =
    shippingConfig.taxPercentage > 0
      ? Math.round((afterDiscount * shippingConfig.taxPercentage) / 100)
      : 0;
  const estimatedTotal = afterDiscount + shippingPaise + taxPaise;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-white/10 pb-8 mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
          {'///'} SHOPPING BAG
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold uppercase tracking-tight text-white">
          YOUR BAG
        </h1>
      </div>

      {cart.length === 0 ? (
        <div className="border border-white/10 bg-[#141414] p-14 text-center">
          <ShoppingBag className="mx-auto mb-4 h-12 w-12 text-white/20" />
          <h2 className="font-display text-2xl font-bold uppercase text-white">
            Your shopping bag is empty
          </h2>
          <p className="mt-2 text-sm text-muted">
            Add handcrafted illuminated can art to begin checkout.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-block bg-acid px-7 py-3.5 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Items List */}
          <div className="lg:col-span-8 space-y-4">
            {cart.map((item) => (
              <div
                key={`${item.product_id}-${item.variant_id || 'default'}`}
                className="flex flex-col sm:flex-row gap-5 border border-white/10 bg-[#141414] p-4"
              >
                <Link
                  href={`/products/${item.slug}`}
                  className="h-28 w-28 shrink-0 overflow-hidden border border-white/10 bg-[#080808]"
                >
                  {item.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-mono text-[10px] text-muted">
                      NO IMG
                    </div>
                  )}
                </Link>

                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link
                        href={`/products/${item.slug}`}
                        className="font-display text-lg font-bold uppercase text-white hover:text-acid"
                      >
                        {item.title}
                      </Link>
                      {item.variant_label && (
                        <p className="mt-1 font-mono text-xs uppercase text-muted">
                          Colour: {item.variant_label}
                        </p>
                      )}
                      <p className="mt-1 font-mono text-xs text-silver">
                        Unit: {formatINR(item.unit_price_paise)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.product_id, item.variant_id)}
                      aria-label={`Remove ${item.title}`}
                      className="text-muted hover:text-neon-pink"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center border border-white/20 bg-[#080808]">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.product_id, item.variant_id, item.quantity - 1)
                        }
                        className="p-2 text-silver hover:text-white"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-4 font-mono text-xs text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.product_id, item.variant_id, item.quantity + 1)
                        }
                        disabled={item.quantity >= item.max_stock}
                        className="p-2 text-silver hover:text-white disabled:opacity-30"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="font-mono text-base font-bold text-white">
                      {formatINR(item.unit_price_paise * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))}

            <Link
              href="/shop"
              className="inline-block font-mono text-xs uppercase tracking-widest text-silver hover:text-acid pt-2"
            >
              ← Continue Shopping
            </Link>
          </div>

          {/* Summary */}
          <aside className="lg:col-span-4">
            <div className="border border-white/15 bg-[#141414] p-6 space-y-5">
              <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-white border-b border-white/10 pb-3">
                Order Summary
              </h2>

              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="COUPON CODE"
                    className="w-full border border-white/15 bg-[#080808] py-2 pl-9 pr-3 font-mono text-xs uppercase text-white placeholder:text-muted focus:border-acid focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="border border-white/25 px-4 py-2 font-mono text-xs uppercase text-white hover:border-acid hover:text-acid"
                >
                  Apply
                </button>
              </form>

              <dl className="space-y-2.5 text-xs border-t border-white/10 pt-4">
                <div className="flex justify-between">
                  <dt className="font-mono uppercase text-muted">Subtotal</dt>
                  <dd className="font-mono text-white">{formatINR(cartSubtotalPaise)}</dd>
                </div>
                {discountPaise > 0 && (
                  <div className="flex justify-between text-acid">
                    <dt className="font-mono uppercase">Discount ({appliedCoupon})</dt>
                    <dd className="font-mono">-{formatINR(discountPaise)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="font-mono uppercase text-muted">Estimated Shipping</dt>
                  <dd className="font-mono text-white">
                    {shippingPaise === 0 ? 'FREE' : formatINR(shippingPaise)}
                  </dd>
                </div>
                {taxPaise > 0 && (
                  <div className="flex justify-between">
                    <dt className="font-mono uppercase text-muted">
                      Tax ({shippingConfig.taxPercentage}%)
                    </dt>
                    <dd className="font-mono text-white">{formatINR(taxPaise)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-white/10 pt-3 text-base font-bold">
                  <dt className="font-mono uppercase text-white">Total</dt>
                  <dd className="font-mono text-acid">{formatINR(estimatedTotal)}</dd>
                </div>
              </dl>

              <Link
                href={
                  appliedCoupon
                    ? `/checkout?coupon=${encodeURIComponent(appliedCoupon)}`
                    : '/checkout'
                }
                className="flex w-full items-center justify-center gap-2 bg-acid py-4 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white transition-colors"
              >
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
