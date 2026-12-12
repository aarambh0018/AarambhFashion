import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Banner, Category, Product, SiteSettings } from '../types/database';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  store_name: 'Aarambh Fashion',
  logo_url: '',
  favicon_url: '',
  contact_email: 'care@aarambhfashion.in',
  contact_phone: '+91 98765 43210',
  whatsapp_number: '919876543210',
  store_address: '14, Heritage Arcade, C.G. Road, Ahmedabad, Gujarat - 380009',
  announcement_text: 'Free Delivery across India on orders above ₹999 | Cash on Delivery Available',
  announcement_active: true,
  promo_strip_items: [
    { icon: 'truck', title: 'Free Delivery Above ₹999', subtitle: 'Pan-India shipping' },
    { icon: 'banknote', title: 'Cash on Delivery', subtitle: 'Pay at your doorstep' },
    { icon: 'refresh', title: '7-Day Easy Returns', subtitle: 'Hassle-free exchange' },
    { icon: 'shield', title: '100% Authentic', subtitle: 'Curated Indian & contemporary wear' },
  ],
  social_links: {
    instagram: 'https://instagram.com',
    facebook: 'https://facebook.com',
  },
  delivery_charge: 49,
  free_delivery_threshold: 999,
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
      if (!isSupabaseConfigured) return [];
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true });
      if (error) throw error;
      return (data || []) as Category[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useBanners() {
  return useQuery({
    queryKey: ['banners'],
    queryFn: async () => {
      if (!isSupabaseConfigured) return [];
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
        .limit(limit);

      if (filter === 'new') q = q.eq('is_new_arrival', true).order('created_at', { ascending: false });
      if (filter === 'best') q = q.eq('is_best_seller', true).order('sold_count', { ascending: false });
      if (filter === 'featured') q = q.eq('is_featured', true).order('created_at', { ascending: false });
      if (filter === 'sale') q = q.not('sale_price', 'is', null).order('created_at', { ascending: false });

      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as unknown as Product[];
    },
    staleTime: 2 * 60 * 1000,
  });
}
