import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth/require-admin';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { getStoreSettings } from '@/lib/store/get-settings';
import type {
  Collection,
  Coupon,
  CustomOrderRequest,
  InstagramPost,
  Order,
  Product,
} from '@/types/database';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const admin = await requireAdmin();
  if (!admin) {
    redirect('/admin/login');
  }

  const hasServiceKey = Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY.trim().length > 0
  );
  const adminDb = hasServiceKey ? createAdminClient() : await createClient();
  const [
    productsRes,
    ordersRes,
    customRes,
    couponsRes,
    collectionsRes,
    igRes,
    customersRes,
    settings,
  ] = await Promise.all([
    adminDb
      .from('products')
      .select('*, product_images(*), product_variants(*), inventory(*)')
      .eq('is_archived', false)
      .order('created_at', { ascending: false }),
    adminDb
      .from('orders')
      .select('*, order_items(*), shipments(*)')
      .order('created_at', { ascending: false }),
    adminDb
      .from('custom_order_requests')
      .select('*')
      .order('created_at', { ascending: false }),
    adminDb.from('coupons').select('*').order('created_at', { ascending: false }),
    adminDb.from('collections').select('*').order('sort_order', { ascending: true }),
    adminDb.from('instagram_posts').select('*').order('created_at', { ascending: false }),
    adminDb.from('profiles').select('id', { count: 'exact', head: true }),
    getStoreSettings(),
  ]);

  return (
    <AdminDashboardClient
      adminRole={admin.role}
      adminEmail={admin.email || ''}
      initialProducts={(productsRes.data as Product[]) || []}
      initialOrders={(ordersRes.data as Order[]) || []}
      initialCustomOrders={(customRes.data as CustomOrderRequest[]) || []}
      initialCoupons={(couponsRes.data as Coupon[]) || []}
      initialCollections={(collectionsRes.data as Collection[]) || []}
      initialInstagramPosts={(igRes.data as InstagramPost[]) || []}
      initialSettings={settings}
      totalCustomers={customersRes.count || 0}
    />
  );
}
