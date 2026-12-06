import { notFound } from 'next/navigation';
import { createAdminClient, createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { getStoreSettings } from '@/lib/store/get-settings';
import { formatINR } from '@/lib/utils/format';
import type { Order } from '@/types/database';
import { PrintInvoiceButton } from '@/components/orders/PrintInvoiceButton';

export const dynamic = 'force-dynamic';

export default async function OrderInvoicePage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  if (!isSupabaseConfigured()) notFound();

  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: orderData } = await adminDb
    .from('orders')
    .select('*, order_items(*)')
    .eq('order_number', orderNumber)
    .single();

  if (!orderData) notFound();
  const order = orderData as Order;

  // Authorization check: if order belongs to a registered user, require that user or admin
  if (order.user_id) {
    if (!user) notFound();
    if (order.user_id !== user.id) {
      const { data: adminRole } = await adminDb
        .from('admin_roles')
        .select('id')
        .eq('user_id', user.id)
        .single();
      if (!adminRole) notFound();
    }
  }

  const settings = await getStoreSettings();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="mb-6 flex items-center justify-between print:hidden">
        <span className="font-mono text-xs uppercase tracking-widest text-muted">
          Tax / Order Invoice
        </span>
        <PrintInvoiceButton />
      </div>

      <div className="border border-white/20 bg-[#141414] p-8 space-y-8 print:border-black print:bg-white print:text-black">
        <div className="flex flex-wrap justify-between gap-4 border-b border-white/15 pb-6 print:border-black/20">
          <div>
            <h1 className="font-display text-2xl font-bold uppercase tracking-wider">
              {settings.brand_name}
            </h1>
            <p className="font-mono text-xs text-acid print:text-black">{settings.slogan}</p>
            {settings.support_email && (
              <p className="mt-1 font-mono text-xs text-muted print:text-black">
                {settings.support_email}
              </p>
            )}
          </div>
          <div className="text-right font-mono text-xs">
            <p className="font-bold text-sm">{order.order_number}</p>
            <p>Date: {new Date(order.created_at).toLocaleDateString('en-IN')}</p>
            <p>Payment: {order.payment_method.toUpperCase()} ({order.payment_status})</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 text-xs">
          <div>
            <p className="font-mono uppercase text-muted mb-1 print:text-black">Billed To</p>
            <p className="font-bold">{order.customer_name}</p>
            <p>{order.billing_address.house_flat}, {order.billing_address.street_address}</p>
            <p>
              {order.billing_address.city}, {order.billing_address.state} -{' '}
              {order.billing_address.pin_code}
            </p>
            <p>{order.customer_phone}</p>
          </div>
          <div>
            <p className="font-mono uppercase text-muted mb-1 print:text-black">Shipped To</p>
            <p className="font-bold">{order.shipping_address.full_name}</p>
            <p>{order.shipping_address.house_flat}, {order.shipping_address.street_address}</p>
            <p>
              {order.shipping_address.city}, {order.shipping_address.state} -{' '}
              {order.shipping_address.pin_code}
            </p>
          </div>
        </div>

        <table className="w-full text-left text-xs border-t border-b border-white/15 print:border-black/20">
          <thead>
            <tr className="border-b border-white/15 font-mono uppercase text-muted print:text-black">
              <th className="py-3">Item</th>
              <th className="py-3 text-right">Qty</th>
              <th className="py-3 text-right">Unit</th>
              <th className="py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10 print:divide-black/10">
            {order.order_items?.map((item) => (
              <tr key={item.id}>
                <td className="py-3">
                  {item.product_title}
                  {item.variant_label ? ` (${item.variant_label})` : ''}
                </td>
                <td className="py-3 text-right font-mono">{item.quantity}</td>
                <td className="py-3 text-right font-mono">
                  {formatINR(item.unit_price_paise)}
                </td>
                <td className="py-3 text-right font-mono">
                  {formatINR(item.total_paise)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ml-auto max-w-xs space-y-2 text-xs font-mono">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatINR(order.subtotal_paise)}</span>
          </div>
          {order.discount_paise > 0 && (
            <div className="flex justify-between">
              <span>Discount</span>
              <span>-{formatINR(order.discount_paise)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span>Shipping</span>
            <span>{formatINR(order.shipping_paise)}</span>
          </div>
          {order.tax_paise > 0 && (
            <div className="flex justify-between">
              <span>Tax</span>
              <span>{formatINR(order.tax_paise)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-white/15 pt-2 text-sm font-bold print:border-black/20">
            <span>Total</span>
            <span>{formatINR(order.total_paise)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
