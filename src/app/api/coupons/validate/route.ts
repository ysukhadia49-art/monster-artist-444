import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, isSupabaseConfigured } from '@/lib/supabase/server';

const schema = z.object({
  code: z.string().min(1).max(40),
  subtotalPaise: z.number().int().nonnegative(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid coupon request.' }, { status: 400 });
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
    }

    const adminDb = createAdminClient();
    const { data: coupon, error } = await adminDb
      .from('coupons')
      .select('*')
      .ilike('code', parsed.data.code.trim())
      .eq('is_active', true)
      .single();

    if (error || !coupon) {
      return NextResponse.json({ error: 'Invalid or inactive coupon code.' }, { status: 404 });
    }

    if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
      return NextResponse.json({ error: 'This coupon has expired.' }, { status: 400 });
    }

    if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
      return NextResponse.json({ error: 'Coupon usage limit reached.' }, { status: 400 });
    }

    if (parsed.data.subtotalPaise < coupon.min_order_paise) {
      return NextResponse.json(
        {
          error: `Minimum order of ₹${(coupon.min_order_paise / 100).toFixed(0)} required.`,
        },
        { status: 400 }
      );
    }

    const discountPaise =
      coupon.discount_type === 'percentage'
        ? Math.round((parsed.data.subtotalPaise * coupon.discount_value) / 100)
        : Math.min(coupon.discount_value, parsed.data.subtotalPaise);

    return NextResponse.json({
      code: coupon.code,
      discountPaise,
    });
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}
