import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { generateOrderNumber } from '@/lib/utils/format';
import { checkRateLimit, getClientIp } from '@/lib/utils/rate-limit';

const schema = z.object({
  customerName: z.string().min(2).max(120),
  customerEmail: z.string().email(),
  customerPhone: z.string().min(10).max(20),
  beverageCanDesign: z.string().min(2).max(120),
  lightingColor: z.string().min(2).max(80),
  artworkStyle: z.string().min(2).max(120),
  customText: z.string().max(60).optional().nullable(),
  quantity: z.number().int().min(1).max(50),
  instructions: z.string().max(1500).optional().nullable(),
  referenceImageUrl: z.string().url().optional().nullable(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`custom-order:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid custom order details.' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const requestNumber = generateOrderNumber('CUST444');
    const adminDb = createAdminClient();

    const { error } = await adminDb.from('custom_order_requests').insert({
      request_number: requestNumber,
      user_id: user?.id || null,
      customer_name: parsed.data.customerName.trim(),
      customer_email: parsed.data.customerEmail.trim().toLowerCase(),
      customer_phone: parsed.data.customerPhone.trim(),
      beverage_can_design: parsed.data.beverageCanDesign,
      lighting_color: parsed.data.lightingColor,
      artwork_style: parsed.data.artworkStyle,
      custom_text: parsed.data.customText?.trim() || null,
      quantity: parsed.data.quantity,
      instructions: parsed.data.instructions?.trim() || null,
      reference_image_url: parsed.data.referenceImageUrl || null,
      status: 'pending_review',
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, requestNumber });
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}
