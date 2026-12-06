import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import type { Collection } from '@/types/database';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Collections',
  description: 'Explore curated illuminated can art collections by MONSTER ARTIST 444.',
};

export default async function CollectionsPage() {
  let collections: Collection[] = [];
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from('collections')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      collections = (data as Collection[]) || [];
    } catch {
      // ignore
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-white/10 pb-8 mb-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
          {'///'} CURATED SERIES
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold uppercase tracking-tight text-white sm:text-5xl">
          COLLECTIONS
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {collections.map((col, idx) => (
          <Link
            key={col.id}
            href={
              col.slug === 'custom-creations'
                ? '/custom-orders'
                : `/shop?collection=${col.slug}`
            }
            className="group relative flex min-h-[260px] flex-col justify-between overflow-hidden border border-white/15 bg-[#141414] p-7 hover:border-acid transition-colors"
          >
            {col.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={col.image_url}
                alt={col.name}
                className="absolute inset-0 h-full w-full object-cover opacity-25 group-hover:opacity-35 transition-opacity"
              />
            )}
            <div className="relative z-10 flex items-center justify-between">
              <span className="font-mono text-xs text-acid">0{idx + 1}</span>
              <ArrowUpRight className="h-5 w-5 text-silver group-hover:text-acid" />
            </div>
            <div className="relative z-10">
              <h2 className="font-display text-2xl font-bold uppercase text-white group-hover:text-acid">
                {col.name}
              </h2>
              {col.description && (
                <p className="mt-2 text-sm text-muted">{col.description}</p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
