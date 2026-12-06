'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { CheckCircle2, Lock, ShieldCheck, Tag } from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { formatINR, INDIAN_STATES } from '@/lib/utils/format';
import type { Address, StoreSettings } from '@/types/database';
import { trackEvent } from '@/lib/utils/analytics';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

interface CheckoutClientProps {
  settings: StoreSettings;
  savedAddresses: Address[];
  userEmail: string | null;
  userName: string | null;
  initialCoupon?: string;
}

export function CheckoutClient({
  settings,
  savedAddresses,
  userEmail,
  userName,
  initialCoupon = '',
}: CheckoutClientProps) {
  const { cart, cartSubtotalPaise, clearCart, showToast } = useStore();

  const [fullName, setFullName] = useState(userName || '');
  const [email, setEmail] = useState(userEmail || '');
  const [phone, setPhone] = useState('');
  const [houseFlat, setHouseFlat] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Maharashtra');
  const [pinCode, setPinCode] = useState('');

  const [sameBilling, setSameBilling] = useState(true);
  const [billingHouseFlat, setBillingHouseFlat] = useState('');
  const [billingStreet, setBillingStreet] = useState('');
  const [billingCity, setBillingCity] = useState('');
  const [billingState] = useState('Maharashtra');
  const [billingPin, setBillingPin] = useState('');

  const [couponCode, setCouponCode] = useState(initialCoupon);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountPaise, setDiscountPaise] = useState(0);

  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>(
    settings.razorpay_enabled ? 'razorpay' : 'cod'
  );
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    totalPaise: number;
    paymentMethod: string;
  } | null>(null);

  // Pre-fill default saved address
  useEffect(() => {
    const def = savedAddresses.find((a) => a.is_default) || savedAddresses[0];
    if (def) {
      setFullName(def.full_name);
      setPhone(def.phone);
      setHouseFlat(def.house_flat);
      setStreetAddress(def.street_address);
      setLandmark(def.landmark || '');
      setCity(def.city);
      setStateName(def.state);
      setPinCode(def.pin_code);
    }
  }, [savedAddresses]);

  useEffect(() => {
    if (cart.length > 0) {
      trackEvent('begin_checkout', {
        currency: 'INR',
        value: cartSubtotalPaise / 100,
      });
    }
  }, [cart.length, cartSubtotalPaise]);

  const applySavedAddress = (addr: Address) => {
    setFullName(addr.full_name);
    setPhone(addr.phone);
    setHouseFlat(addr.house_flat);
    setStreetAddress(addr.street_address);
    setLandmark(addr.landmark || '');
    setCity(addr.city);
    setStateName(addr.state);
    setPinCode(addr.pin_code);
  };

  const handleApplyCoupon = async () => {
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
      showToast('Failed to validate coupon');
    }
  };

  const afterDiscount = Math.max(0, cartSubtotalPaise - discountPaise);
  const shippingPaise =
    settings.free_shipping_threshold_paise > 0 &&
    afterDiscount >= settings.free_shipping_threshold_paise
      ? 0
      : settings.shipping_rate_paise;
  const taxPaise =
    settings.tax_percentage > 0
      ? Math.round((afterDiscount * settings.tax_percentage) / 100)
      : 0;
  const totalPaise = afterDiscount + shippingPaise + taxPaise;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    setProcessing(true);
    setError(null);

    const shippingAddress = {
      full_name: fullName,
      email,
      phone,
      house_flat: houseFlat,
      street_address: streetAddress,
      landmark,
      city,
      state: stateName,
      pin_code: pinCode,
    };

    const billingAddress = sameBilling
      ? shippingAddress
      : {
          ...shippingAddress,
          house_flat: billingHouseFlat || houseFlat,
          street_address: billingStreet || streetAddress,
          city: billingCity || city,
          state: billingState || stateName,
          pin_code: billingPin || pinCode,
        };

    try {
      const res = await fetch('/api/checkout/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod,
          couponCode: appliedCoupon,
          shippingAddress,
          billingAddress,
          notes,
          items: cart.map((i) => ({
            product_id: i.product_id,
            variant_id: i.variant_id,
            quantity: i.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to create order.');
        setProcessing(false);
        return;
      }

      if (paymentMethod === 'cod') {
        clearCart();
        trackEvent('purchase', {
          transaction_id: data.orderNumber,
          currency: 'INR',
          value: data.totalPaise / 100,
        });
        setConfirmedOrder({
          orderNumber: data.orderNumber,
          totalPaise: data.totalPaise,
          paymentMethod: 'COD',
        });
        setProcessing(false);
        return;
      }

      // Razorpay Flow
      if (!window.Razorpay || !data.razorpayOrderId || !data.razorpayKeyId) {
        setError(
          'Razorpay gateway is not initialized. Please ensure NEXT_PUBLIC_RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are configured.'
        );
        setProcessing(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: data.razorpayKeyId,
        amount: data.totalPaise,
        currency: 'INR',
        name: settings.brand_name,
        description: `Order ${data.orderNumber}`,
        order_id: data.razorpayOrderId,
        prefill: {
          name: fullName,
          email,
          contact: phone,
        },
        theme: {
          color: '#B6FF00',
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch('/api/checkout/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderId: data.orderId,
                orderNumber: data.orderNumber,
                ...response,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) {
              setError(verifyData.error || 'Payment verification failed.');
            } else {
              clearCart();
              trackEvent('purchase', {
                transaction_id: data.orderNumber,
                currency: 'INR',
                value: data.totalPaise / 100,
              });
              setConfirmedOrder({
                orderNumber: data.orderNumber,
                totalPaise: data.totalPaise,
                paymentMethod: 'Razorpay',
              });
            }
          } catch {
            setError('Payment verification network error.');
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            setError('Payment was cancelled before completion.');
          },
        },
      });

      rzp.open();
    } catch {
      setError('Checkout error. Please try again.');
      setProcessing(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="border border-acid/40 bg-[#141414] p-10 space-y-5">
          <CheckCircle2 className="mx-auto h-12 w-12 text-acid" />
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-acid">
            ORDER CONFIRMED
          </p>
          <h1 className="font-display text-3xl font-bold uppercase text-white">
            THANK YOU FOR YOUR ORDER
          </h1>
          <p className="font-mono text-sm text-white">
            Order Number: <span className="text-acid">{confirmedOrder.orderNumber}</span>
          </p>
          <p className="font-mono text-sm text-silver">
            Total Paid / Payable: {formatINR(confirmedOrder.totalPaise)} (
            {confirmedOrder.paymentMethod})
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-4">
            <Link
              href={`/orders/${confirmedOrder.orderNumber}/invoice`}
              className="border border-white/25 px-6 py-3 font-mono text-xs uppercase tracking-widest text-white hover:border-acid hover:text-acid"
            >
              View / Print Invoice
            </Link>
            <Link
              href="/account"
              className="bg-acid px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white"
            >
              Track Order
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold uppercase text-white">
          Your bag is empty
        </h1>
        <Link
          href="/shop"
          className="mt-6 inline-block bg-acid px-7 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="border-b border-white/10 pb-6 mb-10 flex items-center justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
              {'///'} SECURE INDIAN CHECKOUT
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold uppercase text-white sm:text-4xl">
              CHECKOUT
            </h1>
          </div>
          <div className="hidden sm:flex items-center gap-2 font-mono text-xs text-muted">
            <Lock className="h-4 w-4 text-acid" /> Server-Verified Pricing
          </div>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-8">
            {/* Saved Addresses */}
            {savedAddresses.length > 0 && (
              <div className="border border-white/10 bg-[#141414] p-5 space-y-3">
                <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
                  Saved Addresses
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr)}
                      className="border border-white/15 bg-[#080808] p-3 text-left hover:border-acid transition-colors"
                    >
                      <p className="font-mono text-xs font-bold uppercase text-white">
                        {addr.label || 'Saved'} • {addr.full_name}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {addr.house_flat}, {addr.street_address}, {addr.city}, {addr.state} -{' '}
                        {addr.pin_code}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Shipping Details */}
            <div className="border border-white/10 bg-[#141414] p-6 space-y-4">
              <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
                01. Shipping Address (India)
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name *"
                  className="border border-white/15 bg-[#080808] px-3 py-2.5 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address *"
                  className="border border-white/15 bg-[#080808] px-3 py-2.5 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
                />
              </div>

              <input
                type="tel"
                required
                pattern="[0-9+\-\s]{10,15}"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile Number (10 digits) *"
                className="w-full border border-white/15 bg-[#080808] px-3 py-2.5 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={houseFlat}
                  onChange={(e) => setHouseFlat(e.target.value)}
                  placeholder="House / Flat / Building No. *"
                  className="border border-white/15 bg-[#080808] px-3 py-2.5 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="Street / Area / Colony *"
                  className="border border-white/15 bg-[#080808] px-3 py-2.5 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
                />
              </div>

              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="Landmark (Optional)"
                className="w-full border border-white/15 bg-[#080808] px-3 py-2.5 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City *"
                  className="border border-white/15 bg-[#080808] px-3 py-2.5 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
                />
                <select
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="border border-white/15 bg-[#080808] px-3 py-2.5 text-sm text-white focus:border-acid focus:outline-none"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  pattern="[1-9][0-9]{5}"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="PIN Code (6 digits) *"
                  className="border border-white/15 bg-[#080808] px-3 py-2.5 font-mono text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 pt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sameBilling}
                  onChange={(e) => setSameBilling(e.target.checked)}
                  className="h-4 w-4 accent-[#B6FF00]"
                />
                <span className="font-mono text-xs text-silver">
                  Billing address same as shipping address
                </span>
              </label>

              {!sameBilling && (
                <div className="space-y-3 border-t border-white/10 pt-4">
                  <p className="font-mono text-xs uppercase text-silver">Billing Address</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={billingHouseFlat}
                      onChange={(e) => setBillingHouseFlat(e.target.value)}
                      placeholder="Billing House / Flat *"
                      className="border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="text"
                      required
                      value={billingStreet}
                      onChange={(e) => setBillingStreet(e.target.value)}
                      placeholder="Billing Street *"
                      className="border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="text"
                      required
                      value={billingCity}
                      onChange={(e) => setBillingCity(e.target.value)}
                      placeholder="Billing City *"
                      className="border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="text"
                      required
                      pattern="[1-9][0-9]{5}"
                      maxLength={6}
                      value={billingPin}
                      onChange={(e) => setBillingPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="Billing PIN *"
                      className="border border-white/15 bg-[#080808] px-3 py-2 font-mono text-sm text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Payment Method */}
            <div className="border border-white/10 bg-[#141414] p-6 space-y-4">
              <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
                02. Payment Method
              </h2>
              <div className="space-y-3">
                {settings.razorpay_enabled && (
                  <label
                    className={`flex cursor-pointer items-center justify-between border p-4 ${
                      paymentMethod === 'razorpay'
                        ? 'border-acid bg-acid/5'
                        : 'border-white/15 bg-[#080808]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'razorpay'}
                        onChange={() => setPaymentMethod('razorpay')}
                        className="accent-[#B6FF00]"
                      />
                      <div>
                        <p className="font-mono text-xs font-bold uppercase text-white">
                          UPI / Cards / NetBanking (Razorpay)
                        </p>
                        <p className="text-xs text-muted">
                          Encrypted payment gateway with server-side signature verification.
                        </p>
                      </div>
                    </div>
                    <ShieldCheck className="h-5 w-5 text-acid" />
                  </label>
                )}

                {settings.cod_enabled && (
                  <label
                    className={`flex cursor-pointer items-center justify-between border p-4 ${
                      paymentMethod === 'cod'
                        ? 'border-acid bg-acid/5'
                        : 'border-white/15 bg-[#080808]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'cod'}
                        onChange={() => setPaymentMethod('cod')}
                        className="accent-[#B6FF00]"
                      />
                      <div>
                        <p className="font-mono text-xs font-bold uppercase text-white">
                          Cash on Delivery (COD)
                        </p>
                        <p className="text-xs text-muted">
                          Pay in cash upon delivery.
                        </p>
                      </div>
                    </div>
                  </label>
                )}
              </div>

              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Order notes / delivery instructions (optional)"
                className="w-full border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
              />
            </div>

            {error && (
              <p className="border border-neon-pink/50 bg-neon-pink/10 px-4 py-3 font-mono text-xs text-neon-pink">
                {error}
              </p>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24 border border-white/15 bg-[#141414] p-6 space-y-5">
              <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-white border-b border-white/10 pb-3">
                Order Summary ({cart.length})
              </h2>

              <ul className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <li
                    key={`${item.product_id}-${item.variant_id || 'default'}`}
                    className="flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-white">
                        {item.title} × {item.quantity}
                      </p>
                      {item.variant_label && (
                        <p className="font-mono text-[10px] text-muted">
                          {item.variant_label}
                        </p>
                      )}
                    </div>
                    <span className="font-mono text-white">
                      {formatINR(item.unit_price_paise * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex gap-2 border-t border-white/10 pt-4">
                <div className="relative flex-1">
                  <Tag className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="COUPON CODE"
                    className="w-full border border-white/15 bg-[#080808] py-2 pl-9 pr-3 font-mono text-xs uppercase text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="border border-white/25 px-4 py-2 font-mono text-xs uppercase text-white hover:border-acid hover:text-acid"
                >
                  Apply
                </button>
              </div>

              <dl className="space-y-2 text-xs border-t border-white/10 pt-4">
                <div className="flex justify-between">
                  <dt className="font-mono uppercase text-muted">Subtotal</dt>
                  <dd className="font-mono text-white">{formatINR(cartSubtotalPaise)}</dd>
                </div>
                {discountPaise > 0 && (
                  <div className="flex justify-between text-acid">
                    <dt className="font-mono uppercase">Discount</dt>
                    <dd className="font-mono">-{formatINR(discountPaise)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="font-mono uppercase text-muted">Shipping</dt>
                  <dd className="font-mono text-white">
                    {shippingPaise === 0 ? 'FREE' : formatINR(shippingPaise)}
                  </dd>
                </div>
                {taxPaise > 0 && (
                  <div className="flex justify-between">
                    <dt className="font-mono uppercase text-muted">
                      Tax ({settings.tax_percentage}%)
                    </dt>
                    <dd className="font-mono text-white">{formatINR(taxPaise)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-white/10 pt-3 text-base font-bold">
                  <dt className="font-mono uppercase text-white">Total</dt>
                  <dd className="font-mono text-acid">{formatINR(totalPaise)}</dd>
                </div>
              </dl>

              <button
                type="submit"
                disabled={processing}
                className="w-full bg-acid py-4 font-mono text-xs font-bold uppercase tracking-[0.2em] text-black hover:bg-white transition-colors disabled:opacity-50"
              >
                {processing
                  ? 'Processing Order...'
                  : paymentMethod === 'razorpay'
                  ? `Pay ${formatINR(totalPaise)}`
                  : `Place COD Order (${formatINR(totalPaise)})`}
              </button>
            </div>
          </aside>
        </form>
      </div>
    </>
  );
}
