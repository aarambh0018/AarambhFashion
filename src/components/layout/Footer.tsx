import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Mail, Phone, MapPin, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useSiteSettings } from '../../hooks/useStoreData';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

export function Footer() {
  const { data: settings } = useSiteSettings();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const whatsappDigits = (settings?.whatsapp_number || '919408682274').replace(/\D/g, '');
  const whatsappUrl = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    'Hi Aarambh Fashion! I have a question about your collection.'
  )}`;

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
    <footer className="bg-[#F3EEE7] border-t border-stone-200/90 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {/* Brand & Direct Concierge */}
          <div>
            <h3 className="font-serif text-2xl font-semibold text-stone-900">
              Aarambh <span className="text-accent italic font-medium">Fashion</span>
            </h3>
            <p className="text-sm text-stone-600 mt-3 leading-relaxed max-w-sm">
              Celebrating women&apos;s Indian craftsmanship with contemporary ethnic silhouettes. Delivered pan-India with Cash on Delivery.
            </p>
            <div className="mt-5 space-y-2.5 text-xs text-stone-700">
              <p className="flex items-center gap-2.5">
                <Phone className="w-3.5 h-3.5 text-accent shrink-0" />
                <a
                  href={`tel:${(settings?.contact_phone || '+91 94086 82274').replace(/\s+/g, '')}`}
                  className="hover:text-accent transition tabular-nums"
                >
                  {settings?.contact_phone || '+91 94086 82274'}
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="w-3.5 h-3.5 text-accent shrink-0" />
                <a
                  href={`mailto:${settings?.contact_email || 'care@aarambhfashion.in'}`}
                  className="hover:text-accent transition"
                >
                  {settings?.contact_email || 'care@aarambhfashion.in'}
                </a>
              </p>
              <p className="flex items-start gap-2.5">
                <MapPin className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                <span>{settings?.store_address || '14, Heritage Arcade, C.G. Road, Ahmedabad'}</span>
              </p>
            </div>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-[#1B5E3A] hover:bg-[#154A2E] text-white text-xs font-medium rounded-lg transition whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Me
            </a>
          </div>

          {/* Shop & Policies */}
          <div className="grid grid-cols-2 gap-6">
            <div>
              <h4 className="font-serif text-base font-semibold text-stone-900 mb-4">
                Collections
              </h4>
              <ul className="space-y-2.5 text-sm text-stone-600">
                <li><Link to="/shop" className="hover:text-accent transition">All Collections</Link></li>
                <li><Link to="/category/women" className="hover:text-accent transition">Women&apos;s Ethnic</Link></li>
                <li><Link to="/category/sarees" className="hover:text-accent transition">Sarees</Link></li>
                <li><Link to="/category/jewellery" className="hover:text-accent transition">Jewellery</Link></li>
                <li><Link to="/category/accessories" className="hover:text-accent transition">Dupattas &amp; Stoles</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-serif text-base font-semibold text-stone-900 mb-4">
                Customer Care
              </h4>
              <ul className="space-y-2.5 text-sm text-stone-600">
                <li><Link to="/page/about-us" className="hover:text-accent transition">Our Story</Link></li>
                <li><Link to="/page/shipping-policy" className="hover:text-accent transition">Shipping Policy</Link></li>
                <li><Link to="/page/return-refund-policy" className="hover:text-accent transition">7-Day Returns</Link></li>
                <li><Link to="/page/size-guide" className="hover:text-accent transition">Size Guide</Link></li>
                <li><Link to="/contact" className="hover:text-accent transition">Contact Us</Link></li>
              </ul>
            </div>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="font-serif text-base font-semibold text-stone-900 mb-4">
              Atelier Notes
            </h4>
            <p className="text-sm text-stone-600 mb-4 leading-relaxed">
              Receive invitations to seasonal Chanderi &amp; Banarasi edits and private previews.
            </p>
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                aria-label="Newsletter email"
                className="flex-1 min-w-0 px-3.5 py-2.5 bg-white border border-stone-300 rounded-lg text-sm focus:outline-none focus:border-accent"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg transition disabled:opacity-60 whitespace-nowrap"
              >
                {submitting ? '...' : 'Join'}
              </button>
            </form>
          </div>
        </div>

        <div className="border-t border-stone-300/70 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-600">
          <p>© {new Date().getFullYear()} Aarambh Fashion. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>Free Delivery Above ₹1,999 · Cash on Delivery Across India</span>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-stone-300 rounded-md text-stone-700 hover:border-accent hover:text-accent transition font-medium whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Admin Access
            </Link>
          </div>
        </div>

        <div className="border-t border-stone-300/60 mt-6 pt-6 pb-2 text-center text-sm sm:text-base text-stone-700 font-medium tracking-wide">
          Made by Neel Raja and{' '}
          <a
            href="https://aarnavanand.substack.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:text-accent-hover underline underline-offset-4 font-semibold transition-colors"
          >
            Aarnav Anand
          </a>
        </div>
      </div>
    </footer>
  );
}
