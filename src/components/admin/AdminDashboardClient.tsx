'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Box,
  ShoppingCart,
  Sparkles,
  Tag,
  Settings as SettingsIcon,
  Plus,
  Download,
  LogOut,
  Upload,
  Trash2,
} from 'lucide-react';
import type {
  Collection,
  Coupon,
  CustomOrderRequest,
  InstagramPost,
  Order,
  Product,
  StoreSettings,
} from '@/types/database';
import { formatINR, ORDER_STATUS_LABELS } from '@/lib/utils/format';
import { createClient } from '@/lib/supabase/client';
import { useStore } from '@/components/providers/StoreProvider';

interface AdminDashboardClientProps {
  adminRole: string;
  adminEmail: string;
  initialProducts: Product[];
  initialOrders: Order[];
  initialCustomOrders: CustomOrderRequest[];
  initialCoupons: Coupon[];
  initialCollections: Collection[];
  initialInstagramPosts: InstagramPost[];
  initialSettings: StoreSettings;
  totalCustomers: number;
}

export function AdminDashboardClient({
  adminRole,
  adminEmail,
  initialProducts,
  initialOrders,
  initialCustomOrders,
  initialCoupons,
  initialCollections,
  initialInstagramPosts,
  initialSettings,
  totalCustomers,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const { showToast } = useStore();
  const [tab, setTab] = useState<
    'overview' | 'products' | 'orders' | 'custom' | 'marketing' | 'settings'
  >('overview');

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [customOrders, setCustomOrders] = useState<CustomOrderRequest[]>(initialCustomOrders);
  const [coupons, setCoupons] = useState<Coupon[]>(initialCoupons);
  const [collections, setCollections] = useState<Collection[]>(initialCollections);
  const [igPosts, setIgPosts] = useState<InstagramPost[]>(initialInstagramPosts);
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);

  // Chart filter
  const [chartRange, setChartRange] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  // Product creation form
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [newProd, setNewProd] = useState({
    title: '',
    sku: '',
    regular_price_inr: '',
    stock_quantity: '0',
    description: '',
    dimensions: '',
    material: '',
    lighting_specs: '',
    power_source: '',
    dispatch_time: '',
    collection_id: initialCollections[0]?.id || '',
    image_url: '',
    video_url: '',
    variant_color_name: '',
    variant_color_hex: '#087BFF',
  });

  // Order filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  // Coupon form
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discount_type: 'percentage' as 'percentage' | 'fixed',
    discount_value: '',
    min_order_inr: '0',
    max_uses: '',
  });

  // Instagram post form
  const [newIgPost, setNewIgPost] = useState({
    image_url: '',
    caption: '',
    post_url: 'https://www.instagram.com/monster_artist_444/',
  });

  // Overview Stats
  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const totalRevenuePaise = validOrders.reduce((s, o) => s + o.total_paise, 0);
    const pendingOrders = orders.filter(
      (o) => !['delivered', 'cancelled'].includes(o.status)
    ).length;
    const completedOrders = orders.filter((o) => o.status === 'delivered').length;
    const cancelledOrders = orders.filter((o) => o.status === 'cancelled').length;
    const activeProducts = products.filter((p) => p.is_published && !p.is_archived).length;
    const lowStockProducts = products.filter((p) => {
      const qty = (p.inventory || []).reduce((s, i) => s + i.stock_quantity, 0);
      return qty <= 3;
    }).length;
    const bestSellers = [...products]
      .sort((a, b) => (b.popularity_score || 0) - (a.popularity_score || 0))
      .slice(0, 5);

    return {
      totalRevenuePaise,
      totalOrders: orders.length,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      activeProducts,
      lowStockProducts,
      customRequests: customOrders.length,
      bestSellers,
    };
  }, [orders, products, customOrders]);

  // Sales Chart buckets
  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    orders
      .filter((o) => o.status !== 'cancelled')
      .forEach((o) => {
        const d = new Date(o.created_at);
        let key = '';
        if (chartRange === 'daily') {
          key = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        } else if (chartRange === 'weekly') {
          const weekStart = new Date(d);
          weekStart.setDate(d.getDate() - d.getDay());
          key = `W ${weekStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`;
        } else {
          key = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
        }
        map.set(key, (map.get(key) || 0) + o.total_paise);
      });

    const entries = Array.from(map.entries()).slice(-7);
    const maxVal = Math.max(1, ...entries.map((e) => e[1]));
    return entries.map(([label, value]) => ({
      label,
      value,
      pct: Math.round((value / maxVal) * 100),
    }));
  }, [orders, chartRange]);

  const handleAdminUpload = async (
    file: File,
    bucket: 'product-media' | 'brand-assets' = 'product-media'
  ): Promise<string | null> => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('bucket', bucket);
    const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Upload failed');
      return null;
    }
    return data.url as string;
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: newProd.title,
        sku: newProd.sku,
        regular_price_paise: Math.round(Number(newProd.regular_price_inr || 0) * 100),
        stock_quantity: Number(newProd.stock_quantity || 0),
        description: newProd.description || null,
        dimensions: newProd.dimensions || null,
        material: newProd.material || null,
        lighting_specs: newProd.lighting_specs || null,
        power_source: newProd.power_source || null,
        dispatch_time: newProd.dispatch_time || null,
        collection_id: newProd.collection_id || null,
        image_url: newProd.image_url || null,
        video_url: newProd.video_url || null,
        variant_color_name: newProd.variant_color_name || undefined,
        variant_color_hex: newProd.variant_color_hex || undefined,
        is_published: false,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Failed to create product');
      return;
    }
    showToast('Product created as draft');
    setShowNewProduct(false);
    router.refresh();
  };

  const handleUpdateProduct = async (
    id: string,
    payload: Record<string, unknown>
  ) => {
    const res = await fetch('/api/admin/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...payload }),
    });
    if (res.ok) {
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...payload } : p))
      );
      showToast('Product updated');
    } else {
      showToast('Failed to update product');
    }
  };

  const handleArchiveProduct = async (id: string) => {
    const res = await fetch(`/api/admin/products?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      showToast('Product archived');
    }
  };

  const handleUpdateOrder = async (
    orderId: string,
    payload: Record<string, unknown>
  ) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, ...payload }),
    });
    if (res.ok) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, ...payload } : o))
      );
      showToast('Order updated');
    } else {
      showToast('Order update failed');
    }
  };

  const handleUpdateCustomOrder = async (
    id: string,
    payload: Record<string, unknown>
  ) => {
    const res = await fetch('/api/admin/custom-orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...payload }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast(
        data.orderNumber
          ? `Converted to order ${data.orderNumber}`
          : 'Custom order updated'
      );
      router.refresh();
    } else {
      showToast(data.error || 'Update failed');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const val =
      newCoupon.discount_type === 'fixed'
        ? Math.round(Number(newCoupon.discount_value) * 100)
        : Number(newCoupon.discount_value);
    const res = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: newCoupon.code,
        discount_type: newCoupon.discount_type,
        discount_value: val,
        min_order_paise: Math.round(Number(newCoupon.min_order_inr || 0) * 100),
        max_uses: newCoupon.max_uses ? Number(newCoupon.max_uses) : null,
      }),
    });
    const data = await res.json();
    if (res.ok && data.coupon) {
      setCoupons((prev) => [data.coupon, ...prev]);
      setNewCoupon({
        code: '',
        discount_type: 'percentage',
        discount_value: '',
        min_order_inr: '0',
        max_uses: '',
      });
      showToast('Coupon created');
    } else {
      showToast(data.error || 'Failed');
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    const res = await fetch(`/api/admin/coupons?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      setCoupons((prev) => prev.filter((c) => c.id !== id));
      showToast('Coupon deleted');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brand_name: settings.brand_name,
        slogan: settings.slogan,
        announcement_text: settings.announcement_text,
        announcement_active: settings.announcement_active,
        contact_phone: settings.contact_phone,
        whatsapp_number: settings.whatsapp_number,
        instagram_url: settings.instagram_url,
        support_email: settings.support_email,
        shipping_rate_paise: settings.shipping_rate_paise,
        free_shipping_threshold_paise: settings.free_shipping_threshold_paise,
        tax_percentage: settings.tax_percentage,
        cod_enabled: settings.cod_enabled,
        razorpay_enabled: settings.razorpay_enabled,
        hero_heading: settings.hero_heading,
        hero_subheading: settings.hero_subheading,
        before_image_url: settings.before_image_url,
        after_image_url: settings.after_image_url,
        lights_on_image_url: settings.lights_on_image_url,
        lights_off_image_url: settings.lights_off_image_url,
        policies: settings.policies,
        seo_metadata: settings.seo_metadata,
      }),
    });
    if (res.ok) {
      showToast('Website settings saved');
    } else {
      showToast('Failed to save settings');
    }
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/admin/login');
  };

  const filteredOrders = orders.filter((o) => {
    if (
      orderSearch &&
      !o.order_number.toLowerCase().includes(orderSearch.toLowerCase()) &&
      !o.customer_name.toLowerCase().includes(orderSearch.toLowerCase())
    ) {
      return false;
    }
    if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
    return true;
  });

  const navTabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'products', label: 'Products', icon: Box },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'custom', label: 'Custom Orders', icon: Sparkles },
    { id: 'marketing', label: 'Marketing', icon: Tag },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ] as const;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 mb-8 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
            {'///'} STUDIO CONTROL • ROLE: {adminRole.toUpperCase()}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold uppercase text-white">
            ADMIN DASHBOARD
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-muted hidden sm:inline">{adminEmail}</span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 border border-white/20 px-4 py-2 font-mono text-xs uppercase text-silver hover:border-neon-pink hover:text-neon-pink"
          >
            <LogOut className="h-3.5 w-3.5" /> Logout
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mb-8 flex flex-wrap gap-2">
        {navTabs.map((t) => {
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

      {/* 1. OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <div className="border border-acid/40 bg-[#141414] p-5">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                Total Revenue
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-acid">
                {formatINR(stats.totalRevenuePaise)}
              </p>
            </div>
            <div className="border border-white/10 bg-[#141414] p-5">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                Total Orders
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-white">
                {stats.totalOrders}
              </p>
              <p className="mt-1 font-mono text-[10px] text-silver">
                {stats.pendingOrders} pending • {stats.completedOrders} done •{' '}
                {stats.cancelledOrders} cancelled
              </p>
            </div>
            <div className="border border-white/10 bg-[#141414] p-5">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                Customers
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-white">
                {totalCustomers}
              </p>
            </div>
            <div className="border border-white/10 bg-[#141414] p-5">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                Active / Low Stock
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-white">
                {stats.activeProducts}{' '}
                <span className="text-sm text-neon-pink">/ {stats.lowStockProducts} low</span>
              </p>
            </div>
            <div className="border border-white/10 bg-[#141414] p-5">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                Custom Requests
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-white">
                {stats.customRequests}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Sales Chart */}
            <div className="lg:col-span-8 border border-white/10 bg-[#141414] p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-white">
                  Sales Trends
                </h2>
                <div className="flex border border-white/15 bg-[#080808]">
                  {(['daily', 'weekly', 'monthly'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setChartRange(r)}
                      className={`px-3 py-1 font-mono text-[10px] uppercase ${
                        chartRange === r ? 'bg-acid text-black font-bold' : 'text-silver'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {chartData.length === 0 ? (
                <div className="flex h-48 items-center justify-center font-mono text-xs text-muted">
                  No sales data recorded yet.
                </div>
              ) : (
                <div className="flex h-52 items-end gap-3 pt-4">
                  {chartData.map((bar) => (
                    <div
                      key={bar.label}
                      className="flex flex-1 flex-col items-center gap-2 h-full justify-end"
                    >
                      <span className="font-mono text-[10px] text-silver">
                        {formatINR(bar.value)}
                      </span>
                      <div
                        className="w-full bg-acid/80 hover:bg-acid transition-all"
                        style={{ height: `${Math.max(6, bar.pct)}%` }}
                      />
                      <span className="font-mono text-[10px] text-muted">{bar.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Best Sellers */}
            <div className="lg:col-span-4 border border-white/10 bg-[#141414] p-6">
              <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-white mb-4">
                Best-Selling Artworks
              </h2>
              <ul className="divide-y divide-white/10 text-xs">
                {stats.bestSellers.map((p) => (
                  <li key={p.id} className="flex items-center justify-between py-3">
                    <span className="text-white truncate max-w-[180px]">{p.title}</span>
                    <span className="font-mono text-acid">
                      {p.popularity_score} sold
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* 2. PRODUCTS */}
      {tab === 'products' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-white">
              Catalogue ({products.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowNewProduct((p) => !p)}
              className="inline-flex items-center gap-2 bg-acid px-4 py-2.5 font-mono text-xs font-bold uppercase text-black hover:bg-white"
            >
              <Plus className="h-4 w-4" /> Add Product
            </button>
          </div>

          {showNewProduct && (
            <form
              onSubmit={handleCreateProduct}
              className="border border-acid/40 bg-[#141414] p-6 space-y-4"
            >
              <h3 className="font-mono text-xs uppercase text-acid">New Product</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  placeholder="Product Title *"
                  value={newProd.title}
                  onChange={(e) => setNewProd({ ...newProd, title: e.target.value })}
                  className="border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  required
                  placeholder="SKU (e.g. MA444-007) *"
                  value={newProd.sku}
                  onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
                  className="border border-white/15 bg-[#080808] px-3 py-2 font-mono text-sm text-white"
                />
                <select
                  value={newProd.collection_id}
                  onChange={(e) =>
                    setNewProd({ ...newProd, collection_id: e.target.value })
                  }
                  className="border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
                >
                  <option value="">Select Collection</option>
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <input
                  type="number"
                  required
                  min={0}
                  placeholder="Price (INR) *"
                  value={newProd.regular_price_inr}
                  onChange={(e) =>
                    setNewProd({ ...newProd, regular_price_inr: e.target.value })
                  }
                  className="border border-white/15 bg-[#080808] px-3 py-2 font-mono text-sm text-white"
                />
                <input
                  type="number"
                  required
                  min={0}
                  placeholder="Stock Qty *"
                  value={newProd.stock_quantity}
                  onChange={(e) =>
                    setNewProd({ ...newProd, stock_quantity: e.target.value })
                  }
                  className="border border-white/15 bg-[#080808] px-3 py-2 font-mono text-sm text-white"
                />
                <input
                  type="text"
                  placeholder="Dimensions"
                  value={newProd.dimensions}
                  onChange={(e) => setNewProd({ ...newProd, dimensions: e.target.value })}
                  className="border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  placeholder="Lighting Specs"
                  value={newProd.lighting_specs}
                  onChange={(e) =>
                    setNewProd({ ...newProd, lighting_specs: e.target.value })
                  }
                  className="border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Product description..."
                value={newProd.description}
                onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                className="w-full border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
              />
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex cursor-pointer items-center gap-2 border border-white/20 px-4 py-2 font-mono text-xs text-silver hover:border-acid">
                  <Upload className="h-3.5 w-3.5" />
                  {newProd.image_url ? 'Photo Uploaded ✓' : 'Upload Primary Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        const url = await handleAdminUpload(f, 'product-media');
                        if (url) setNewProd((p) => ({ ...p, image_url: url }));
                      }
                    }}
                  />
                </label>
                <button
                  type="submit"
                  className="bg-acid px-6 py-2 font-mono text-xs font-bold uppercase text-black"
                >
                  Save Draft Product
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {products.map((p) => {
              const stock = (p.inventory || []).reduce((s, i) => s + i.stock_quantity, 0);
              return (
                <div
                  key={p.id}
                  className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-white/10 bg-[#141414] p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-acid">{p.sku}</span>
                      <span
                        className={`px-2 py-0.5 font-mono text-[10px] uppercase border ${
                          p.is_published
                            ? 'border-acid/40 text-acid'
                            : 'border-white/20 text-muted'
                        }`}
                      >
                        {p.is_published ? 'Published' : 'Draft'}
                      </span>
                      {p.is_featured && (
                        <span className="border border-electric/40 px-2 py-0.5 font-mono text-[10px] uppercase text-electric">
                          Featured
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold uppercase text-white">
                      {p.title}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-1.5 font-mono text-xs text-muted">
                      ₹
                      <input
                        type="number"
                        defaultValue={Math.round(p.regular_price_paise / 100)}
                        onBlur={(e) => {
                          const paise = Math.round(Number(e.target.value || 0) * 100);
                          if (paise !== p.regular_price_paise) {
                            handleUpdateProduct(p.id, { regular_price_paise: paise });
                          }
                        }}
                        className="w-24 border border-white/15 bg-[#080808] px-2 py-1 text-white"
                      />
                    </label>

                    <label className="flex items-center gap-1.5 font-mono text-xs text-muted">
                      Stock
                      <input
                        type="number"
                        defaultValue={stock}
                        onBlur={(e) => {
                          const q = Number(e.target.value || 0);
                          if (q !== stock) {
                            handleUpdateProduct(p.id, { stock_quantity: q });
                          }
                        }}
                        className="w-16 border border-white/15 bg-[#080808] px-2 py-1 text-white"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateProduct(p.id, { is_published: !p.is_published })
                      }
                      className="border border-white/20 px-3 py-1.5 font-mono text-[11px] uppercase text-white hover:border-acid hover:text-acid"
                    >
                      {p.is_published ? 'Unpublish' : 'Publish'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateProduct(p.id, { is_featured: !p.is_featured })
                      }
                      className="border border-white/20 px-3 py-1.5 font-mono text-[11px] uppercase text-silver hover:border-white"
                    >
                      {p.is_featured ? 'Unfeature' : 'Feature'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleArchiveProduct(p.id)}
                      aria-label="Archive product"
                      className="p-1.5 text-muted hover:text-neon-pink"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-3">
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search order # or customer..."
                className="border border-white/15 bg-[#141414] px-3 py-2 text-sm text-white"
              />
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="border border-white/15 bg-[#141414] px-3 py-2 font-mono text-xs uppercase text-white"
              >
                <option value="all">All Statuses</option>
                {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <a
              href="/api/admin/orders?export=csv"
              className="inline-flex items-center gap-2 border border-white/20 bg-[#141414] px-4 py-2 font-mono text-xs uppercase text-white hover:border-acid hover:text-acid"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </a>
          </div>

          <div className="space-y-4">
            {filteredOrders.map((o) => {
              const shipment = o.shipments?.[0];
              return (
                <div
                  key={o.id}
                  className="border border-white/10 bg-[#141414] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-sm font-bold text-acid">
                        {o.order_number}
                      </p>
                      <p className="text-xs text-white">
                        {o.customer_name} • {o.customer_phone}
                      </p>
                      <p className="font-mono text-[11px] text-muted">
                        {new Date(o.created_at).toLocaleString('en-IN')} •{' '}
                        {o.payment_method.toUpperCase()} ({o.payment_status})
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-base font-bold text-white">
                        {formatINR(o.total_paise)}
                      </span>
                      <select
                        value={o.status}
                        onChange={(e) =>
                          handleUpdateOrder(o.id, { status: e.target.value })
                        }
                        className="border border-white/20 bg-[#080808] px-2.5 py-1.5 font-mono text-xs uppercase text-white"
                      >
                        {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                      <Link
                        href={`/orders/${o.order_number}/invoice`}
                        className="border border-white/20 px-3 py-1.5 font-mono text-xs uppercase text-silver hover:text-white"
                      >
                        Invoice
                      </Link>
                      {o.payment_method === 'razorpay' &&
                        o.payment_status === 'paid' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateOrder(o.id, { issue_refund: true })
                            }
                            className="border border-neon-pink/40 px-3 py-1.5 font-mono text-xs uppercase text-neon-pink hover:bg-neon-pink/10"
                          >
                            Refund
                          </button>
                        )}
                    </div>
                  </div>

                  {/* Tracking fields */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 border-t border-white/10 pt-3">
                    <input
                      type="text"
                      defaultValue={shipment?.courier_name || ''}
                      placeholder="Courier Name"
                      onBlur={(e) =>
                        handleUpdateOrder(o.id, { courier_name: e.target.value })
                      }
                      className="border border-white/10 bg-[#080808] px-2.5 py-1.5 font-mono text-xs text-white"
                    />
                    <input
                      type="text"
                      defaultValue={shipment?.tracking_number || ''}
                      placeholder="Tracking Number"
                      onBlur={(e) =>
                        handleUpdateOrder(o.id, { tracking_number: e.target.value })
                      }
                      className="border border-white/10 bg-[#080808] px-2.5 py-1.5 font-mono text-xs text-white"
                    />
                    <input
                      type="text"
                      defaultValue={shipment?.estimated_delivery || ''}
                      placeholder="Estimated Delivery"
                      onBlur={(e) =>
                        handleUpdateOrder(o.id, {
                          estimated_delivery: e.target.value,
                        })
                      }
                      className="border border-white/10 bg-[#080808] px-2.5 py-1.5 font-mono text-xs text-white"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. CUSTOM ORDERS */}
      {tab === 'custom' && (
        <div className="space-y-4">
          {customOrders.map((req) => (
            <div
              key={req.id}
              className="border border-white/10 bg-[#141414] p-5 space-y-4"
            >
              <div className="flex flex-wrap justify-between gap-4">
                <div>
                  <p className="font-mono text-xs text-acid">{req.request_number}</p>
                  <h3 className="font-display text-lg font-bold uppercase text-white">
                    {req.beverage_can_design} • {req.lighting_color} (Qty {req.quantity})
                  </h3>
                  <p className="text-xs text-silver">
                    {req.customer_name} • {req.customer_email} • {req.customer_phone}
                  </p>
                  {req.custom_text && (
                    <p className="mt-1 font-mono text-xs text-white">
                      Text: &ldquo;{req.custom_text}&rdquo;
                    </p>
                  )}
                  {req.instructions && (
                    <p className="mt-1 text-xs text-muted">{req.instructions}</p>
                  )}
                  {req.reference_image_url && (
                    <a
                      href={req.reference_image_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-block font-mono text-xs text-acid underline"
                    >
                      View Reference Image →
                    </a>
                  )}
                </div>

                <div className="flex flex-col gap-2 min-w-[220px]">
                  <select
                    value={req.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value;
                      setCustomOrders((prev) =>
                        prev.map((c) =>
                          c.id === req.id ? { ...c, status: nextStatus as CustomOrderRequest['status'] } : c
                        )
                      );
                      handleUpdateCustomOrder(req.id, { status: nextStatus });
                    }}
                    className="border border-white/20 bg-[#080808] px-3 py-1.5 font-mono text-xs uppercase text-white"
                  >
                    <option value="pending_review">Pending Review</option>
                    <option value="quoted">Quoted</option>
                    <option value="accepted">Accepted</option>
                    <option value="in_production">In Production</option>
                    <option value="completed">Completed</option>
                    <option value="rejected">Rejected</option>
                  </select>

                  <input
                    type="number"
                    placeholder="Quote (INR)"
                    defaultValue={
                      req.quoted_price_paise
                        ? Math.round(req.quoted_price_paise / 100)
                        : ''
                    }
                    onBlur={(e) => {
                      const paise = Math.round(Number(e.target.value || 0) * 100);
                      if (paise > 0) {
                        handleUpdateCustomOrder(req.id, {
                          quoted_price_paise: paise,
                          status: 'quoted',
                        });
                      }
                    }}
                    className="border border-white/15 bg-[#080808] px-3 py-1.5 font-mono text-xs text-white"
                  />

                  {!req.converted_order_id && (
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateCustomOrder(req.id, { convert_to_order: true })
                      }
                      className="bg-acid px-3 py-2 font-mono text-[11px] font-bold uppercase text-black hover:bg-white"
                    >
                      Convert to Order
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 5. MARKETING */}
      {tab === 'marketing' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Coupons */}
          <div className="border border-white/10 bg-[#141414] p-6 space-y-5">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
              Discount Coupons
            </h2>
            <form onSubmit={handleCreateCoupon} className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="CODE (e.g. DROP444)"
                value={newCoupon.code}
                onChange={(e) =>
                  setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })
                }
                className="border border-white/15 bg-[#080808] px-3 py-2 font-mono text-xs uppercase text-white"
              />
              <select
                value={newCoupon.discount_type}
                onChange={(e) =>
                  setNewCoupon({
                    ...newCoupon,
                    discount_type: e.target.value as 'percentage' | 'fixed',
                  })
                }
                className="border border-white/15 bg-[#080808] px-3 py-2 font-mono text-xs text-white"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed (INR)</option>
              </select>
              <input
                type="number"
                required
                placeholder="Value (% or ₹)"
                value={newCoupon.discount_value}
                onChange={(e) =>
                  setNewCoupon({ ...newCoupon, discount_value: e.target.value })
                }
                className="border border-white/15 bg-[#080808] px-3 py-2 font-mono text-xs text-white"
              />
              <input
                type="number"
                placeholder="Min Order (INR)"
                value={newCoupon.min_order_inr}
                onChange={(e) =>
                  setNewCoupon({ ...newCoupon, min_order_inr: e.target.value })
                }
                className="border border-white/15 bg-[#080808] px-3 py-2 font-mono text-xs text-white"
              />
              <button
                type="submit"
                className="col-span-2 bg-acid py-2.5 font-mono text-xs font-bold uppercase text-black"
              >
                Create Coupon
              </button>
            </form>

            <ul className="divide-y divide-white/10 text-xs">
              {coupons.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <span className="font-mono font-bold text-acid">{c.code}</span>
                    <span className="ml-2 text-silver">
                      {c.discount_type === 'percentage'
                        ? `${c.discount_value}% OFF`
                        : `${formatINR(c.discount_value)} OFF`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCoupon(c.id)}
                    className="text-muted hover:text-neon-pink"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Instagram Studio Posts */}
          <div className="border border-white/10 bg-[#141414] p-6 space-y-5">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
              From The Studio (Instagram Posts)
            </h2>
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-white/25 bg-[#080808] p-3 font-mono text-xs text-silver hover:border-acid">
                <Upload className="h-4 w-4" />
                {newIgPost.image_url ? 'Image Uploaded ✓' : 'Upload Studio Photo'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      const url = await handleAdminUpload(f, 'brand-assets');
                      if (url) setNewIgPost((p) => ({ ...p, image_url: url }));
                    }
                  }}
                />
              </label>
              <input
                type="text"
                placeholder="Caption (optional)"
                value={newIgPost.caption}
                onChange={(e) => setNewIgPost({ ...newIgPost, caption: e.target.value })}
                className="w-full border border-white/15 bg-[#080808] px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                disabled={!newIgPost.image_url}
                onClick={async () => {
                  const res = await fetch('/api/admin/settings', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ instagram_post: newIgPost }),
                  });
                  const d = await res.json();
                  if (res.ok && d.post) {
                    setIgPosts((prev) => [d.post, ...prev]);
                    setNewIgPost({
                      image_url: '',
                      caption: '',
                      post_url: 'https://www.instagram.com/monster_artist_444/',
                    });
                    showToast('Studio post added');
                  }
                }}
                className="w-full bg-acid py-2.5 font-mono text-xs font-bold uppercase text-black disabled:opacity-40"
              >
                Publish Studio Post
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {igPosts.map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={p.id}
                  src={p.image_url}
                  alt={p.caption || 'Studio'}
                  className="aspect-square w-full object-cover border border-white/10"
                />
              ))}
            </div>
          </div>

          {/* Collections Editor */}
          <div className="lg:col-span-2 border border-white/10 bg-[#141414] p-6 space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
              Collections
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {collections.map((c) => (
                <div key={c.id} className="border border-white/15 bg-[#080808] p-4 space-y-2">
                  <input
                    type="text"
                    defaultValue={c.name}
                    onBlur={async (e) => {
                      await fetch('/api/admin/collections', {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: c.id, name: e.target.value }),
                      });
                      setCollections((prev) =>
                        prev.map((x) =>
                          x.id === c.id ? { ...x, name: e.target.value } : x
                        )
                      );
                      showToast('Collection updated');
                    }}
                    className="w-full bg-transparent font-display text-sm font-bold uppercase text-white border-b border-white/10 pb-1 focus:border-acid focus:outline-none"
                  />
                  <p className="font-mono text-[10px] text-muted">{c.slug}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. SETTINGS */}
      {tab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="space-y-6 max-w-4xl">
          <div className="border border-white/10 bg-[#141414] p-6 space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
              Brand &amp; Announcement Bar
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                type="text"
                value={settings.brand_name}
                onChange={(e) => setSettings({ ...settings, brand_name: e.target.value })}
                placeholder="Brand Name"
                className="border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                value={settings.slogan}
                onChange={(e) => setSettings({ ...settings, slogan: e.target.value })}
                placeholder="Slogan"
                className="border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
              />
            </div>
            <input
              type="text"
              value={settings.announcement_text}
              onChange={(e) =>
                setSettings({ ...settings, announcement_text: e.target.value })
              }
              placeholder="Announcement Bar Text"
              className="w-full border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
            />
            <label className="flex items-center gap-2 font-mono text-xs text-silver">
              <input
                type="checkbox"
                checked={settings.announcement_active}
                onChange={(e) =>
                  setSettings({ ...settings, announcement_active: e.target.checked })
                }
                className="accent-[#B6FF00]"
              />
              Show Announcement Bar
            </label>
          </div>

          <div className="border border-white/10 bg-[#141414] p-6 space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
              Contact, WhatsApp &amp; Social
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                type="text"
                value={settings.whatsapp_number}
                onChange={(e) =>
                  setSettings({ ...settings, whatsapp_number: e.target.value })
                }
                placeholder="WhatsApp Number (with country code, e.g. 9198XXXXXXXX)"
                className="border border-white/15 bg-[#080808] px-3 py-2 font-mono text-sm text-white"
              />
              <input
                type="text"
                value={settings.contact_phone}
                onChange={(e) =>
                  setSettings({ ...settings, contact_phone: e.target.value })
                }
                placeholder="Contact Phone"
                className="border border-white/15 bg-[#080808] px-3 py-2 font-mono text-sm text-white"
              />
              <input
                type="email"
                value={settings.support_email}
                onChange={(e) =>
                  setSettings({ ...settings, support_email: e.target.value })
                }
                placeholder="Support Email"
                className="border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
              />
              <input
                type="url"
                value={settings.instagram_url}
                onChange={(e) =>
                  setSettings({ ...settings, instagram_url: e.target.value })
                }
                placeholder="Instagram URL"
                className="border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="border border-white/10 bg-[#141414] p-6 space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
              Shipping, Tax &amp; Payment Options
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                  Shipping Rate (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={Math.round(settings.shipping_rate_paise / 100)}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      shipping_rate_paise: Math.round(Number(e.target.value || 0) * 100),
                    })
                  }
                  className="w-full border border-white/15 bg-[#080808] px-3 py-2 font-mono text-sm text-white"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                  Free Shipping Threshold (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={Math.round(settings.free_shipping_threshold_paise / 100)}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      free_shipping_threshold_paise: Math.round(
                        Number(e.target.value || 0) * 100
                      ),
                    })
                  }
                  className="w-full border border-white/15 bg-[#080808] px-3 py-2 font-mono text-sm text-white"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                  Tax (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={settings.tax_percentage}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      tax_percentage: Number(e.target.value || 0),
                    })
                  }
                  className="w-full border border-white/15 bg-[#080808] px-3 py-2 font-mono text-sm text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2">
              <label className="flex items-center gap-2 font-mono text-xs text-silver">
                <input
                  type="checkbox"
                  checked={settings.razorpay_enabled}
                  onChange={(e) =>
                    setSettings({ ...settings, razorpay_enabled: e.target.checked })
                  }
                  className="accent-[#B6FF00]"
                />
                Enable Razorpay (UPI / Cards)
              </label>
              <label className="flex items-center gap-2 font-mono text-xs text-silver">
                <input
                  type="checkbox"
                  checked={settings.cod_enabled}
                  onChange={(e) =>
                    setSettings({ ...settings, cod_enabled: e.target.checked })
                  }
                  className="accent-[#B6FF00]"
                />
                Enable Cash on Delivery (COD)
              </label>
            </div>
          </div>

          <button
            type="submit"
            className="bg-acid px-8 py-4 font-mono text-xs font-bold uppercase tracking-[0.2em] text-black hover:bg-white"
          >
            Save All Settings
          </button>
        </form>
      )}
    </div>
  );
}
