-- ============================================================================
-- Aarambh Fashion - 004_fix_permissions_and_updates.sql
-- Run this in Supabase SQL Editor to:
--   1. Fix "permission denied for table profiles" (missing Postgres GRANTs)
--   2. Add safe get_my_profile() RPC
--   3. Remove Bags and Footwear categories & products
--   4. Update Free Delivery threshold to ₹1,999
--   5. Update Contact & WhatsApp number to +91 94086 82274 / 919408682274
-- ============================================================================

-- 1. Fix Postgres schema, table, and sequence permissions for Supabase roles
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT ON
  public.categories,
  public.products,
  public.product_images,
  public.product_variants,
  public.banners,
  public.site_settings,
  public.static_pages,
  public.serviceable_pincodes,
  public.reviews
TO anon;

GRANT INSERT ON
  public.contact_messages,
  public.newsletter_subscribers,
  public.stock_notifications
TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- Ensure future tables also grant privileges properly (RLS enforces row access)
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;

-- 2. Safe profile lookup RPC
CREATE OR REPLACE FUNCTION public.get_my_profile()
RETURNS public.profiles
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated;

-- 3. Remove Bags & Footwear categories and deactivate their products
UPDATE public.products
SET is_active = false
WHERE category_id IN (
  SELECT id FROM public.categories WHERE slug IN ('bags', 'footwear')
);

DELETE FROM public.categories
WHERE slug IN ('bags', 'footwear');

-- 4. Update site settings: Free delivery ₹1,999 & phone +91 94086 82274
UPDATE public.site_settings
SET
  contact_phone = '+91 94086 82274',
  whatsapp_number = '919408682274',
  free_delivery_threshold = 1999,
  announcement_text = 'Free Delivery across India on orders above ₹1,999 | Cash on Delivery Available',
  promo_strip_items = '[
    {"icon": "truck", "title": "Free Delivery Above ₹1,999", "subtitle": "Pan-India shipping"},
    {"icon": "banknote", "title": "Cash on Delivery", "subtitle": "Pay at your doorstep"},
    {"icon": "refresh", "title": "7-Day Easy Returns", "subtitle": "Hassle-free exchange"},
    {"icon": "shield", "title": "100% Authentic Craft", "subtitle": "Curated women''s ethnic wear"}
  ]'::jsonb
WHERE id = 1;

-- 5. Update Shipping Policy & Size Guide static pages
UPDATE public.static_pages
SET
  content = E'## Pan-India Shipping\n\n- **Free Delivery** on all orders above ₹1,999.\n- Orders below ₹1,999 carry a flat ₹49 shipping fee.\n- All orders are dispatched within 24–48 business hours from our Ahmedabad studio.\n- You will receive tracking updates via email and in your Account dashboard.'
WHERE slug = 'shipping-policy';

UPDATE public.static_pages
SET
  content = E'## Women''s Apparel Size Chart (in Inches)\n\n| Size | Bust | Waist | Hip |\n| :--- | :--- | :--- | :--- |\n| XS | 34" | 28" | 36" |\n| S | 36" | 30" | 38" |\n| M | 38" | 32" | 40" |\n| L | 40" | 34" | 42" |\n| XL | 42" | 36" | 44" |\n| XXL | 44" | 38" | 46" |\n\n*Tip: If you are between sizes, we recommend sizing up for a comfortable ethnic fit.*'
WHERE slug = 'size-guide';

-- 6. Fix is_email_verified(), is_not_blocked(), backfill missing profiles, and fix carts/cart_items RLS
CREATE OR REPLACE FUNCTION public.is_email_verified()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users
    WHERE id = auth.uid()
      AND email_confirmed_at IS NOT NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_not_blocked()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE id = auth.uid()
        AND is_blocked = true
    );
$$;

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_email_verified() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_not_blocked() TO anon, authenticated;

INSERT INTO public.profiles (id, email, full_name, phone, role)
SELECT
  u.id,
  COALESCE(u.email, ''),
  COALESCE(u.raw_user_meta_data ->> 'full_name', ''),
  COALESCE(u.raw_user_meta_data ->> 'phone', ''),
  COALESCE(NULLIF(u.raw_app_meta_data ->> 'role', ''), 'customer')
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Verified users can create own cart" ON public.carts;
CREATE POLICY "Verified users can create own cart"
  ON public.carts FOR INSERT
  WITH CHECK (auth.uid() = user_id AND public.is_not_blocked());

DROP POLICY IF EXISTS "Verified users can update own cart" ON public.carts;
CREATE POLICY "Verified users can update own cart"
  ON public.carts FOR UPDATE
  USING (auth.uid() = user_id AND public.is_not_blocked())
  WITH CHECK (auth.uid() = user_id AND public.is_not_blocked());

DROP POLICY IF EXISTS "Verified users can insert own cart items" ON public.cart_items;
CREATE POLICY "Verified users can insert own cart items"
  ON public.cart_items FOR INSERT
  WITH CHECK (
    public.is_not_blocked()
    AND EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Verified users can update own cart items" ON public.cart_items;
CREATE POLICY "Verified users can update own cart items"
  ON public.cart_items FOR UPDATE
  USING (
    public.is_not_blocked()
    AND EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid())
  )
  WITH CHECK (
    public.is_not_blocked()
    AND EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid())
  );

-- 7. Fix place_cod_order RPC (avoid FOR UPDATE on nullable side of LEFT JOIN)
CREATE OR REPLACE FUNCTION public.place_cod_order(
  p_address_id uuid,
  p_coupon_code text DEFAULT NULL,
  p_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_cart_id uuid;
  v_address public.addresses%ROWTYPE;
  v_settings public.site_settings%ROWTYPE;
  v_item RECORD;
  v_variant public.product_variants%ROWTYPE;
  v_unit_price numeric(10, 2);
  v_line_total numeric(10, 2);
  v_subtotal numeric(10, 2) := 0;
  v_discount numeric(10, 2) := 0;
  v_delivery numeric(10, 2) := 0;
  v_cod_fee numeric(10, 2) := 0;
  v_total numeric(10, 2) := 0;
  v_coupon_res jsonb;
  v_coupon_id uuid;
  v_applied_code text := NULL;
  v_order_id uuid;
  v_order_number text;
  v_estimated_delivery text := '4-6 business days';
  v_pincode_rec public.serviceable_pincodes%ROWTYPE;
  v_item_count int := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF NOT public.is_email_verified() THEN
    RAISE EXCEPTION 'Please verify your email address before placing an order.';
  END IF;

  IF NOT public.is_not_blocked() THEN
    RAISE EXCEPTION 'Your account has been restricted. Please contact support.';
  END IF;

  SELECT * INTO v_address
  FROM public.addresses
  WHERE id = p_address_id AND user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected delivery address not found.';
  END IF;

  SELECT * INTO v_pincode_rec
  FROM public.serviceable_pincodes
  WHERE pin_code = v_address.pin_code;

  IF FOUND THEN
    IF NOT v_pincode_rec.is_active OR NOT v_pincode_rec.cod_available THEN
      RAISE EXCEPTION 'Cash on Delivery is currently unavailable for PIN code %.', v_address.pin_code;
    END IF;
    v_estimated_delivery := v_pincode_rec.estimated_days;
  END IF;

  SELECT id INTO v_cart_id
  FROM public.carts
  WHERE user_id = v_user_id;

  IF v_cart_id IS NULL THEN
    RAISE EXCEPTION 'Your cart is empty.';
  END IF;

  FOR v_item IN
    SELECT
      ci.id AS cart_item_id,
      ci.product_id,
      ci.variant_id,
      ci.quantity,
      p.name AS product_name,
      p.price AS product_price,
      p.sale_price AS product_sale_price,
      p.is_active AS product_active
    FROM public.cart_items ci
    JOIN public.products p ON p.id = ci.product_id
    WHERE ci.cart_id = v_cart_id
    ORDER BY ci.product_id, ci.variant_id
    FOR UPDATE OF p
  LOOP
    v_item_count := v_item_count + 1;

    IF NOT v_item.product_active THEN
      RAISE EXCEPTION 'Product "%" is no longer available.', v_item.product_name;
    END IF;

    IF v_item.variant_id IS NULL THEN
      RAISE EXCEPTION 'Please select a valid size/color variant for "%".', v_item.product_name;
    END IF;

    SELECT * INTO v_variant
    FROM public.product_variants
    WHERE id = v_item.variant_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Selected variant for "%" is no longer available.', v_item.product_name;
    END IF;

    IF v_variant.stock < v_item.quantity THEN
      IF v_variant.stock = 0 THEN
        RAISE EXCEPTION '"%" (% / %) is out of stock.', v_item.product_name, v_variant.size, v_variant.color;
      ELSE
        RAISE EXCEPTION 'Only % left for "%" (% / %).', v_variant.stock, v_item.product_name, v_variant.size, v_variant.color;
      END IF;
    END IF;

    v_unit_price := COALESCE(v_variant.price_override, v_item.product_sale_price, v_item.product_price);
    v_line_total := v_unit_price * v_item.quantity;
    v_subtotal := v_subtotal + v_line_total;
  END LOOP;

  IF v_item_count = 0 THEN
    RAISE EXCEPTION 'Your cart is empty.';
  END IF;

  IF p_coupon_code IS NOT NULL AND trim(p_coupon_code) <> '' THEN
    v_coupon_res := public.validate_coupon(p_coupon_code, v_subtotal);
    IF NOT (v_coupon_res ->> 'valid')::boolean THEN
      RAISE EXCEPTION '%', v_coupon_res ->> 'message';
    END IF;
    v_discount := (v_coupon_res ->> 'discount_amount')::numeric;
    v_coupon_id := (v_coupon_res ->> 'coupon_id')::uuid;
    v_applied_code := v_coupon_res ->> 'code';
  END IF;

  SELECT * INTO v_settings FROM public.site_settings WHERE id = 1;
  IF (v_subtotal - v_discount) >= COALESCE(v_settings.free_delivery_threshold, 1999) THEN
    v_delivery := 0;
  ELSE
    v_delivery := COALESCE(v_settings.delivery_charge, 49);
  END IF;
  v_cod_fee := COALESCE(v_settings.cod_fee, 0);
  v_total := GREATEST(0, (v_subtotal - v_discount) + v_delivery + v_cod_fee);

  v_order_number := format(
    'AF-%s-%s',
    to_char(now(), 'YYYY'),
    lpad(nextval('public.order_number_seq')::text, 6, '0')
  );

  INSERT INTO public.orders (
    order_number, user_id, status, payment_method, payment_status,
    subtotal, discount_amount, delivery_charge, cod_fee, total_amount,
    coupon_code, shipping_address, notes, estimated_delivery
  )
  VALUES (
    v_order_number, v_user_id, 'Pending', 'COD', 'COD – Pending',
    v_subtotal, v_discount, v_delivery, v_cod_fee, v_total, v_applied_code,
    jsonb_build_object(
      'full_name', v_address.full_name,
      'phone', v_address.phone,
      'address_line1', v_address.address_line1,
      'address_line2', v_address.address_line2,
      'landmark', v_address.landmark,
      'city', v_address.city,
      'state', v_address.state,
      'pin_code', v_address.pin_code,
      'address_type', v_address.address_type
    ),
    COALESCE(p_notes, ''),
    v_estimated_delivery
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN
    SELECT
      ci.product_id, ci.variant_id, ci.quantity,
      p.name AS product_name, p.price AS product_price, p.sale_price AS product_sale_price,
      pv.size AS variant_size, pv.color AS variant_color, pv.price_override AS variant_price_override,
      COALESCE(
        (SELECT url FROM public.product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.display_order ASC LIMIT 1),
        ''
      ) AS product_image
    FROM public.cart_items ci
    JOIN public.products p ON p.id = ci.product_id
    JOIN public.product_variants pv ON pv.id = ci.variant_id
    WHERE ci.cart_id = v_cart_id
  LOOP
    v_unit_price := COALESCE(v_item.variant_price_override, v_item.product_sale_price, v_item.product_price);
    v_line_total := v_unit_price * v_item.quantity;

    INSERT INTO public.order_items (
      order_id, product_id, variant_id, product_name, product_image,
      size, color, quantity, unit_price, total_price
    ) VALUES (
      v_order_id, v_item.product_id, v_item.variant_id, v_item.product_name, v_item.product_image,
      v_item.variant_size, v_item.variant_color, v_item.quantity, v_unit_price, v_line_total
    );

    UPDATE public.product_variants SET stock = stock - v_item.quantity WHERE id = v_item.variant_id;
    UPDATE public.products SET sold_count = sold_count + v_item.quantity WHERE id = v_item.product_id;
  END LOOP;

  INSERT INTO public.order_status_history (order_id, status, note, changed_by)
  VALUES (v_order_id, 'Pending', 'Order placed via Cash on Delivery.', v_user_id);

  IF v_coupon_id IS NOT NULL THEN
    INSERT INTO public.coupon_usages (coupon_id, user_id, order_id)
    VALUES (v_coupon_id, v_user_id, v_order_id);
    UPDATE public.coupons SET used_count = used_count + 1 WHERE id = v_coupon_id;
  END IF;

  DELETE FROM public.cart_items WHERE cart_id = v_cart_id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total_amount', v_total,
    'estimated_delivery', v_estimated_delivery
  );
END;
$$;

