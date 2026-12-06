import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { getAdminDb, logAdminAudit, requireAdmin } from '@/lib/auth/require-admin';

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { searchParams } = new URL(request.url);
  if (searchParams.get('export') === 'csv') {
    const adminDb = await getAdminDb();
    const { data: orders } = await adminDb
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    const headers = [
      'Order Number',
      'Date',
      'Customer',
      'Phone',
      'Status',
      'Payment Method',
      'Payment Status',
      'Total INR',
    ];
    const rows = (orders || []).map((o) => [
      o.order_number,
      new Date(o.created_at).toISOString(),
      `"${(o.customer_name || '').replace(/"/g, '""')}"`,
      o.customer_phone,
      o.status,
      o.payment_method,
      o.payment_status,
      (o.total_paise / 100).toFixed(2),
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="monster-artist-444-orders.csv"',
      },
    });
  }

  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const body = await request.json();
    const {
      orderId,
      status,
      payment_status,
      courier_name,
      tracking_number,
      tracking_url,
      estimated_delivery,
      issue_refund,
    } = body;

    if (!orderId) {
      return NextResponse.json({ error: 'Order ID required' }, { status: 400 });
    }

    const adminDb = await getAdminDb();
    const { data: existingOrder } = await adminDb
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (!existingOrder) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Restore inventory if transitioning to cancelled
    if (status === 'cancelled' && existingOrder.status !== 'cancelled') {
      await adminDb.rpc('restore_inventory_on_cancel', { p_order_id: orderId });
    }

    // Optional Razorpay refund
    if (issue_refund && existingOrder.payment_method === 'razorpay') {
      const { data: payment } = await adminDb
        .from('payments')
        .select('*')
        .eq('order_id', orderId)
        .eq('status', 'captured')
        .single();

      if (
        payment?.razorpay_payment_id &&
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID &&
        process.env.RAZORPAY_KEY_SECRET
      ) {
        const rzp = new Razorpay({
          key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
          key_secret: process.env.RAZORPAY_KEY_SECRET,
        });
        await rzp.payments.refund(payment.razorpay_payment_id, {
          amount: payment.amount_paise,
        });
        await adminDb
          .from('payments')
          .update({ status: 'refunded' })
          .eq('id', payment.id);
      }
    }

    const orderUpdates: Record<string, unknown> = {};
    if (status) orderUpdates.status = status;
    if (payment_status) orderUpdates.payment_status = payment_status;
    if (issue_refund) orderUpdates.payment_status = 'refunded';

    if (Object.keys(orderUpdates).length > 0) {
      await adminDb.from('orders').update(orderUpdates).eq('id', orderId);
    }

    if (courier_name || tracking_number || tracking_url || estimated_delivery) {
      await adminDb.from('shipments').upsert(
        {
          order_id: orderId,
          courier_name: courier_name || null,
          tracking_number: tracking_number || null,
          tracking_url: tracking_url || null,
          estimated_delivery: estimated_delivery || null,
          shipped_at: status === 'shipped' ? new Date().toISOString() : undefined,
          delivered_at: status === 'delivered' ? new Date().toISOString() : undefined,
        },
        { onConflict: 'order_id' }
      );
    }

    await logAdminAudit(admin.userId, 'update_order', 'order', orderId, body);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Admin Order Update Error]', err);
    return NextResponse.json({ error: 'Order update failed' }, { status: 500 });
  }
}
