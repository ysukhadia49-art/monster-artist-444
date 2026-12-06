import { NextResponse } from 'next/server';
import { z } from 'zod';
import Razorpay from 'razorpay';
import { createAdminClient, createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { formatINR, generateOrderNumber } from '@/lib/utils/format';
import { checkRateLimit, getClientIp } from '@/lib/utils/rate-limit';
import { sendOrderConfirmationEmail } from '@/lib/email/resend';

const addressSchema = z.object({
  full_name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(10).max(20),
  house_flat: z.string().min(1).max(200),
  street_address: z.string().min(2).max(200),
  landmark: z.string().max(200).optional(),
  city: z.string().min(2).max(100),
  state: z.string().min(2).max(100),
  pin_code: z.string().regex(/^[1-9][0-9]{5}$/, 'Invalid 6-digit Indian PIN code'),
});

const schema = z.object({
  paymentMethod: z.enum(['razorpay', 'cod']),
  couponCode: z.string().max(40).nullable().optional(),
  shippingAddress: addressSchema,
  billingAddress: addressSchema,
  notes: z.string().max(500).optional(),
  items: z
    .array(
      z.object({
        product_id: z.string().uuid(),
        variant_id: z.string().uuid().nullable(),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`checkout:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many checkout attempts.' }, { status: 429 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid checkout data.' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const adminDb = createAdminClient();
    const orderNumber = generateOrderNumber('MA444');

    // Call atomic PostgreSQL transaction RPC
    const { data: orderResult, error: rpcError } = await adminDb.rpc(
      'create_order_atomic',
      {
        p_order_number: orderNumber,
        p_user_id: user?.id || null,
        p_guest_email: user ? null : parsed.data.shippingAddress.email.toLowerCase(),
        p_customer_name: parsed.data.shippingAddress.full_name.trim(),
        p_customer_phone: parsed.data.shippingAddress.phone.trim(),
        p_payment_method: parsed.data.paymentMethod,
        p_coupon_code: parsed.data.couponCode || null,
        p_shipping_address: parsed.data.shippingAddress,
        p_billing_address: parsed.data.billingAddress,
        p_notes: parsed.data.notes?.trim() || null,
        p_items: parsed.data.items,
      }
    );

    if (rpcError || !orderResult) {
      return NextResponse.json(
        { error: rpcError?.message || 'Could not process order.' },
        { status: 400 }
      );
    }

    const { order_id, total_paise } = orderResult as {
      order_id: string;
      order_number: string;
      total_paise: number;
    };

    if (parsed.data.paymentMethod === 'cod') {
      await adminDb.from('payments').insert({
        order_id,
        gateway: 'cod',
        amount_paise: total_paise,
        currency: 'INR',
        status: 'created',
        idempotency_key: `cod-${order_id}`,
      });

      await sendOrderConfirmationEmail({
        to: parsed.data.shippingAddress.email,
        orderNumber,
        customerName: parsed.data.shippingAddress.full_name,
        totalFormatted: formatINR(total_paise),
        paymentMethod: 'COD',
      });

      return NextResponse.json({
        orderId: order_id,
        orderNumber,
        totalPaise: total_paise,
      });
    }

    // Razorpay Order Creation
    const rzpKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const rzpKeySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!rzpKeyId || !rzpKeySecret || rzpKeyId.includes('xxxx')) {
      // Rollback order and restore inventory if Razorpay keys are missing
      await adminDb.rpc('restore_inventory_on_cancel', { p_order_id: order_id });
      await adminDb
        .from('orders')
        .update({ status: 'cancelled', payment_status: 'failed' })
        .eq('id', order_id);

      return NextResponse.json(
        {
          error:
            'Razorpay credentials are not configured. Set NEXT_PUBLIC_RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local.',
        },
        { status: 503 }
      );
    }

    const razorpay = new Razorpay({
      key_id: rzpKeyId,
      key_secret: rzpKeySecret,
    });

    const rzpOrder = await razorpay.orders.create({
      amount: total_paise,
      currency: 'INR',
      receipt: orderNumber,
      notes: {
        order_id,
        order_number: orderNumber,
      },
    });

    await adminDb.from('payments').insert({
      order_id,
      gateway: 'razorpay',
      razorpay_order_id: rzpOrder.id,
      amount_paise: total_paise,
      currency: 'INR',
      status: 'created',
      idempotency_key: `rzp-${rzpOrder.id}`,
    });

    return NextResponse.json({
      orderId: order_id,
      orderNumber,
      totalPaise: total_paise,
      razorpayOrderId: rzpOrder.id,
      razorpayKeyId: rzpKeyId,
    });
  } catch (err) {
    console.error('[Checkout Create Order Error]', err);
    return NextResponse.json({ error: 'Checkout failed.' }, { status: 500 });
  }
}
