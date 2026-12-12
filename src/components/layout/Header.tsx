import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  ChevronDown,
  AlertTriangle,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCartStore } from '../../store/cartStore';
import { useCategories, useSiteSettings } from '../../hooks/useStoreData';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { formatINR } from '../../lib/constants';
import { Product } from '../../types/database';
import { resolveImageUrl } from '../../lib/assets';

export function Header() {
  const { user, profile, isEmailVerified, isAdmin, signOut } = useAuth();
  const { guestItems, dbItems, wishlistProductIds } = useCartStore();
  const { data: settings } = useSiteSettings();
  const { data: categories = [] } = useCategories();
  const navigate = useNavigate();

  const [maintenanceDismissed, setMaintenanceDismissed] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const activeCartItems = user
    ? [
        ...dbItems,
        ...guestItems.filter((g) => !dbItems.some((d) => d.variant_id === g.variant_id)),
      ]
    : guestItems;
  const cartCount = activeCartItems.reduce((sum, item) => sum + item.quantity, 0);

  const topCategories = categories.filter((c) => !c.parent_id);
  const getSubcategories = (parentId: string) =>
    categories.filter((c) => c.parent_id === parentId);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2 || !isSupabaseConfigured) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      const { data } = await supabase
        .from('products')
        .select('id, name, slug, price, sale_price, product_images(url, is_primary)')
        .eq('is_active', true)
        .ilike('name', `%${q}%`)
        .limit(5);
      setSuggestions((data as unknown as Product[]) || []);
    }, 280);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setShowSuggestions(false);
    setSearchOpen(false);
    navigate(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-stone-200/80">
      {/* Slim Scheduled Maintenance Notice */}
      {!maintenanceDismissed && (
        <div className="bg-amber-950 text-amber-50 text-xs py-1.5 px-8 relative flex items-center justify-center min-h-[32px] border-b border-amber-900/60">
          <p className="text-center tracking-wide flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0 inline" />
            <span>
              Scheduled Maintenance: Website may be down from 7:45 pm to 8:45 pm on Dec. 15 due to maintenance by our database provider, Supabase.
            </span>
            <a
              href="https://status.supabase.com/incidents/01M9E9V6PMFTZS1HH7SMEHGWD1"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 font-semibold text-amber-200 hover:text-white whitespace-nowrap"
            >
              View Status →
            </a>
          </p>
          <button
            type="button"
            onClick={() => setMaintenanceDismissed(true)}
            aria-label="Dismiss maintenance notice"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-300/80 hover:text-white p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Slim Dismissible Announcement Bar (<= 36px) */}
      {!announcementDismissed && settings?.announcement_active && settings?.announcement_text && (
        <div className="bg-stone-900 text-stone-100 text-xs py-1.5 px-8 relative flex items-center justify-center min-h-[32px]">
          <p className="truncate text-center tracking-wide">{settings.announcement_text}</p>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Unverified Email Warning */}
      {user && !isEmailVerified && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-xs py-1.5 px-4 flex items-center justify-center gap-2 flex-wrap">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>Please verify your email address to add items to cart and place orders.</span>
          <Link to="/verify-email" className="font-semibold underline hover:text-amber-700">
            Verify Now
          </Link>
        </div>
      )}

      {/* Main 3-Zone Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-8">
          {/* Zone 1: Brand Wordmark (+ Mobile Menu Toggle) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 -ml-2 text-stone-700 hover:text-stone-900"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link to="/" className="whitespace-nowrap shrink-0">
              {settings?.logo_url ? (
                <img src={settings.logo_url} alt={settings.store_name} className="h-8 w-auto" />
              ) : (
                <span className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-stone-900">
                  Aarambh <span className="text-accent italic font-medium">Fashion</span>
                </span>
              )}
            </Link>
          </div>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-stone-700">
            <Link
              to="/"
              className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-accent hover:text-stone-900 transition-colors"
            >
              Home
            </Link>
            <div
              className="relative"
              onMouseEnter={() => setMegaMenuOpen(true)}
              onMouseLeave={() => setMegaMenuOpen(false)}
            >
              <Link
                to="/shop"
                className="flex items-center gap-1 py-5 whitespace-nowrap shrink-0 hover:text-accent transition-colors"
              >
                Shop <ChevronDown className="w-3.5 h-3.5" />
              </Link>

              {megaMenuOpen && topCategories.length > 0 && (
                <div className="absolute left-0 top-full w-[560px] bg-white border border-stone-200 shadow-xl rounded-b-xl p-6 grid grid-cols-3 gap-6 z-50">
                  {topCategories.slice(0, 6).map((cat) => {
                    const subs = getSubcategories(cat.id);
                    return (
                      <div key={cat.id}>
                        <Link
                          to={`/category/${cat.slug}`}
                          onClick={() => setMegaMenuOpen(false)}
                          className="font-serif font-semibold text-stone-900 hover:text-accent block mb-2"
                        >
                          {cat.name}
                        </Link>
                        {subs.length > 0 ? (
                          <ul className="space-y-1.5 text-xs text-stone-600">
                            {subs.map((sub) => (
                              <li key={sub.id}>
                                <Link
                                  to={`/category/${sub.slug}`}
                                  onClick={() => setMegaMenuOpen(false)}
                                  className="hover:text-accent transition-colors"
                                >
                                  {sub.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed">
                            {cat.description}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <Link
              to="/category/women"
              className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-accent hover:text-stone-900 transition-colors"
            >
              Ethnic Wear
            </Link>
            <Link
              to="/category/jewellery"
              className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-accent hover:text-stone-900 transition-colors"
            >
              Jewellery
            </Link>
            <Link
              to="/shop?filter=sale"
              className="whitespace-nowrap shrink-0 py-1 text-accent font-semibold border-b border-transparent hover:border-accent transition-colors"
            >
              Festive Sale
            </Link>
          </nav>

          {/* Zone 3: Search + Wishlist + Bag + Account */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(!searchOpen)}
              className="p-2 text-stone-700 hover:text-accent transition-colors"
              aria-label="Toggle product search"
            >
              <Search className="w-5 h-5" />
            </button>

            <Link
              to="/account?tab=wishlist"
              className="relative p-2 text-stone-700 hover:text-accent transition-colors"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5" />
              {wishlistProductIds.length > 0 && (
                <span className="absolute top-1 right-1 bg-accent text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center tabular-nums">
                  {wishlistProductIds.length}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              className="relative p-2 text-stone-700 hover:text-accent transition-colors"
              aria-label="Shopping Bag"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute top-1 right-1 bg-accent text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                className="flex items-center gap-1.5 px-2.5 py-2 text-stone-700 hover:text-accent transition-colors whitespace-nowrap"
                aria-label="Account menu"
              >
                <User className="w-5 h-5" />
                <span className="hidden md:inline text-sm font-medium max-w-[96px] truncate">
                  {user ? profile?.full_name?.split(' ')[0] || 'Account' : 'Sign In'}
                </span>
              </button>

              {accountMenuOpen && (
                <div
                  onMouseLeave={() => setAccountMenuOpen(false)}
                  className="absolute right-0 mt-1 w-56 bg-white border border-stone-200 rounded-xl shadow-lg py-2 z-50 text-sm"
                >
                  {user ? (
                    <>
                      <div className="px-4 py-2.5 border-b border-stone-100">
                        <p className="font-medium text-stone-900 truncate">
                          {profile?.full_name || 'Customer'}
                        </p>
                        <p className="text-xs text-stone-500 truncate">{user.email}</p>
                      </div>
                      <Link
                        to="/account"
                        onClick={() => setAccountMenuOpen(false)}
                        className="block px-4 py-2 hover:bg-stone-50 text-stone-700"
                      >
                        My Profile &amp; Orders
                      </Link>
                      <Link
                        to="/account?tab=addresses"
                        onClick={() => setAccountMenuOpen(false)}
                        className="block px-4 py-2 hover:bg-stone-50 text-stone-700"
                      >
                        Saved Addresses
                      </Link>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 hover:bg-stone-50 text-accent font-medium"
                        >
                          <ShieldCheck className="w-4 h-4" /> Admin Panel
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          setAccountMenuOpen(false);
                          await signOut();
                          navigate('/');
                        }}
                        className="w-full text-left flex items-center gap-2 px-4 py-2 hover:bg-stone-50 text-red-600 border-t border-stone-100 mt-1"
                      >
                        <LogOut className="w-4 h-4" /> Sign Out
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        onClick={() => setAccountMenuOpen(false)}
                        className="block px-4 py-2 hover:bg-stone-50 font-medium text-stone-900"
                      >
                        Sign In
                      </Link>
                      <Link
                        to="/signup"
                        onClick={() => setAccountMenuOpen(false)}
                        className="block px-4 py-2 hover:bg-stone-50 text-stone-700"
                      >
                        Create Account
                      </Link>
                      <Link
                        to="/admin/login"
                        onClick={() => setAccountMenuOpen(false)}
                        className="block px-4 py-2 hover:bg-stone-50 text-stone-500 text-xs border-t border-stone-100 mt-1"
                      >
                        Admin Access
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div ref={searchRef} className="pb-3.5 pt-1 border-t border-stone-200/70">
            <form onSubmit={handleSearchSubmit} className="relative max-w-xl mx-auto">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-2.5" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder="Search kurtas, sarees, jewellery, dupattas..."
                aria-label="Search products"
                className="w-full pl-10 pr-24 py-2 bg-white border border-stone-300 rounded-lg text-sm focus:outline-none focus:border-accent"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1 bottom-1 px-3.5 bg-accent hover:bg-accent-hover text-white text-xs font-medium rounded-md transition"
              >
                Search
              </button>

              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-stone-200 rounded-xl shadow-lg overflow-hidden z-50">
                  {suggestions.map((p) => {
                    const img = resolveImageUrl(
                      p.product_images?.find((i) => i.is_primary)?.url ||
                        p.product_images?.[0]?.url
                    );
                    return (
                      <Link
                        key={p.id}
                        to={`/product/${p.slug}`}
                        onClick={() => {
                          setShowSuggestions(false);
                          setSearchOpen(false);
                        }}
                        className="flex items-center gap-3 p-2.5 hover:bg-[#FAF8F5] transition"
                      >
                        {img && (
                          <img
                            src={img}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 object-cover rounded"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-stone-900 truncate">{p.name}</p>
                          <p className="text-xs text-accent font-semibold tabular-nums">
                            {formatINR(p.sale_price ?? p.price)}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </form>
          </div>
        )}
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-stone-200 bg-white px-4 py-4 space-y-2.5">
          <Link
            to="/shop"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 font-medium text-stone-900 border-b border-stone-100"
          >
            All Collections
          </Link>
          {topCategories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-stone-700 hover:text-accent"
            >
              {cat.name}
            </Link>
          ))}
          <Link
            to="/shop?filter=sale"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 font-semibold text-accent"
          >
            Festive Sale
          </Link>
          <Link
            to="/contact"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-stone-600 border-t border-stone-100 pt-2.5"
          >
            Contact &amp; WhatsApp
          </Link>
        </div>
      )}
    </header>
  );
}
