import { NextResponse } from 'next/server';
import { getAdminDb, logAdminAudit, requireAdmin } from '@/lib/auth/require-admin';
import { formatINR, generateOrderNumber } from '@/lib/utils/format';
import { sendCustomQuoteEmail } from '@/lib/email/resend';

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const body = await request.json();
    const { id, status, quoted_price_paise, admin_notes, convert_to_order } = body;
    if (!id) return NextResponse.json({ error: 'Request ID required' }, { status: 400 });

    const adminDb = await getAdminDb();
    const { data: reqRow, error: fetchErr } = await adminDb
      .from('custom_order_requests')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchErr || !reqRow) {
      return NextResponse.json({ error: 'Custom request not found' }, { status: 404 });
    }

    if (convert_to_order) {
      if (!reqRow.quoted_price_paise && !quoted_price_paise) {
        return NextResponse.json(
          { error: 'Provide a quoted price before converting to an order.' },
          { status: 400 }
        );
      }

      const finalPrice = quoted_price_paise || reqRow.quoted_price_paise;
      const orderNumber = generateOrderNumber('MA444-C');

      const { data: order, error: orderErr } = await adminDb
        .from('orders')
        .insert({
          order_number: orderNumber,
          user_id: reqRow.user_id,
          guest_email: reqRow.user_id ? null : reqRow.customer_email,
          customer_name: reqRow.customer_name,
          customer_phone: reqRow.customer_phone,
          status: 'preparing_artwork',
          payment_method: 'razorpay',
          payment_status: 'pending',
          subtotal_paise: finalPrice,
          discount_paise: 0,
          shipping_paise: 0,
          tax_paise: 0,
          total_paise: finalPrice,
          shipping_address: {
            full_name: reqRow.customer_name,
            email: reqRow.customer_email,
            phone: reqRow.customer_phone,
            house_flat: 'Custom Order',
            street_address: 'To be confirmed',
            city: 'India',
            state: 'Maharashtra',
            pin_code: '400001',
          },
          billing_address: {
            full_name: reqRow.customer_name,
            email: reqRow.customer_email,
            phone: reqRow.customer_phone,
            house_flat: 'Custom Order',
            street_address: 'To be confirmed',
            city: 'India',
            state: 'Maharashtra',
            pin_code: '400001',
          },
          notes: `Converted from ${reqRow.request_number}`,
        })
        .select()
        .single();

      if (orderErr || !order) {
        return NextResponse.json({ error: orderErr?.message || 'Conversion failed' }, { status: 500 });
      }

      await adminDb.from('order_items').insert({
        order_id: order.id,
        product_title: `Custom: ${reqRow.beverage_can_design} (${reqRow.lighting_color})`,
        variant_label: reqRow.artwork_style,
        unit_price_paise: Math.round(finalPrice / Math.max(1, reqRow.quantity)),
        quantity: reqRow.quantity,
        total_paise: finalPrice,
      });

      await adminDb
        .from('custom_order_requests')
        .update({
          status: 'in_production',
          converted_order_id: order.id,
          quoted_price_paise: finalPrice,
        })
        .eq('id', id);

      await logAdminAudit(admin.userId, 'convert_custom_order', 'custom_order', id, {
        order_number: orderNumber,
      });

      return NextResponse.json({ ok: true, orderNumber });
    }

    const updates: Record<string, unknown> = {};
    if (status) updates.status = status;
    if (typeof quoted_price_paise === 'number') updates.quoted_price_paise = quoted_price_paise;
    if (admin_notes !== undefined) updates.admin_notes = admin_notes;

    await adminDb.from('custom_order_requests').update(updates).eq('id', id);

    if (status === 'quoted' && quoted_price_paise) {
      await sendCustomQuoteEmail({
        to: reqRow.customer_email,
        requestNumber: reqRow.request_number,
        customerName: reqRow.customer_name,
        quotedPriceFormatted: formatINR(quoted_price_paise),
        adminNotes: admin_notes,
      });
    }

    await logAdminAudit(admin.userId, 'update_custom_order', 'custom_order', id, updates);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Update failed' }, { status: 400 });
  }
}
