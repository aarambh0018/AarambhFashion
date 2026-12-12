-- ============================================================================
-- Aarambh Fashion - 002_rls_policies.sql
-- Row Level Security helpers, policies for all tables, and storage buckets
-- ============================================================================

-- ============================================================================
-- SECURITY HELPER FUNCTIONS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_blocked = false
  );
$$;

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

-- Prevent non-admins from changing their own role or is_blocked status
CREATE OR REPLACE FUNCTION public.protect_profile_admin_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.is_blocked IS DISTINCT FROM OLD.is_blocked) THEN
    -- Allow direct SQL Editor / superuser / service_role updates (where auth.uid() is NULL),
    -- while blocking authenticated non-admin users from escalating their own role.
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only administrators can modify role or blocked status.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_admin_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_admin_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_admin_fields();

-- ============================================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_usages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.static_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.serviceable_pincodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_log ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- TABLE & SCHEMA GRANTS FOR SUPABASE API ROLES
-- ============================================================================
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

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- ============================================================================
-- 2. ADDRESSES
-- ============================================================================
CREATE POLICY "Users can manage own addresses"
  ON public.addresses FOR ALL
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- ============================================================================
-- 3. CATEGORIES
-- ============================================================================
CREATE POLICY "Public can read active categories"
  ON public.categories FOR SELECT
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Admins can manage categories"
  ON public.categories FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 4. PRODUCTS, IMAGES, VARIANTS
-- ============================================================================
CREATE POLICY "Public can read active products"
  ON public.products FOR SELECT
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Admins can manage products"
  ON public.products FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Public can read images of active products"
  ON public.product_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND (p.is_active = true OR public.is_admin())
    )
  );

CREATE POLICY "Admins can manage product images"
  ON public.product_images FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Public can read variants of active products"
  ON public.product_variants FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND (p.is_active = true OR public.is_admin())
    )
  );

CREATE POLICY "Admins can manage product variants"
  ON public.product_variants FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 5. CARTS & CART ITEMS (Authenticated non-blocked cart owners)
-- ============================================================================
CREATE POLICY "Users can view own cart"
  ON public.carts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Verified users can create own cart"
  ON public.carts FOR INSERT
  WITH CHECK (auth.uid() = user_id AND public.is_not_blocked());

CREATE POLICY "Verified users can update own cart"
  ON public.carts FOR UPDATE
  USING (auth.uid() = user_id AND public.is_not_blocked())
  WITH CHECK (auth.uid() = user_id AND public.is_not_blocked());

CREATE POLICY "Users can delete own cart"
  ON public.carts FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own cart items"
  ON public.cart_items FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid())
  );

CREATE POLICY "Verified users can insert own cart items"
  ON public.cart_items FOR INSERT
  WITH CHECK (
    public.is_not_blocked()
    AND EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid())
  );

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

CREATE POLICY "Verified users can delete own cart items"
  ON public.cart_items FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid())
  );

-- ============================================================================
-- 6. WISHLISTS
-- ============================================================================
CREATE POLICY "Users can manage own wishlist"
  ON public.wishlists FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 7. COUPONS & COUPON USAGES
-- ============================================================================
CREATE POLICY "Admins can manage coupons"
  ON public.coupons FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Authenticated users can read active coupons"
  ON public.coupons FOR SELECT
  USING (
    (is_active = true AND (expires_at IS NULL OR expires_at > now()))
    OR public.is_admin()
  );

CREATE POLICY "Users can read own coupon usages"
  ON public.coupon_usages FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

-- ============================================================================
-- 8. ORDERS, ORDER ITEMS, ORDER STATUS HISTORY
--    Direct INSERT by customers is intentionally disallowed (RPC only).
-- ============================================================================
CREATE POLICY "Users can read own orders"
  ON public.orders FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Admins can update orders"
  ON public.orders FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Users can read own order items"
  ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "Users can read own order status history"
  ON public.order_status_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin())
    )
  );

-- ============================================================================
-- 9. REVIEWS (Only verified buyers with Delivered order can insert)
-- ============================================================================
CREATE POLICY "Public can read approved reviews"
  ON public.reviews FOR SELECT
  USING (is_approved = true OR auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Verified buyers can submit review"
  ON public.reviews FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND public.is_email_verified()
    AND EXISTS (
      SELECT 1
      FROM public.orders o
      JOIN public.order_items oi ON oi.order_id = o.id
      WHERE o.user_id = auth.uid()
        AND o.status = 'Delivered'
        AND oi.product_id = reviews.product_id
    )
  );

CREATE POLICY "Admins can manage reviews"
  ON public.reviews FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins or authors can delete reviews"
  ON public.reviews FOR DELETE
  USING (public.is_admin() OR auth.uid() = user_id);

-- ============================================================================
-- 10. BANNERS, SITE SETTINGS, STATIC PAGES, SERVICEABLE PINCODES
-- ============================================================================
CREATE POLICY "Public can read active banners"
  ON public.banners FOR SELECT
  USING (
    (
      is_active = true
      AND (start_date IS NULL OR start_date <= now())
      AND (end_date IS NULL OR end_date >= now())
    )
    OR public.is_admin()
  );

CREATE POLICY "Admins can manage banners"
  ON public.banners FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Public can read site settings"
  ON public.site_settings FOR SELECT
  USING (true);

CREATE POLICY "Admins can update site settings"
  ON public.site_settings FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Public can read published static pages"
  ON public.static_pages FOR SELECT
  USING (is_published = true OR public.is_admin());

CREATE POLICY "Admins can manage static pages"
  ON public.static_pages FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Public can read active pincodes"
  ON public.serviceable_pincodes FOR SELECT
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Admins can manage pincodes"
  ON public.serviceable_pincodes FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 11. CONTACT MESSAGES, NEWSLETTER, STOCK NOTIFICATIONS, ADMIN LOG
-- ============================================================================
CREATE POLICY "Anyone can submit contact message"
  ON public.contact_messages FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can read and update contact messages"
  ON public.contact_messages FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can update contact messages"
  ON public.contact_messages FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete contact messages"
  ON public.contact_messages FOR DELETE
  USING (public.is_admin());

CREATE POLICY "Anyone can subscribe to newsletter"
  ON public.newsletter_subscribers FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can manage newsletter subscribers"
  ON public.newsletter_subscribers FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Anyone can request stock notification"
  ON public.stock_notifications FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can manage stock notifications"
  ON public.stock_notifications FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can read and insert activity logs"
  ON public.admin_activity_log FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can insert activity logs"
  ON public.admin_activity_log FOR INSERT
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 12. STORAGE BUCKETS & POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('product-images', 'product-images', true),
  ('banners', 'banners', true),
  ('site-assets', 'site-assets', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read access for store buckets"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('product-images', 'banners', 'site-assets'));

CREATE POLICY "Admin upload access for store buckets"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('product-images', 'banners', 'site-assets')
    AND public.is_admin()
  );

CREATE POLICY "Admin update access for store buckets"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id IN ('product-images', 'banners', 'site-assets')
    AND public.is_admin()
  );

CREATE POLICY "Admin delete access for store buckets"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('product-images', 'banners', 'site-assets')
    AND public.is_admin()
  );
