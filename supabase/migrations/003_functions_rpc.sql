-- ============================================================================
-- Aarambh Fashion - 003_functions_rpc.sql
-- Transactional RPCs for COD orders, cancellations, coupons, and cart merge
-- ============================================================================

-- ============================================================================
-- 1. VALIDATE COUPON (Client preview & server-side helper)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.validate_coupon(
  p_code text,
  p_subtotal numeric
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_coupon public.coupons%ROWTYPE;
  v_discount numeric(10, 2) := 0;
BEGIN
  IF p_code IS NULL OR trim(p_code) = '' THEN
    RETURN jsonb_build_object('valid', false, 'discount_amount', 0, 'message', 'Please enter a coupon code.');
  END IF;

  SELECT * INTO v_coupon
  FROM public.coupons
  WHERE UPPER(code) = UPPER(trim(p_code))
    AND is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'discount_amount', 0, 'message', 'Invalid or inactive coupon code.');
  END IF;

  IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at <= now() THEN
    RETURN jsonb_build_object('valid', false, 'discount_amount', 0, 'message', 'This coupon has expired.');
  END IF;

  IF v_coupon.usage_limit IS NOT NULL AND v_coupon.used_count >= v_coupon.usage_limit THEN
    RETURN jsonb_build_object('valid', false, 'discount_amount', 0, 'message', 'Coupon usage limit has been reached.');
  END IF;

  IF p_subtotal < v_coupon.min_order_amount THEN
    RETURN jsonb_build_object(
      'valid', false,
      'discount_amount', 0,
      'message', format('Minimum order amount of ₹%s required for this coupon.', v_coupon.min_order_amount)
    );
  END IF;

  IF v_coupon.discount_type = 'percentage' THEN
    v_discount := ROUND((p_subtotal * v_coupon.discount_value) / 100.0, 2);
    IF v_coupon.max_discount IS NOT NULL AND v_discount > v_coupon.max_discount THEN
      v_discount := v_coupon.max_discount;
    END IF;
  ELSE
    v_discount := v_coupon.discount_value;
  END IF;

  IF v_discount > p_subtotal THEN
    v_discount := p_subtotal;
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'coupon_id', v_coupon.id,
    'code', v_coupon.code,
    'discount_amount', v_discount,
    'message', format('Coupon %s applied! You save ₹%s.', v_coupon.code, v_discount)
  );
END;
$$;

-- ============================================================================
-- 2. PLACE COD ORDER (Single atomic transaction with row-level locking)
-- ============================================================================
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
  -- 1. Auth & verification checks
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF NOT public.is_email_verified() THEN
    RAISE EXCEPTION 'Please verify your email address before placing an order.';
  END IF;

  IF NOT public.is_not_blocked() THEN
    RAISE EXCEPTION 'Your account has been restricted. Please contact support.';
  END IF;

  -- 2. Validate address ownership
  SELECT * INTO v_address
  FROM public.addresses
  WHERE id = p_address_id AND user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected delivery address not found.';
  END IF;

  -- Check pincode serviceability if pincode exists in table
  SELECT * INTO v_pincode_rec
  FROM public.serviceable_pincodes
  WHERE pin_code = v_address.pin_code;

  IF FOUND THEN
    IF NOT v_pincode_rec.is_active OR NOT v_pincode_rec.cod_available THEN
      RAISE EXCEPTION 'Cash on Delivery is currently unavailable for PIN code %.', v_address.pin_code;
    END IF;
    v_estimated_delivery := v_pincode_rec.estimated_days;
  END IF;

  -- 3. Get user's cart
  SELECT id INTO v_cart_id
  FROM public.carts
  WHERE user_id = v_user_id;

  IF v_cart_id IS NULL THEN
    RAISE EXCEPTION 'Your cart is empty.';
  END IF;

  -- 4. Lock cart items, products, and variants in deterministic order to avoid deadlocks
  FOR v_item IN
    SELECT
      ci.id AS cart_item_id,
      ci.product_id,
      ci.variant_id,
      ci.quantity,
      p.name AS product_name,
      p.price AS product_price,
      p.sale_price AS product_sale_price,
      p.is_active AS product_active,
      pv.size AS variant_size,
      pv.color AS variant_color,
      pv.stock AS variant_stock,
      pv.price_override AS variant_price_override,
      COALESCE(
        (SELECT url FROM public.product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.display_order ASC LIMIT 1),
        ''
      ) AS product_image
    FROM public.cart_items ci
    JOIN public.products p ON p.id = ci.product_id
    LEFT JOIN public.product_variants pv ON pv.id = ci.variant_id
    WHERE ci.cart_id = v_cart_id
    ORDER BY ci.product_id, ci.variant_id
    FOR UPDATE OF p, pv
  LOOP
    v_item_count := v_item_count + 1;

    IF NOT v_item.product_active THEN
      RAISE EXCEPTION 'Product "%" is no longer available.', v_item.product_name;
    END IF;

    IF v_item.variant_id IS NULL THEN
      RAISE EXCEPTION 'Please select a valid size/color variant for "%".', v_item.product_name;
    END IF;

    IF v_item.variant_stock < v_item.quantity THEN
      IF v_item.variant_stock = 0 THEN
        RAISE EXCEPTION '"%" (% / %) is out of stock.', v_item.product_name, v_item.variant_size, v_item.variant_color;
      ELSE
        RAISE EXCEPTION 'Only % left for "%" (% / %).', v_item.variant_stock, v_item.product_name, v_item.variant_size, v_item.variant_color;
      END IF;
    END IF;

    v_unit_price := COALESCE(v_item.variant_price_override, v_item.product_sale_price, v_item.product_price);
    v_line_total := v_unit_price * v_item.quantity;
    v_subtotal := v_subtotal + v_line_total;
  END LOOP;

  IF v_item_count = 0 THEN
    RAISE EXCEPTION 'Your cart is empty.';
  END IF;

  -- 5. Validate & apply coupon
  IF p_coupon_code IS NOT NULL AND trim(p_coupon_code) <> '' THEN
    v_coupon_res := public.validate_coupon(p_coupon_code, v_subtotal);
    IF NOT (v_coupon_res ->> 'valid')::boolean THEN
      RAISE EXCEPTION '%', v_coupon_res ->> 'message';
    END IF;
    v_discount := (v_coupon_res ->> 'discount_amount')::numeric;
    v_coupon_id := (v_coupon_res ->> 'coupon_id')::uuid;
    v_applied_code := v_coupon_res ->> 'code';
  END IF;

  -- 6. Delivery & COD fee from site_settings
  SELECT * INTO v_settings FROM public.site_settings WHERE id = 1;
  IF (v_subtotal - v_discount) >= COALESCE(v_settings.free_delivery_threshold, 1999) THEN
    v_delivery := 0;
  ELSE
    v_delivery := COALESCE(v_settings.delivery_charge, 49);
  END IF;
  v_cod_fee := COALESCE(v_settings.cod_fee, 0);
  v_total := GREATEST(0, (v_subtotal - v_discount) + v_delivery + v_cod_fee);

  -- 7. Generate order number AF-YYYY-NNNNNN
  v_order_number := format(
    'AF-%s-%s',
    to_char(now(), 'YYYY'),
    lpad(nextval('public.order_number_seq')::text, 6, '0')
  );

  -- 8. Insert order
  INSERT INTO public.orders (
    order_number, user_id, status, payment_method, payment_status,
    subtotal, discount_amount, delivery_charge, cod_fee, total_amount,
    coupon_code, shipping_address, notes, estimated_delivery
  )
  VALUES (
    v_order_number,
    v_user_id,
    'Pending',
    'COD',
    'COD – Pending',
    v_subtotal,
    v_discount,
    v_delivery,
    v_cod_fee,
    v_total,
    v_applied_code,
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

  -- 9. Insert order items & decrement stock
  FOR v_item IN
    SELECT
      ci.product_id,
      ci.variant_id,
      ci.quantity,
      p.name AS product_name,
      p.price AS product_price,
      p.sale_price AS product_sale_price,
      pv.size AS variant_size,
      pv.color AS variant_color,
      pv.price_override AS variant_price_override,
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

    UPDATE public.product_variants
    SET stock = stock - v_item.quantity
    WHERE id = v_item.variant_id;

    UPDATE public.products
    SET sold_count = sold_count + v_item.quantity
    WHERE id = v_item.product_id;
  END LOOP;

  -- 10. Log initial order status history
  INSERT INTO public.order_status_history (order_id, status, note, changed_by)
  VALUES (v_order_id, 'Pending', 'Order placed via Cash on Delivery.', v_user_id);

  -- 11. Record coupon usage
  IF v_coupon_id IS NOT NULL THEN
    INSERT INTO public.coupon_usages (coupon_id, user_id, order_id)
    VALUES (v_coupon_id, v_user_id, v_order_id);

    UPDATE public.coupons
    SET used_count = used_count + 1
    WHERE id = v_coupon_id;
  END IF;

  -- 12. Clear cart
  DELETE FROM public.cart_items WHERE cart_id = v_cart_id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total_amount', v_total,
    'estimated_delivery', v_estimated_delivery
  );
END;
$$;

-- ============================================================================
-- 3. CUSTOMER CANCEL ORDER (Only while Pending or Confirmed)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.cancel_order_customer(
  p_order_id uuid,
  p_reason text DEFAULT 'Cancelled by customer'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_order public.orders%ROWTYPE;
  v_oi RECORD;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id AND user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  IF v_order.status NOT IN ('Pending', 'Confirmed') THEN
    RAISE EXCEPTION 'Order cannot be cancelled after it has been %.', v_order.status;
  END IF;

  UPDATE public.orders
  SET status = 'Cancelled',
      cancelled_reason = COALESCE(NULLIF(trim(p_reason), ''), 'Cancelled by customer')
  WHERE id = p_order_id;

  -- Restore stock
  FOR v_oi IN SELECT * FROM public.order_items WHERE order_id = p_order_id LOOP
    IF v_oi.variant_id IS NOT NULL THEN
      UPDATE public.product_variants
      SET stock = stock + v_oi.quantity
      WHERE id = v_oi.variant_id;
    END IF;
    IF v_oi.product_id IS NOT NULL THEN
      UPDATE public.products
      SET sold_count = GREATEST(0, sold_count - v_oi.quantity)
      WHERE id = v_oi.product_id;
    END IF;
  END LOOP;

  INSERT INTO public.order_status_history (order_id, status, note, changed_by)
  VALUES (p_order_id, 'Cancelled', COALESCE(NULLIF(trim(p_reason), ''), 'Cancelled by customer'), v_user_id);

  RETURN jsonb_build_object('success', true, 'order_number', v_order.order_number);
END;
$$;

-- ============================================================================
-- 4. ADMIN UPDATE ORDER STATUS (Logs history & restores stock on cancel/return)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.admin_update_order_status(
  p_order_id uuid,
  p_status text,
  p_payment_status text DEFAULT NULL,
  p_note text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid := auth.uid();
  v_order public.orders%ROWTYPE;
  v_oi RECORD;
  v_was_restock_state boolean;
  v_is_restock_state boolean;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required.';
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  v_was_restock_state := v_order.status IN ('Cancelled', 'Returned');
  v_is_restock_state := p_status IN ('Cancelled', 'Returned');

  UPDATE public.orders
  SET
    status = p_status,
    payment_status = COALESCE(
      p_payment_status,
      CASE WHEN p_status = 'Delivered' THEN 'COD – Collected' ELSE payment_status END
    )
  WHERE id = p_order_id;

  -- Restore stock if moving into Cancelled/Returned from active state
  IF NOT v_was_restock_state AND v_is_restock_state THEN
    FOR v_oi IN SELECT * FROM public.order_items WHERE order_id = p_order_id LOOP
      IF v_oi.variant_id IS NOT NULL THEN
        UPDATE public.product_variants
        SET stock = stock + v_oi.quantity
        WHERE id = v_oi.variant_id;
      END IF;
      IF v_oi.product_id IS NOT NULL THEN
        UPDATE public.products
        SET sold_count = GREATEST(0, sold_count - v_oi.quantity)
        WHERE id = v_oi.product_id;
      END IF;
    END LOOP;
  END IF;

  INSERT INTO public.order_status_history (order_id, status, note, changed_by)
  VALUES (
    p_order_id,
    p_status,
    COALESCE(NULLIF(trim(p_note), ''), format('Order status updated to %s', p_status)),
    v_admin_id
  );

  INSERT INTO public.admin_activity_log (admin_id, action, entity_type, entity_id, details)
  VALUES (
    v_admin_id,
    'update_order_status',
    'order',
    p_order_id::text,
    jsonb_build_object('order_number', v_order.order_number, 'from', v_order.status, 'to', p_status)
  );

  RETURN jsonb_build_object('success', true, 'order_number', v_order.order_number, 'status', p_status);
END;
$$;

-- ============================================================================
-- 5. MERGE GUEST CART INTO USER DATABASE CART
-- ============================================================================
CREATE OR REPLACE FUNCTION public.merge_guest_cart(p_items jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_cart_id uuid;
  v_item jsonb;
  v_product_id uuid;
  v_variant_id uuid;
  v_qty int;
BEGIN
  IF v_user_id IS NULL OR NOT public.is_email_verified() OR NOT public.is_not_blocked() THEN
    RETURN;
  END IF;

  INSERT INTO public.carts (user_id)
  VALUES (v_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT id INTO v_cart_id FROM public.carts WHERE user_id = v_user_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_items, '[]'::jsonb))
  LOOP
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_variant_id := (v_item ->> 'variant_id')::uuid;
    v_qty := GREATEST(1, LEAST(20, COALESCE((v_item ->> 'quantity')::int, 1)));

    IF v_product_id IS NOT NULL AND v_variant_id IS NOT NULL THEN
      INSERT INTO public.cart_items (cart_id, product_id, variant_id, quantity)
      VALUES (v_cart_id, v_product_id, v_variant_id, v_qty)
      ON CONFLICT (cart_id, product_id, variant_id)
      DO UPDATE SET quantity = LEAST(20, public.cart_items.quantity + EXCLUDED.quantity);
    END IF;
  END LOOP;
END;
$$;

-- ============================================================================
-- 6. SAFE CURRENT USER PROFILE LOOKUP
-- ============================================================================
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

