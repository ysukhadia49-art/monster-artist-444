import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { Collection } from '@/types/database';

const FALLBACK_COLLECTIONS: Collection[] = [
  { id: '1', name: 'Illuminated Can Art', slug: 'illuminated-can-art', description: 'Signature hand-perforated LED-illuminated beverage can sculptures.', image_url: null, sort_order: 1, is_active: true },
  { id: '2', name: 'Monster Collection', slug: 'monster-collection', description: 'Dark industrial editions crafted from Monster Energy cans.', image_url: null, sort_order: 2, is_active: true },
  { id: '3', name: 'Coca-Cola Collection', slug: 'coca-cola-collection', description: 'Classic red and neon-lit Coca-Cola can artworks.', image_url: null, sort_order: 3, is_active: true },
  { id: '4', name: 'Metallic Artwork', slug: 'metallic-artwork', description: 'Raw brushed aluminium and metallic-finish decorative pieces.', image_url: null, sort_order: 4, is_active: true },
  { id: '5', name: 'Wall Art', slug: 'wall-art', description: 'Framed and mounted industrial can art for studio and bedroom walls.', image_url: null, sort_order: 5, is_active: true },
  { id: '6', name: 'Custom Creations', slug: 'custom-creations', description: 'Made-to-order pieces tailored to your beverage can, colour, and text.', image_url: null, sort_order: 6, is_active: true },
];

export function CollectionGrid({ collections }: { collections: Collection[] }) {
  const list = collections.length > 0 ? collections : FALLBACK_COLLECTIONS;

  return (
    <section className="border-t border-white/10 bg-[#080808] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
              {'///'} CURATED SERIES
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-white sm:text-4xl">
              SHOP BY COLLECTION
            </h2>
          </div>
          <Link
            href="/collections"
            className="font-mono text-xs uppercase tracking-[0.2em] text-silver hover:text-acid transition-colors"
          >
            All Collections →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((col, idx) => (
            <Link
              key={col.id}
              href={
                col.slug === 'custom-creations'
                  ? '/custom-orders'
                  : `/shop?collection=${col.slug}`
              }
              className="group relative flex min-h-[210px] flex-col justify-between overflow-hidden border border-white/10 bg-[#141414] p-6 hover:border-acid/60 transition-colors"
            >
              {col.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={col.image_url}
                  alt={col.name}
                  className="absolute inset-0 h-full w-full object-cover opacity-25 transition-opacity group-hover:opacity-35"
                />
              )}
              <div className="relative z-10 flex items-center justify-between">
                <span className="font-mono text-xs text-acid">
                  0{idx + 1}
                </span>
                <ArrowUpRight className="h-4 w-4 text-silver group-hover:text-acid transition-colors" />
              </div>

              <div className="relative z-10 mt-8">
                <h3 className="font-display text-xl font-bold uppercase tracking-wide text-white group-hover:text-acid transition-colors">
                  {col.name}
                </h3>
                {col.description && (
                  <p className="mt-2 text-xs text-muted line-clamp-2">
                    {col.description}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
