'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Heart,
  ShoppingBag,
  Zap,
  ZoomIn,
  Lightbulb,
  Power,
  MapPin,
  MessageCircle,
  Star,
  Plus,
  Minus,
  X,
} from 'lucide-react';
import type { Product, Review, StoreSettings } from '@/types/database';
import { buildWhatsAppUrl, formatINR } from '@/lib/utils/format';
import { useStore } from '@/components/providers/StoreProvider';
import { ProductCard } from '@/components/shop/ProductCard';
import { trackEvent } from '@/lib/utils/analytics';

interface ProductDetailClientProps {
  product: Product;
  reviews: Review[];
  relatedProducts: Product[];
  allPublishedProducts: Product[];
  settings: StoreSettings;
}

export function ProductDetailClient({
  product,
  reviews: initialReviews,
  relatedProducts,
  allPublishedProducts,
  settings,
}: ProductDetailClientProps) {
  const router = useRouter();
  const {
    addToCart,
    toggleWishlist,
    isWishlisted,
    recentlyViewedIds,
    recordProductView,
    showToast,
  } = useStore();

  const images = [...(product.product_images || [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  );
  const variants = (product.product_variants || []).filter((v) => v.is_active);

  const [activeImageUrl, setActiveImageUrl] = useState<string | null>(
    images.find((i) => i.is_primary)?.url || images[0]?.url || null
  );
  const [zoomOpen, setZoomOpen] = useState(false);
  const [lightsMode, setLightsMode] = useState<'on' | 'off'>('on');
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    variants[0]?.id || null
  );
  const [quantity, setQuantity] = useState(1);

  // PIN code checker
  const [pinCode, setPinCode] = useState('');
  const [pinResult, setPinResult] = useState<{
    serviceable: boolean;
    message: string;
    estimatedDelivery: string | null;
    courierAvailable: string | null;
  } | null>(null);
  const [pinLoading, setPinLoading] = useState(false);

  // Reviews
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  useEffect(() => {
    recordProductView(product.id);
    trackEvent('view_item', {
      currency: 'INR',
      value: (product.sale_price_paise || product.regular_price_paise) / 100,
      items: [{ item_id: product.sku, item_name: product.title }],
    });
  }, [product.id, product.sku, product.title, product.sale_price_paise, product.regular_price_paise, recordProductView]);

  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) || variants[0] || null;

  const effectivePrice =
    activeVariant?.price_override_paise ||
    (product.sale_price_paise && product.sale_price_paise > 0
      ? product.sale_price_paise
      : product.regular_price_paise);

  const currentStock = activeVariant
    ? product.inventory?.find((inv) => inv.variant_id === activeVariant.id)?.stock_quantity ?? 0
    : product.inventory?.reduce((sum, inv) => sum + inv.stock_quantity, 0) ?? 0;

  const lightsOnImg = images.find((i) => i.is_lights_on)?.url;
  const lightsOffImg = images.find((i) => i.is_lights_off)?.url;

  const displayedImage =
    lightsMode === 'off' && lightsOffImg
      ? lightsOffImg
      : lightsMode === 'on' && lightsOnImg && !activeImageUrl
      ? lightsOnImg
      : activeImageUrl;

  const wishlisted = isWishlisted(product.id);

  const whatsappInquiryUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    `Hi Monster Artist 444! I'm interested in ${product.title}. Can you share more details?`
  );

  const recentlyViewedProducts = recentlyViewedIds
    .filter((id) => id !== product.id)
    .map((id) => allPublishedProducts.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 4);

  const handleAddToCart = (redirectToCheckout = false) => {
    addToCart({
      product_id: product.id,
      variant_id: activeVariant?.id || null,
      quantity,
      title: product.title,
      slug: product.slug,
      variant_label: activeVariant?.color_name || null,
      color_hex: activeVariant?.color_hex || null,
      unit_price_paise: effectivePrice,
      image_url: images[0]?.url || null,
      max_stock: currentStock,
    });
    trackEvent('add_to_cart', {
      currency: 'INR',
      value: (effectivePrice * quantity) / 100,
      items: [{ item_id: product.sku, item_name: product.title, quantity }],
    });
    if (redirectToCheckout) {
      router.push('/checkout');
    }
  };

  const handlePinCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinCode.trim()) return;
    setPinLoading(true);
    try {
      const res = await fetch('/api/shipping/check-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pinCode }),
      });
      const data = await res.json();
      setPinResult(data);
    } catch {
      setPinResult({
        serviceable: false,
        message: 'Failed to check PIN code.',
        estimatedDelivery: null,
        courierAvailable: null,
      });
    } finally {
      setPinLoading(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBody.trim()) return;
    setReviewSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          rating: reviewRating,
          title: reviewTitle,
          body: reviewBody,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Sign in to submit a review.');
      } else {
        setReviews((prev) => [data.review, ...prev]);
        setReviewTitle('');
        setReviewBody('');
        showToast('Review submitted');
      }
    } catch {
      showToast('Failed to submit review.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const specs = [
    { label: 'SKU', value: product.sku },
    { label: 'Dimensions', value: product.dimensions },
    { label: 'Material', value: product.material },
    { label: 'Lighting Specifications', value: product.lighting_specs },
    { label: 'Power Source', value: product.power_source },
    { label: 'Estimated Dispatch', value: product.dispatch_time },
    {
      label: 'Shipping Weight',
      value: product.shipping_weight_grams ? `${product.shipping_weight_grams} g` : null,
    },
  ].filter((s) => s.value);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 pb-28 sm:px-6 lg:px-8 lg:pb-16">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-muted">
        <Link href="/" className="hover:text-white">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-white">Shop</Link>
        {product.collection && (
          <>
            <span>/</span>
            <Link href={`/shop?collection=${product.collection.slug}`} className="hover:text-white">
              {product.collection.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-acid truncate">{product.title}</span>
      </nav>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[4/5] w-full overflow-hidden border border-white/15 bg-[#141414]">
            {displayedImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={displayedImage}
                alt={product.title}
                onClick={() => setZoomOpen(true)}
                className="h-full w-full cursor-zoom-in object-cover transition-transform duration-300 hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full items-center justify-center font-mono text-xs uppercase text-muted">
                Studio Photograph Pending
              </div>
            )}

            {displayedImage && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Zoom product image"
                className="absolute right-4 top-4 border border-white/20 bg-[#080808]/90 p-2.5 text-white hover:border-acid hover:text-acid"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            )}

            {(lightsOnImg || lightsOffImg) && (
              <div className="absolute bottom-4 left-4 flex border border-white/20 bg-[#080808]/90 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setLightsMode('on');
                    if (lightsOnImg) setActiveImageUrl(lightsOnImg);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider ${
                    lightsMode === 'on' ? 'bg-acid text-black font-bold' : 'text-silver'
                  }`}
                >
                  <Lightbulb className="h-3 w-3" /> Lights ON
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLightsMode('off');
                    if (lightsOffImg) setActiveImageUrl(lightsOffImg);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider ${
                    lightsMode === 'off' ? 'bg-white text-black font-bold' : 'text-silver'
                  }`}
                >
                  <Power className="h-3 w-3" /> Lights OFF
                </button>
              </div>
            )}
          </div>

          {/* Thumbnails */}
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageUrl(img.url)}
                  className={`h-20 w-20 shrink-0 overflow-hidden border ${
                    activeImageUrl === img.url ? 'border-acid' : 'border-white/15'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={img.alt_text || product.title}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Product Video */}
          {product.video_url && (
            <div className="border border-white/15 bg-[#141414] p-3">
              <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-muted">
                Studio Video Preview
              </p>
              <video
                src={product.video_url}
                controls
                playsInline
                className="w-full max-h-[420px] bg-black"
              />
            </div>
          )}
        </div>

        {/* Purchase Details */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
              {product.collection?.name || 'MONSTER ARTIST 444'}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-white sm:text-4xl">
              {product.title}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-mono text-2xl font-bold text-white">
                {effectivePrice > 0 ? formatINR(effectivePrice) : 'Price TBA'}
              </span>
              {product.sale_price_paise &&
                product.sale_price_paise > 0 &&
                product.sale_price_paise < product.regular_price_paise && (
                  <span className="font-mono text-base text-muted line-through">
                    {formatINR(product.regular_price_paise)}
                  </span>
                )}
              <span
                className={`ml-auto font-mono text-xs uppercase tracking-widest ${
                  currentStock > 0 ? 'text-acid' : 'text-neon-pink'
                }`}
              >
                {currentStock > 0 ? `${currentStock} in stock` : 'Out of stock'}
              </span>
            </div>
          </div>

          {product.description && (
            <p className="text-sm text-silver leading-relaxed border-t border-white/10 pt-5">
              {product.description}
            </p>
          )}

          {/* Variant Selector */}
          {variants.length > 0 && (
            <div className="border-t border-white/10 pt-5">
              <p className="font-mono text-xs uppercase tracking-widest text-silver mb-3">
                Colour: <span className="text-white">{activeVariant?.color_name}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`flex items-center gap-2 border px-3.5 py-2 font-mono text-xs uppercase transition-colors ${
                      v.id === activeVariant?.id
                        ? 'border-acid text-acid bg-acid/5'
                        : 'border-white/15 text-silver hover:border-white'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 border border-white/30"
                      style={{ backgroundColor: v.color_hex }}
                    />
                    {v.color_name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity + Actions */}
          <div className="border-t border-white/10 pt-5 space-y-4">
            <div className="flex items-center gap-4">
              <span className="font-mono text-xs uppercase tracking-widest text-muted">
                Qty
              </span>
              <div className="flex items-center border border-white/20 bg-[#141414]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-silver hover:text-white"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="px-4 font-mono text-sm text-white">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(1, currentStock), q + 1))
                  }
                  disabled={quantity >= currentStock}
                  className="p-2.5 text-silver hover:text-white disabled:opacity-30"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={effectivePrice <= 0 || currentStock <= 0}
                onClick={() => handleAddToCart(false)}
                className="flex items-center justify-center gap-2 border border-acid bg-acid py-3.5 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="h-4 w-4" /> Add To Bag
              </button>
              <button
                type="button"
                disabled={effectivePrice <= 0 || currentStock <= 0}
                onClick={() => handleAddToCart(true)}
                className="flex items-center justify-center gap-2 border border-white/30 bg-[#141414] py-3.5 font-mono text-xs font-bold uppercase tracking-widest text-white hover:border-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Zap className="h-4 w-4 text-acid" /> Buy Now
              </button>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className={`flex flex-1 items-center justify-center gap-2 border py-2.5 font-mono text-xs uppercase tracking-wider ${
                  wishlisted
                    ? 'border-neon-pink text-neon-pink'
                    : 'border-white/15 text-silver hover:border-white'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${wishlisted ? 'fill-current' : ''}`} />
                {wishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
              </button>

              {whatsappInquiryUrl && (
                <a
                  href={whatsappInquiryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-1 items-center justify-center gap-2 border border-white/15 py-2.5 font-mono text-xs uppercase tracking-wider text-silver hover:border-acid hover:text-acid"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> Enquire
                </a>
              )}
            </div>
          </div>

          {/* Delivery PIN Code Checker */}
          <div className="border border-white/10 bg-[#141414] p-4 space-y-3">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-white">
              <MapPin className="h-4 w-4 text-acid" /> Check Delivery PIN Code
            </div>
            <form onSubmit={handlePinCheck} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit PIN"
                className="flex-1 border border-white/15 bg-[#080808] px-3 py-2 font-mono text-xs text-white placeholder:text-muted focus:border-acid focus:outline-none"
              />
              <button
                type="submit"
                disabled={pinLoading}
                className="border border-white/25 px-4 py-2 font-mono text-xs uppercase tracking-wider text-white hover:border-acid hover:text-acid"
              >
                {pinLoading ? 'Checking...' : 'Check'}
              </button>
            </form>
            {pinResult && (
              <div className="font-mono text-xs">
                <p className={pinResult.serviceable ? 'text-acid' : 'text-neon-pink'}>
                  {pinResult.message}
                </p>
                {pinResult.estimatedDelivery && (
                  <p className="mt-1 text-silver">
                    Estimated delivery: {pinResult.estimatedDelivery}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Specifications */}
          {specs.length > 0 && (
            <div className="border-t border-white/10 pt-5">
              <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-white mb-3">
                Specifications
              </h2>
              <dl className="divide-y divide-white/10 border border-white/10 bg-[#141414]">
                {specs.map((spec) => (
                  <div key={spec.label} className="grid grid-cols-2 px-4 py-2.5 text-xs">
                    <dt className="font-mono uppercase text-muted">{spec.label}</dt>
                    <dd className="text-right text-white">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Care & Shipping Info */}
          {(product.care_instructions || settings.policies?.shipping) && (
            <div className="space-y-3 border-t border-white/10 pt-5 text-xs text-muted">
              {product.care_instructions && (
                <div>
                  <h3 className="font-mono uppercase tracking-wider text-silver mb-1">
                    Care Instructions
                  </h3>
                  <p className="leading-relaxed">{product.care_instructions}</p>
                </div>
              )}
              {settings.policies?.shipping && (
                <div>
                  <h3 className="font-mono uppercase tracking-wider text-silver mb-1">
                    Shipping Information
                  </h3>
                  <p className="leading-relaxed">{settings.policies.shipping}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Reviews Section (Genuine Only) */}
      <section className="mt-20 border-t border-white/10 pt-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
              {'///'} VERIFIED FEEDBACK
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold uppercase text-white">
              CUSTOMER REVIEWS ({reviews.length})
            </h2>

            <form
              onSubmit={handleReviewSubmit}
              className="mt-6 space-y-4 border border-white/10 bg-[#141414] p-5"
            >
              <p className="font-mono text-xs uppercase tracking-wider text-white">
                Write a Review
              </p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-1"
                  >
                    <Star
                      className={`h-4 w-4 ${
                        star <= reviewRating ? 'fill-acid text-acid' : 'text-white/20'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Review headline (optional)"
                className="w-full border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
              />
              <textarea
                required
                rows={3}
                value={reviewBody}
                onChange={(e) => setReviewBody(e.target.value)}
                placeholder="Share your honest experience with this artwork..."
                className="w-full border border-white/15 bg-[#080808] px-3 py-2 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
              />
              <button
                type="submit"
                disabled={reviewSubmitting}
                className="bg-acid px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white disabled:opacity-50"
              >
                {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="border border-white/10 bg-[#141414] p-8 text-center">
                <p className="font-mono text-xs uppercase tracking-widest text-muted">
                  No customer reviews yet for this piece.
                </p>
              </div>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="border border-white/10 bg-[#141414] p-5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold uppercase text-white">
                        {rev.author_name}
                      </span>
                      {rev.is_verified_purchase && (
                        <span className="border border-acid/40 px-2 py-0.5 font-mono text-[10px] uppercase text-acid">
                          Verified Purchase
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-muted">
                      {new Date(rev.created_at).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`h-3.5 w-3.5 ${
                          s <= rev.rating ? 'fill-acid text-acid' : 'text-white/20'
                        }`}
                      />
                    ))}
                  </div>
                  {rev.title && (
                    <p className="font-display text-sm font-bold uppercase text-white">
                      {rev.title}
                    </p>
                  )}
                  <p className="text-sm text-silver">{rev.body}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-20 border-t border-white/10 pt-12">
          <h2 className="mb-8 font-display text-2xl font-bold uppercase text-white">
            RELATED ARTWORKS
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewedProducts.length > 0 && (
        <section className="mt-20 border-t border-white/10 pt-12">
          <h2 className="mb-8 font-display text-2xl font-bold uppercase text-white">
            RECENTLY VIEWED
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Purchase Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-between gap-3 border-t border-white/15 bg-[#080808]/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div>
          <p className="font-display text-xs font-bold uppercase text-white truncate max-w-[160px]">
            {product.title}
          </p>
          <p className="font-mono text-sm font-bold text-acid">
            {effectivePrice > 0 ? formatINR(effectivePrice) : 'Price TBA'}
          </p>
        </div>
        <button
          type="button"
          disabled={effectivePrice <= 0 || currentStock <= 0}
          onClick={() => handleAddToCart(false)}
          className="bg-acid px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-black disabled:opacity-40"
        >
          {currentStock <= 0 ? 'Sold Out' : 'Add To Bag'}
        </button>
      </div>

      {/* Image Zoom Lightbox */}
      {zoomOpen && displayedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom"
            className="absolute right-6 top-6 border border-white/20 bg-[#141414] p-2 text-white"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={displayedImage}
            alt={product.title}
            className="max-h-[90vh] max-w-full object-contain"
          />
        </div>
      )}
    </div>
  );
}
