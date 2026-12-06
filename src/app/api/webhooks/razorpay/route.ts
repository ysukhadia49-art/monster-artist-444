import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { createAdminClient, isSupabaseConfigured } from '@/lib/supabase/server';

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Not configured' }, { status: 503 });
  }

  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 503 });
  }

  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-razorpay-signature') || '';

    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');

    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
    }

    const event = JSON.parse(rawBody);
    const adminDb = createAdminClient();
    const paymentEntity = event?.payload?.payment?.entity;

    if (!paymentEntity?.order_id) {
      return NextResponse.json({ received: true });
    }

    const rzpOrderId = paymentEntity.order_id as string;

    if (event.event === 'payment.captured') {
      const { data: payment } = await adminDb
        .from('payments')
        .select('order_id, status')
        .eq('razorpay_order_id', rzpOrderId)
        .single();

      if (payment && payment.status !== 'captured') {
        await adminDb
          .from('payments')
          .update({
            razorpay_payment_id: paymentEntity.id,
            status: 'captured',
            raw_payload: event,
          })
          .eq('razorpay_order_id', rzpOrderId);

        await adminDb
          .from('orders')
          .update({ payment_status: 'paid', status: 'payment_confirmed' })
          .eq('id', payment.order_id);
      }
    } else if (event.event === 'payment.failed') {
      const { data: payment } = await adminDb
        .from('payments')
        .select('order_id, status')
        .eq('razorpay_order_id', rzpOrderId)
        .single();

      if (payment && payment.status === 'created') {
        await adminDb
          .from('payments')
          .update({ status: 'failed', raw_payload: event })
          .eq('razorpay_order_id', rzpOrderId);

        await adminDb
          .from('orders')
          .update({ payment_status: 'failed' })
          .eq('id', payment.order_id);
      }
    } else if (event.event === 'refund.processed') {
      const { data: payment } = await adminDb
        .from('payments')
        .select('order_id')
        .eq('razorpay_order_id', rzpOrderId)
        .single();

      if (payment) {
        await adminDb
          .from('payments')
          .update({ status: 'refunded', raw_payload: event })
          .eq('razorpay_order_id', rzpOrderId);

        await adminDb
          .from('orders')
          .update({ payment_status: 'refunded' })
          .eq('id', payment.order_id);
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('[Razorpay Webhook Error]', err);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
