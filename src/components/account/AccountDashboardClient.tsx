'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Package,
  MapPin,
  Heart,
  Sparkles,
  User as UserIcon,
  LogOut,
  FileText,
  Trash2,
} from 'lucide-react';
import type {
  Address,
  CustomOrderRequest,
  Order,
  Product,
  Profile,
} from '@/types/database';
import {
  formatINR,
  INDIAN_STATES,
  ORDER_STATUS_LABELS,
  ORDER_TIMELINE_STEPS,
} from '@/lib/utils/format';
import { createClient } from '@/lib/supabase/client';
import { useStore } from '@/components/providers/StoreProvider';
import { ProductCard } from '@/components/shop/ProductCard';

interface AccountDashboardClientProps {
  profile: Profile | null;
  userEmail: string;
  initialOrders: Order[];
  initialAddresses: Address[];
  initialCustomOrders: CustomOrderRequest[];
  wishlistProducts: Product[];
}

export function AccountDashboardClient({
  profile,
  userEmail,
  initialOrders,
  initialAddresses,
  initialCustomOrders,
  wishlistProducts,
}: AccountDashboardClientProps) {
  const router = useRouter();
  const { showToast } = useStore();
  const [tab, setTab] = useState<'orders' | 'custom' | 'addresses' | 'wishlist' | 'profile'>('orders');

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [addresses, setAddresses] = useState<Address[]>(initialAddresses);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    full_name: profile?.full_name || '',
    phone: profile?.phone || '',
    house_flat: '',
    street_address: '',
    landmark: '',
    city: '',
    state: 'Maharashtra',
    pin_code: '',
  });
  const [customOrders, setCustomOrders] = useState<CustomOrderRequest[]>(initialCustomOrders);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const supabase = createClient();
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName, phone })
      .eq('id', profile?.id);

    if (error) {
      showToast(error.message);
    } else {
      showToast('Profile updated');
    }
    setSavingProfile(false);
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    const { data, error } = await supabase
      .from('addresses')
      .insert({
        ...newAddr,
        user_id: profile?.id,
        is_default: addresses.length === 0,
      })
      .select()
      .single();
    if (error) {
      showToast(error.message);
    } else if (data) {
      setAddresses((prev) => [...prev, data as Address]);
      setNewAddr({
        label: 'Home',
        full_name: fullName,
        phone,
        house_flat: '',
        street_address: '',
        landmark: '',
        city: '',
        state: 'Maharashtra',
        pin_code: '',
      });
      showToast('Address saved');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.from('addresses').delete().eq('id', id);
    if (!error) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('Address removed');
    }
  };

  const handleAcceptQuote = async (reqId: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from('custom_order_requests')
      .update({ status: 'accepted' })
      .eq('id', reqId);
    if (error) {
      showToast(error.message);
    } else {
      setCustomOrders((prev) =>
        prev.map((c) => (c.id === reqId ? { ...c, status: 'accepted' } : c))
      );
      showToast('Quotation accepted! Studio will contact you for payment & production.');
    }
  };

  const tabs = [
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'custom', label: 'Custom Quotes', icon: Sparkles },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'wishlist', label: 'Wishlist', icon: Heart },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ] as const;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-8 mb-8 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
            {'///'} CUSTOMER ACCOUNT
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold uppercase text-white sm:text-4xl">
            {fullName || userEmail}
          </h1>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 border border-white/20 px-4 py-2 font-mono text-xs uppercase tracking-wider text-silver hover:border-neon-pink hover:text-neon-pink"
        >
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>

      {/* Tabs */}
      <div className="mb-8 flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 border px-4 py-2.5 font-mono text-xs uppercase tracking-wider transition-colors ${
                tab === t.id
                  ? 'border-acid bg-acid text-black font-bold'
                  : 'border-white/15 bg-[#141414] text-silver hover:border-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="space-y-6">
          {initialOrders.length === 0 ? (
            <div className="border border-white/10 bg-[#141414] p-10 text-center">
              <p className="font-display text-lg font-bold uppercase text-white">
                No orders placed yet
              </p>
              <Link
                href="/shop"
                className="mt-4 inline-block bg-acid px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-black"
              >
                Explore Shop
              </Link>
            </div>
          ) : (
            initialOrders.map((order) => {
              const currentStepIdx = ORDER_TIMELINE_STEPS.indexOf(
                order.status as (typeof ORDER_TIMELINE_STEPS)[number]
              );
              const shipment = order.shipments?.[0];

              return (
                <div
                  key={order.id}
                  className="border border-white/15 bg-[#141414] p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                    <div>
                      <p className="font-mono text-sm font-bold text-acid">
                        {order.order_number}
                      </p>
                      <p className="font-mono text-xs text-muted">
                        Placed {new Date(order.created_at).toLocaleDateString('en-IN')} •{' '}
                        {order.payment_method.toUpperCase()} ({order.payment_status})
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-base font-bold text-white">
                        {formatINR(order.total_paise)}
                      </span>
                      <Link
                        href={`/orders/${order.order_number}/invoice`}
                        className="inline-flex items-center gap-1.5 border border-white/20 px-3 py-1.5 font-mono text-xs uppercase text-white hover:border-acid hover:text-acid"
                      >
                        <FileText className="h-3.5 w-3.5" /> Invoice
                      </Link>
                    </div>
                  </div>

                  {/* Tracking Timeline */}
                  {order.status === 'cancelled' ? (
                    <div className="border border-neon-pink/40 bg-neon-pink/10 px-4 py-2 font-mono text-xs uppercase text-neon-pink">
                      Order Cancelled
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                      {ORDER_TIMELINE_STEPS.map((step, idx) => {
                        const completed = currentStepIdx >= idx;
                        return (
                          <div
                            key={step}
                            className={`border p-2.5 font-mono text-[10px] uppercase ${
                              completed
                                ? 'border-acid/60 bg-acid/10 text-acid'
                                : 'border-white/10 bg-[#080808] text-muted'
                            }`}
                          >
                            {ORDER_STATUS_LABELS[step]}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Shipment Tracking */}
                  {shipment && (shipment.tracking_number || shipment.courier_name) && (
                    <div className="border border-white/10 bg-[#080808] p-3 font-mono text-xs text-silver">
                      Courier: <span className="text-white">{shipment.courier_name || 'TBA'}</span>{' '}
                      • Tracking:{' '}
                      <span className="text-acid">{shipment.tracking_number || 'Pending'}</span>
                      {shipment.tracking_url && (
                        <a
                          href={shipment.tracking_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-3 underline text-acid"
                        >
                          Track Shipment →
                        </a>
                      )}
                    </div>
                  )}

                  {/* Items */}
                  <ul className="divide-y divide-white/10 text-xs">
                    {order.order_items?.map((item) => (
                      <li key={item.id} className="flex justify-between py-2">
                        <span className="text-white">
                          {item.product_title}{' '}
                          {item.variant_label ? `(${item.variant_label})` : ''} ×{' '}
                          {item.quantity}
                        </span>
                        <span className="font-mono text-silver">
                          {formatINR(item.total_paise)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* CUSTOM QUOTES TAB */}
      {tab === 'custom' && (
        <div className="space-y-4">
          {customOrders.length === 0 ? (
            <div className="border border-white/10 bg-[#141414] p-10 text-center">
              <p className="font-display text-lg font-bold uppercase text-white">
                No custom order requests
              </p>
              <Link
                href="/custom-orders"
                className="mt-4 inline-block bg-acid px-6 py-2.5 font-mono text-xs font-bold uppercase text-black"
              >
                Create Custom Request
              </Link>
            </div>
          ) : (
            customOrders.map((req) => (
              <div
                key={req.id}
                className="border border-white/15 bg-[#141414] p-5 flex flex-col sm:flex-row justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="font-mono text-xs text-acid">{req.request_number}</p>
                  <h3 className="font-display text-lg font-bold uppercase text-white">
                    {req.beverage_can_design} • {req.lighting_color}
                  </h3>
                  <p className="text-xs text-muted">
                    Style: {req.artwork_style} • Qty: {req.quantity}
                    {req.custom_text ? ` • Text: "${req.custom_text}"` : ''}
                  </p>
                  {req.admin_notes && (
                    <p className="text-xs text-silver pt-1">Studio Note: {req.admin_notes}</p>
                  )}
                </div>
                <div className="flex flex-col items-start sm:items-end justify-between gap-2">
                  <span className="border border-white/20 px-2.5 py-1 font-mono text-[10px] uppercase text-white">
                    {req.status.replace('_', ' ')}
                  </span>
                  {req.quoted_price_paise && (
                    <p className="font-mono text-base font-bold text-acid">
                      Quote: {formatINR(req.quoted_price_paise)}
                    </p>
                  )}
                  {req.status === 'quoted' && (
                    <button
                      type="button"
                      onClick={() => handleAcceptQuote(req.id)}
                      className="bg-acid px-4 py-2 font-mono text-xs font-bold uppercase text-black hover:bg-white"
                    >
                      Accept Quotation
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ADDRESSES TAB */}
      {tab === 'addresses' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="flex items-start justify-between border border-white/15 bg-[#141414] p-5"
              >
                <div className="space-y-1 text-sm">
                  <p className="font-mono text-xs uppercase text-acid">
                    {addr.label || 'Address'} {addr.is_default ? '• DEFAULT' : ''}
                  </p>
                  <p className="font-bold text-white">{addr.full_name}</p>
                  <p className="text-silver">
                    {addr.house_flat}, {addr.street_address}
                    {addr.landmark ? `, ${addr.landmark}` : ''}
                  </p>
                  <p className="text-silver">
                    {addr.city}, {addr.state} - {addr.pin_code}
                  </p>
                  <p className="font-mono text-xs text-muted">{addr.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAddress(addr.id)}
                  aria-label="Delete address"
                  className="text-muted hover:text-neon-pink"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="lg:col-span-5 border border-white/15 bg-[#141414] p-6 space-y-3"
          >
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
              Add New Address
            </h2>
            <input
              type="text"
              required
              value={newAddr.full_name}
              onChange={(e) => setNewAddr({ ...newAddr, full_name: e.target.value })}
              placeholder="Full Name *"
              className="w-full border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
            />
            <input
              type="tel"
              required
              value={newAddr.phone}
              onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
              placeholder="Phone *"
              className="w-full border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              required
              value={newAddr.house_flat}
              onChange={(e) => setNewAddr({ ...newAddr, house_flat: e.target.value })}
              placeholder="House / Flat *"
              className="w-full border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              required
              value={newAddr.street_address}
              onChange={(e) => setNewAddr({ ...newAddr, street_address: e.target.value })}
              placeholder="Street / Area *"
              className="w-full border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={newAddr.city}
                onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                placeholder="City *"
                className="border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                required
                pattern="[1-9][0-9]{5}"
                maxLength={6}
                value={newAddr.pin_code}
                onChange={(e) =>
                  setNewAddr({ ...newAddr, pin_code: e.target.value.replace(/\D/g, '') })
                }
                placeholder="PIN *"
                className="border border-white/15 bg-[#080808] px-3 py-2 font-mono text-sm text-white"
              />
            </div>
            <select
              value={newAddr.state}
              onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
              className="w-full border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
            >
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="w-full bg-acid py-3 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white"
            >
              Save Address
            </button>
          </form>
        </div>
      )}

      {/* WISHLIST TAB */}
      {tab === 'wishlist' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <div className="border border-white/10 bg-[#141414] p-10 text-center">
              <p className="font-display text-lg font-bold uppercase text-white">
                Your wishlist is empty
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {wishlistProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* PROFILE TAB */}
      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-lg border border-white/15 bg-[#141414] p-6 space-y-4"
        >
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
            Profile Settings
          </h2>
          <div>
            <label className="block font-mono text-[11px] uppercase text-muted mb-1">
              Email
            </label>
            <input
              type="email"
              disabled
              value={userEmail}
              className="w-full border border-white/10 bg-[#080808] px-3 py-2.5 text-sm text-muted"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase text-muted mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full border border-white/15 bg-[#080808] px-3 py-2.5 text-sm text-white focus:border-acid focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase text-muted mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-white/15 bg-[#080808] px-3 py-2.5 text-sm text-white focus:border-acid focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="bg-acid px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white"
          >
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}
    </div>
  );
}
