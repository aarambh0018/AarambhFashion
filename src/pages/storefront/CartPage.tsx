import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Heart, ShoppingBag, Tag, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useCartStore } from '../../store/cartStore';
import { useSiteSettings } from '../../hooks/useStoreData';
import { supabase } from '../../lib/supabase';
import { formatINR } from '../../lib/constants';
import { ASSETS, resolveImageUrl } from '../../lib/assets';
import { SEO } from '../../components/common/SEO';

export function CartPage() {
  const { user, isEmailVerified } = useAuth();
  const { guestItems, dbItems, updateQuantity, removeItem, toggleWishlist } = useCartStore();
  const { data: settings } = useSiteSettings();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const items = user
    ? [
        ...dbItems,
        ...guestItems.filter((g) => !dbItems.some((d) => d.variant_id === g.variant_id)),
      ]
    : guestItems;

  const subtotal = items.reduce((sum, item) => {
    const price =
      item.variant?.price_override ?? item.product?.sale_price ?? item.product?.price ?? 0;
    return sum + price * item.quantity;
  }, 0);

  const discount = appliedCoupon?.discount ?? 0;
  const freeThreshold = settings?.free_delivery_threshold ?? 1999;
  const deliveryCharge =
    items.length === 0 ? 0 : subtotal - discount >= freeThreshold ? 0 : settings?.delivery_charge ?? 49;
  const total = Math.max(0, subtotal - discount + deliveryCharge);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    const { data, error } = await supabase.rpc('validate_coupon', {
      p_code: couponInput.trim(),
      p_subtotal: subtotal,
    });
    setCheckingCoupon(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (!data?.valid) {
      toast.error(data?.message || 'Invalid coupon');
      return;
    }
    setAppliedCoupon({ code: data.code, discount: Number(data.discount_amount) });
    toast.success(data.message);
  };

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <SEO title="Your Cart" />
        <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-4 text-stone-400">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-stone-900">Your Shopping Bag is Empty</h1>
        <p className="text-sm text-stone-500 mt-2">
          Explore our handcrafted kurtas, sarees, and accessories to fill your bag.
        </p>
        <Link
          to="/shop"
          className="inline-block mt-6 px-6 py-2.5 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg"
        >
          Explore Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <SEO title="Shopping Bag" />
      <h1 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 mb-8">
        Shopping Bag ({items.reduce((s, i) => s + i.quantity, 0)})
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => {
            const key: string = 'id' in item ? String(item.id) : item.variant_id;
            const rawImg =
              item.product?.product_images?.find((i) => i.is_primary)?.url ||
              item.product?.product_images?.[0]?.url ||
              '';
            const img = resolveImageUrl(rawImg, ASSETS.womenChanderiKurta);
            const unitPrice =
              item.variant?.price_override ?? item.product?.sale_price ?? item.product?.price ?? 0;

            return (
              <div
                key={key}
                className="flex gap-4 p-4 border border-stone-200 rounded-xl bg-white"
              >
                <Link to={`/product/${item.product?.slug}`} className="w-24 h-32 shrink-0 rounded-lg overflow-hidden bg-stone-100">
                  <img
                    src={img}
                    alt={item.product?.name}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      if (e.currentTarget.src !== ASSETS.womenChanderiKurta) {
                        e.currentTarget.src = ASSETS.womenChanderiKurta;
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${item.product?.slug}`}
                        className="font-medium text-stone-900 hover:text-accent line-clamp-1"
                      >
                        {item.product?.name}
                      </Link>
                      <span className="font-bold text-stone-900 shrink-0">
                        {formatINR(unitPrice * item.quantity)}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-1">
                      Size: {item.variant?.size} • Color: {item.variant?.color}
                    </p>
                    <p className="text-xs text-stone-500">{formatINR(unitPrice)} each</p>
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-stone-100">
                    <div className="flex items-center border border-stone-300 rounded-lg">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity({
                            userId: user?.id ?? null,
                            isVerified: isEmailVerified,
                            itemIdOrVariantId: key,
                            quantity: item.quantity - 1,
                          })
                        }
                        className="px-2.5 py-1 text-sm hover:bg-stone-50"
                      >
                        -
                      </button>
                      <span className="px-3 text-sm font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity({
                            userId: user?.id ?? null,
                            isVerified: isEmailVerified,
                            itemIdOrVariantId: key,
                            quantity: item.quantity + 1,
                          })
                        }
                        className="px-2.5 py-1 text-sm hover:bg-stone-50"
                      >
                        +
                      </button>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await toggleWishlist(user?.id ?? null, item.product_id);
                          if (!res.ok) {
                            toast.info(res.error);
                            return;
                          }
                          await removeItem({ userId: user?.id ?? null, itemIdOrVariantId: key });
                          toast.success('Moved to wishlist');
                        }}
                        className="inline-flex items-center gap-1 text-stone-600 hover:text-accent"
                      >
                        <Heart className="w-3.5 h-3.5" /> Move to Wishlist
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          removeItem({ userId: user?.id ?? null, itemIdOrVariantId: key })
                        }
                        className="inline-flex items-center gap-1 text-red-600 hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <div className="border border-stone-200 rounded-xl p-6 h-fit bg-stone-50/50 space-y-5">
          <h2 className="font-serif text-xl font-bold text-stone-900">Order Summary</h2>

          {/* Coupon */}
          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Coupon code (e.g. AARAMBH10)"
                className="w-full pl-9 pr-3 py-2 bg-white border border-stone-300 rounded-lg text-sm uppercase"
              />
            </div>
            <button
              type="submit"
              disabled={checkingCoupon}
              className="px-4 py-2 bg-stone-900 text-white text-sm font-medium rounded-lg"
            >
              {checkingCoupon ? '...' : 'Apply'}
            </button>
          </form>

          {appliedCoupon && (
            <div className="flex items-center justify-between text-xs bg-emerald-50 text-emerald-800 px-3 py-2 rounded-lg">
              <span>Coupon <strong>{appliedCoupon.code}</strong> applied</span>
              <button
                type="button"
                onClick={() => {
                  setAppliedCoupon(null);
                  setCouponInput('');
                }}
                className="underline"
              >
                Remove
              </button>
            </div>
          )}

          <div className="space-y-2.5 text-sm border-t border-stone-200 pt-4">
            <div className="flex justify-between text-stone-600">
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Coupon Discount</span>
                <span>-{formatINR(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-stone-600">
              <span>Delivery Charge</span>
              <span>{deliveryCharge === 0 ? 'FREE' : formatINR(deliveryCharge)}</span>
            </div>
            {deliveryCharge > 0 && (
              <p className="text-xs text-stone-500">
                Add {formatINR(freeThreshold - (subtotal - discount))} more for FREE delivery!
              </p>
            )}
            <div className="flex justify-between font-bold text-base text-stone-900 border-t border-stone-200 pt-3">
              <span>Total</span>
              <span>{formatINR(total)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              navigate('/checkout', {
                state: { couponCode: appliedCoupon?.code || null },
              })
            }
            className="w-full flex items-center justify-center gap-2 bg-accent hover:bg-accent-hover text-white font-medium py-3 rounded-lg transition"
          >
            Proceed to Checkout <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
