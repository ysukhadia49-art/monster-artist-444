'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '@/types/database';
import { formatINR } from '@/lib/utils/format';
import { useStore } from '@/components/providers/StoreProvider';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
  layout?: 'grid' | 'list';
}

export function ProductCard({
  product,
  onQuickView,
  layout = 'grid',
}: ProductCardProps) {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const [hovered, setHovered] = useState(false);

  const images = [...(product.product_images || [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  );
  const primaryImage =
    images.find((i) => i.is_primary)?.url || images[0]?.url || null;
  const secondaryImage =
    images.find((i) => i.url !== primaryImage)?.url || null;

  const displayImage =
    hovered && secondaryImage ? secondaryImage : primaryImage;

  const variants = (product.product_variants || []).filter((v) => v.is_active);
  const totalStock = (product.inventory || []).reduce(
    (sum, inv) => sum + inv.stock_quantity,
    0
  );

  const effectivePrice =
    product.sale_price_paise && product.sale_price_paise > 0
      ? product.sale_price_paise
      : product.regular_price_paise;

  const hasPrice = effectivePrice > 0;
  const isOutOfStock = totalStock <= 0;
  const isLowStock = totalStock > 0 && totalStock <= 3;
  const wishlisted = isWishlisted(product.id);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const defaultVariant = variants[0] || null;
    const variantInv = defaultVariant
      ? product.inventory?.find((inv) => inv.variant_id === defaultVariant.id)
      : product.inventory?.find((inv) => inv.variant_id === null);

    addToCart({
      product_id: product.id,
      variant_id: defaultVariant ? defaultVariant.id : null,
      quantity: 1,
      title: product.title,
      slug: product.slug,
      variant_label: defaultVariant ? defaultVariant.color_name : null,
      color_hex: defaultVariant ? defaultVariant.color_hex : null,
      unit_price_paise: defaultVariant?.price_override_paise || effectivePrice,
      image_url: primaryImage,
      max_stock: variantInv?.stock_quantity ?? totalStock,
    });
  };

  if (layout === 'list') {
    return (
      <article
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="group flex flex-col sm:flex-row gap-6 border border-white/10 bg-[#141414] p-4 hover:border-white/25 transition-colors"
      >
        <Link
          href={`/products/${product.slug}`}
          className="relative aspect-square w-full sm:w-52 shrink-0 overflow-hidden bg-[#080808] border border-white/10"
        >
          {displayImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={displayImage}
              alt={product.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
              <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
                Studio Photo Pending
              </span>
            </div>
          )}
        </Link>

        <div className="flex flex-1 flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                  {product.collection?.name || product.sku}
                </p>
                <Link href={`/products/${product.slug}`}>
                  <h3 className="mt-1 font-display text-lg font-bold uppercase tracking-wide text-white group-hover:text-acid transition-colors">
                    {product.title}
                  </h3>
                </Link>
              </div>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className={`p-2 border border-white/10 transition-colors ${
                  wishlisted ? 'text-neon-pink border-neon-pink/40' : 'text-silver hover:text-white'
                }`}
              >
                <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>
            {product.description && (
              <p className="mt-2 line-clamp-2 text-sm text-muted">
                {product.description}
              </p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="font-mono text-base font-bold text-white">
                {hasPrice ? formatINR(effectivePrice) : 'Price TBA'}
              </span>
              <span
                className={`font-mono text-[10px] uppercase tracking-widest px-2 py-0.5 border ${
                  isOutOfStock
                    ? 'border-white/15 text-muted'
                    : isLowStock
                    ? 'border-neon-pink/40 text-neon-pink'
                    : 'border-acid/40 text-acid'
                }`}
              >
                {isOutOfStock ? 'Out of Stock' : isLowStock ? 'Low Stock' : 'In Stock'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {onQuickView && (
                <button
                  type="button"
                  onClick={() => onQuickView(product)}
                  className="border border-white/20 px-3 py-2 font-mono text-xs uppercase tracking-wider text-white hover:border-white"
                >
                  Quick View
                </button>
              )}
              <button
                type="button"
                disabled={!hasPrice || isOutOfStock}
                onClick={handleAddToCart}
                className="flex items-center gap-2 bg-acid px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-black hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="h-3.5 w-3.5" /> Add to Bag
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group flex flex-col border border-white/10 bg-[#141414] hover:border-white/30 transition-colors"
    >
      {/* Image */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#080808] border-b border-white/10">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          {displayImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={displayImage}
              alt={product.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                Studio Photo Pending
              </span>
              <span className="mt-1 font-mono text-[10px] text-white/30">
                {product.sku}
              </span>
            </div>
          )}
        </Link>

        {/* Stock Badge */}
        <div className="absolute left-3 top-3">
          <span
            className={`font-mono text-[10px] uppercase tracking-widest px-2 py-1 bg-[#080808]/90 border ${
              isOutOfStock
                ? 'border-white/15 text-muted'
                : isLowStock
                ? 'border-neon-pink/50 text-neon-pink'
                : 'border-acid/40 text-acid'
            }`}
          >
            {isOutOfStock ? 'Sold Out' : isLowStock ? `Only ${totalStock} Left` : 'In Stock'}
          </span>
        </div>

        {/* Action Overlay */}
        <div className="absolute right-3 top-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`flex h-8 w-8 items-center justify-center border bg-[#080808]/90 backdrop-blur-sm transition-colors ${
              wishlisted
                ? 'border-neon-pink text-neon-pink'
                : 'border-white/15 text-silver hover:border-white hover:text-white'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              aria-label={`Quick view ${product.title}`}
              className="flex h-8 w-8 items-center justify-center border border-white/15 bg-[#080808]/90 text-silver backdrop-blur-sm hover:border-acid hover:text-acid transition-colors"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
            {product.collection?.name || 'MONSTER ARTIST 444'}
          </p>
          <Link href={`/products/${product.slug}`}>
            <h3 className="mt-1 font-display text-base font-bold uppercase tracking-wide text-white group-hover:text-acid transition-colors">
              {product.title}
            </h3>
          </Link>

          {/* Colour Swatches */}
          {variants.length > 0 && (
            <div className="mt-2.5 flex items-center gap-1.5">
              {variants.map((v) => (
                <span
                  key={v.id}
                  title={v.color_name}
                  className="h-3 w-3 border border-white/30"
                  style={{ backgroundColor: v.color_hex }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-white/10">
          <div>
            {hasPrice ? (
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-sm font-bold text-white">
                  {formatINR(effectivePrice)}
                </span>
                {product.sale_price_paise &&
                  product.sale_price_paise > 0 &&
                  product.sale_price_paise < product.regular_price_paise && (
                    <span className="font-mono text-xs text-muted line-through">
                      {formatINR(product.regular_price_paise)}
                    </span>
                  )}
              </div>
            ) : (
              <span className="font-mono text-xs uppercase text-muted">Price TBA</span>
            )}
          </div>

          <button
            type="button"
            disabled={!hasPrice || isOutOfStock}
            onClick={handleAddToCart}
            className="flex items-center gap-1.5 border border-acid/60 bg-transparent px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-acid hover:bg-acid hover:text-black transition-colors disabled:opacity-35 disabled:border-white/15 disabled:text-muted disabled:hover:bg-transparent disabled:cursor-not-allowed"
          >
            <ShoppingBag className="h-3 w-3" /> Add
          </button>
        </div>
      </div>
    </article>
  );
}
