import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getStoreSettings } from '@/lib/store/get-settings';

export const dynamic = 'force-dynamic';

const POLICY_TITLES: Record<string, { title: string; key: 'shipping' | 'returns' | 'privacy' | 'terms' }> = {
  shipping: { title: 'Shipping Policy', key: 'shipping' },
  returns: { title: 'Return & Refund Policy', key: 'returns' },
  privacy: { title: 'Privacy Policy', key: 'privacy' },
  terms: { title: 'Terms & Conditions', key: 'terms' },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const meta = POLICY_TITLES[slug];
  return { title: meta ? meta.title : 'Policy' };
}

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const meta = POLICY_TITLES[slug];
  if (!meta) notFound();

  const settings = await getStoreSettings();
  const content = settings.policies?.[meta.key] || 'Policy details are configurable by the store administrator.';

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
        {'///'} STORE POLICIES
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-white sm:text-4xl">
        {meta.title}
      </h1>
      <div className="mt-8 border border-white/10 bg-[#141414] p-8 text-sm text-silver leading-relaxed whitespace-pre-line">
        {content}
      </div>
    </div>
  );
}
