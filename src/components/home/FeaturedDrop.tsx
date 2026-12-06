'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { Product } from '@/types/database';
import { ProductCard } from '@/components/shop/ProductCard';
import { QuickViewModal } from '@/components/shop/QuickViewModal';

export function FeaturedDrop({ products }: { products: Product[] }) {
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  return (
    <section className="border-t border-white/10 bg-[#080808] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
              {'///'} STUDIO RELEASES
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-white sm:text-4xl">
              THE LATEST DROP
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-silver hover:text-acid transition-colors"
          >
            View All Artworks <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {products.length === 0 ? (
          <div className="border border-white/15 bg-[#141414] p-10 text-center">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
              CATALOGUE INITIALIZATION
            </p>
            <h3 className="mt-2 font-display text-2xl font-bold uppercase text-white">
              NEW DROPS PREPARING IN STUDIO
            </h3>
            <p className="mx-auto mt-3 max-w-lg text-sm text-muted">
              Products are published by the administrator once verified pricing, stock, and
              specifications are configured. You can also request a bespoke piece anytime.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-4">
              <Link
                href="/custom-orders"
                className="bg-acid px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white transition-colors"
              >
                Request Custom Art
              </Link>
              <Link
                href="/admin"
                className="border border-white/20 px-6 py-3 font-mono text-xs uppercase tracking-widest text-white hover:border-white transition-colors"
              >
                Admin Portal
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        )}
      </div>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </section>
  );
}
