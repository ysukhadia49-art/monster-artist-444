import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { getStoreSettings } from '@/lib/store/get-settings';
import type { Collection, InstagramPost, Product } from '@/types/database';
import { HeroSection } from '@/components/home/HeroSection';
import { FeaturedDrop } from '@/components/home/FeaturedDrop';
import { BeforeAfterSlider } from '@/components/home/BeforeAfterSlider';
import { CollectionGrid } from '@/components/home/CollectionGrid';
import { LightsToggleShowcase } from '@/components/home/LightsToggleShowcase';
import { BrandStory } from '@/components/home/BrandStory';
import { InstagramSection } from '@/components/home/InstagramSection';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const settings = await getStoreSettings();
  let featuredProducts: Product[] = [];
  let collections: Collection[] = [];
  let instagramPosts: InstagramPost[] = [];

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();

      const [productsRes, collectionsRes, igRes] = await Promise.all([
        supabase
          .from('products')
          .select('*, product_images(*), product_variants(*), inventory(*), collection:collections(*)')
          .eq('is_published', true)
          .eq('is_archived', false)
          .eq('is_featured', true)
          .order('created_at', { ascending: false })
          .limit(8),
        supabase
          .from('collections')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('instagram_posts')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true })
          .limit(8),
      ]);

      featuredProducts = (productsRes.data as Product[]) || [];
      collections = (collectionsRes.data as Collection[]) || [];
      instagramPosts = (igRes.data as InstagramPost[]) || [];
    } catch {
      // Fallback to empty lists if DB is not reachable yet
    }
  }

  return (
    <>
      <HeroSection settings={settings} />
      <FeaturedDrop products={featuredProducts} />
      <BeforeAfterSlider settings={settings} />
      <CollectionGrid collections={collections} />
      <LightsToggleShowcase settings={settings} />
      <BrandStory />
      <InstagramSection posts={instagramPosts} settings={settings} />
    </>
  );
}
