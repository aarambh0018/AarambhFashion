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

export function Header() {
  const { user, profile, isEmailVerified, isAdmin, signOut } = useAuth();
  const { guestItems, dbItems, wishlistProductIds } = useCartStore();
  const { data: settings } = useSiteSettings();
  const { data: categories = [] } = useCategories();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const activeCartItems = user ? dbItems : guestItems;
  const cartCount = activeCartItems.reduce((sum, item) => sum + item.quantity, 0);

  const topCategories = categories.filter((c) => !c.parent_id);
  const getSubcategories = (parentId: string) =>
    categories.filter((c) => c.parent_id === parentId);

  // Debounced search suggestions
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

  // Close dropdowns on outside click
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
    navigate(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-stone-200">
      {/* Announcement Bar */}
      {settings?.announcement_active && settings?.announcement_text && (
        <div className="bg-stone-900 text-white text-xs text-center py-2 px-4 tracking-wide">
          {settings.announcement_text}
        </div>
      )}

      {/* Unverified Email Warning Banner */}
      {user && !isEmailVerified && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-xs sm:text-sm py-2 px-4 flex items-center justify-center gap-2 flex-wrap">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Please verify your email address to add items to cart and place orders.</span>
          <Link to="/verify-email" className="font-semibold underline hover:text-amber-700">
            Verify Now
          </Link>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Mobile menu button + Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 -ml-2 text-stone-700 hover:text-stone-900"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

            <Link to="/" className="flex items-center gap-2 shrink-0">
              {settings?.logo_url ? (
                <img src={settings.logo_url} alt={settings.store_name} className="h-8 w-auto" />
              ) : (
                <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
                  Aarambh <span className="text-accent">Fashion</span>
                </span>
              )}
            </Link>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-stone-700">
            <Link to="/" className="hover:text-accent transition">
              Home
            </Link>
            <div
              className="relative"
              onMouseEnter={() => setMegaMenuOpen(true)}
              onMouseLeave={() => setMegaMenuOpen(false)}
            >
              <Link
                to="/shop"
                className="flex items-center gap-1 py-5 hover:text-accent transition"
              >
                Shop <ChevronDown className="w-4 h-4" />
              </Link>

              {/* Categories Mega-Menu */}
              {megaMenuOpen && topCategories.length > 0 && (
                <div className="absolute left-0 top-full w-[640px] bg-white border border-stone-200 shadow-xl rounded-b-xl p-6 grid grid-cols-3 gap-6 z-50">
                  {topCategories.slice(0, 6).map((cat) => {
                    const subs = getSubcategories(cat.id);
                    return (
                      <div key={cat.id}>
                        <Link
                          to={`/category/${cat.slug}`}
                          onClick={() => setMegaMenuOpen(false)}
                          className="font-semibold text-stone-900 hover:text-accent block mb-2"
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
                                  className="hover:text-accent"
                                >
                                  {sub.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-stone-400 line-clamp-2">{cat.description}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <Link to="/category/women" className="hover:text-accent transition">
              Women
            </Link>
            <Link to="/category/jewellery" className="hover:text-accent transition">
              Jewellery
            </Link>
            <Link to="/category/bags" className="hover:text-accent transition">
              Bags
            </Link>
            <Link to="/shop?filter=sale" className="text-accent font-semibold hover:underline">
              Sale
            </Link>
          </nav>

          {/* Search Bar (Desktop) */}
          <div ref={searchRef} className="hidden md:block relative flex-1 max-w-xs lg:max-w-sm">
            <form onSubmit={handleSearchSubmit}>
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder="Search kurtas, sarees, juttis..."
                aria-label="Search products"
                className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 rounded-full text-sm focus:outline-none focus:bg-white focus:border-accent"
              />
            </form>

            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-lg overflow-hidden z-50">
                {suggestions.map((p) => {
                  const img =
                    p.product_images?.find((i) => i.is_primary)?.url ||
                    p.product_images?.[0]?.url ||
                    '';
                  return (
                    <Link
                      key={p.id}
                      to={`/product/${p.slug}`}
                      onClick={() => setShowSuggestions(false)}
                      className="flex items-center gap-3 p-2.5 hover:bg-stone-50 transition"
                    >
                      {img && (
                        <img
                          src={img}
                          alt={p.name}
                          className="w-10 h-10 object-cover rounded"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-stone-900 truncate">{p.name}</p>
                        <p className="text-xs text-accent font-semibold">
                          {formatINR(p.sale_price ?? p.price)}
                        </p>
                      </div>
                    </Link>
                  );
                })}
                <button
                  type="button"
                  onClick={handleSearchSubmit}
                  className="w-full text-center py-2 text-xs font-medium text-accent bg-stone-50 hover:bg-stone-100 border-t border-stone-100"
                >
                  View all results for &ldquo;{searchQuery}&rdquo;
                </button>
              </div>
            )}
          </div>

          {/* Right Icons */}
          <div className="flex items-center gap-2 sm:gap-4">
            <Link
              to="/account?tab=wishlist"
              className="relative p-2 text-stone-700 hover:text-accent transition"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5" />
              {wishlistProductIds.length > 0 && (
                <span className="absolute top-1 right-1 bg-accent text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {wishlistProductIds.length}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              className="relative p-2 text-stone-700 hover:text-accent transition"
              aria-label="Shopping Cart"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute top-1 right-1 bg-accent text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Account Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                className="flex items-center gap-1.5 p-2 text-stone-700 hover:text-accent transition"
                aria-label="Account menu"
              >
                <User className="w-5 h-5" />
                <span className="hidden xl:inline text-sm font-medium max-w-[100px] truncate">
                  {user ? profile?.full_name?.split(' ')[0] || 'Account' : 'Sign In'}
                </span>
              </button>

              {accountMenuOpen && (
                <div
                  onMouseLeave={() => setAccountMenuOpen(false)}
                  className="absolute right-0 mt-1 w-52 bg-white border border-stone-200 rounded-xl shadow-lg py-2 z-50 text-sm"
                >
                  {user ? (
                    <>
                      <div className="px-4 py-2 border-b border-stone-100">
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

        {/* Mobile Search Bar */}
        <div className="md:hidden pb-3">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search kurtas, sarees, jewellery..."
              className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 rounded-full text-sm focus:outline-none focus:bg-white focus:border-accent"
            />
          </form>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-stone-200 bg-white px-4 py-4 space-y-3">
          <Link
            to="/shop"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 font-medium text-stone-900 border-b border-stone-100"
          >
            All Products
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
            On Sale
          </Link>
        </div>
      )}
    </header>
  );
}
