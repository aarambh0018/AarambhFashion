import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Mail, Phone, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { useSiteSettings } from '../../hooks/useStoreData';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

export function Footer() {
  const { data: settings } = useSiteSettings();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    if (!isSupabaseConfigured) {
      toast.info('Connect Supabase to save newsletter subscriptions.');
      return;
    }
    setSubmitting(true);
    const { error } = await supabase
      .from('newsletter_subscribers')
      .insert({ email: email.trim().toLowerCase() });
    setSubmitting(false);

    if (error) {
      if (error.code === '23505') {
        toast.info('You are already subscribed!');
      } else {
        toast.error(error.message);
      }
      return;
    }
    toast.success('Thank you for subscribing to Aarambh Fashion!');
    setEmail('');
  };

  return (
    <footer className="bg-stone-50 border-t border-stone-200 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <h3 className="font-serif text-xl font-bold text-stone-900">
              Aarambh <span className="text-accent">Fashion</span>
            </h3>
            <p className="text-sm text-stone-600 mt-3 leading-relaxed">
              Celebrating Indian craftsmanship with contemporary silhouettes. Delivered pan-India with Cash on Delivery.
            </p>
            <div className="mt-4 space-y-2 text-xs text-stone-600">
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-accent" />
                {settings?.contact_phone || '+91 98765 43210'}
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-accent" />
                {settings?.contact_email || 'care@aarambhfashion.in'}
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                <span>{settings?.store_address || 'Ahmedabad, Gujarat'}</span>
              </p>
            </div>
          </div>

          {/* Shop Links */}
          <div>
            <h4 className="font-semibold text-sm uppercase tracking-wider text-stone-900 mb-4">
              Shop
            </h4>
            <ul className="space-y-2.5 text-sm text-stone-600">
              <li><Link to="/shop" className="hover:text-accent">All Products</Link></li>
              <li><Link to="/category/women" className="hover:text-accent">Women</Link></li>
              <li><Link to="/category/men" className="hover:text-accent">Men</Link></li>
              <li><Link to="/category/kids" className="hover:text-accent">Kids</Link></li>
              <li><Link to="/category/jewellery" className="hover:text-accent">Jewellery</Link></li>
              <li><Link to="/category/bags" className="hover:text-accent">Bags &amp; Potlis</Link></li>
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h4 className="font-semibold text-sm uppercase tracking-wider text-stone-900 mb-4">
              Customer Care
            </h4>
            <ul className="space-y-2.5 text-sm text-stone-600">
              <li><Link to="/page/about-us" className="hover:text-accent">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-accent">Contact Us</Link></li>
              <li><Link to="/page/faq" className="hover:text-accent">FAQ</Link></li>
              <li><Link to="/page/shipping-policy" className="hover:text-accent">Shipping Policy</Link></li>
              <li><Link to="/page/return-refund-policy" className="hover:text-accent">Return &amp; Refund Policy</Link></li>
              <li><Link to="/page/size-guide" className="hover:text-accent">Size Guide</Link></li>
              <li><Link to="/page/privacy-policy" className="hover:text-accent">Privacy Policy</Link></li>
              <li><Link to="/page/terms-conditions" className="hover:text-accent">Terms &amp; Conditions</Link></li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="font-semibold text-sm uppercase tracking-wider text-stone-900 mb-4">
              Stay Updated
            </h4>
            <p className="text-sm text-stone-600 mb-3">
              Subscribe for new arrivals, festive edits, and exclusive offers.
            </p>
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                aria-label="Newsletter email"
                className="flex-1 min-w-0 px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm focus:outline-none focus:border-accent"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg transition disabled:opacity-60"
              >
                {submitting ? '...' : 'Join'}
              </button>
            </form>
          </div>
        </div>

        <div className="border-t border-stone-200 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <p>© {new Date().getFullYear()} Aarambh Fashion. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>Cash on Delivery Available Across India</span>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-300 rounded-md text-stone-700 hover:border-accent hover:text-accent transition font-medium"
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Admin Access
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
