import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import { toast } from 'sonner';
import { Product } from '../../types/database';
import { formatINR, getDiscountPercent } from '../../lib/constants';
import { useAuth } from '../../context/AuthContext';
import { useCartStore } from '../../store/cartStore';
import { ASSETS, resolveImageUrl } from '../../lib/assets';

export function ProductCard({ product }: { product: Product }) {
  const { user } = useAuth();
  const { wishlistProductIds, toggleWishlist } = useCartStore();
  const isWishlisted = wishlistProductIds.includes(product.id);
  const [imgError, setImgError] = useState(false);

  const rawImage =
    product.product_images?.find((img) => img.is_primary)?.url ||
    product.product_images?.[0]?.url;
  const primaryImage = resolveImageUrl(rawImage, ASSETS.womenChanderiKurta);

  const discount = getDiscountPercent(product.price, product.sale_price);
  const effectivePrice = product.sale_price ?? product.price;
  const isOutOfStock = product.total_stock <= 0;

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await toggleWishlist(user?.id ?? null, product.id);
    if (!res.ok) {
      toast.info(res.error);
    } else {
      toast.success(res.added ? 'Added to wishlist' : 'Removed from wishlist');
    }
  };

  return (
    <Link
      to={`/product/${product.slug}`}
      className="group block bg-white border border-stone-200/80 rounded-xl overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition duration-200"
    >
      <div className="relative aspect-[3/4] bg-[#F3EEE7] overflow-hidden">
        {!imgError ? (
          <img
            src={primaryImage}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F3EEE7] to-[#E9E1D6]">
            <span className="font-serif text-3xl text-accent/60 mb-2">A</span>
            <span className="text-xs text-stone-600 line-clamp-2">{product.name}</span>
          </div>
        )}

        {/* Single quiet status tag (no badge stacking) */}
        {isOutOfStock ? (
          <span className="absolute top-3 left-3 bg-stone-900/90 text-white text-[11px] font-medium px-2.5 py-1 rounded">
            Out of Stock
          </span>
        ) : discount > 0 ? (
          <span className="absolute top-3 left-3 bg-accent text-white text-[11px] font-medium px-2.5 py-1 rounded tabular-nums">
            Save {discount}%
          </span>
        ) : null}

        {/* Wishlist button */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-3 right-3 p-2 rounded-full bg-white/90 hover:bg-white text-stone-700 shadow-sm transition"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-accent text-accent' : ''}`} />
        </button>
      </div>

      <div className="p-4">
        <p className="text-[11px] uppercase tracking-widest text-stone-500 font-medium">
          {product.brand}
        </p>
        <h3 className="font-serif text-base font-medium text-stone-900 mt-1 line-clamp-1 group-hover:text-accent transition-colors">
          {product.name}
        </h3>

        <div className="flex items-center justify-between mt-2.5">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-stone-900">
              {formatINR(effectivePrice)}
            </span>
            {product.sale_price && product.sale_price < product.price && (
              <span className="text-xs text-stone-400 line-through">
                {formatINR(product.price)}
              </span>
            )}
          </div>

          {product.review_count > 0 && (
            <div className="flex items-center gap-1 text-xs text-stone-600 tabular-nums">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>{Number(product.avg_rating).toFixed(1)}</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="bg-white border border-stone-200/80 rounded-xl overflow-hidden animate-pulse">
      <div className="aspect-[3/4] bg-[#F3EEE7]" />
      <div className="p-4 space-y-2.5">
        <div className="h-3 w-16 bg-stone-200 rounded" />
        <div className="h-4 w-3/4 bg-stone-200 rounded" />
        <div className="h-4 w-1/3 bg-stone-200 rounded" />
      </div>
    </div>
  );
}
