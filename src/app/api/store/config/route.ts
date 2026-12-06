import { NextResponse } from 'next/server';
import { getStoreSettings } from '@/lib/store/get-settings';

export const dynamic = 'force-dynamic';

export async function GET() {
  const settings = await getStoreSettings();
  return NextResponse.json({
    shippingRatePaise: settings.shipping_rate_paise,
    freeThresholdPaise: settings.free_shipping_threshold_paise,
    taxPercentage: settings.tax_percentage,
    codEnabled: settings.cod_enabled,
    razorpayEnabled: settings.razorpay_enabled,
  });
}
