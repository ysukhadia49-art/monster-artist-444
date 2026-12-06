import type { Metadata } from 'next';
import { getStoreSettings } from '@/lib/store/get-settings';
import { CustomOrderBuilderClient } from '@/components/custom/CustomOrderBuilderClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Custom Orders — YOUR CAN. YOUR VIBE.',
  description:
    'Configure a bespoke handcrafted illuminated beverage can artwork and request a studio quotation.',
};

export default async function CustomOrdersPage() {
  const settings = await getStoreSettings();
  return <CustomOrderBuilderClient settings={settings} />;
}
