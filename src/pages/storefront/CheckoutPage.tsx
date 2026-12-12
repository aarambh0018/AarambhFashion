import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Banknote, Lock, MapPin, Plus, CheckCircle2, Copy, Check, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useCartStore } from '../../store/cartStore';
import { useSiteSettings } from '../../hooks/useStoreData';
import { supabase } from '../../lib/supabase';
import {
  formatINR,
  INDIAN_PHONE_REGEX,
  INDIAN_PIN_REGEX,
  INDIAN_STATES,
} from '../../lib/constants';
import { Address } from '../../types/database';
import { SEO } from '../../components/common/SEO';

const addressSchema = z.object({
  full_name: z.string().min(2, 'Full name is required'),
  phone: z.string().regex(INDIAN_PHONE_REGEX, 'Enter a valid 10-digit Indian mobile number'),
  address_line1: z.string().min(5, 'House/Flat No. & Street required'),
  address_line2: z.string().optional(),
  landmark: z.string().optional(),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State is required'),
  pin_code: z.string().regex(INDIAN_PIN_REGEX, 'Enter a valid 6-digit PIN code'),
  address_type: z.enum(['Home', 'Work']),
});

type AddressForm = z.infer<typeof addressSchema>;

export function CheckoutPage() {
  const { user } = useAuth();
  const { dbItems, guestItems, cartRlsBlocked, mergeGuestCartToDb, clearDbCartLocal } = useCartStore();
  const { data: settings } = useSiteSettings();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const initialCoupon = (location.state as { couponCode?: string | null })?.couponCode || '';
  const [couponCode, setCouponCode] = useState(initialCoupon);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [notes, setNotes] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [syncingCart, setSyncingCart] = useState(false);
  const [copiedCartSql, setCopiedCartSql] = useState(false);
  const [orderRpcFixHelp, setOrderRpcFixHelp] = useState(false);
  const [copiedOrderRpcSql, setCopiedOrderRpcSql] = useState(false);

  useEffect(() => {
    if (user?.id && guestItems.length > 0 && dbItems.length === 0) {
      mergeGuestCartToDb(user.id);
    }
  }, [user?.id, guestItems.length, dbItems.length, mergeGuestCartToDb]);

  const { data: addresses = [], isLoading: loadingAddresses } = useQuery({
    queryKey: ['addresses', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', user!.id)
        .order('is_default', { ascending: false });
      if (error) throw error;
      return (data || []) as Address[];
    },
  });

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      setSelectedAddressId(addresses[0].id);
    }
    if (!loadingAddresses && addresses.length === 0) {
      setShowNewAddress(true);
    }
  }, [addresses, loadingAddresses, selectedAddressId]);

  const subtotal = dbItems.reduce((sum, item) => {
    const price =
      item.variant?.price_override ?? item.product?.sale_price ?? item.product?.price ?? 0;
    return sum + price * item.quantity;
  }, 0);

  useEffect(() => {
    if (!couponCode || subtotal <= 0) {
      setDiscountAmount(0);
      return;
    }
    supabase
      .rpc('validate_coupon', { p_code: couponCode, p_subtotal: subtotal })
      .then(({ data }) => {
        if (data?.valid) setDiscountAmount(Number(data.discount_amount));
        else setDiscountAmount(0);
      });
  }, [couponCode, subtotal]);

  const deliveryCharge =
    subtotal - discountAmount >= (settings?.free_delivery_threshold ?? 1999)
      ? 0
      : settings?.delivery_charge ?? 49;
  const codFee = settings?.cod_fee ?? 0;
  const total = Math.max(0, subtotal - discountAmount + deliveryCharge + codFee);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting: savingAddr },
  } = useForm<AddressForm>({
    resolver: zodResolver(addressSchema),
    defaultValues: { address_type: 'Home', state: 'Maharashtra' },
  });

  const onSaveAddress = async (values: AddressForm) => {
    if (!user) return;
    const { data, error } = await supabase
      .from('addresses')
      .insert({
        user_id: user.id,
        full_name: values.full_name.trim(),
        phone: values.phone.trim(),
        address_line1: values.address_line1.trim(),
        address_line2: values.address_line2?.trim() || '',
        landmark: values.landmark?.trim() || '',
        city: values.city.trim(),
        state: values.state,
        pin_code: values.pin_code.trim(),
        address_type: values.address_type,
        is_default: addresses.length === 0,
      })
      .select()
      .single();

    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Delivery address saved');
    queryClient.invalidateQueries({ queryKey: ['addresses', user.id] });
    setSelectedAddressId(data.id);
    setShowNewAddress(false);
    reset();
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      toast.error('Please select or add a delivery address.');
      return;
    }
    if (dbItems.length === 0) {
      toast.error('Your cart is empty.');
      return;
    }

    setPlacingOrder(true);
    setOrderRpcFixHelp(false);
    const { data, error } = await supabase.rpc('place_cod_order', {
      p_address_id: selectedAddressId,
      p_coupon_code: couponCode || null,
      p_notes: notes.trim(),
    });
    setPlacingOrder(false);

    if (error) {
      if (error.message?.includes('nullable side of an outer join')) {
        setOrderRpcFixHelp(true);
        toast.error('Please run section 7 of 004_fix_permissions_and_updates.sql in Supabase SQL Editor.');
      } else {
        toast.error(error.message);
      }
      return;
    }

    // Best-effort order confirmation email via Edge Function
    const selectedAddr = addresses.find((a) => a.id === selectedAddressId);
    if (user?.email && selectedAddr) {
      supabase.functions
        .invoke('send-order-email', {
          body: {
            order_number: data.order_number,
            customer_email: user.email,
            customer_name: selectedAddr.full_name,
            total_amount: data.total_amount,
            estimated_delivery: data.estimated_delivery,
            shipping_address: selectedAddr,
          },
        })
        .catch(() => {});
    }

    clearDbCartLocal();
    toast.success(`Order ${data.order_number} placed successfully!`);
    navigate(`/order-success/${data.order_number}`, {
      state: data,
      replace: true,
    });
  };

  if (dbItems.length === 0 && guestItems.length > 0) {
    const CART_RLS_SQL = `CREATE OR REPLACE FUNCTION public.is_email_verified()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
  SELECT EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid() AND email_confirmed_at IS NOT NULL);
$$;
CREATE OR REPLACE FUNCTION public.is_not_blocked()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_blocked = true);
$$;
DROP POLICY IF EXISTS "Verified users can create own cart" ON public.carts;
CREATE POLICY "Verified users can create own cart" ON public.carts FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_not_blocked());
DROP POLICY IF EXISTS "Verified users can insert own cart items" ON public.cart_items;
CREATE POLICY "Verified users can insert own cart items" ON public.cart_items FOR INSERT WITH CHECK (public.is_not_blocked() AND EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid()));`;

    return (
      <div className="max-w-2xl mx-auto px-4 py-14 space-y-5">
        <SEO title="Checkout" />
        <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-6 space-y-4 text-sm text-stone-800">
          <h1 className="font-serif text-2xl font-semibold text-stone-900">
            Sync Your Bag to Complete Checkout
          </h1>
          <p className="text-stone-600 leading-relaxed">
            Your bag items are saved locally because your Supabase database&apos;s{' '}
            <code className="bg-white px-1 rounded">carts</code> row-level security policy blocked database sync
            {cartRlsBlocked ? ' (42501 RLS check)' : ''}. Run{' '}
            <code className="bg-white px-1 rounded">004_fix_permissions_and_updates.sql</code> or the SQL below in your
            Supabase SQL Editor, then click <strong>Retry Sync</strong>:
          </p>
          <pre className="bg-stone-900 text-stone-100 p-3.5 rounded-xl overflow-x-auto text-[11px] leading-relaxed font-mono">
            {CART_RLS_SQL}
          </pre>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(CART_RLS_SQL);
                setCopiedCartSql(true);
                toast.success('SQL copied to clipboard');
                setTimeout(() => setCopiedCartSql(false), 2500);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-stone-300 rounded-lg text-xs font-medium hover:bg-stone-50"
            >
              {copiedCartSql ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCartSql ? 'Copied SQL' : 'Copy SQL'}
            </button>
            <button
              type="button"
              disabled={syncingCart}
              onClick={async () => {
                if (!user) return;
                setSyncingCart(true);
                await mergeGuestCartToDb(user.id);
                setSyncingCart(false);
                if (useCartStore.getState().dbItems.length > 0) {
                  toast.success('Bag synced! Ready to place order.');
                } else {
                  toast.error('Database sync still blocked. Please run the SQL in Supabase first.');
                }
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-xs font-medium disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingCart ? 'animate-spin' : ''}`} />
              {syncingCart ? 'Syncing...' : 'Retry Sync'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (dbItems.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <SEO title="Checkout" />
        <h1 className="font-serif text-2xl font-bold">Your Cart is Empty</h1>
        <p className="text-sm text-stone-500 mt-2">Add items to your bag before checking out.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 px-6 py-2.5 bg-accent text-white rounded-lg text-sm font-medium"
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <SEO title="Checkout" />
      <h1 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 mb-8">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* 1. Delivery Address */}
          <section className="border border-stone-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg flex items-center gap-2">
                <MapPin className="w-5 h-5 text-accent" /> Delivery Address
              </h2>
              <button
                type="button"
                onClick={() => setShowNewAddress(!showNewAddress)}
                className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
              >
                <Plus className="w-4 h-4" /> {showNewAddress ? 'Cancel' : 'Add New Address'}
              </button>
            </div>

            {addresses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`cursor-pointer p-4 rounded-xl border-2 transition block ${
                      selectedAddressId === addr.id
                        ? 'border-accent bg-accent-light/40'
                        : 'border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="address"
                          checked={selectedAddressId === addr.id}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="accent-accent"
                        />
                        <span className="font-semibold text-sm text-stone-900">
                          {addr.full_name}
                        </span>
                      </div>
                      <span className="text-[10px] uppercase font-semibold px-2 py-0.5 bg-stone-100 rounded text-stone-700">
                        {addr.address_type}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600 mt-2 leading-relaxed">
                      {addr.address_line1}
                      {addr.address_line2 ? `, ${addr.address_line2}` : ''}
                      {addr.landmark ? ` (Near ${addr.landmark})` : ''}
                      <br />
                      {addr.city}, {addr.state} - <strong>{addr.pin_code}</strong>
                    </p>
                    <p className="text-xs text-stone-700 font-medium mt-1">
                      Phone: +91 {addr.phone}
                    </p>
                  </label>
                ))}
              </div>
            )}

            {showNewAddress && (
              <form
                onSubmit={handleSubmit(onSaveAddress)}
                className="bg-stone-50 p-5 rounded-xl border border-stone-200 space-y-4 mt-4"
              >
                <h3 className="font-medium text-sm text-stone-900">Add Delivery Address</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      {...register('full_name')}
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                    />
                    {errors.full_name && <p className="text-xs text-red-600 mt-1">{errors.full_name.message}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      10-Digit Mobile Number
                    </label>
                    <input
                      type="tel"
                      maxLength={10}
                      placeholder="9876543210"
                      {...register('phone')}
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                    />
                    {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Address Line 1 (Flat, House no., Building, Street)
                  </label>
                  <input
                    type="text"
                    {...register('address_line1')}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                  />
                  {errors.address_line1 && (
                    <p className="text-xs text-red-600 mt-1">{errors.address_line1.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Address Line 2 (Area / Colony)
                    </label>
                    <input
                      type="text"
                      {...register('address_line2')}
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Landmark (Optional)
                    </label>
                    <input
                      type="text"
                      {...register('landmark')}
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">City</label>
                    <input
                      type="text"
                      {...register('city')}
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                    />
                    {errors.city && <p className="text-xs text-red-600 mt-1">{errors.city.message}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">State</label>
                    <select
                      {...register('state')}
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                    >
                      {INDIAN_STATES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      6-Digit PIN Code
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="400001"
                      {...register('pin_code')}
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                    />
                    {errors.pin_code && (
                      <p className="text-xs text-red-600 mt-1">{errors.pin_code.message}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-1.5 text-sm">
                    <input type="radio" value="Home" {...register('address_type')} className="accent-accent" />
                    Home
                  </label>
                  <label className="flex items-center gap-1.5 text-sm">
                    <input type="radio" value="Work" {...register('address_type')} className="accent-accent" />
                    Work
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={savingAddr}
                  className="px-5 py-2 bg-stone-900 text-white text-sm font-medium rounded-lg"
                >
                  {savingAddr ? 'Saving...' : 'Save Address'}
                </button>
              </form>
            )}
          </section>

          {/* 2. Payment Method (COD Only) */}
          <section className="border border-stone-200 rounded-xl p-6 space-y-4">
            <h2 className="font-semibold text-lg flex items-center gap-2">
              <Banknote className="w-5 h-5 text-accent" /> Payment Method
            </h2>

            <div className="border-2 border-accent bg-accent-light/40 rounded-xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-accent shrink-0" />
                <div>
                  <p className="font-semibold text-sm text-stone-900">Cash on Delivery (COD)</p>
                  <p className="text-xs text-stone-600">
                    Pay in cash or UPI at your doorstep upon delivery.
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-accent">Selected</span>
            </div>

            <div className="border border-stone-200 bg-stone-50 rounded-xl p-4 flex items-center justify-between opacity-60 cursor-not-allowed">
              <div className="flex items-center gap-3">
                <Lock className="w-4 h-4 text-stone-400" />
                <div>
                  <p className="font-medium text-sm text-stone-700">UPI / Cards / NetBanking</p>
                  <p className="text-xs text-stone-500">Razorpay online payments</p>
                </div>
              </div>
              <span className="text-[11px] font-medium bg-stone-200 text-stone-600 px-2.5 py-0.5 rounded-full">
                Coming Soon
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Order Notes / Delivery Instructions (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Call before arriving, leave with security"
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              />
            </div>
          </section>
        </div>

        {/* Order Summary */}
        <div className="border border-stone-200 rounded-xl p-6 h-fit bg-stone-50/50 space-y-4">
          <h2 className="font-serif text-xl font-bold text-stone-900">Order Summary</h2>

          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {dbItems.map((item) => {
              const price =
                item.variant?.price_override ?? item.product?.sale_price ?? item.product?.price ?? 0;
              return (
                <div key={item.id} className="flex justify-between text-xs gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-stone-900 truncate">{item.product?.name}</p>
                    <p className="text-stone-500">
                      {item.variant?.size} / {item.variant?.color} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-medium text-stone-900 shrink-0">
                    {formatINR(price * item.quantity)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="border-t border-stone-200 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-stone-600">
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({couponCode})</span>
                <span>-{formatINR(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-stone-600">
              <span>Delivery</span>
              <span>{deliveryCharge === 0 ? 'FREE' : formatINR(deliveryCharge)}</span>
            </div>
            {codFee > 0 && (
              <div className="flex justify-between text-stone-600">
                <span>COD Fee</span>
                <span>{formatINR(codFee)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base text-stone-900 border-t border-stone-200 pt-3">
              <span>Payable on Delivery</span>
              <span>{formatINR(total)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={placingOrder || !selectedAddressId}
            onClick={handlePlaceOrder}
            className="w-full bg-accent hover:bg-accent-hover text-white font-medium py-3 rounded-lg transition disabled:opacity-60"
          >
            {placingOrder ? 'Placing Order...' : `Place COD Order (${formatINR(total)})`}
          </button>

          {orderRpcFixHelp && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-stone-800 space-y-2">
              <p className="font-semibold text-amber-900">
                Database Checkout Function Update Needed
              </p>
              <p className="text-stone-600 leading-relaxed">
                Click <strong>Copy SQL Fix</strong> below, run it once in your Supabase SQL Editor (or run{' '}
                <code className="bg-white px-1 rounded">004_fix_permissions_and_updates.sql</code>), then click{' '}
                <strong>Place COD Order</strong> again.
              </p>
              <button
                type="button"
                onClick={async () => {
                  const fixSql = `CREATE OR REPLACE FUNCTION public.place_cod_order(p_address_id uuid, p_coupon_code text DEFAULT NULL, p_notes text DEFAULT '')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user_id uuid := auth.uid(); v_cart_id uuid; v_address public.addresses%ROWTYPE;
  v_settings public.site_settings%ROWTYPE; v_item RECORD; v_variant public.product_variants%ROWTYPE;
  v_unit_price numeric(10, 2); v_line_total numeric(10, 2); v_subtotal numeric(10, 2) := 0;
  v_discount numeric(10, 2) := 0; v_delivery numeric(10, 2) := 0; v_cod_fee numeric(10, 2) := 0;
  v_total numeric(10, 2) := 0; v_coupon_res jsonb; v_coupon_id uuid; v_applied_code text := NULL;
  v_order_id uuid; v_order_number text; v_estimated_delivery text := '4-6 business days';
  v_pincode_rec public.serviceable_pincodes%ROWTYPE; v_item_count int := 0;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;
  IF NOT public.is_email_verified() THEN RAISE EXCEPTION 'Please verify your email address before placing an order.'; END IF;
  IF NOT public.is_not_blocked() THEN RAISE EXCEPTION 'Your account has been restricted. Please contact support.'; END IF;
  SELECT * INTO v_address FROM public.addresses WHERE id = p_address_id AND user_id = v_user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Selected delivery address not found.'; END IF;
  SELECT * INTO v_pincode_rec FROM public.serviceable_pincodes WHERE pin_code = v_address.pin_code;
  IF FOUND THEN
    IF NOT v_pincode_rec.is_active OR NOT v_pincode_rec.cod_available THEN RAISE EXCEPTION 'Cash on Delivery is currently unavailable for PIN code %.', v_address.pin_code; END IF;
    v_estimated_delivery := v_pincode_rec.estimated_days;
  END IF;
  SELECT id INTO v_cart_id FROM public.carts WHERE user_id = v_user_id;
  IF v_cart_id IS NULL THEN RAISE EXCEPTION 'Your cart is empty.'; END IF;
  FOR v_item IN
    SELECT ci.id AS cart_item_id, ci.product_id, ci.variant_id, ci.quantity, p.name AS product_name, p.price AS product_price, p.sale_price AS product_sale_price, p.is_active AS product_active
    FROM public.cart_items ci JOIN public.products p ON p.id = ci.product_id
    WHERE ci.cart_id = v_cart_id ORDER BY ci.product_id, ci.variant_id FOR UPDATE OF p
  LOOP
    v_item_count := v_item_count + 1;
    IF NOT v_item.product_active THEN RAISE EXCEPTION 'Product "%" is no longer available.', v_item.product_name; END IF;
    IF v_item.variant_id IS NULL THEN RAISE EXCEPTION 'Please select a valid size/color variant for "%".', v_item.product_name; END IF;
    SELECT * INTO v_variant FROM public.product_variants WHERE id = v_item.variant_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Selected variant for "%" is no longer available.', v_item.product_name; END IF;
    IF v_variant.stock < v_item.quantity THEN RAISE EXCEPTION 'Insufficient stock for "%".', v_item.product_name; END IF;
    v_unit_price := COALESCE(v_variant.price_override, v_item.product_sale_price, v_item.product_price);
    v_subtotal := v_subtotal + (v_unit_price * v_item.quantity);
  END LOOP;
  IF v_item_count = 0 THEN RAISE EXCEPTION 'Your cart is empty.'; END IF;
  IF p_coupon_code IS NOT NULL AND trim(p_coupon_code) <> '' THEN
    v_coupon_res := public.validate_coupon(p_coupon_code, v_subtotal);
    IF NOT (v_coupon_res ->> 'valid')::boolean THEN RAISE EXCEPTION '%', v_coupon_res ->> 'message'; END IF;
    v_discount := (v_coupon_res ->> 'discount_amount')::numeric; v_coupon_id := (v_coupon_res ->> 'coupon_id')::uuid; v_applied_code := v_coupon_res ->> 'code';
  END IF;
  SELECT * INTO v_settings FROM public.site_settings WHERE id = 1;
  v_delivery := CASE WHEN (v_subtotal - v_discount) >= COALESCE(v_settings.free_delivery_threshold, 1999) THEN 0 ELSE COALESCE(v_settings.delivery_charge, 49) END;
  v_cod_fee := COALESCE(v_settings.cod_fee, 0); v_total := GREATEST(0, (v_subtotal - v_discount) + v_delivery + v_cod_fee);
  v_order_number := format('AF-%s-%s', to_char(now(), 'YYYY'), lpad(nextval('public.order_number_seq')::text, 6, '0'));
  INSERT INTO public.orders (order_number, user_id, status, payment_method, payment_status, subtotal, discount_amount, delivery_charge, cod_fee, total_amount, coupon_code, shipping_address, notes, estimated_delivery)
  VALUES (v_order_number, v_user_id, 'Pending', 'COD', 'COD – Pending', v_subtotal, v_discount, v_delivery, v_cod_fee, v_total, v_applied_code,
    jsonb_build_object('full_name', v_address.full_name, 'phone', v_address.phone, 'address_line1', v_address.address_line1, 'address_line2', v_address.address_line2, 'landmark', v_address.landmark, 'city', v_address.city, 'state', v_address.state, 'pin_code', v_address.pin_code, 'address_type', v_address.address_type),
    COALESCE(p_notes, ''), v_estimated_delivery) RETURNING id INTO v_order_id;
  FOR v_item IN
    SELECT ci.product_id, ci.variant_id, ci.quantity, p.name AS product_name, p.price AS product_price, p.sale_price AS product_sale_price, pv.size AS variant_size, pv.color AS variant_color, pv.price_override AS variant_price_override,
      COALESCE((SELECT url FROM public.product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.display_order ASC LIMIT 1), '') AS product_image
    FROM public.cart_items ci JOIN public.products p ON p.id = ci.product_id JOIN public.product_variants pv ON pv.id = ci.variant_id WHERE ci.cart_id = v_cart_id
  LOOP
    v_unit_price := COALESCE(v_item.variant_price_override, v_item.product_sale_price, v_item.product_price);
    v_line_total := v_unit_price * v_item.quantity;
    INSERT INTO public.order_items (order_id, product_id, variant_id, product_name, product_image, size, color, quantity, unit_price, total_price)
    VALUES (v_order_id, v_item.product_id, v_item.variant_id, v_item.product_name, v_item.product_image, v_item.variant_size, v_item.variant_color, v_item.quantity, v_unit_price, v_line_total);
    UPDATE public.product_variants SET stock = stock - v_item.quantity WHERE id = v_item.variant_id;
    UPDATE public.products SET sold_count = sold_count + v_item.quantity WHERE id = v_item.product_id;
  END LOOP;
  INSERT INTO public.order_status_history (order_id, status, note, changed_by) VALUES (v_order_id, 'Pending', 'Order placed via Cash on Delivery.', v_user_id);
  IF v_coupon_id IS NOT NULL THEN INSERT INTO public.coupon_usages (coupon_id, user_id, order_id) VALUES (v_coupon_id, v_user_id, v_order_id); UPDATE public.coupons SET used_count = used_count + 1 WHERE id = v_coupon_id; END IF;
  DELETE FROM public.cart_items WHERE cart_id = v_cart_id;
  RETURN jsonb_build_object('order_id', v_order_id, 'order_number', v_order_number, 'total_amount', v_total, 'estimated_delivery', v_estimated_delivery);
END; $$;`;
                  await navigator.clipboard.writeText(fixSql);
                  setCopiedOrderRpcSql(true);
                  toast.success('SQL copied to clipboard');
                  setTimeout(() => setCopiedOrderRpcSql(false), 2500);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-stone-300 rounded-md font-medium text-stone-800 hover:bg-stone-50"
              >
                {copiedOrderRpcSql ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedOrderRpcSql ? 'Copied SQL Fix' : 'Copy SQL Fix'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
