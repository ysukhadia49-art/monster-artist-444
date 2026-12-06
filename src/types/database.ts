export type OrderStatus =
  | 'order_placed'
  | 'payment_confirmed'
  | 'preparing_artwork'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'refunded'
  | 'partially_refunded';

export type PaymentMethod = 'razorpay' | 'cod';

export type CustomOrderStatus =
  | 'pending_review'
  | 'quoted'
  | 'accepted'
  | 'in_production'
  | 'completed'
  | 'rejected';

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Address {
  id: string;
  user_id: string;
  label: string | null;
  full_name: string;
  phone: string;
  house_flat: string;
  street_address: string;
  landmark: string | null;
  city: string;
  state: string;
  pin_code: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface Collection {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  alt_text: string | null;
  is_primary: boolean;
  is_lights_on: boolean;
  is_lights_off: boolean;
  sort_order: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  color_name: string;
  color_hex: string;
  sku_suffix: string | null;
  price_override_paise: number | null;
  is_active: boolean;
}

export interface InventoryRecord {
  id: string;
  product_id: string;
  variant_id: string | null;
  stock_quantity: number;
  low_stock_threshold: number;
  updated_at: string;
}

export interface Product {
  id: string;
  title: string;
  sku: string;
  slug: string;
  regular_price_paise: number;
  sale_price_paise: number | null;
  description: string | null;
  video_url: string | null;
  dimensions: string | null;
  material: string | null;
  lighting_specs: string | null;
  power_source: string | null;
  dispatch_time: string | null;
  care_instructions: string | null;
  shipping_weight_grams: number | null;
  customization_available: boolean;
  is_published: boolean;
  is_featured: boolean;
  is_archived: boolean;
  popularity_score: number;
  category_id: string | null;
  collection_id: string | null;
  created_at: string;
  updated_at: string;
  product_images?: ProductImage[];
  product_variants?: ProductVariant[];
  inventory?: InventoryRecord[];
  collection?: Collection | null;
  category?: Category | null;
}

export interface CartItemLocal {
  product_id: string;
  variant_id: string | null;
  quantity: number;
  title: string;
  slug: string;
  variant_label: string | null;
  color_hex: string | null;
  unit_price_paise: number;
  image_url: string | null;
  max_stock: number;
}

export interface Coupon {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_paise: number;
  max_uses: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface ShippingAddressPayload {
  full_name: string;
  email: string;
  phone: string;
  house_flat: string;
  street_address: string;
  landmark?: string;
  city: string;
  state: string;
  pin_code: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_title: string;
  variant_label: string | null;
  sku: string | null;
  unit_price_paise: number;
  quantity: number;
  total_paise: number;
}

export interface Shipment {
  id: string;
  order_id: string;
  courier_name: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  shiprocket_order_id: string | null;
  estimated_delivery: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string | null;
  guest_email: string | null;
  customer_name: string;
  customer_phone: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  subtotal_paise: number;
  discount_paise: number;
  shipping_paise: number;
  tax_paise: number;
  total_paise: number;
  coupon_code: string | null;
  shipping_address: ShippingAddressPayload;
  billing_address: ShippingAddressPayload;
  notes: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  shipments?: Shipment[];
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string;
  order_id: string | null;
  author_name: string;
  rating: number;
  title: string | null;
  body: string;
  is_verified_purchase: boolean;
  is_approved: boolean;
  created_at: string;
}

export interface CustomOrderRequest {
  id: string;
  request_number: string;
  user_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  beverage_can_design: string;
  lighting_color: string;
  artwork_style: string;
  custom_text: string | null;
  quantity: number;
  instructions: string | null;
  reference_image_url: string | null;
  status: CustomOrderStatus;
  quoted_price_paise: number | null;
  admin_notes: string | null;
  converted_order_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface StoreSettings {
  id: number;
  brand_name: string;
  slogan: string;
  logo_url: string | null;
  announcement_text: string;
  announcement_active: boolean;
  announcement_link: string | null;
  contact_phone: string;
  whatsapp_number: string;
  instagram_url: string;
  support_email: string;
  shipping_rate_paise: number;
  free_shipping_threshold_paise: number;
  tax_percentage: number;
  cod_enabled: boolean;
  razorpay_enabled: boolean;
  hero_heading: string;
  hero_subheading: string;
  before_image_url: string | null;
  after_image_url: string | null;
  lights_on_image_url: string | null;
  lights_off_image_url: string | null;
  policies: {
    shipping?: string;
    returns?: string;
    privacy?: string;
    terms?: string;
  };
  seo_metadata: {
    title?: string;
    description?: string;
  };
}

export interface InstagramPost {
  id: string;
  image_url: string;
  caption: string | null;
  post_url: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}
