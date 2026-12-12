import { useState, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useCategories, REMOVED_CATEGORY_SLUGS } from '../../hooks/useStoreData';
import { ProductCard, ProductCardSkeleton } from '../../components/product/ProductCard';
import { SEO } from '../../components/common/SEO';
import { Product } from '../../types/database';
import { getDiscountPercent } from '../../lib/constants';

const PAGE_SIZE = 12;

export function ShopPage() {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') || '';
  const initialSort = searchParams.get('sort') || 'newest';
  const initialSale = searchParams.get('filter') === 'sale';

  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<number>(10000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(initialSale);
  const [sortBy, setSortBy] = useState(initialSort);
  const [page, setPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const { data: categories = [] } = useCategories();

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === slug),
    [categories, slug]
  );

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['catalog-products', slug, initialQuery],
    queryFn: async () => {
      if (!isSupabaseConfigured) return [];
      let q = supabase
        .from('products')
        .select('*, category:categories!products_category_id_fkey(*), product_images(*), product_variants(*)')
        .eq('is_active', true);

      if (initialQuery) {
        q = q.or(`name.ilike.%${initialQuery}%,brand.ilike.%${initialQuery}%,description.ilike.%${initialQuery}%`);
      }

      const { data, error } = await q.order('created_at', { ascending: false });
      if (error) throw error;
      return ((data || []) as unknown as Product[]).filter(
        (p) => !p.category?.slug || !REMOVED_CATEGORY_SLUGS.has(p.category.slug.toLowerCase())
      );
    },
  });

  const facets = useMemo(() => {
    const sizes = new Set<string>();
    const colors = new Set<string>();
    const brands = new Set<string>();
    products.forEach((p) => {
      p.size_options?.forEach((s) => sizes.add(s));
      p.color_options?.forEach((c) => colors.add(c));
      if (p.brand) brands.add(p.brand);
    });
    return {
      sizes: Array.from(sizes),
      colors: Array.from(colors),
      brands: Array.from(brands),
    };
  }, [products]);

  const filtered = useMemo(() => {
    let list = [...products];

    if (activeCategoryObj) {
      const childIds = categories
        .filter((c) => c.parent_id === activeCategoryObj.id)
        .map((c) => c.id);
      list = list.filter(
        (p) =>
          p.category_id === activeCategoryObj.id ||
          p.subcategory_id === activeCategoryObj.id ||
          (p.category_id && childIds.includes(p.category_id))
      );
    } else if (selectedCategory) {
      list = list.filter(
        (p) => p.category_id === selectedCategory || p.subcategory_id === selectedCategory
      );
    }

    if (selectedSize) {
      list = list.filter((p) => p.size_options?.includes(selectedSize));
    }
    if (selectedColor) {
      list = list.filter((p) => p.color_options?.includes(selectedColor));
    }
    if (selectedBrand) {
      list = list.filter((p) => p.brand === selectedBrand);
    }
    if (inStockOnly) {
      list = list.filter((p) => p.total_stock > 0);
    }
    if (onSaleOnly) {
      list = list.filter((p) => p.sale_price !== null && p.sale_price < p.price);
    }
    list = list.filter((p) => (p.sale_price ?? p.price) <= maxPrice);

    list.sort((a, b) => {
      const pa = a.sale_price ?? a.price;
      const pb = b.sale_price ?? b.price;
      if (sortBy === 'price_asc') return pa - pb;
      if (sortBy === 'price_desc') return pb - pa;
      if (sortBy === 'popular') return b.sold_count - a.sold_count;
      if (sortBy === 'discount') {
        return (
          getDiscountPercent(b.price, b.sale_price) -
          getDiscountPercent(a.price, a.sale_price)
        );
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    return list;
  }, [
    products,
    activeCategoryObj,
    categories,
    selectedCategory,
    selectedSize,
    selectedColor,
    selectedBrand,
    inStockOnly,
    onSaleOnly,
    maxPrice,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const clearFilters = () => {
    setSelectedCategory('');
    setSelectedSize('');
    setSelectedColor('');
    setSelectedBrand('');
    setMaxPrice(10000);
    setInStockOnly(false);
    setOnSaleOnly(false);
    setPage(1);
    if (searchParams.get('q') || searchParams.get('filter')) {
      setSearchParams({});
    }
  };

  const FilterPanel = () => (
    <div className="space-y-6 text-sm bg-white border border-stone-200/80 rounded-xl p-5">
      <div className="flex items-center justify-between pb-3 border-b border-stone-100">
        <h3 className="font-serif text-base font-semibold text-stone-900">Refine</h3>
        <button
          type="button"
          onClick={clearFilters}
          className="text-xs text-accent hover:underline font-medium"
        >
          Clear All
        </button>
      </div>

      {!slug && (
        <div>
          <label className="block text-xs uppercase tracking-wider font-semibold text-stone-600 mb-2">
            Category
          </label>
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setPage(1);
            }}
            className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm bg-[#FAF8F5] focus:outline-none focus:border-accent"
          >
            <option value="">All Categories</option>
            {categories
              .filter((c) => !c.parent_id)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-xs uppercase tracking-wider font-semibold text-stone-600 mb-2 tabular-nums">
          Max Price: ₹{maxPrice.toLocaleString('en-IN')}
        </label>
        <input
          type="range"
          min={500}
          max={10000}
          step={250}
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(Number(e.target.value));
            setPage(1);
          }}
          className="w-full accent-accent"
        />
      </div>

      {facets.sizes.length > 0 && (
        <div>
          <label className="block text-xs uppercase tracking-wider font-semibold text-stone-600 mb-2">
            Size
          </label>
          <div className="flex flex-wrap gap-1.5">
            {facets.sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setSelectedSize(selectedSize === s ? '' : s);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded border text-xs transition ${
                  selectedSize === s
                    ? 'bg-accent text-white border-accent'
                    : 'border-stone-300 text-stone-700 hover:border-stone-900 bg-[#FAF8F5]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {facets.colors.length > 0 && (
        <div>
          <label className="block text-xs uppercase tracking-wider font-semibold text-stone-600 mb-2">
            Color
          </label>
          <select
            value={selectedColor}
            onChange={(e) => {
              setSelectedColor(e.target.value);
              setPage(1);
            }}
            className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm bg-[#FAF8F5] focus:outline-none focus:border-accent"
          >
            <option value="">All Colors</option>
            {facets.colors.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      )}

      {facets.brands.length > 0 && (
        <div>
          <label className="block text-xs uppercase tracking-wider font-semibold text-stone-600 mb-2">
            Collection / Label
          </label>
          <select
            value={selectedBrand}
            onChange={(e) => {
              setSelectedBrand(e.target.value);
              setPage(1);
            }}
            className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm bg-[#FAF8F5] focus:outline-none focus:border-accent"
          >
            <option value="">All Collections</option>
            {facets.brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="space-y-2.5 pt-3 border-t border-stone-100">
        <label className="flex items-center gap-2 cursor-pointer text-stone-700">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setInStockOnly(e.target.checked);
              setPage(1);
            }}
            className="rounded accent-accent"
          />
          <span>In Stock Only</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer text-stone-700">
          <input
            type="checkbox"
            checked={onSaleOnly}
            onChange={(e) => {
              setOnSaleOnly(e.target.checked);
              setPage(1);
            }}
            className="rounded accent-accent"
          />
          <span>On Sale</span>
        </label>
      </div>
    </div>
  );

  const pageTitle = activeCategoryObj
    ? activeCategoryObj.name
    : initialQuery
    ? `Search: "${initialQuery}"`
    : 'Shop All Collections';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <SEO title={pageTitle} description={`Browse ${pageTitle} at Aarambh Fashion.`} />

      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200/80">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-accent-gold font-medium mb-1">
            Women&apos;s Atelier
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900">
            {pageTitle}
          </h1>
          <p className="text-sm text-stone-500 mt-1 tabular-nums">
            Showing {filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-stone-300 rounded-lg text-sm font-medium"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort products"
            className="border border-stone-300 rounded-lg px-3.5 py-2 text-sm bg-white focus:outline-none focus:border-accent"
          >
            <option value="newest">Sort: Newest</option>
            <option value="popular">Sort: Popularity</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="discount">Highest Discount</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mt-8">
        <aside className="hidden lg:block">
          <FilterPanel />
        </aside>

        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 sm:gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : paginated.length === 0 ? (
            <div className="text-center py-16 bg-white border border-stone-200/80 rounded-xl">
              <p className="text-stone-700 font-medium">No pieces match your filters.</p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 px-5 py-2 bg-accent hover:bg-accent-hover text-white text-sm rounded-lg transition"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 sm:gap-6">
                {paginated.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-10">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="p-2 bg-white border border-stone-300 rounded-lg disabled:opacity-40"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm text-stone-600 px-3 tabular-nums">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="p-2 bg-white border border-stone-300 rounded-lg disabled:opacity-40"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end lg:hidden">
          <div className="w-80 max-w-full bg-[#FAF8F5] h-full p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-stone-200">
              <h2 className="font-serif text-lg font-semibold">Filters</h2>
              <button type="button" onClick={() => setMobileFilterOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <FilterPanel />
          </div>
        </div>
      )}
    </div>
  );
}
