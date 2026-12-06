-- ==============================================================================
-- MONSTER ARTIST 444 — TRIGGERS, ATOMIC TRANSACTIONS & STORAGE BUCKETS
-- ==============================================================================

-- 1. Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'profiles', 'addresses', 'categories', 'collections',
    'products', 'inventory', 'cart_items', 'orders',
    'payments', 'shipments', 'custom_order_requests', 'store_settings'
  ])
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', t, t);
    EXECUTE format('CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', t, t);
  END LOOP;
END;
$$;

-- 3. Atomic Order Creation (Server-side Inventory Lock + Decrement + Order Insert)
-- Items JSONB format: [{"product_id": "uuid", "variant_id": "uuid|null", "quantity": 1}]
CREATE OR REPLACE FUNCTION public.create_order_atomic(
  p_order_number TEXT,
  p_user_id UUID,
  p_guest_email TEXT,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_payment_method TEXT,
  p_coupon_code TEXT,
  p_shipping_address JSONB,
  p_billing_address JSONB,
  p_notes TEXT,
  p_items JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item JSONB;
  v_product RECORD;
  v_variant RECORD;
  v_inv RECORD;
  v_unit_price INTEGER;
  v_line_total INTEGER;
  v_subtotal INTEGER := 0;
  v_discount INTEGER := 0;
  v_shipping INTEGER := 0;
  v_tax INTEGER := 0;
  v_total INTEGER := 0;
  v_settings RECORD;
  v_coupon RECORD;
  v_order_id UUID;
  v_qty INTEGER;
  v_prod_id UUID;
  v_var_id UUID;
BEGIN
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart is empty';
  END IF;

  SELECT * INTO v_settings FROM public.store_settings WHERE id = 1;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Store settings not initialized';
  END IF;

  IF p_payment_method = 'cod' AND NOT v_settings.cod_enabled THEN
    RAISE EXCEPTION 'Cash on delivery is currently disabled';
  END IF;

  -- First pass: lock inventory, validate prices & stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_prod_id := (v_item->>'product_id')::UUID;
    v_var_id := NULLIF(v_item->>'variant_id', '')::UUID;
    v_qty := (v_item->>'quantity')::INTEGER;

    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid item quantity';
    END IF;

    SELECT * INTO v_product FROM public.products
    WHERE id = v_prod_id AND is_published = TRUE AND is_archived = FALSE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product not available: %', v_prod_id;
    END IF;

    IF v_product.regular_price_paise <= 0 THEN
      RAISE EXCEPTION 'Product price not configured: %', v_product.title;
    END IF;

    v_unit_price := COALESCE(v_product.sale_price_paise, v_product.regular_price_paise);

    IF v_var_id IS NOT NULL THEN
      SELECT * INTO v_variant FROM public.product_variants
      WHERE id = v_var_id AND product_id = v_prod_id AND is_active = TRUE;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Selected variant is not available';
      END IF;
      IF v_variant.price_override_paise IS NOT NULL THEN
        v_unit_price := v_variant.price_override_paise;
      END IF;
    END IF;

    -- Lock inventory row
    IF v_var_id IS NOT NULL THEN
      SELECT * INTO v_inv FROM public.inventory
      WHERE product_id = v_prod_id AND variant_id = v_var_id
      FOR UPDATE;
    ELSE
      SELECT * INTO v_inv FROM public.inventory
      WHERE product_id = v_prod_id AND variant_id IS NULL
      FOR UPDATE;
    END IF;

    IF NOT FOUND OR v_inv.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for %', v_product.title;
    END IF;

    -- Decrement inventory
    UPDATE public.inventory
    SET stock_quantity = stock_quantity - v_qty
    WHERE id = v_inv.id;

    -- Increment popularity score
    UPDATE public.products
    SET popularity_score = popularity_score + v_qty
    WHERE id = v_prod_id;

    v_line_total := v_unit_price * v_qty;
    v_subtotal := v_subtotal + v_line_total;
  END LOOP;

  -- Coupon validation
  IF p_coupon_code IS NOT NULL AND length(trim(p_coupon_code)) > 0 THEN
    SELECT * INTO v_coupon FROM public.coupons
    WHERE upper(code) = upper(trim(p_coupon_code)) AND is_active = TRUE
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid coupon code';
    END IF;
    IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at < NOW() THEN
      RAISE EXCEPTION 'Coupon has expired';
    END IF;
    IF v_coupon.max_uses IS NOT NULL AND v_coupon.used_count >= v_coupon.max_uses THEN
      RAISE EXCEPTION 'Coupon usage limit reached';
    END IF;
    IF v_subtotal < v_coupon.min_order_paise THEN
      RAISE EXCEPTION 'Minimum order value not met for coupon';
    END IF;

    IF v_coupon.discount_type = 'percentage' THEN
      v_discount := ROUND(v_subtotal * v_coupon.discount_value / 100.0);
    ELSE
      v_discount := LEAST(v_coupon.discount_value, v_subtotal);
    END IF;

    UPDATE public.coupons SET used_count = used_count + 1 WHERE id = v_coupon.id;
  END IF;

  -- Shipping calculation
  IF v_settings.free_shipping_threshold_paise > 0 AND (v_subtotal - v_discount) >= v_settings.free_shipping_threshold_paise THEN
    v_shipping := 0;
  ELSE
    v_shipping := v_settings.shipping_rate_paise;
  END IF;

  -- Tax calculation (configurable %)
  IF v_settings.tax_percentage > 0 THEN
    v_tax := ROUND((v_subtotal - v_discount) * v_settings.tax_percentage / 100.0);
  ELSE
    v_tax := 0;
  END IF;

  v_total := GREATEST(0, v_subtotal - v_discount + v_shipping + v_tax);

  -- Insert order
  INSERT INTO public.orders (
    order_number, user_id, guest_email, customer_name, customer_phone,
    status, payment_method, payment_status,
    subtotal_paise, discount_paise, shipping_paise, tax_paise, total_paise,
    coupon_code, shipping_address, billing_address, notes
  ) VALUES (
    p_order_number, p_user_id, p_guest_email, p_customer_name, p_customer_phone,
    'order_placed', p_payment_method, 'pending',
    v_subtotal, v_discount, v_shipping, v_tax, v_total,
    NULLIF(upper(trim(COALESCE(p_coupon_code, ''))), ''),
    p_shipping_address, p_billing_address, p_notes
  )
  RETURNING id INTO v_order_id;

  -- Insert order items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_prod_id := (v_item->>'product_id')::UUID;
    v_var_id := NULLIF(v_item->>'variant_id', '')::UUID;
    v_qty := (v_item->>'quantity')::INTEGER;

    SELECT * INTO v_product FROM public.products WHERE id = v_prod_id;
    v_unit_price := COALESCE(v_product.sale_price_paise, v_product.regular_price_paise);

    IF v_var_id IS NOT NULL THEN
      SELECT * INTO v_variant FROM public.product_variants WHERE id = v_var_id;
      IF v_variant.price_override_paise IS NOT NULL THEN
        v_unit_price := v_variant.price_override_paise;
      END IF;
    END IF;

    INSERT INTO public.order_items (
      order_id, product_id, variant_id, product_title, variant_label, sku,
      unit_price_paise, quantity, total_paise
    ) VALUES (
      v_order_id,
      v_prod_id,
      v_var_id,
      v_product.title,
      CASE WHEN v_var_id IS NOT NULL THEN v_variant.color_name ELSE NULL END,
      CASE WHEN v_var_id IS NOT NULL AND v_variant.sku_suffix IS NOT NULL THEN v_product.sku || '-' || v_variant.sku_suffix ELSE v_product.sku END,
      v_unit_price,
      v_qty,
      v_unit_price * v_qty
    );
  END LOOP;

  -- Clear user's persisted cart if logged in
  IF p_user_id IS NOT NULL THEN
    DELETE FROM public.cart_items WHERE user_id = p_user_id;
  END IF;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', p_order_number,
    'subtotal_paise', v_subtotal,
    'discount_paise', v_discount,
    'shipping_paise', v_shipping,
    'tax_paise', v_tax,
    'total_paise', v_total
  );
END;
$$;

-- 4. Restore inventory on order cancellation
CREATE OR REPLACE FUNCTION public.restore_inventory_on_cancel(p_order_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item RECORD;
BEGIN
  FOR v_item IN SELECT * FROM public.order_items WHERE order_id = p_order_id
  LOOP
    IF v_item.product_id IS NOT NULL THEN
      IF v_item.variant_id IS NOT NULL THEN
        UPDATE public.inventory
        SET stock_quantity = stock_quantity + v_item.quantity
        WHERE product_id = v_item.product_id AND variant_id = v_item.variant_id;
      ELSE
        UPDATE public.inventory
        SET stock_quantity = stock_quantity + v_item.quantity
        WHERE product_id = v_item.product_id AND variant_id IS NULL;
      END IF;
    END IF;
  END LOOP;
END;
$$;

-- 5. Storage Buckets (Supabase Storage)
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('product-media', 'product-media', TRUE),
  ('custom-references', 'custom-references', TRUE),
  ('brand-assets', 'brand-assets', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS
CREATE POLICY "Public read product-media" ON storage.objects
  FOR SELECT USING (bucket_id IN ('product-media', 'brand-assets', 'custom-references'));

CREATE POLICY "Admins upload product-media and brand-assets" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id IN ('product-media', 'brand-assets') AND public.is_admin()
  );

CREATE POLICY "Admins delete product-media and brand-assets" ON storage.objects
  FOR DELETE USING (
    bucket_id IN ('product-media', 'brand-assets') AND public.is_admin()
  );

CREATE POLICY "Anyone can upload custom-references" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'custom-references');
