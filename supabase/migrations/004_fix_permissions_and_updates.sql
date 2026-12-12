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
