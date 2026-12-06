import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, createClient, isSupabaseConfigured } from '@/lib/supabase/server';

const schema = z.object({
  productId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional(),
  body: z.string().min(5).max(1500),
});

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Please sign in to post a review.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid review input.' },
        { status: 400 }
      );
    }

    const adminDb = createAdminClient();
    const { data: profile } = await adminDb
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .single();

    // Check if user has a verified purchase of this product
    const { data: purchased } = await adminDb
      .from('orders')
      .select('id, order_items!inner(product_id)')
      .eq('user_id', user.id)
      .eq('order_items.product_id', parsed.data.productId)
      .neq('status', 'cancelled')
      .limit(1);

    const isVerified = Boolean(purchased && purchased.length > 0);
    const authorName =
      profile?.full_name?.trim() || user.email?.split('@')[0] || 'Verified Customer';

    const { data: review, error } = await adminDb
      .from('reviews')
      .insert({
        product_id: parsed.data.productId,
        user_id: user.id,
        order_id: purchased?.[0]?.id || null,
        author_name: authorName,
        rating: parsed.data.rating,
        title: parsed.data.title?.trim() || null,
        body: parsed.data.body.trim(),
        is_verified_purchase: isVerified,
        is_approved: true,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ review });
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}
