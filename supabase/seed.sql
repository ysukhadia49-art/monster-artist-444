-- ==============================================================================
-- MONSTER ARTIST 444 — SEED DATA
-- Note: Starter products are seeded as drafts (is_published = FALSE) with 0 price
-- and 0 stock so the administrator can enter verified pricing, stock, dimensions,
-- and electrical specifications before publishing.
-- ==============================================================================

-- 1. Store Settings Singleton
INSERT INTO public.store_settings (
  id,
  brand_name,
  slogan,
  announcement_text,
  announcement_active,
  announcement_link,
  contact_phone,
  whatsapp_number,
  instagram_url,
  support_email,
  shipping_rate_paise,
  free_shipping_threshold_paise,
  tax_percentage,
  cod_enabled,
  razorpay_enabled,
  hero_heading,
  hero_subheading,
  after_image_url,
  lights_on_image_url,
  policies,
  seo_metadata
) VALUES (
  1,
  'MONSTER ARTIST 444',
  'NOT JUST A CAN. IT''S ART.',
  'HANDCRAFTED ILLUMINATED CAN ART • MADE IN INDIA • CUSTOM ORDERS OPEN',
  TRUE,
  '/shop',
  '',
  '',
  'https://www.instagram.com/monster_artist_444/',
  '',
  0,
  0,
  0,
  FALSE,
  TRUE,
  'ORDINARY CANS. EXTRAORDINARY ART.',
  'Handcrafted illuminated artwork. Made from recycled cans. Designed to stand out.',
  '/images/products/monster-electric-blue.jpg',
  '/images/products/monster-electric-blue.jpg',
  jsonb_build_object(
    'shipping', 'Shipping rates and dispatch timelines are configured by the studio administrator and displayed at checkout.',
    'returns', 'Each piece is handcrafted. Please contact support within 48 hours of delivery with unboxing photos for transit damage assistance.',
    'privacy', 'Customer information is used solely for order fulfillment, communication, and account access.',
    'terms', 'All artworks are independent handmade decorative pieces crafted from upcycled beverage cans.'
  ),
  jsonb_build_object(
    'title', 'MONSTER ARTIST 444 — NOT JUST A CAN. IT''S ART.',
    'description', 'Independent handmade decorative art transforming ordinary beverage cans into unique illuminated artwork. Handcrafted in India.'
  )
)
ON CONFLICT (id) DO NOTHING;

-- 2. Collections (Editable in Admin Dashboard)
INSERT INTO public.collections (name, slug, description, sort_order, is_active) VALUES
  ('Illuminated Can Art', 'illuminated-can-art', 'Signature hand-perforated and LED-illuminated beverage can sculptures.', 1, TRUE),
  ('Monster Collection', 'monster-collection', 'Dark industrial editions crafted from Monster Energy cans.', 2, TRUE),
  ('Coca-Cola Collection', 'coca-cola-collection', 'Classic red and neon-lit Coca-Cola can artworks.', 3, TRUE),
  ('Metallic Artwork', 'metallic-artwork', 'Raw brushed aluminium and metallic-finish decorative pieces.', 4, TRUE),
  ('Wall Art', 'wall-art', 'Framed and mounted industrial can art for studio and bedroom walls.', 5, TRUE),
  ('Custom Creations', 'custom-creations', 'Made-to-order pieces tailored to your beverage can, colour, and text.', 6, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 3. Categories
INSERT INTO public.categories (name, slug, sort_order, is_active) VALUES
  ('Desk Lamps', 'desk-lamps', 1, TRUE),
  ('Wall Pieces', 'wall-pieces', 2, TRUE),
  ('Collector Editions', 'collector-editions', 3, TRUE),
  ('Custom Commissions', 'custom-commissions', 4, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 4. Starter Product Entries (Unpublished drafts awaiting admin pricing & specs)
WITH col AS (
  SELECT slug, id FROM public.collections
),
cat AS (
  SELECT slug, id FROM public.categories
)
INSERT INTO public.products (
  title, sku, slug, regular_price_paise, description,
  is_published, is_featured, customization_available, collection_id, category_id
) VALUES
  (
    'Monster Electric Blue Can Art',
    'MA444-MEB-001',
    'monster-electric-blue-can-art',
    0,
    'Handcrafted illuminated Monster Energy can artwork featuring precision perforations and electric blue ambient lighting. (Admin: configure final price, dimensions, electrical specs, and stock before publishing.)',
    FALSE, TRUE, TRUE,
    (SELECT id FROM col WHERE slug = 'monster-collection'),
    (SELECT id FROM cat WHERE slug = 'desk-lamps')
  ),
  (
    'Coca-Cola Neon Pink Can Art',
    'MA444-CCNP-002',
    'coca-cola-neon-pink-can-art',
    0,
    'Upcycled Coca-Cola can transformed into a neon pink illuminated decorative piece. (Admin: configure final price, dimensions, electrical specs, and stock before publishing.)',
    FALSE, TRUE, TRUE,
    (SELECT id FROM col WHERE slug = 'coca-cola-collection'),
    (SELECT id FROM cat WHERE slug = 'desk-lamps')
  ),
  (
    'Metallic Edition Can Art',
    'MA444-MET-003',
    'metallic-edition-can-art',
    0,
    'Raw metallic finish handcrafted can sculpture with restrained industrial lighting. (Admin: configure final price, dimensions, electrical specs, and stock before publishing.)',
    FALSE, TRUE, FALSE,
    (SELECT id FROM col WHERE slug = 'metallic-artwork'),
    (SELECT id FROM cat WHERE slug = 'collector-editions')
  ),
  (
    'Red Glow Edition',
    'MA444-RGE-004',
    'red-glow-edition',
    0,
    'Deep crimson illuminated can artwork built for dark desk setups. (Admin: configure final price, dimensions, electrical specs, and stock before publishing.)',
    FALSE, TRUE, TRUE,
    (SELECT id FROM col WHERE slug = 'illuminated-can-art'),
    (SELECT id FROM cat WHERE slug = 'desk-lamps')
  ),
  (
    'Industrial Monster Wall Art',
    'MA444-IMWA-005',
    'industrial-monster-wall-art',
    0,
    'Wall-mounted industrial Monster can art piece. (Admin: configure final price, dimensions, electrical specs, and stock before publishing.)',
    FALSE, FALSE, TRUE,
    (SELECT id FROM col WHERE slug = 'wall-art'),
    (SELECT id FROM cat WHERE slug = 'wall-pieces')
  ),
  (
    'Custom Illuminated Can Art',
    'MA444-CICA-006',
    'custom-illuminated-can-art',
    0,
    'Bespoke handcrafted illuminated can art configured to your chosen can, lighting colour, and custom text. (Admin: configure base price and specs before publishing.)',
    FALSE, FALSE, TRUE,
    (SELECT id FROM col WHERE slug = 'custom-creations'),
    (SELECT id FROM cat WHERE slug = 'custom-commissions')
  )
ON CONFLICT (slug) DO NOTHING;

-- Attach authentic Monster Electric Blue image to starter product 1
INSERT INTO public.product_images (product_id, url, alt_text, is_primary, is_lights_on, sort_order)
SELECT id, '/images/products/monster-electric-blue.jpg', 'Monster Electric Blue Can Art illuminated', TRUE, TRUE, 0
FROM public.products
WHERE slug = 'monster-electric-blue-can-art'
ON CONFLICT DO NOTHING;

-- Create default inventory rows (0 stock until admin sets verified stock)
INSERT INTO public.inventory (product_id, variant_id, stock_quantity, low_stock_threshold)
SELECT id, NULL, 0, 3
FROM public.products
ON CONFLICT (product_id, variant_id) DO NOTHING;
