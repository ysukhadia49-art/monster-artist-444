'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { X, ShoppingBag, ArrowRight } from 'lucide-react';
import type { Product } from '@/types/database';
import { formatINR } from '@/lib/utils/format';
import { useStore } from '@/components/providers/StoreProvider';

export function QuickViewModal({
  product,
  onClose,
}: {
  product: Product | null;
  onClose: () => void;
}) {
  const { addToCart } = useStore();
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    product?.product_variants?.[0]?.id || null
  );

  if (!product) return null;

  const images = [...(product.product_images || [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  );
  const primaryImage = images.find((i) => i.is_primary)?.url || images[0]?.url || null;
  const variants = (product.product_variants || []).filter((v) => v.is_active);
  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) || variants[0] || null;

  const effectivePrice =
    activeVariant?.price_override_paise ||
    (product.sale_price_paise && product.sale_price_paise > 0
      ? product.sale_price_paise
      : product.regular_price_paise);

  const stock = activeVariant
    ? product.inventory?.find((inv) => inv.variant_id === activeVariant.id)?.stock_quantity ?? 0
    : product.inventory?.reduce((sum, inv) => sum + inv.stock_quantity, 0) ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative grid w-full max-w-3xl grid-cols-1 border border-white/15 bg-[#080808] md:grid-cols-2"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute right-3 top-3 z-10 border border-white/15 bg-[#141414] p-2 text-silver hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="aspect-square bg-[#141414] border-b md:border-b-0 md:border-r border-white/10">
          {primaryImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={primaryImage}
              alt={product.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center font-mono text-xs uppercase text-muted">
              Studio Photo Pending
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between p-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-acid">
              {product.sku}
            </p>
            <h3 className="mt-1 font-display text-2xl font-bold uppercase tracking-wide text-white">
              {product.title}
            </h3>
            <p className="mt-3 font-mono text-xl font-bold text-white">
              {effectivePrice > 0 ? formatINR(effectivePrice) : 'Price TBA'}
            </p>
            {product.description && (
              <p className="mt-3 text-sm text-muted leading-relaxed line-clamp-4">
                {product.description}
              </p>
            )}

            {variants.length > 0 && (
              <div className="mt-5">
                <p className="font-mono text-[11px] uppercase tracking-widest text-silver mb-2">
                  Colour: {activeVariant?.color_name}
                </p>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`flex items-center gap-2 border px-3 py-1.5 font-mono text-xs uppercase ${
                        v.id === activeVariant?.id
                          ? 'border-acid text-acid'
                          : 'border-white/15 text-silver hover:border-white'
                      }`}
                    >
                      <span
                        className="h-3 w-3 border border-white/30"
                        style={{ backgroundColor: v.color_hex }}
                      />
                      {v.color_name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 space-y-3">
            <button
              type="button"
              disabled={effectivePrice <= 0 || stock <= 0}
              onClick={() => {
                addToCart({
                  product_id: product.id,
                  variant_id: activeVariant?.id || null,
                  quantity: 1,
                  title: product.title,
                  slug: product.slug,
                  variant_label: activeVariant?.color_name || null,
                  color_hex: activeVariant?.color_hex || null,
                  unit_price_paise: effectivePrice,
                  image_url: primaryImage,
                  max_stock: stock,
                });
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 bg-acid py-3 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ShoppingBag className="h-4 w-4" />
              {stock <= 0 ? 'Out of Stock' : 'Add To Bag'}
            </button>

            <Link
              href={`/products/${product.slug}`}
              onClick={onClose}
              className="flex w-full items-center justify-center gap-2 border border-white/20 py-3 font-mono text-xs uppercase tracking-widest text-white hover:border-white transition-colors"
            >
              View Full Details <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
