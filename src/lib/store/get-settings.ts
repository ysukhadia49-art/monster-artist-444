import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import type { StoreSettings } from '@/types/database';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  id: 1,
  brand_name: 'MONSTER ARTIST 444',
  slogan: "NOT JUST A CAN. IT'S ART.",
  logo_url: null,
  announcement_text: 'HANDCRAFTED ILLUMINATED CAN ART • MADE IN INDIA • CUSTOM ORDERS OPEN',
  announcement_active: true,
  announcement_link: '/shop',
  contact_phone: '',
  whatsapp_number: '',
  instagram_url: 'https://www.instagram.com/monster_artist_444/',
  support_email: '',
  shipping_rate_paise: 0,
  free_shipping_threshold_paise: 0,
  tax_percentage: 0,
  cod_enabled: false,
  razorpay_enabled: true,
  hero_heading: 'ORDINARY CANS. EXTRAORDINARY ART.',
  hero_subheading: 'Handcrafted illuminated artwork. Made from recycled cans. Designed to stand out.',
  before_image_url: null,
  after_image_url: '/images/products/monster-electric-blue.jpg',
  lights_on_image_url: '/images/products/monster-electric-blue.jpg',
  lights_off_image_url: null,
  policies: {
    shipping: 'Shipping rates and dispatch timelines are configured by the studio administrator and displayed at checkout.',
    returns: 'Each piece is handcrafted. Contact support within 48 hours of delivery with unboxing photos for transit damage assistance.',
    privacy: 'Customer information is used solely for order fulfillment, communication, and account access.',
    terms: 'All artworks are independent handmade decorative pieces crafted from upcycled beverage cans.',
  },
  seo_metadata: {
    title: "MONSTER ARTIST 444 — NOT JUST A CAN. IT'S ART.",
    description: 'Independent handmade decorative art transforming ordinary beverage cans into unique illuminated artwork. Handcrafted in India.',
  },
};

export async function getStoreSettings(): Promise<StoreSettings> {
  if (!isSupabaseConfigured()) {
    return DEFAULT_STORE_SETTINGS;
  }
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('store_settings')
      .select('*')
      .eq('id', 1)
      .single();

    if (error || !data) {
      return DEFAULT_STORE_SETTINGS;
    }
    return data as StoreSettings;
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}
