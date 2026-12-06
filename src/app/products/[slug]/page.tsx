import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { getStoreSettings } from '@/lib/store/get-settings';
import type { Product, Review } from '@/types/database';
import { ProductDetailClient } from '@/components/shop/ProductDetailClient';

export const dynamic = 'force-dynamic';

async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from('products')
    .select(
      '*, product_images(*), product_variants(*), inventory(*), collection:collections(*), category:categories(*)'
    )
    .eq('slug', slug)
    .eq('is_published', true)
    .eq('is_archived', false)
    .single();
  return (data as Product) || null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return { title: 'Product Not Found' };
  }
  const primaryImg = product.product_images?.find((i) => i.is_primary)?.url;
  return {
    title: product.title,
    description:
      product.description ||
      `${product.title} — Handcrafted illuminated beverage can artwork by MONSTER ARTIST 444.`,
    openGraph: {
      title: product.title,
      description: product.description || undefined,
      images: primaryImg ? [{ url: primaryImg }] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    getProductBySlug(slug),
    getStoreSettings(),
  ]);

  if (!product) {
    notFound();
  }

  const supabase = await createClient();
  const [reviewsRes, relatedRes, allRes] = await Promise.all([
    supabase
      .from('reviews')
      .select('*')
      .eq('product_id', product.id)
      .eq('is_approved', true)
      .order('created_at', { ascending: false }),
    supabase
      .from('products')
      .select('*, product_images(*), product_variants(*), inventory(*), collection:collections(*)')
      .eq('is_published', true)
      .eq('is_archived', false)
      .neq('id', product.id)
      .limit(4),
    supabase
      .from('products')
      .select('*, product_images(*), product_variants(*), inventory(*), collection:collections(*)')
      .eq('is_published', true)
      .eq('is_archived', false)
      .limit(24),
  ]);

  const reviews = (reviewsRes.data as Review[]) || [];
  const relatedProducts = (relatedRes.data as Product[]) || [];
  const allPublishedProducts = (allRes.data as Product[]) || [];

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const effectivePrice =
    product.sale_price_paise && product.sale_price_paise > 0
      ? product.sale_price_paise
      : product.regular_price_paise;
  const totalStock = (product.inventory || []).reduce((s, i) => s + i.stock_quantity, 0);

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    sku: product.sku,
    description: product.description || undefined,
    image: product.product_images?.map((i) => i.url) || [],
    brand: { '@type': 'Brand', name: settings.brand_name },
    offers:
      effectivePrice > 0
        ? {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: (effectivePrice / 100).toFixed(2),
            availability:
              totalStock > 0
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
            url: `${siteUrl}/products/${product.slug}`,
          }
        : undefined,
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Shop', item: `${siteUrl}/shop` },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.title,
        item: `${siteUrl}/products/${product.slug}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ProductDetailClient
        product={product}
        reviews={reviews}
        relatedProducts={relatedProducts}
        allPublishedProducts={allPublishedProducts}
        settings={settings}
      />
    </>
  );
}
