import { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Heart,
  ShoppingBag,
  Star,
  Truck,
  RefreshCw,
  Ruler,
  Bell,
  CheckCircle2,
  X,
  MessageCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useCartStore } from '../../store/cartStore';
import { useSiteSettings } from '../../hooks/useStoreData';
import { formatINR, getDiscountPercent, INDIAN_PIN_REGEX, formatDateIN } from '../../lib/constants';
import { Product, Review, ServiceablePincode } from '../../types/database';
import { ProductCard } from '../../components/product/ProductCard';
import { SEO } from '../../components/common/SEO';
import { ASSETS, resolveImageUrl } from '../../lib/assets';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, isEmailVerified } = useAuth();
  const { data: settings } = useSiteSettings();
  const {
    addItem,
    toggleWishlist,
    wishlistProductIds,
    addRecentlyViewed,
    recentlyViewedIds,
  } = useCartStore();
  const queryClient = useQueryClient();

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [zoomed, setZoomed] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const [pinInput, setPinInput] = useState('');
  const [pinResult, setPinResult] = useState<{
    checked: boolean;
    available: boolean;
    message: string;
  } | null>(null);

  const [notifyEmail, setNotifyEmail] = useState(user?.email || '');
  const [notifying, setNotifying] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*, category:categories!products_category_id_fkey(*), product_images(*), product_variants(*)')
        .eq('slug', slug)
        .eq('is_active', true)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as Product | null;
    },
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['product-reviews', product?.id],
    enabled: Boolean(product?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('reviews')
        .select('*, profile:profiles(full_name)')
        .eq('product_id', product!.id)
        .eq('is_approved', true)
        .order('created_at', { ascending: false });
      return (data || []) as unknown as Review[];
    },
  });

  const { data: relatedProducts = [] } = useQuery({
    queryKey: ['related-products', product?.category_id, product?.id],
    enabled: Boolean(product?.category_id),
    queryFn: async () => {
      const { data } = await supabase
        .from('products')
        .select('*, product_images(*), product_variants(*)')
        .eq('category_id', product!.category_id!)
        .eq('is_active', true)
        .neq('id', product!.id)
        .limit(4);
      return (data || []) as unknown as Product[];
    },
  });

  const { data: recentlyViewed = [] } = useQuery({
    queryKey: ['recently-viewed', recentlyViewedIds, product?.id],
    enabled: recentlyViewedIds.length > 0,
    queryFn: async () => {
      const ids = recentlyViewedIds.filter((id) => id !== product?.id).slice(0, 4);
      if (ids.length === 0) return [];
      const { data } = await supabase
        .from('products')
        .select('*, product_images(*), product_variants(*)')
        .in('id', ids)
        .eq('is_active', true);
      return (data || []) as unknown as Product[];
    },
  });

  useEffect(() => {
    if (product) {
      addRecentlyViewed(product.id);
      setSelectedImage(0);
      setSelectedSize(product.size_options?.[0] || product.product_variants?.[0]?.size || '');
      setSelectedColor(product.color_options?.[0] || product.product_variants?.[0]?.color || '');
      setQuantity(1);
    }
  }, [product, addRecentlyViewed]);

  const images = useMemo(() => {
    if (!product?.product_images?.length) {
      return [
        {
          id: 'fallback',
          url: ASSETS.womenChanderiKurta,
          alt_text: product?.name || 'Product',
        },
      ];
    }
    return [...product.product_images]
      .sort((a, b) =>
        a.is_primary === b.is_primary ? a.display_order - b.display_order : a.is_primary ? -1 : 1
      )
      .map((img) => ({
        ...img,
        url: resolveImageUrl(img.url, ASSETS.womenChanderiKurta),
      }));
  }, [product]);

  const activeVariant = useMemo(() => {
    return product?.product_variants?.find(
      (v) => v.size === selectedSize && v.color === selectedColor
    );
  }, [product, selectedSize, selectedColor]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 animate-pulse grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="aspect-[3/4] bg-[#F3EEE7] rounded-xl" />
        <div className="space-y-4">
          <div className="h-6 w-1/3 bg-stone-200 rounded" />
          <div className="h-8 w-2/3 bg-stone-200 rounded" />
          <div className="h-24 bg-stone-200 rounded" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto py-20 text-center px-4">
        <h1 className="font-serif text-2xl font-semibold">Product Not Found</h1>
        <p className="text-stone-500 mt-2">This piece may have been removed or is currently unavailable.</p>
        <Link to="/shop" className="inline-block mt-6 px-6 py-2.5 bg-accent text-white rounded-lg text-sm font-medium">
          Back to Collections
        </Link>
      </div>
    );
  }

  const freeThreshold = settings?.free_delivery_threshold ?? 1999;
  const whatsappDigits = (settings?.whatsapp_number || '919408682274').replace(/\D/g, '');
  const whatsappProductUrl = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    `Hi Aarambh Fashion! I have a question about "${product.name}".`
  )}`;

  const effectivePrice = activeVariant?.price_override ?? product.sale_price ?? product.price;
  const discount = getDiscountPercent(product.price, effectivePrice < product.price ? effectivePrice : null);
  const stock = activeVariant?.stock ?? 0;
  const isWishlisted = wishlistProductIds.includes(product.id);

  const handleAddToCart = async () => {
    if (!activeVariant) {
      toast.error('Please select a valid size and color.');
      return;
    }
    const res = await addItem({
      userId: user?.id ?? null,
      isVerified: isEmailVerified,
      product,
      variant: activeVariant,
      quantity,
    });
    if (!res.ok) {
      toast.error(res.error);
    } else {
      toast.success(`Added ${product.name} to cart`);
    }
  };

  const handlePinCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!INDIAN_PIN_REGEX.test(pinInput.trim())) {
      toast.error('Enter a valid 6-digit Indian PIN code.');
      return;
    }
    const { data } = await supabase
      .from('serviceable_pincodes')
      .select('*')
      .eq('pin_code', pinInput.trim())
      .eq('is_active', true)
      .maybeSingle();

    const rec = data as ServiceablePincode | null;
    if (rec) {
      setPinResult({
        checked: true,
        available: true,
        message: `Delivery available to ${rec.city}, ${rec.state} in ${rec.estimated_days}. ${
          rec.cod_available ? 'Cash on Delivery available.' : 'COD unavailable.'
        }`,
      });
    } else {
      setPinResult({
        checked: true,
        available: true,
        message: `Standard Pan-India delivery to ${pinInput.trim()} in 4-6 business days (COD available).`,
      });
    }
  };

  const handleNotifyMe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyEmail.trim()) return;
    setNotifying(true);
    const { error } = await supabase.from('stock_notifications').insert({
      product_id: product.id,
      variant_id: activeVariant?.id ?? null,
      email: notifyEmail.trim().toLowerCase(),
      user_id: user?.id ?? null,
    });
    setNotifying(false);
    if (error && error.code !== '23505') {
      toast.error(error.message);
      return;
    }
    toast.success("We'll email you as soon as this item is back in stock!");
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please sign in to submit a review.');
      return;
    }
    setSubmittingReview(true);
    const { error } = await supabase.from('reviews').insert({
      product_id: product.id,
      user_id: user.id,
      rating: reviewRating,
      title: reviewTitle.trim(),
      comment: reviewComment.trim(),
      is_verified_purchase: true,
    });
    setSubmittingReview(false);
    if (error) {
      if (error.code === '42501') {
        toast.error('Only verified buyers who have received this product can submit a review.');
      } else if (error.code === '23505') {
        toast.info('You have already reviewed this product.');
      } else {
        toast.error(error.message);
      }
      return;
    }
    toast.success('Review submitted! It will appear once approved by our team.');
    setReviewTitle('');
    setReviewComment('');
    queryClient.invalidateQueries({ queryKey: ['product-reviews', product.id] });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <SEO title={product.seo_title || product.name} description={product.seo_description || product.description} />

      {/* Breadcrumb */}
      <nav className="text-xs text-stone-500 mb-6 flex items-center gap-2">
        <Link to="/" className="hover:text-accent">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-accent">Shop</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link to={`/category/${product.category.slug}`} className="hover:text-accent">
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-stone-900 truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14">
        {/* Image Gallery */}
        <div className="space-y-4">
          <div
            onClick={() => setZoomed(!zoomed)}
            className="relative aspect-[3/4] bg-[#F3EEE7] rounded-2xl overflow-hidden cursor-zoom-in border border-stone-200/80"
          >
            <img
              src={images[selectedImage]?.url}
              alt={images[selectedImage]?.alt_text || product.name}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition duration-300 ${
                zoomed ? 'scale-150' : 'scale-100'
              }`}
            />
          </div>
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`w-20 h-24 rounded-lg overflow-hidden border-2 shrink-0 ${
                    idx === selectedImage ? 'border-accent' : 'border-stone-200'
                  }`}
                >
                  <img src={img.url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contiguous Purchase Module */}
        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 sm:p-8 h-fit">
          <p className="text-xs uppercase tracking-[0.2em] text-stone-500 font-medium">
            {product.brand}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900 mt-1.5">
            {product.name}
          </h1>

          {product.review_count > 0 && (
            <div className="flex items-center gap-2 mt-2.5 text-xs text-stone-600 tabular-nums">
              <div className="flex items-center gap-1 font-semibold text-stone-900">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span>{Number(product.avg_rating).toFixed(1)}</span>
              </div>
              <span aria-hidden="true">·</span>
              <span>{product.review_count} verified reviews</span>
            </div>
          )}

          {/* Price */}
          <div className="flex items-baseline gap-3 mt-5 tabular-nums">
            <span className="text-2xl font-bold text-stone-900">{formatINR(effectivePrice)}</span>
            {effectivePrice < product.price && (
              <>
                <span className="text-base text-stone-400 line-through">
                  {formatINR(product.price)}
                </span>
                <span className="text-sm font-semibold text-accent">Save {discount}%</span>
              </>
            )}
          </div>
          <p className="text-xs text-stone-500 mt-1">Inclusive of all taxes</p>

          {/* Color Selector */}
          {product.color_options?.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-medium text-stone-800 mb-2">
                Color: <span className="font-normal text-stone-600">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.color_options.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`px-3.5 py-1.5 rounded-lg border text-sm transition ${
                      selectedColor === c
                        ? 'border-accent bg-accent-light text-accent font-medium'
                        : 'border-stone-300 text-stone-700 hover:border-stone-900'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Size Selector */}
          {product.size_options?.length > 0 && (
            <div className="mt-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-stone-800">
                  Size: <span className="font-normal text-stone-600">{selectedSize}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
                >
                  <Ruler className="w-3.5 h-3.5" /> Size Guide
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.size_options.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`min-w-[44px] px-3.5 py-2 rounded-lg border text-sm transition ${
                      selectedSize === s
                        ? 'border-accent bg-accent text-white font-medium'
                        : 'border-stone-300 text-stone-700 hover:border-stone-900'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stock Indicator */}
          <div className="mt-4">
            {stock > 5 && (
              <p className="text-xs font-medium text-emerald-700">In Stock &amp; Ready to Ship</p>
            )}
            {stock > 0 && stock <= 5 && (
              <p className="text-xs font-semibold text-amber-700 tabular-nums">Only {stock} left in stock</p>
            )}
            {stock <= 0 && (
              <p className="text-xs font-semibold text-red-600">Currently Out of Stock</p>
            )}
          </div>

          {/* Quantity & Actions */}
          {stock > 0 ? (
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <div className="flex items-center border border-stone-300 rounded-lg w-fit">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-2.5 text-stone-700 hover:bg-stone-50"
                >
                  -
                </button>
                <span className="px-4 text-sm font-medium tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(stock, Math.min(20, q + 1)))}
                  className="px-3.5 py-2.5 text-stone-700 hover:bg-stone-50"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-hover text-white font-medium py-3 px-6 rounded-lg transition"
              >
                <ShoppingBag className="w-4 h-4" /> Add to Bag
              </button>

              <button
                type="button"
                onClick={async () => {
                  const res = await toggleWishlist(user?.id ?? null, product.id);
                  if (!res.ok) toast.info(res.error);
                  else toast.success(res.added ? 'Saved to wishlist' : 'Removed from wishlist');
                }}
                aria-label="Toggle wishlist"
                className="p-3 border border-stone-300 rounded-lg hover:border-accent transition"
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-accent text-accent' : 'text-stone-700'}`} />
              </button>
            </div>
          ) : (
            <form onSubmit={handleNotifyMe} className="mt-6 p-4 bg-[#FAF8F5] border border-stone-200 rounded-xl">
              <p className="text-xs font-medium text-stone-800 flex items-center gap-1.5 mb-2">
                <Bell className="w-4 h-4 text-accent" /> Notify me when available
              </p>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="flex-1 px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                />
                <button
                  type="submit"
                  disabled={notifying}
                  className="px-4 py-2 bg-stone-900 text-white text-sm font-medium rounded-lg"
                >
                  {notifying ? '...' : 'Notify Me'}
                </button>
              </div>
            </form>
          )}

          {/* WhatsApp Me Inquiry */}
          <div className="mt-4">
            <a
              href={whatsappProductUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-medium text-[#1B5E3A] hover:underline"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp Me for sizing or styling questions
            </a>
          </div>

          {/* Pincode Serviceability */}
          <div className="mt-6 pt-6 border-t border-stone-200">
            <p className="text-sm font-medium text-stone-900 mb-2">Check Delivery &amp; COD</p>
            <form onSubmit={handlePinCheck} className="flex gap-2 max-w-sm">
              <input
                type="text"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit PIN code"
                className="flex-1 px-3 py-2 bg-[#FAF8F5] border border-stone-300 rounded-lg text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 border border-stone-900 text-stone-900 text-sm font-medium rounded-lg hover:bg-stone-900 hover:text-white transition"
              >
                Check
              </button>
            </form>
            {pinResult && (
              <p className="mt-2 text-xs text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {pinResult.message}
              </p>
            )}
          </div>

          {/* Description & Specs */}
          <div className="mt-6 pt-6 border-t border-stone-200 space-y-4 text-sm text-stone-700">
            <div>
              <h3 className="font-semibold text-stone-900 mb-1">Description</h3>
              <p className="leading-relaxed">{product.description}</p>
            </div>
            {(product.fabric || product.care_instructions) && (
              <div className="grid grid-cols-2 gap-4 bg-[#FAF8F5] p-4 rounded-xl text-xs">
                {product.fabric && (
                  <div>
                    <span className="text-stone-500 block">Fabric / Material</span>
                    <span className="font-medium text-stone-900">{product.fabric}</span>
                  </div>
                )}
                {product.care_instructions && (
                  <div>
                    <span className="text-stone-500 block">Care Instructions</span>
                    <span className="font-medium text-stone-900">{product.care_instructions}</span>
                  </div>
                )}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 text-xs text-stone-600 pt-2 tabular-nums">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-accent" /> Free delivery above {formatINR(freeThreshold)}
              </div>
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-accent" /> 7-day easy returns
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-16 pt-10 border-t border-stone-200/80">
        <h2 className="font-serif text-2xl font-semibold text-stone-900 mb-6">Customer Reviews</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {reviews.length === 0 ? (
              <p className="text-sm text-stone-500">No reviews yet. Be the first verified buyer to review.</p>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="p-5 bg-white border border-stone-200/80 rounded-xl">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= r.rating ? 'fill-amber-500 text-amber-500' : 'text-stone-200'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-stone-400">{formatDateIN(r.created_at)}</span>
                  </div>
                  {r.title && <h4 className="font-semibold text-sm mt-2">{r.title}</h4>}
                  <p className="text-sm text-stone-700 mt-1">{r.comment}</p>
                  <p className="text-xs text-stone-500 mt-2">
                    {r.profile?.full_name || 'Verified Buyer'} · Verified Purchase
                  </p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleReviewSubmit} className="p-6 bg-white border border-stone-200/80 rounded-xl h-fit space-y-3">
            <h3 className="font-semibold text-sm text-stone-900">Write a Review</h3>
            <p className="text-xs text-stone-500">Available for verified buyers after delivery.</p>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setReviewRating(s)}
                  className="p-0.5"
                >
                  <Star
                    className={`w-5 h-5 ${
                      s <= reviewRating ? 'fill-amber-500 text-amber-500' : 'text-stone-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <input
              type="text"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Review title"
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-stone-300 rounded-lg text-sm"
            />
            <textarea
              required
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share your experience with fabric & fit..."
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-stone-300 rounded-lg text-sm"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full bg-stone-900 hover:bg-stone-800 text-white py-2.5 rounded-lg text-sm font-medium transition"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>
      </section>

      {relatedProducts.length > 0 && (
        <section className="mt-16">
          <h2 className="font-serif text-2xl font-semibold text-stone-900 mb-6">You May Also Like</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {recentlyViewed.length > 0 && (
        <section className="mt-16">
          <h2 className="font-serif text-2xl font-semibold text-stone-900 mb-6">Recently Viewed</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6">
            {recentlyViewed.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-stone-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-xl font-semibold">Women&apos;s Apparel Size Guide (Inches)</h3>
              <button type="button" onClick={() => setSizeGuideOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <table className="w-full text-sm text-left border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500">
                  <th className="py-2">Size</th>
                  <th className="py-2">Bust</th>
                  <th className="py-2">Waist</th>
                  <th className="py-2">Hip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {[
                  ['XS', '34"', '28"', '36"'],
                  ['S', '36"', '30"', '38"'],
                  ['M', '38"', '32"', '40"'],
                  ['L', '40"', '34"', '42"'],
                  ['XL', '42"', '36"', '44"'],
                  ['XXL', '44"', '38"', '46"'],
                ].map((row) => (
                  <tr key={row[0]}>
                    <td className="py-2 font-medium">{row[0]}</td>
                    <td className="py-2">{row[1]}</td>
                    <td className="py-2">{row[2]}</td>
                    <td className="py-2">{row[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
