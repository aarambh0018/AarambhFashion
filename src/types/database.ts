export type UserRole = 'customer' | 'admin';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: UserRole;
  is_blocked: boolean;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Address {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  landmark: string;
  city: string;
  state: string;
  pin_code: string;
  address_type: 'Home' | 'Work';
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  parent_id: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  alt_text: string;
  display_order: number;
  is_primary: boolean;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  size: string;
  color: string;
  sku: string | null;
  stock: number;
  price_override: number | null;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  category_id: string | null;
  subcategory_id: string | null;
  brand: string;
  price: number;
  sale_price: number | null;
  sku: string | null;
  tags: string[];
  fabric: string;
  care_instructions: string;
  size_options: string[];
  color_options: string[];
  total_stock: number;
  low_stock_threshold: number;
  is_active: boolean;
  is_featured: boolean;
  is_new_arrival: boolean;
  is_best_seller: boolean;
  avg_rating: number;
  review_count: number;
  sold_count: number;
  seo_title: string;
  seo_description: string;
  created_at: string;
  updated_at: string;
  // Joined relations
  category?: Category | null;
  product_images?: ProductImage[];
  product_variants?: ProductVariant[];
}

export interface CartItem {
  id: string;
  cart_id?: string;
  product_id: string;
  variant_id: string;
  quantity: number;
  product?: Product;
  variant?: ProductVariant;
}

export interface WishlistItem {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
  product?: Product;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  product_image: string;
  size: string;
  color: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface OrderStatusHistory {
  id: string;
  order_id: string;
  status: string;
  note: string;
  changed_by: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  status: OrderStatus;
  payment_method: string;
  payment_status: string;
  payment_reference: string | null;
  subtotal: number;
  discount_amount: number;
  delivery_charge: number;
  cod_fee: number;
  total_amount: number;
  coupon_code: string | null;
  shipping_address: {
    full_name: string;
    phone: string;
    address_line1: string;
    address_line2?: string;
    landmark?: string;
    city: string;
    state: string;
    pin_code: string;
    address_type: 'Home' | 'Work';
  };
  notes: string;
  admin_notes: string;
  estimated_delivery: string;
  cancelled_reason: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  order_status_history?: OrderStatusHistory[];
  profile?: Profile;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discount_type: 'percentage' | 'flat';
  discount_value: number;
  min_order_amount: number;
  max_discount: number | null;
  usage_limit: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string;
  order_id: string | null;
  rating: number;
  title: string;
  comment: string;
  is_approved: boolean;
  is_verified_purchase: boolean;
  created_at: string;
  profile?: { full_name: string };
  product?: { name: string; slug: string };
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  button_text: string;
  button_link: string;
  image_desktop: string;
  image_mobile: string;
  display_order: number;
  is_active: boolean;
  start_date: string | null;
  end_date: string | null;
}

export interface HomepageSectionConfig {
  key: 'categories' | 'new_arrivals' | 'best_sellers' | 'featured' | 'on_sale' | 'testimonials';
  title: string;
  visible: boolean;
  order: number;
}

export interface SiteSettings {
  id: number;
  store_name: string;
  logo_url: string;
  favicon_url: string;
  contact_email: string;
  contact_phone: string;
  whatsapp_number: string;
  store_address: string;
  announcement_text: string;
  announcement_active: boolean;
  promo_strip_items: { icon: string; title: string; subtitle: string }[];
  social_links: Record<string, string>;
  delivery_charge: number;
  free_delivery_threshold: number;
  cod_fee: number;
  return_policy_summary: string;
  maintenance_mode: boolean;
  homepage_sections: HomepageSectionConfig[];
}

export interface StaticPage {
  id: string;
  slug: string;
  title: string;
  content: string;
  meta_title: string;
  meta_description: string;
  is_published: boolean;
  updated_at: string;
}

export interface ServiceablePincode {
  id: string;
  pin_code: string;
  city: string;
  state: string;
  estimated_days: string;
  cod_available: boolean;
  is_active: boolean;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'new' | 'resolved';
  admin_note: string;
  created_at: string;
}
