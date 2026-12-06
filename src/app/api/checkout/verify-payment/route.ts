import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { createAdminClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { formatINR } from '@/lib/utils/format';
import { sendOrderConfirmationEmail } from '@/lib/email/resend';

const schema = z.object({
  orderId: z.string().uuid(),
  orderNumber: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid payment payload.' }, { status: 400 });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      return NextResponse.json({ error: 'Razorpay secret not configured.' }, { status: 503 });
    }

    // Verify official Razorpay HMAC-SHA256 signature
    const payload = `${parsed.data.razorpay_order_id}|${parsed.data.razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');

    const sigBuf = Buffer.from(parsed.data.razorpay_signature, 'utf8');
    const expBuf = Buffer.from(expectedSignature, 'utf8');

    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return NextResponse.json({ error: 'Invalid payment signature.' }, { status: 400 });
    }

    const adminDb = createAdminClient();

    // Idempotent check
    const { data: existingPayment } = await adminDb
      .from('payments')
      .select('status')
      .eq('razorpay_order_id', parsed.data.razorpay_order_id)
      .single();

    if (existingPayment?.status === 'captured') {
      return NextResponse.json({ ok: true, alreadyVerified: true });
    }

    await adminDb
      .from('payments')
      .update({
        razorpay_payment_id: parsed.data.razorpay_payment_id,
        razorpay_signature: parsed.data.razorpay_signature,
        status: 'captured',
      })
      .eq('razorpay_order_id', parsed.data.razorpay_order_id);

    const { data: updatedOrder } = await adminDb
      .from('orders')
      .update({
        payment_status: 'paid',
        status: 'payment_confirmed',
      })
      .eq('id', parsed.data.orderId)
      .select('*')
      .single();

    if (updatedOrder) {
      const email =
        updatedOrder.guest_email || updatedOrder.shipping_address?.email;
      if (email) {
        await sendOrderConfirmationEmail({
          to: email,
          orderNumber: updatedOrder.order_number,
          customerName: updatedOrder.customer_name,
          totalFormatted: formatINR(updatedOrder.total_paise),
          paymentMethod: 'Razorpay',
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Verify Payment Error]', err);
    return NextResponse.json({ error: 'Verification failed.' }, { status: 500 });
  }
}
