import type { Metadata } from 'next';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import type { Category, Collection, Product } from '@/types/database';
import { ShopCatalogueClient } from '@/components/shop/ShopCatalogueClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Shop All Artworks',
  description:
    'Browse handcrafted illuminated beverage can artworks by MONSTER ARTIST 444.',
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; collection?: string }>;
}) {
  const params = await searchParams;
  let products: Product[] = [];
  let collections: Collection[] = [];
  let categories: Category[] = [];

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const [prodRes, colRes, catRes] = await Promise.all([
        supabase
          .from('products')
          .select(
            '*, product_images(*), product_variants(*), inventory(*), collection:collections(*), category:categories(*)'
          )
          .eq('is_published', true)
          .eq('is_archived', false)
          .order('created_at', { ascending: false }),
        supabase
          .from('collections')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('categories')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
      ]);

      products = (prodRes.data as Product[]) || [];
      collections = (colRes.data as Collection[]) || [];
      categories = (catRes.data as Category[]) || [];
    } catch {
      // ignore if DB unconfigured
    }
  }

  return (
    <ShopCatalogueClient
      initialProducts={products}
      collections={collections}
      categories={categories}
      initialSearch={params.q || ''}
      initialCollection={params.collection || ''}
    />
  );
}
