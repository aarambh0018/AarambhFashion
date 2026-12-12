-- ============================================================================
-- Aarambh Fashion - seed.sql
-- Sample categories, 20 products with variants & images, banners, settings,
-- static pages, serviceable PIN codes, and coupons.
-- ============================================================================

-- 1. SITE SETTINGS (Single Row)
INSERT INTO public.site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 2. CATEGORIES
INSERT INTO public.categories (name, slug, description, image_url, display_order, is_active) VALUES
  ('Women', 'women', 'Contemporary ethnic wear, sarees, kurtas, and western silhouettes.', 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80', 1, true),
  ('Men', 'men', 'Tailored kurtas, Nehru jackets, linen shirts, and festive menswear.', 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=80', 2, true),
  ('Kids', 'kids', 'Comfortable festive & everyday ethnic wear for kids.', 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=800&q=80', 3, true),
  ('Accessories', 'accessories', 'Handwoven dupattas, stoles, belts, and statement scarves.', 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80', 4, true),
  ('Footwear', 'footwear', 'Handcrafted juttis, kolhapuris, and festive heels.', 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=800&q=80', 5, true),
  ('Jewellery', 'jewellery', 'Kundan, oxidized silver, and temple-inspired statement pieces.', 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=80', 6, true),
  ('Bags', 'bags', 'Embroidered potlis, leather totes, and festive clutches.', 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80', 7, true)
ON CONFLICT (slug) DO NOTHING;

-- Subcategories
INSERT INTO public.categories (name, slug, description, parent_id, display_order, is_active)
SELECT sub.name, sub.slug, sub.description, c.id, sub.ord, true
FROM (VALUES
  ('women', 'Kurtas & Sets', 'kurtas-sets', 'Everyday & festive kurta sets', 1),
  ('women', 'Sarees', 'sarees', 'Handloom, silk & organza sarees', 2),
  ('women', 'Dresses & Co-ords', 'dresses-coords', 'Modern Indo-western dresses', 3),
  ('men', 'Ethnic Kurtas', 'men-kurtas', 'Cotton & silk blend kurtas', 1),
  ('men', 'Shirts & Linen', 'men-shirts', 'Breathable linen & cotton shirts', 2),
  ('men', 'Nehru Jackets', 'nehru-jackets', 'Structured festive waistcoats', 3)
) AS sub(parent_slug, name, slug, description, ord)
JOIN public.categories c ON c.slug = sub.parent_slug
ON CONFLICT (slug) DO NOTHING;

-- 3. BANNERS
INSERT INTO public.banners (title, subtitle, button_text, button_link, image_desktop, image_mobile, display_order, is_active) VALUES
  (
    'The Festive Edit 2026',
    'Handcrafted silhouettes in pure Chanderi, Mulmul, and Banarasi silk.',
    'Explore Collection',
    '/shop?tag=festive',
    'https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=1600&q=80',
    'https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=800&q=80',
    1,
    true
  ),
  (
    'Artisanal Menswear',
    'Bespoke linen shirts & tailored Nehru jackets crafted for Indian summers.',
    'Shop Men',
    '/category/men',
    'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1600&q=80',
    'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
    2,
    true
  ),
  (
    'Heirloom Jewellery & Potlis',
    'Complete your look with hand-embroidered clutches and Kundan accents.',
    'Shop Accessories',
    '/category/jewellery',
    'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1600&q=80',
    'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=800&q=80',
    3,
    true
  );

-- 4. 20 SAMPLE PRODUCTS WITH VARIANTS & IMAGES
DO $$
DECLARE
  v_women uuid;
  v_men uuid;
  v_kids uuid;
  v_acc uuid;
  v_foot uuid;
  v_jewel uuid;
  v_bags uuid;
  v_pid uuid;
  p RECORD;
BEGIN
  SELECT id INTO v_women FROM public.categories WHERE slug = 'women';
  SELECT id INTO v_men FROM public.categories WHERE slug = 'men';
  SELECT id INTO v_kids FROM public.categories WHERE slug = 'kids';
  SELECT id INTO v_acc FROM public.categories WHERE slug = 'accessories';
  SELECT id INTO v_foot FROM public.categories WHERE slug = 'footwear';
  SELECT id INTO v_jewel FROM public.categories WHERE slug = 'jewellery';
  SELECT id INTO v_bags FROM public.categories WHERE slug = 'bags';

  FOR p IN
    SELECT * FROM (VALUES
      -- 1
      ('Zari Embroidered Chanderi Kurta Set', 'zari-chanderi-kurta-set', v_women, 'Aarambh', 3499, 2799, 'AF-WM-001', 'Pure Chanderi Silk Blend', 'Dry clean only', ARRAY['S','M','L','XL'], ARRAY['Maroon','Ivory'], true, true, true, ARRAY['festive','kurta','ethnic'], 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=80', 'Elegant Chanderi silk blend kurta set with delicate zari border, matching palazzos, and organza dupatta.'),
      -- 2
      ('Banarasi Organza Tissue Saree', 'banarasi-organza-tissue-saree', v_women, 'Aarambh Heritage', 5999, 4499, 'AF-WM-002', 'Pure Organza Silk', 'Dry clean only', ARRAY['Free Size'], ARRAY['Gold','Rose Pink'], true, false, true, ARRAY['festive','saree','wedding'], 'https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=900&q=80', 'Lightweight Banarasi organza tissue saree with woven floral motifs and an unstitched silk blouse piece.'),
      -- 3
      ('Jaipuri Block Print Cotton Anarkali', 'jaipuri-block-print-anarkali', v_women, 'Aarambh', 2499, 1899, 'AF-WM-003', '100% Cambric Cotton', 'Gentle cold hand wash', ARRAY['XS','S','M','L','XL'], ARRAY['Indigo','Mustard'], false, true, false, ARRAY['cotton','dailywear','anarkali'], 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80', 'Breathable hand-block printed Anarkali kurta crafted in Jaipur with gota patti neckline detailing.'),
      -- 4
      ('Ivory Mulmul Chikankari Kurti', 'ivory-mulmul-chikankari-kurti', v_women, 'Lucknowi Loom', 1999, 1499, 'AF-WM-004', 'Pure Mulmul Cotton', 'Hand wash separately', ARRAY['S','M','L','XL','XXL'], ARRAY['Ivory','Sage Green'], false, true, true, ARRAY['chikankari','summer','kurti'], 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80', 'Authentic Lucknowi hand-embroidered Chikankari kurti on feather-soft mulmul cotton.'),
      -- 5
      ('Pleated Indo-Western Midi Dress', 'pleated-indo-western-midi', v_women, 'Aarambh Studio', 2999, NULL, 'AF-WM-005', 'Crepe Georgette', 'Machine wash cold gentle', ARRAY['XS','S','M','L'], ARRAY['Rust','Black'], true, true, false, ARRAY['western','dress','party'], 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=900&q=80', 'Flowing pleated midi dress with cinched waist and subtle metallic thread accents.'),
      -- 6
      ('Pure Linen Mandarin Collar Kurta', 'pure-linen-mandarin-kurta', v_men, 'Aarambh Men', 2299, 1799, 'AF-MN-001', '100% European Linen', 'Cold wash, line dry in shade', ARRAY['M','L','XL','XXL'], ARRAY['Beige','Navy'], true, true, true, ARRAY['linen','kurta','summer'], 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=900&q=80', 'Tailored straight-fit linen kurta with concealed placket and breathable side slits.'),
      -- 7
      ('Raw Silk Textured Nehru Jacket', 'raw-silk-nehru-jacket', v_men, 'Aarambh Heritage', 3299, 2599, 'AF-MN-002', 'Raw Silk Blend', 'Dry clean only', ARRAY['M','L','XL'], ARRAY['Charcoal','Maroon'], true, false, true, ARRAY['festive','jacket','wedding'], 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=80', 'Structured sleeveless Nehru jacket with antique brass buttons and welt pocket.'),
      -- 8
      ('Handloom Slub Cotton Casual Shirt', 'handloom-slub-cotton-shirt', v_men, 'Aarambh Men', 1699, 1299, 'AF-MN-003', '100% Handloom Cotton', 'Machine wash cold', ARRAY['S','M','L','XL'], ARRAY['Olive','White'], false, true, false, ARRAY['shirt','casual','cotton'], 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80', 'Everyday relaxed-fit handloom slub cotton shirt with mother-of-pearl buttons.'),
      -- 9
      ('Festive Silk Blend Kurta Pyjama Set', 'festive-silk-kurta-pyjama', v_men, 'Aarambh Men', 3999, 3199, 'AF-MN-004', 'Art Silk', 'Dry clean recommended', ARRAY['M','L','XL','XXL'], ARRAY['Emerald','Gold'], false, false, true, ARRAY['festive','wedding','kurta'], 'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?auto=format&fit=crop&w=900&q=80', 'Classic festive kurta paired with tailored churidar pyjama in lustrous art silk.'),
      -- 10
      ('Kids Cotton Kurta & Dhoti Set', 'kids-cotton-kurta-dhoti', v_kids, 'Aarambh Junior', 1499, 1199, 'AF-KD-001', '100% Organic Cotton', 'Gentle machine wash', ARRAY['2-3Y','4-5Y','6-7Y','8-9Y'], ARRAY['Saffron','Cream'], true, true, false, ARRAY['kids','festive','cotton'], 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=900&q=80', 'Soft breathable festive kurta with elasticated ready-to-wear dhoti for effortless comfort.'),
      -- 11
      ('Girls Embroidered Lehenga Choli', 'girls-embroidered-lehenga-choli', v_kids, 'Aarambh Junior', 2499, 1999, 'AF-KD-002', 'Chanderi & Cotton Lining', 'Dry clean only', ARRAY['2-3Y','4-5Y','6-7Y','8-9Y'], ARRAY['Rani Pink','Peach'], false, true, true, ARRAY['kids','lehenga','festive'], 'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?auto=format&fit=crop&w=900&q=80', 'Mirror-work Chanderi lehenga choli with soft cotton lining and matching net dupatta.'),
      -- 12
      ('Handwoven Banarasi Silk Dupatta', 'handwoven-banarasi-dupatta', v_acc, 'Aarambh Heritage', 2199, 1699, 'AF-AC-001', 'Katan Silk Blend', 'Dry clean only', ARRAY['Free Size'], ARRAY['Crimson','Gold'], true, false, true, ARRAY['dupatta','festive','silk'], 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=80', '2.5-meter Banarasi brocade dupatta with hand-knotted tassels.'),
      -- 13
      ('Pashmina Blend Winter Stole', 'pashmina-blend-winter-stole', v_acc, 'Aarambh', 1599, 1199, 'AF-AC-002', 'Wool & Viscose', 'Dry clean only', ARRAY['Free Size'], ARRAY['Camel','Maroon'], false, true, false, ARRAY['stole','winter','accessory'], 'https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?auto=format&fit=crop&w=900&q=80', 'Soft paisley-woven stole to layer over kurtas, coats, or sarees.'),
      -- 14
      ('Handcrafted Zardozi Bridal Juttis', 'handcrafted-zardozi-juttis', v_foot, 'Aarambh Craft', 1899, 1499, 'AF-FT-001', 'Genuine Leather & Silk', 'Wipe with dry cloth', ARRAY['36','37','38','39','40'], ARRAY['Gold','Maroon'], true, true, true, ARRAY['juttis','footwear','bridal'], 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=900&q=80', 'Double-cushioned Punjabi juttis with intricate hand-done dabka and pearl embroidery.'),
      -- 15
      ('Kolhapuri Tan Leather Sandals', 'kolhapuri-tan-sandals', v_foot, 'Aarambh Craft', 1299, 999, 'AF-FT-002', 'Vegetable-Tanned Leather', 'Keep away from moisture', ARRAY['38','39','40','41','42'], ARRAY['Tan','Dark Brown'], false, false, true, ARRAY['kolhapuri','sandals','leather'], 'https://images.unsplash.com/photo-1560343090-f0409e92791a?auto=format&fit=crop&w=900&q=80', 'Authentic braided Kolhapuri chappals with cushioned footbed for all-day wear.'),
      -- 16
      ('Kundan & Pearl Chandbali Earrings', 'kundan-pearl-chandbali', v_jewel, 'Aarambh Jewels', 1499, 1099, 'AF-JW-001', '22K Gold Plated Brass', 'Store in airtight pouch', ARRAY['Free Size'], ARRAY['Gold'], true, true, true, ARRAY['earrings','kundan','festive'], 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=80', 'Statement crescent chandbalis studded with kundan stones and freshwater pearl drops.'),
      -- 17
      ('Oxidized Silver Temple Choker Set', 'oxidized-silver-temple-choker', v_jewel, 'Aarambh Jewels', 1299, 899, 'AF-JW-002', 'German Silver', 'Wipe with soft cloth', ARRAY['Free Size'], ARRAY['Antique Silver'], false, true, false, ARRAY['choker','oxidized','jewellery'], 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=80', 'Artisanal oxidized silver choker necklace paired with matching jhumka earrings.'),
      -- 18
      ('Zari Embroidered Velvet Potli Bag', 'zari-velvet-potli-bag', v_bags, 'Aarambh Craft', 1199, 899, 'AF-BG-001', 'Silk Velvet', 'Spot clean only', ARRAY['Free Size'], ARRAY['Maroon','Emerald'], true, true, true, ARRAY['potli','bag','wedding'], 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80', 'Plush velvet potli with pearl braided handle and roomy satin-lined interior.'),
      -- 19
      ('Handloom Ikat Structured Tote Bag', 'handloom-ikat-tote-bag', v_bags, 'Aarambh Studio', 1999, 1599, 'AF-BG-002', 'Ikat Cotton & Vegan Leather', 'Wipe clean', ARRAY['Free Size'], ARRAY['Indigo','Charcoal'], false, true, false, ARRAY['tote','workwear','bag'], 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=80', 'Spacious everyday tote featuring Pochampally Ikat weave and padded 14-inch laptop sleeve.'),
      -- 20
      ('Pearl Beaded Festive Clutch', 'pearl-beaded-festive-clutch', v_bags, 'Aarambh Craft', 1799, 1399, 'AF-BG-003', 'Raw Silk & Faux Pearls', 'Store in dust bag', ARRAY['Free Size'], ARRAY['Ivory','Gold'], false, false, true, ARRAY['clutch','party','bridal'], 'https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?auto=format&fit=crop&w=900&q=80', 'Hand-beaded box clutch with detachable gold chain strap.')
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
      -- Primary image
      INSERT INTO public.product_images (product_id, url, alt_text, display_order, is_primary)
      VALUES (v_pid, p.img_url, p.name, 0, true);

      -- Create variants for each size x color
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
  ('AARAMBH10', 'Get 10% off on orders above ₹999 (up to ₹500)', 'percentage', 10, 999, 500, 1000, true),
  ('WELCOME200', 'Flat ₹200 off on orders above ₹1499', 'flat', 200, 1499, NULL, 500, true)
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
  ('about-us', 'About Aarambh Fashion', E'## Our Story\n\nFounded in Ahmedabad, **Aarambh Fashion** celebrates the timeless elegance of Indian craftsmanship reimagined for the modern wardrobe.\n\nWe partner directly with weavers and artisans across Jaipur, Banaras, Lucknow, and Kutch to bring you authentic Chanderi, Mulmul, Linen, and handcrafted accessories at honest prices.\n\n### Why Shop With Us\n- **100% Authentic Craft**: Directly sourced from artisan clusters.\n- **Cash on Delivery**: Available across 18,000+ Indian PIN codes.\n- **7-Day Easy Returns**: Hassle-free doorstep pickup.', 'About Us | Aarambh Fashion', 'Discover the story and craftsmanship behind Aarambh Fashion.'),
  ('faq', 'Frequently Asked Questions', E'### 1. What payment methods do you accept?\nCurrently we accept **Cash on Delivery (COD)** across India. UPI, Cards, and NetBanking are coming soon.\n\n### 2. How long does delivery take?\nMetro cities receive orders in 2–4 business days. Rest of India takes 4–7 business days.\n\n### 3. Can I cancel my order?\nYes, you can cancel your order anytime before it is shipped from your Account > Orders page.\n\n### 4. How do I check if my PIN code is serviceable?\nEnter your 6-digit PIN code on any product page to see estimated delivery timelines.', 'FAQ | Aarambh Fashion', 'Answers to common questions about orders, COD, and shipping.'),
  ('shipping-policy', 'Shipping Policy', E'## Pan-India Shipping\n\n- **Free Delivery** on all orders above ₹999.\n- Orders below ₹999 carry a flat ₹49 shipping fee.\n- All orders are dispatched within 24–48 business hours from our Ahmedabad warehouse.\n- You will receive tracking updates via email and in your Account dashboard.', 'Shipping Policy | Aarambh Fashion', 'Shipping timelines and delivery charges at Aarambh Fashion.'),
  ('return-refund-policy', 'Return & Refund Policy', E'## 7-Day Easy Returns\n\nWe offer a **7-day return & exchange** policy from the date of delivery.\n\n### Eligibility\n- Items must be unworn, unwashed, and have all original tags intact.\n- Jewellery and innerwear are non-returnable for hygiene reasons.\n\n### Refunds for COD Orders\nFor Cash on Delivery orders, refunds are processed via UPI or bank transfer within 3–5 business days after quality check.', 'Return & Refund Policy | Aarambh Fashion', '7-day easy returns and refund process at Aarambh Fashion.'),
  ('privacy-policy', 'Privacy Policy', E'## Your Privacy Matters\n\nAarambh Fashion respects your privacy. We collect only the information required to process and deliver your orders (name, email, phone number, and delivery address).\n\nWe never sell or rent your personal information to third parties.', 'Privacy Policy | Aarambh Fashion', 'Privacy practices at Aarambh Fashion.'),
  ('terms-conditions', 'Terms & Conditions', E'## Terms of Use\n\nBy accessing and placing orders on Aarambh Fashion, you agree to provide accurate delivery and contact details.\n\nAll prices are listed in Indian Rupees (INR / ₹) inclusive of applicable taxes (GST).', 'Terms & Conditions | Aarambh Fashion', 'Terms and conditions of using Aarambh Fashion.'),
  ('size-guide', 'Size Guide', E'## Women & Men Apparel Size Chart (in Inches)\n\n| Size | Bust / Chest | Waist | Hip |\n| :--- | :--- | :--- | :--- |\n| XS | 34" | 28" | 36" |\n| S | 36" | 30" | 38" |\n| M | 38" | 32" | 40" |\n| L | 40" | 34" | 42" |\n| XL | 42" | 36" | 44" |\n| XXL | 44" | 38" | 46" |\n\n*Tip: If you are between sizes, we recommend sizing up for a comfortable ethnic fit.*', 'Size Guide | Aarambh Fashion', 'Apparel size chart for Aarambh Fashion.')
ON CONFLICT (slug) DO NOTHING;
