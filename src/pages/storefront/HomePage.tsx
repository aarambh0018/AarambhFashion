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
  FALLBACK_BANNERS,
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
    product: 'Zari Embroidered Chanderi Kurta Set',
    text: 'The Chanderi kurta set arrived in 3 days. The weave feels breathable yet festive, and the zari border detailing is exquisite.',
  },
  {
    name: 'Ananya Kulkarni',
    city: 'Pune',
    product: 'Banarasi Organza Tissue Saree',
    text: 'Ordered the Banarasi organza saree for a family wedding via Cash on Delivery. The drape is feather-light and true to every photo.',
  },
  {
    name: 'Kavya Patel',
    city: 'Ahmedabad',
    product: 'Kundan Chandbalis & Chikankari Kurti',
    text: 'Love the Kundan chandbalis and ivory mulmul kurti. Thoughtful packaging, soft fabric, and prompt doorstep delivery.',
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

  const displayBanners = banners.length > 0 ? banners : FALLBACK_BANNERS;

  useEffect(() => {
    if (displayBanners.length <= 1) return;
    const t = setInterval(() => {
      setSlideIndex((i) => (i + 1) % displayBanners.length);
    }, 5500);
    return () => clearInterval(t);
  }, [displayBanners.length]);

  const topCategories = categories.filter((c) => !c.parent_id);
  const sections = [...(settings?.homepage_sections || [])]
    .filter((s) => s.visible)
    .sort((a, b) => a.order - b.order);

  const activeBanner = displayBanners[slideIndex % displayBanners.length];

  return (
    <div>
      <SEO
        title="Aarambh Fashion | Contemporary Indian & Ethnic Wear"
        description="Shop handcrafted women's Indian ethnic wear, sarees, kurtas, jewellery, and dupattas. Free delivery above ₹1,999 and Cash on Delivery across India."
      />

      {/* Editorial Hero Showcase */}
      <section className="relative bg-stone-900 overflow-hidden">
        <div className="relative h-[460px] sm:h-[540px] lg:h-[620px]">
          <picture>
            {activeBanner.image_mobile && (
              <source media="(max-width: 640px)" srcSet={activeBanner.image_mobile} />
            )}
            <img
              src={activeBanner.image_desktop}
              alt={activeBanner.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
          </picture>
          <div className="absolute inset-0 bg-gradient-to-r from-stone-950/80 via-stone-900/45 to-transparent flex items-center">
            <div className="max-w-7xl mx-auto px-6 sm:px-10 w-full">
              <div className="max-w-xl text-white">
                <p className="text-xs uppercase tracking-[0.25em] text-amber-200/90 font-medium mb-3">
                  Curated Women&apos;s Atelier
                </p>
                <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-semibold leading-[1.12] tracking-tight">
                  {activeBanner.title}
                </h1>
                {activeBanner.subtitle && (
                  <p className="mt-4 text-sm sm:text-base text-stone-200 leading-relaxed max-w-lg">
                    {activeBanner.subtitle}
                  </p>
                )}
                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <Link
                    to={activeBanner.button_link || '/shop'}
                    className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white px-7 py-3.5 rounded-lg font-medium text-sm tracking-wide transition shadow-md whitespace-nowrap"
                  >
                    {activeBanner.button_text || 'Explore Collection'}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {displayBanners.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setSlideIndex((slideIndex - 1 + displayBanners.length) % displayBanners.length)
                }
                aria-label="Previous slide"
                className="absolute left-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/85 hover:bg-white text-stone-900 shadow transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setSlideIndex((slideIndex + 1) % displayBanners.length)}
                aria-label="Next slide"
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/85 hover:bg-white text-stone-900 shadow transition"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2">
                {displayBanners.map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSlideIndex(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === slideIndex ? 'w-7 bg-white' : 'w-2 bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Classic 4-Column Service & Craftsmanship Strip */}
      <section className="border-b border-stone-200/80 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {(settings?.promo_strip_items || []).map((item, idx) => (
            <div key={idx} className="flex items-center gap-3.5">
              <div className="p-2.5 rounded-xl bg-accent-light border border-accent/10 shrink-0">
                {PROMO_ICONS[item.icon] || <Truck className="w-5 h-5 text-accent" />}
              </div>
              <div>
                <p className="text-sm font-semibold text-stone-900">{item.title}</p>
                <p className="text-xs text-stone-500 mt-0.5">{item.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Dynamic Sections */}
      {sections.map((sec) => {
        if (sec.key === 'categories' && topCategories.length > 0) {
          return (
            <section key={sec.key} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
              <div className="flex items-end justify-between mb-10 border-b border-stone-200/80 pb-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-accent-gold font-medium mb-1">
                    Curated Edits
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900">
                    {sec.title}
                  </h2>
                </div>
                <Link
                  to="/shop"
                  className="text-sm font-medium text-accent hover:underline whitespace-nowrap"
                >
                  View All →
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-8">
                {topCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/category/${cat.slug}`}
                    className="group block text-center"
                  >
                    <div className="aspect-[3/4] rounded-xl overflow-hidden border border-stone-200/80 bg-[#F3EEE7]">
                      {cat.image_url ? (
                        <img
                          src={cat.image_url}
                          alt={cat.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-serif text-3xl text-stone-400">
                          {cat.name[0]}
                        </div>
                      )}
                    </div>
                    <p className="mt-3 font-serif text-base font-medium text-stone-900 group-hover:text-accent transition-colors">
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
            <section key={sec.key} className="bg-[#F3EEE7] py-16 border-y border-stone-200/80">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center max-w-xl mx-auto mb-12">
                  <p className="text-xs uppercase tracking-[0.2em] text-accent-gold font-medium mb-2">
                    Customer Stories
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900">
                    {sec.title}
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
                  {TESTIMONIALS.map((t, idx) => (
                    <div
                      key={idx}
                      className="bg-white p-7 rounded-xl border border-stone-200/80 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex gap-1 mb-4">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star key={s} className="w-4 h-4 fill-amber-500 text-amber-500" />
                          ))}
                        </div>
                        <p className="text-sm text-stone-700 leading-relaxed">
                          &ldquo;{t.text}&rdquo;
                        </p>
                      </div>
                      <div className="mt-5 pt-4 border-t border-stone-100">
                        <p className="text-sm font-semibold text-stone-900">{t.name}</p>
                        <p className="text-xs text-stone-500 mt-0.5">
                          {t.city} · {t.product}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        return null;
      })}

      {/* Editorial Heritage Story Band */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center bg-white border border-stone-200/80 rounded-2xl overflow-hidden">
          <div className="aspect-[4/3] lg:aspect-auto lg:h-full bg-[#F3EEE7]">
            <img
              src="/src/assets/images/banarasi_silk_dupatta_1797072221637.jpg"
              alt="Handwoven Banarasi Katan Silk Craftsmanship"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-8 sm:p-12 lg:p-14">
            <p className="text-xs uppercase tracking-[0.2em] text-accent-gold font-medium mb-2">
              Handcrafted in India
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900 leading-snug">
              Heirloom Looms, Tailored for Today
            </h2>
            <p className="mt-4 text-sm sm:text-base text-stone-600 leading-relaxed">
              Every Aarambh Fashion garment begins with handwoven Chanderi, breathable Mulmul, or
              Banarasi organza sourced directly from artisan clusters across Gujarat, Rajasthan,
              Lucknow, and Varanasi—finished for effortless comfort and timeless grace.
            </p>
            <div className="mt-7 flex flex-wrap gap-4">
              <Link
                to="/page/about-us"
                className="inline-flex items-center gap-2 px-6 py-3 bg-stone-900 hover:bg-stone-800 text-white text-sm font-medium rounded-lg transition"
              >
                Read Our Story <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-6 py-3 border border-stone-300 hover:border-accent text-stone-800 hover:text-accent text-sm font-medium rounded-lg transition"
              >
                Styling Help
              </Link>
            </div>
          </div>
        </div>
      </section>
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
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="flex items-end justify-between mb-8 border-b border-stone-200/80 pb-4">
        <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900">{title}</h2>
        <Link to={link} className="text-sm font-medium text-accent hover:underline whitespace-nowrap">
          View All →
        </Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
          : products?.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
}
