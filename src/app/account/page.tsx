import { redirect } from 'next/navigation';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import type { Address, CustomOrderRequest, Order, Product, Profile } from '@/types/database';
import { AccountDashboardClient } from '@/components/account/AccountDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  if (!isSupabaseConfigured()) {
    redirect('/account/login');
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/account/login');
  }

  const [profileRes, ordersRes, addrRes, customRes, wishRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase
      .from('orders')
      .select('*, order_items(*), shipments(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
    supabase.from('addresses').select('*').eq('user_id', user.id),
    supabase
      .from('custom_order_requests')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('wishlist_items')
      .select('product:products(*, product_images(*), product_variants(*), inventory(*))')
      .eq('user_id', user.id),
  ]);

  const wishlistProducts = ((wishRes.data || [])
    .map((w: { product: Product | Product[] | null }) =>
      Array.isArray(w.product) ? w.product[0] : w.product
    )
    .filter(Boolean)) as Product[];

  return (
    <AccountDashboardClient
      profile={(profileRes.data as Profile) || null}
      userEmail={user.email || ''}
      initialOrders={(ordersRes.data as Order[]) || []}
      initialAddresses={(addrRes.data as Address[]) || []}
      initialCustomOrders={(customRes.data as CustomOrderRequest[]) || []}
      wishlistProducts={wishlistProducts}
    />
  );
}
