import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Banner, Category, Product, SiteSettings } from '../types/database';

export const REMOVED_CATEGORY_SLUGS = new Set(['bags', 'footwear']);

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  store_name: 'Aarambh Fashion',
  logo_url: '',
  favicon_url: '',
  contact_email: 'care@aarambhfashion.in',
  contact_phone: '+91 94086 82274',
  whatsapp_number: '919408682274',
  store_address: '14, Heritage Arcade, C.G. Road, Ahmedabad, Gujarat - 380009',
  announcement_text: 'Free Delivery across India on orders above ₹1,999 | Cash on Delivery Available',
  announcement_active: true,
  promo_strip_items: [
    { icon: 'truck', title: 'Free Delivery Above ₹1,999', subtitle: 'Pan-India shipping' },
    { icon: 'banknote', title: 'Cash on Delivery', subtitle: 'Pay at your doorstep' },
    { icon: 'refresh', title: '7-Day Easy Returns', subtitle: 'Hassle-free exchange' },
    { icon: 'shield', title: '100% Authentic Craft', subtitle: "Curated women's ethnic wear" },
  ],
  social_links: {
    instagram: 'https://instagram.com',
    facebook: 'https://facebook.com',
  },
  delivery_charge: 49,
  free_delivery_threshold: 1999,
  cod_fee: 0,
  return_policy_summary: 'Easy 7-day returns & exchanges on unworn items with original tags.',
  maintenance_mode: false,
  homepage_sections: [
    { key: 'categories', title: 'Shop by Category', visible: true, order: 1 },
    { key: 'new_arrivals', title: 'New Arrivals', visible: true, order: 2 },
    { key: 'best_sellers', title: 'Best Sellers', visible: true, order: 3 },
    { key: 'featured', title: 'Featured Collection', visible: true, order: 4 },
    { key: 'on_sale', title: 'On Sale', visible: true, order: 5 },
    { key: 'testimonials', title: 'Loved by Our Customers', visible: true, order: 6 },
  ],
};

export const FALLBACK_BANNERS: Banner[] = [
  {
    id: 'fallback-hero-1',
    title: 'The Festive Heritage Edit',
    subtitle:
      "Handcrafted women's silhouettes woven in pure Chanderi, Mulmul, and Banarasi organza silk.",
    button_text: 'Explore Collection',
    button_link: '/shop',
    image_desktop: '/src/assets/images/hero_festive_ethnic_1797072219841.jpg',
    image_mobile: '/src/assets/images/hero_festive_ethnic_1797072219841.jpg',
    display_order: 1,
    is_active: true,
    start_date: null,
    end_date: null,
  },
];

export const FALLBACK_CATEGORIES: Category[] = [
  {
    id: 'cat-women',
    name: 'Women',
    slug: 'women',
    description: 'Contemporary ethnic wear, sarees, kurtas, and festive silhouettes.',
    image_url: '/src/assets/images/women_chanderi_kurta_1797072219801.jpg',
    parent_id: null,
    display_order: 1,
    is_active: true,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'cat-sarees',
    name: 'Sarees',
    slug: 'sarees',
    description: 'Handloom Banarasi, tissue silk & organza sarees.',
    image_url: '/src/assets/images/banarasi_organza_saree_1797072220223.jpg',
    parent_id: null,
    display_order: 2,
    is_active: true,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'cat-jewellery',
    name: 'Jewellery',
    slug: 'jewellery',
    description: 'Kundan, pearl chandbalis, and heirloom statement pieces.',
    image_url: '/src/assets/images/kundan_chandbali_jewellery_1797072220790.jpg',
    parent_id: null,
    display_order: 3,
    is_active: true,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'cat-accessories',
    name: 'Accessories',
    slug: 'accessories',
    description: 'Handwoven Banarasi dupattas, stoles, and festive drapes.',
    image_url: '/src/assets/images/banarasi_silk_dupatta_1797072221637.jpg',
    parent_id: null,
    display_order: 4,
    is_active: true,
    created_at: '',
    updated_at: '',
  },
];

export function useSiteSettings() {
  return useQuery({
    queryKey: ['site_settings'],
    queryFn: async () => {
      if (!isSupabaseConfigured) return DEFAULT_SITE_SETTINGS;
      const { data, error } = await supabase
        .from('site_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();
      if (error || !data) return DEFAULT_SITE_SETTINGS;
      return data as SiteSettings;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      if (!isSupabaseConfigured) return FALLBACK_CATEGORIES;
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true });
      if (error) throw error;
      return ((data || []) as Category[]).filter(
        (c) => !REMOVED_CATEGORY_SLUGS.has(c.slug.toLowerCase())
      );
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useBanners() {
  return useQuery({
    queryKey: ['banners'],
    queryFn: async () => {
      if (!isSupabaseConfigured) return FALLBACK_BANNERS;
      const { data, error } = await supabase
        .from('banners')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true });
      if (error) throw error;
      return (data || []) as Banner[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useFeaturedProducts(filter: 'new' | 'best' | 'featured' | 'sale', limit = 8) {
  return useQuery({
    queryKey: ['products', filter, limit],
    queryFn: async () => {
      if (!isSupabaseConfigured) return [];
      let q = supabase
        .from('products')
        .select('*, category:categories!products_category_id_fkey(*), product_images(*), product_variants(*)')
        .eq('is_active', true)
        .limit(limit + 8);

      if (filter === 'new') q = q.eq('is_new_arrival', true).order('created_at', { ascending: false });
      if (filter === 'best') q = q.eq('is_best_seller', true).order('sold_count', { ascending: false });
      if (filter === 'featured') q = q.eq('is_featured', true).order('created_at', { ascending: false });
      if (filter === 'sale') q = q.not('sale_price', 'is', null).order('created_at', { ascending: false });

      const { data, error } = await q;
      if (error) throw error;
      const list = ((data || []) as unknown as Product[]).filter(
        (p) => !p.category?.slug || !REMOVED_CATEGORY_SLUGS.has(p.category.slug.toLowerCase())
      );
      return list.slice(0, limit);
    },
    staleTime: 2 * 60 * 1000,
  });
}
