-- ============================================================================
-- Aarambh Fashion - seed.sql
-- Women's ethnic & contemporary categories, products with variants & images,
-- banners, settings, static pages, serviceable PIN codes, and coupons.
-- ============================================================================

-- 1. SITE SETTINGS (Single Row)
INSERT INTO public.site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 2. CATEGORIES (Women-only catalog: Women, Jewellery, Accessories + subcategories)
INSERT INTO public.categories (name, slug, description, image_url, display_order, is_active) VALUES
  ('Women', 'women', 'Contemporary ethnic wear, sarees, kurtas, and festive silhouettes.', '/src/assets/images/women_chanderi_kurta_1797072219801.jpg', 1, true),
  ('Accessories', 'accessories', 'Handwoven dupattas, stoles, and festive drapes.', '/src/assets/images/banarasi_silk_dupatta_1797072221637.jpg', 2, true),
  ('Jewellery', 'jewellery', 'Kundan, oxidized silver, and temple-inspired statement pieces.', '/src/assets/images/kundan_chandbali_jewellery_1797072220790.jpg', 3, true)
ON CONFLICT (slug) DO NOTHING;

-- Subcategories
INSERT INTO public.categories (name, slug, description, parent_id, display_order, is_active)
SELECT sub.name, sub.slug, sub.description, c.id, sub.ord, true
FROM (VALUES
  ('women', 'Kurtas & Sets', 'kurtas-sets', 'Everyday & festive kurta sets', 1),
  ('women', 'Sarees', 'sarees', 'Handloom, silk & organza sarees', 2),
  ('women', 'Dresses & Co-ords', 'dresses-coords', 'Modern Indo-western dresses', 3)
) AS sub(parent_slug, name, slug, description, ord)
JOIN public.categories c ON c.slug = sub.parent_slug
ON CONFLICT (slug) DO NOTHING;

-- 3. BANNERS
INSERT INTO public.banners (title, subtitle, button_text, button_link, image_desktop, image_mobile, display_order, is_active) VALUES
  (
    'The Festive Edit 2026',
    'Handcrafted women''s silhouettes in pure Chanderi, Mulmul, and Banarasi silk.',
    'Explore Collection',
    '/shop?tag=festive',
    '/src/assets/images/hero_festive_ethnic_1797072219841.jpg',
    '/src/assets/images/hero_festive_ethnic_1797072219841.jpg',
    1,
    true
  ),
  (
    'Heirloom Jewellery & Dupattas',
    'Complete your festive ensemble with handwoven Banarasi drapes and Kundan accents.',
    'Shop Jewellery',
    '/category/jewellery',
    '/src/assets/images/kundan_chandbali_jewellery_1797072220790.jpg',
    '/src/assets/images/kundan_chandbali_jewellery_1797072220790.jpg',
    2,
    true
  );

-- 4. SAMPLE WOMEN'S PRODUCTS WITH VARIANTS & IMAGES
DO $$
DECLARE
  v_women uuid;
  v_acc uuid;
  v_jewel uuid;
  v_pid uuid;
  p RECORD;
BEGIN
  SELECT id INTO v_women FROM public.categories WHERE slug = 'women';
  SELECT id INTO v_acc FROM public.categories WHERE slug = 'accessories';
  SELECT id INTO v_jewel FROM public.categories WHERE slug = 'jewellery';

  FOR p IN
    SELECT * FROM (VALUES
      ('Zari Embroidered Chanderi Kurta Set', 'zari-chanderi-kurta-set', v_women, 'Aarambh', 3499, 2799, 'AF-WM-001', 'Pure Chanderi Silk Blend', 'Dry clean only', ARRAY['S','M','L','XL'], ARRAY['Maroon','Ivory'], true, true, true, ARRAY['festive','kurta','ethnic'], '/src/assets/images/women_chanderi_kurta_1797072219801.jpg', 'Elegant Chanderi silk blend kurta set with delicate zari border, matching palazzos, and organza dupatta.'),
      ('Banarasi Organza Tissue Saree', 'banarasi-organza-tissue-saree', v_women, 'Aarambh Heritage', 5999, 4499, 'AF-WM-002', 'Pure Organza Silk', 'Dry clean only', ARRAY['Free Size'], ARRAY['Gold','Rose Pink'], true, false, true, ARRAY['festive','saree','wedding'], '/src/assets/images/banarasi_organza_saree_1797072220223.jpg', 'Lightweight Banarasi organza tissue saree with woven floral motifs and an unstitched silk blouse piece.'),
      ('Jaipuri Block Print Cotton Anarkali', 'jaipuri-block-print-anarkali', v_women, 'Aarambh', 2499, 1899, 'AF-WM-003', '100% Cambric Cotton', 'Gentle cold hand wash', ARRAY['XS','S','M','L','XL'], ARRAY['Indigo','Mustard'], false, true, false, ARRAY['cotton','dailywear','anarkali'], '/src/assets/images/women_chanderi_kurta_1797072219801.jpg', 'Breathable hand-block printed Anarkali kurta crafted in Jaipur with gota patti neckline detailing.'),
      ('Ivory Mulmul Chikankari Kurti', 'ivory-mulmul-chikankari-kurti', v_women, 'Lucknowi Loom', 1999, 1499, 'AF-WM-004', 'Pure Mulmul Cotton', 'Hand wash separately', ARRAY['S','M','L','XL','XXL'], ARRAY['Ivory','Sage Green'], false, true, true, ARRAY['chikankari','summer','kurti'], '/src/assets/images/hero_festive_ethnic_1797072219841.jpg', 'Authentic Lucknowi hand-embroidered Chikankari kurti on feather-soft mulmul cotton.'),
      ('Pleated Indo-Western Midi Dress', 'pleated-indo-western-midi', v_women, 'Aarambh Studio', 2999, NULL, 'AF-WM-005', 'Crepe Georgette', 'Machine wash cold gentle', ARRAY['XS','S','M','L'], ARRAY['Rust','Black'], true, true, false, ARRAY['western','dress','party'], '/src/assets/images/banarasi_organza_saree_1797072220223.jpg', 'Flowing pleated midi dress with cinched waist and subtle metallic thread accents.'),
      ('Handwoven Banarasi Silk Dupatta', 'handwoven-banarasi-dupatta', v_acc, 'Aarambh Heritage', 2199, 1699, 'AF-AC-001', 'Katan Silk Blend', 'Dry clean only', ARRAY['Free Size'], ARRAY['Crimson','Gold'], true, false, true, ARRAY['dupatta','festive','silk'], '/src/assets/images/banarasi_silk_dupatta_1797072221637.jpg', '2.5-meter Banarasi brocade dupatta with hand-knotted tassels.'),
      ('Pashmina Blend Winter Stole', 'pashmina-blend-winter-stole', v_acc, 'Aarambh', 1599, 1199, 'AF-AC-002', 'Wool & Viscose', 'Dry clean only', ARRAY['Free Size'], ARRAY['Camel','Maroon'], false, true, false, ARRAY['stole','winter','accessory'], '/src/assets/images/banarasi_silk_dupatta_1797072221637.jpg', 'Soft paisley-woven stole to layer over kurtas, coats, or sarees.'),
      ('Kundan & Pearl Chandbali Earrings', 'kundan-pearl-chandbali', v_jewel, 'Aarambh Jewels', 1499, 1099, 'AF-JW-001', '22K Gold Plated Brass', 'Store in airtight pouch', ARRAY['Free Size'], ARRAY['Gold'], true, true, true, ARRAY['earrings','kundan','festive'], '/src/assets/images/kundan_chandbali_jewellery_1797072220790.jpg', 'Statement crescent chandbalis studded with kundan stones and freshwater pearl drops.'),
      ('Oxidized Silver Temple Choker Set', 'oxidized-silver-temple-choker', v_jewel, 'Aarambh Jewels', 1299, 899, 'AF-JW-002', 'German Silver', 'Wipe with soft cloth', ARRAY['Free Size'], ARRAY['Antique Silver'], false, true, false, ARRAY['choker','oxidized','jewellery'], '/src/assets/images/kundan_chandbali_jewellery_1797072220790.jpg', 'Artisanal oxidized silver choker necklace paired with matching jhumka earrings.')
    ) AS t(name, slug, cat_id, brand, price, sale_price, sku, fabric, care, sizes, colors, is_feat, is_new, is_best, tags, img_url, descr)
  LOOP
    INSERT INTO public.products (
      name, slug, description, category_id, brand, price, sale_price, sku,
      fabric, care_instructions, size_options, color_options,
      is_active, is_featured, is_new_arrival, is_best_seller, tags
    ) VALUES (
      p.name, p.slug, p.descr, p.cat_id, p.brand, p.price, p.sale_price, p.sku,
      p.fabric, p.care, p.sizes, p.colors,
      true, p.is_feat, p.is_new, p.is_best, p.tags
    )
    ON CONFLICT (slug) DO NOTHING
    RETURNING id INTO v_pid;

    IF v_pid IS NOT NULL THEN
      INSERT INTO public.product_images (product_id, url, alt_text, display_order, is_primary)
      VALUES (v_pid, p.img_url, p.name, 0, true);

      INSERT INTO public.product_variants (product_id, size, color, sku, stock)
      SELECT
        v_pid,
        s,
        c,
        p.sku || '-' || upper(replace(s, ' ', '')) || '-' || upper(left(c, 3)),
        CASE WHEN s = 'XS' THEN 2 ELSE 12 END
      FROM unnest(p.sizes) AS s
      CROSS JOIN unnest(p.colors) AS c
      ON CONFLICT (product_id, size, color) DO NOTHING;
    END IF;
  END LOOP;
END;
$$;

-- 5. SAMPLE COUPONS
INSERT INTO public.coupons (code, description, discount_type, discount_value, min_order_amount, max_discount, usage_limit, is_active) VALUES
  ('AARAMBH10', 'Get 10% off on orders above ₹1,999 (up to ₹500)', 'percentage', 10, 1999, 500, 1000, true),
  ('WELCOME200', 'Flat ₹200 off on orders above ₹1,499', 'flat', 200, 1499, NULL, 500, true)
ON CONFLICT (code) DO NOTHING;

-- 6. SERVICEABLE PINCODES (Major Indian cities)
INSERT INTO public.serviceable_pincodes (pin_code, city, state, estimated_days, cod_available, is_active) VALUES
  ('400001', 'Mumbai', 'Maharashtra', '2-3 business days', true, true),
  ('110001', 'New Delhi', 'Delhi', '2-4 business days', true, true),
  ('560001', 'Bengaluru', 'Karnataka', '3-4 business days', true, true),
  ('380009', 'Ahmedabad', 'Gujarat', '1-2 business days', true, true),
  ('411001', 'Pune', 'Maharashtra', '2-4 business days', true, true),
  ('302001', 'Jaipur', 'Rajasthan', '3-4 business days', true, true),
  ('500001', 'Hyderabad', 'Telangana', '3-5 business days', true, true),
  ('700001', 'Kolkata', 'West Bengal', '3-5 business days', true, true),
  ('600001', 'Chennai', 'Tamil Nadu', '3-5 business days', true, true),
  ('395001', 'Surat', 'Gujarat', '2-3 business days', true, true)
ON CONFLICT (pin_code) DO NOTHING;

-- 7. STATIC PAGES
INSERT INTO public.static_pages (slug, title, content, meta_title, meta_description) VALUES
  ('about-us', 'About Aarambh Fashion', E'## Our Story\n\nFounded in Ahmedabad, **Aarambh Fashion** celebrates the timeless elegance of Indian craftsmanship reimagined for the modern woman''s wardrobe.\n\nWe partner directly with weavers and artisans across Jaipur, Banaras, Lucknow, and Kutch to bring you authentic Chanderi, Mulmul, Banarasi silk, and handcrafted jewellery at honest prices.\n\n### Why Shop With Us\n- **100% Authentic Craft**: Directly sourced from artisan clusters.\n- **Cash on Delivery**: Available across 18,000+ Indian PIN codes.\n- **7-Day Easy Returns**: Hassle-free doorstep pickup.', 'About Us | Aarambh Fashion', 'Discover the story and craftsmanship behind Aarambh Fashion.'),
  ('faq', 'Frequently Asked Questions', E'### 1. What payment methods do you accept?\nCurrently we accept **Cash on Delivery (COD)** across India. UPI, Cards, and NetBanking are coming soon.\n\n### 2. How long does delivery take?\nMetro cities receive orders in 2–4 business days. Rest of India takes 4–7 business days.\n\n### 3. Can I cancel my order?\nYes, you can cancel your order anytime before it is shipped from your Account > Orders page.\n\n### 4. How do I check if my PIN code is serviceable?\nEnter your 6-digit PIN code on any product page to see estimated delivery timelines.', 'FAQ | Aarambh Fashion', 'Answers to common questions about orders, COD, and shipping.'),
  ('shipping-policy', 'Shipping Policy', E'## Pan-India Shipping\n\n- **Free Delivery** on all orders above ₹1,999.\n- Orders below ₹1,999 carry a flat ₹49 shipping fee.\n- All orders are dispatched within 24–48 business hours from our Ahmedabad warehouse.\n- You will receive tracking updates via email and in your Account dashboard.', 'Shipping Policy | Aarambh Fashion', 'Shipping timelines and delivery charges at Aarambh Fashion.'),
  ('return-refund-policy', 'Return & Refund Policy', E'## 7-Day Easy Returns\n\nWe offer a **7-day return & exchange** policy from the date of delivery.\n\n### Eligibility\n- Items must be unworn, unwashed, and have all original tags intact.\n- Jewellery and innerwear are non-returnable for hygiene reasons.\n\n### Refunds for COD Orders\nFor Cash on Delivery orders, refunds are processed via UPI or bank transfer within 3–5 business days after quality check.', 'Return & Refund Policy | Aarambh Fashion', '7-day easy returns and refund process at Aarambh Fashion.'),
  ('privacy-policy', 'Privacy Policy', E'## Your Privacy Matters\n\nAarambh Fashion respects your privacy. We collect only the information required to process and deliver your orders (name, email, phone number, and delivery address).\n\nWe never sell or rent your personal information to third parties.', 'Privacy Policy | Aarambh Fashion', 'Privacy practices at Aarambh Fashion.'),
  ('terms-conditions', 'Terms & Conditions', E'## Terms of Use\n\nBy accessing and placing orders on Aarambh Fashion, you agree to provide accurate delivery and contact details.\n\nAll prices are listed in Indian Rupees (INR / ₹) inclusive of applicable taxes (GST).', 'Terms & Conditions | Aarambh Fashion', 'Terms and conditions of using Aarambh Fashion.'),
  ('size-guide', 'Size Guide', E'## Women''s Apparel Size Chart (in Inches)\n\n| Size | Bust | Waist | Hip |\n| :--- | :--- | :--- | :--- |\n| XS | 34" | 28" | 36" |\n| S | 36" | 30" | 38" |\n| M | 38" | 32" | 40" |\n| L | 40" | 34" | 42" |\n| XL | 42" | 36" | 44" |\n| XXL | 44" | 38" | 46" |\n\n*Tip: If you are between sizes, we recommend sizing up for a comfortable ethnic fit.*', 'Size Guide | Aarambh Fashion', 'Women''s apparel size chart for Aarambh Fashion.')
ON CONFLICT (slug) DO NOTHING;
