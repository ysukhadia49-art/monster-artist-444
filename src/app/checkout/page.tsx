import type { Metadata } from 'next';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { getStoreSettings } from '@/lib/store/get-settings';
import type { Address } from '@/types/database';
import { CheckoutClient } from '@/components/checkout/CheckoutClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Checkout',
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ coupon?: string }>;
}) {
  const params = await searchParams;
  const settings = await getStoreSettings();
  let savedAddresses: Address[] = [];
  let userEmail: string | null = null;
  let userName: string | null = null;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        userEmail = user.email || null;
        const [addrRes, profRes] = await Promise.all([
          supabase.from('addresses').select('*').eq('user_id', user.id),
          supabase.from('profiles').select('full_name').eq('id', user.id).single(),
        ]);
        savedAddresses = (addrRes.data as Address[]) || [];
        userName = profRes.data?.full_name || null;
      }
    } catch {
      // ignore
    }
  }

  return (
    <CheckoutClient
      settings={settings}
      savedAddresses={savedAddresses}
      userEmail={userEmail}
      userName={userName}
      initialCoupon={params.coupon || ''}
    />
  );
}
