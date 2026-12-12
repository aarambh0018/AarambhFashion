import { Link } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import { toast } from 'sonner';
import { Product } from '../../types/database';
import { formatINR, getDiscountPercent } from '../../lib/constants';
import { useAuth } from '../../context/AuthContext';
import { useCartStore } from '../../store/cartStore';

export function ProductCard({ product }: { product: Product }) {
  const { user } = useAuth();
  const { wishlistProductIds, toggleWishlist } = useCartStore();
  const isWishlisted = wishlistProductIds.includes(product.id);

  const primaryImage =
    product.product_images?.find((img) => img.is_primary)?.url ||
    product.product_images?.[0]?.url ||
    'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80';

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
      className="group block bg-white border border-stone-100 rounded-xl overflow-hidden hover:shadow-md transition"
    >
      <div className="relative aspect-[3/4] bg-stone-100 overflow-hidden">
        <img
          src={primaryImage}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
        />

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
          {isOutOfStock ? (
            <span className="bg-stone-900 text-white text-[10px] font-semibold px-2 py-0.5 rounded">
              OUT OF STOCK
            </span>
          ) : (
            <>
              {discount > 0 && (
                <span className="bg-accent text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                  -{discount}%
                </span>
              )}
              {product.is_new_arrival && (
                <span className="bg-white/95 text-stone-900 text-[10px] font-semibold px-2 py-0.5 rounded shadow-sm">
                  NEW
                </span>
              )}
            </>
          )}
        </div>

        {/* Wishlist button */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-2.5 right-2.5 p-2 rounded-full bg-white/90 hover:bg-white text-stone-700 shadow-sm transition"
        >
          <Heart
            className={`w-4 h-4 ${isWishlisted ? 'fill-accent text-accent' : ''}`}
          />
        </button>
      </div>

      <div className="p-3.5">
        <p className="text-[11px] uppercase tracking-wider text-stone-400 font-medium">
          {product.brand}
        </p>
        <h3 className="text-sm font-medium text-stone-900 mt-0.5 line-clamp-1 group-hover:text-accent transition">
          {product.name}
        </h3>

        <div className="flex items-center justify-between mt-2">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-bold text-stone-900">
              {formatINR(effectivePrice)}
            </span>
            {product.sale_price && product.sale_price < product.price && (
              <span className="text-xs text-stone-400 line-through">
                {formatINR(product.price)}
              </span>
            )}
          </div>

          {product.review_count > 0 && (
            <div className="flex items-center gap-0.5 text-xs text-stone-600">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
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
    <div className="border border-stone-100 rounded-xl overflow-hidden animate-pulse">
      <div className="aspect-[3/4] bg-stone-200" />
      <div className="p-3.5 space-y-2">
        <div className="h-3 w-16 bg-stone-200 rounded" />
        <div className="h-4 w-3/4 bg-stone-200 rounded" />
        <div className="h-4 w-1/3 bg-stone-200 rounded" />
      </div>
    </div>
  );
}
