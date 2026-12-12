import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Truck,
  Banknote,
  RefreshCw,
  ShieldCheck,
  Star,
  ArrowRight,
} from 'lucide-react';
import {
  useBanners,
  useCategories,
  useFeaturedProducts,
  useSiteSettings,
} from '../../hooks/useStoreData';
import { ProductCard, ProductCardSkeleton } from '../../components/product/ProductCard';
import { SEO } from '../../components/common/SEO';

const PROMO_ICONS: Record<string, React.ReactNode> = {
  truck: <Truck className="w-5 h-5 text-accent" />,
  banknote: <Banknote className="w-5 h-5 text-accent" />,
  refresh: <RefreshCw className="w-5 h-5 text-accent" />,
  shield: <ShieldCheck className="w-5 h-5 text-accent" />,
};

const TESTIMONIALS = [
  {
    name: 'Meera Nair',
    city: 'Bengaluru',
    text: 'The Chanderi kurta set arrived in 3 days. Fabric feels luxurious and the zari detailing is exquisite!',
  },
  {
    name: 'Rohan Deshmukh',
    city: 'Pune',
    text: 'Ordered a linen kurta and Nehru jacket via Cash on Delivery. True to size and great stitching.',
  },
  {
    name: 'Kavya Patel',
    city: 'Ahmedabad',
    text: 'Love the Kundan chandbalis and velvet potli. Packaging was thoughtful and delivery was super quick.',
  },
];

export function HomePage() {
  const { data: settings } = useSiteSettings();
  const { data: banners = [] } = useBanners();
  const { data: categories = [] } = useCategories();
  const { data: newArrivals = [], isLoading: loadingNew } = useFeaturedProducts('new', 4);
  const { data: bestSellers = [], isLoading: loadingBest } = useFeaturedProducts('best', 4);
  const { data: featured = [], isLoading: loadingFeat } = useFeaturedProducts('featured', 4);
  const { data: onSale = [], isLoading: loadingSale } = useFeaturedProducts('sale', 4);

  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const t = setInterval(() => {
      setSlideIndex((i) => (i + 1) % banners.length);
    }, 5500);
    return () => clearInterval(t);
  }, [banners.length]);

  const topCategories = categories.filter((c) => !c.parent_id);
  const sections = [...(settings?.homepage_sections || [])]
    .filter((s) => s.visible)
    .sort((a, b) => a.order - b.order);

  const activeBanner = banners[slideIndex];

  return (
    <div>
      <SEO
        title="Aarambh Fashion | Contemporary Indian & Ethnic Wear"
        description="Shop handcrafted Indian ethnic wear, sarees, kurtas, jewellery, and accessories. Free delivery above ₹999 and Cash on Delivery across India."
      />

      {/* Hero Carousel */}
      <section className="relative bg-stone-100 overflow-hidden">
        {banners.length > 0 && activeBanner ? (
          <div className="relative h-[440px] sm:h-[520px] lg:h-[580px]">
            <picture>
              {activeBanner.image_mobile && (
                <source media="(max-width: 640px)" srcSet={activeBanner.image_mobile} />
              )}
              <img
                src={activeBanner.image_desktop}
                alt={activeBanner.title}
                className="w-full h-full object-cover"
              />
            </picture>
            <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/35 to-transparent flex items-center">
              <div className="max-w-7xl mx-auto px-6 sm:px-10 w-full">
                <div className="max-w-xl text-white">
                  <p className="text-xs uppercase tracking-[0.2em] text-stone-200 mb-3">
                    Aarambh Fashion
                  </p>
                  <h1 className="font-serif text-3xl sm:text-5xl font-bold leading-tight">
                    {activeBanner.title}
                  </h1>
                  {activeBanner.subtitle && (
                    <p className="mt-4 text-sm sm:text-base text-stone-200 leading-relaxed">
                      {activeBanner.subtitle}
                    </p>
                  )}
                  <Link
                    to={activeBanner.button_link || '/shop'}
                    className="inline-flex items-center gap-2 mt-6 bg-accent hover:bg-accent-hover text-white px-6 py-3 rounded-lg font-medium text-sm transition"
                  >
                    {activeBanner.button_text || 'Shop Now'}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>

            {banners.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setSlideIndex((slideIndex - 1 + banners.length) % banners.length)
                  }
                  aria-label="Previous slide"
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/80 hover:bg-white text-stone-900 shadow"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlideIndex((slideIndex + 1) % banners.length)}
                  aria-label="Next slide"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/80 hover:bg-white text-stone-900 shadow"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                  {banners.map((b, idx) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSlideIndex(idx)}
                      aria-label={`Go to slide ${idx + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === slideIndex ? 'w-6 bg-white' : 'w-2 bg-white/50'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="py-24 px-6 text-center bg-stone-50">
            <h1 className="font-serif text-4xl sm:text-5xl font-bold text-stone-900">
              Timeless Indian Craftsmanship
            </h1>
            <p className="mt-4 text-stone-600 max-w-xl mx-auto">
              Curated ethnic wear, handloom sarees, linen menswear, and artisanal jewellery.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 mt-6 bg-accent hover:bg-accent-hover text-white px-6 py-3 rounded-lg font-medium text-sm"
            >
              Shop Collection <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </section>

      {/* Promo Strip */}
      <section className="border-b border-stone-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {(settings?.promo_strip_items || []).map((item, idx) => (
            <div key={idx} className="flex items-center gap-3">
              <div className="p-2.5 rounded-full bg-accent-light shrink-0">
                {PROMO_ICONS[item.icon] || <Truck className="w-5 h-5 text-accent" />}
              </div>
              <div>
                <p className="text-sm font-semibold text-stone-900">{item.title}</p>
                <p className="text-xs text-stone-500">{item.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Dynamic Sections */}
      {sections.map((sec) => {
        if (sec.key === 'categories' && topCategories.length > 0) {
          return (
            <section key={sec.key} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
              <div className="flex items-end justify-between mb-8">
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
                    {sec.title}
                  </h2>
                  <p className="text-sm text-stone-500 mt-1">Explore our curated categories</p>
                </div>
                <Link to="/shop" className="text-sm font-medium text-accent hover:underline">
                  View All →
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-4">
                {topCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/category/${cat.slug}`}
                    className="group text-center"
                  >
                    <div className="aspect-square rounded-full overflow-hidden border border-stone-200 bg-stone-100 mx-auto">
                      {cat.image_url ? (
                        <img
                          src={cat.image_url}
                          alt={cat.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-serif text-xl text-stone-400">
                          {cat.name[0]}
                        </div>
                      )}
                    </div>
                    <p className="mt-2.5 text-sm font-medium text-stone-900 group-hover:text-accent">
                      {cat.name}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          );
        }

        if (sec.key === 'new_arrivals') {
          return (
            <ProductSection
              key={sec.key}
              title={sec.title}
              link="/shop?sort=newest"
              products={newArrivals}
              loading={loadingNew}
            />
          );
        }

        if (sec.key === 'best_sellers') {
          return (
            <ProductSection
              key={sec.key}
              title={sec.title}
              link="/shop?sort=popular"
              products={bestSellers}
              loading={loadingBest}
            />
          );
        }

        if (sec.key === 'featured') {
          return (
            <ProductSection
              key={sec.key}
              title={sec.title}
              link="/shop"
              products={featured}
              loading={loadingFeat}
            />
          );
        }

        if (sec.key === 'on_sale') {
          return (
            <ProductSection
              key={sec.key}
              title={sec.title}
              link="/shop?filter=sale"
              products={onSale}
              loading={loadingSale}
            />
          );
        }

        if (sec.key === 'testimonials') {
          return (
            <section key={sec.key} className="bg-stone-50 py-14 border-y border-stone-200">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 text-center mb-10">
                  {sec.title}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {TESTIMONIALS.map((t, idx) => (
                    <div
                      key={idx}
                      className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm"
                    >
                      <div className="flex gap-1 mb-3">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className="w-4 h-4 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      <p className="text-sm text-stone-700 leading-relaxed">&ldquo;{t.text}&rdquo;</p>
                      <p className="mt-4 text-xs font-semibold text-stone-900">
                        {t.name} <span className="font-normal text-stone-500">• {t.city}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}

function ProductSection({
  title,
  link,
  products,
  loading,
}: {
  title: string;
  link: string;
  products: ReturnType<typeof useFeaturedProducts>['data'];
  loading: boolean;
}) {
  if (!loading && (!products || products.length === 0)) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-end justify-between mb-6">
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">{title}</h2>
        <Link to={link} className="text-sm font-medium text-accent hover:underline">
          View All →
        </Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
          : products?.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
}
