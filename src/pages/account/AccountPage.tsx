import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  User,
  Package,
  MapPin,
  Heart,
  KeyRound,
  Trash2,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatINR, formatDateIN, formatDateTimeIN, ORDER_STATUS_FLOW } from '../../lib/constants';
import { ASSETS, resolveImageUrl } from '../../lib/assets';
import { Address, Order, WishlistItem } from '../../types/database';
import { ProductCard } from '../../components/product/ProductCard';
import { SEO } from '../../components/common/SEO';

export function AccountPage() {
  const { user, profile, refreshProfile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'orders';
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  const { data: orders = [], isLoading: loadingOrders } = useQuery({
    queryKey: ['my-orders', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(*), order_status_history(*)')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as Order[];
    },
  });

  const { data: addresses = [] } = useQuery({
    queryKey: ['addresses', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', user!.id)
        .order('is_default', { ascending: false });
      return (data || []) as Address[];
    },
  });

  const { data: wishlist = [] } = useQuery({
    queryKey: ['my-wishlist', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('wishlists')
        .select('*, product:products(*, product_images(*), product_variants(*))')
        .eq('user_id', user!.id);
      return (data || []) as unknown as WishlistItem[];
    },
  });

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName.trim(), phone: phone.trim() })
      .eq('id', user.id);
    setSavingProfile(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await refreshProfile();
    toast.success('Profile updated');
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!confirm('Are you sure you want to cancel this order?')) return;
    const { error } = await supabase.rpc('cancel_order_customer', {
      p_order_id: orderId,
      p_reason: 'Cancelled by customer',
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Order cancelled and stock restored.');
    queryClient.invalidateQueries({ queryKey: ['my-orders', user?.id] });
    setSelectedOrder(null);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Password updated successfully');
    setNewPassword('');
  };

  const tabs = [
    { key: 'orders', label: 'Orders', icon: <Package className="w-4 h-4" /> },
    { key: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
    { key: 'addresses', label: 'Addresses', icon: <MapPin className="w-4 h-4" /> },
    { key: 'wishlist', label: 'Wishlist', icon: <Heart className="w-4 h-4" /> },
    { key: 'security', label: 'Password', icon: <KeyRound className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <SEO title="My Account" />
      <h1 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 mb-6">
        My Account
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Tabs */}
        <aside className="flex lg:flex-col gap-2 overflow-x-auto pb-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setSearchParams({ tab: t.key });
                setSelectedOrder(null);
              }}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition ${
                activeTab === t.key
                  ? 'bg-accent text-white'
                  : 'bg-stone-50 text-stone-700 hover:bg-stone-100'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </aside>

        {/* Tab Content */}
        <div className="lg:col-span-3">
          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              {selectedOrder ? (
                <div className="border border-stone-200 rounded-xl p-6 space-y-6">
                  <div className="flex items-center justify-between flex-wrap gap-3 pb-4 border-b border-stone-200">
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(null)}
                        className="text-xs text-accent hover:underline mb-1"
                      >
                        ← Back to Orders
                      </button>
                      <h2 className="font-serif text-xl font-bold">{selectedOrder.order_number}</h2>
                      <p className="text-xs text-stone-500">
                        Placed on {formatDateTimeIN(selectedOrder.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-800">
                        {selectedOrder.status}
                      </span>
                      {['Pending', 'Confirmed'].includes(selectedOrder.status) && (
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(selectedOrder.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 border border-red-300 text-red-600 rounded-lg text-xs font-medium hover:bg-red-50"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Cancel Order
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Status Timeline */}
                  {selectedOrder.status !== 'Cancelled' && selectedOrder.status !== 'Returned' && (
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 py-2">
                      {ORDER_STATUS_FLOW.map((step, idx) => {
                        const currentIdx = ORDER_STATUS_FLOW.indexOf(selectedOrder.status);
                        const done = idx <= currentIdx;
                        return (
                          <div key={step} className="text-center">
                            <div
                              className={`w-6 h-6 mx-auto rounded-full flex items-center justify-center text-xs ${
                                done ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-500'
                              }`}
                            >
                              {done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                            </div>
                            <p className={`text-[11px] mt-1 ${done ? 'font-medium text-stone-900' : 'text-stone-400'}`}>
                              {step}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Items */}
                  <div className="space-y-3">
                    <h3 className="font-semibold text-sm">Items Ordered</h3>
                    {selectedOrder.order_items?.map((oi) => (
                      <div key={oi.id} className="flex items-center gap-3 p-3 bg-stone-50 rounded-lg">
                        {oi.product_image && (
                          <img
                            src={resolveImageUrl(oi.product_image, ASSETS.womenChanderiKurta)}
                            alt={oi.product_name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-14 object-cover rounded"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-stone-900 truncate">{oi.product_name}</p>
                          <p className="text-xs text-stone-500">
                            {oi.size} / {oi.color} × {oi.quantity}
                          </p>
                        </div>
                        <span className="text-sm font-semibold">{formatINR(oi.total_price)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Address & Totals */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-stone-200 text-sm">
                    <div>
                      <h3 className="font-semibold mb-1">Delivery Address</h3>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        {selectedOrder.shipping_address.full_name} (+91 {selectedOrder.shipping_address.phone})
                        <br />
                        {selectedOrder.shipping_address.address_line1}
                        <br />
                        {selectedOrder.shipping_address.city}, {selectedOrder.shipping_address.state} -{' '}
                        {selectedOrder.shipping_address.pin_code}
                      </p>
                    </div>
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(selectedOrder.subtotal)}</span></div>
                      {selectedOrder.discount_amount > 0 && (
                        <div className="flex justify-between text-emerald-700"><span>Discount</span><span>-{formatINR(selectedOrder.discount_amount)}</span></div>
                      )}
                      <div className="flex justify-between"><span>Delivery</span><span>{formatINR(selectedOrder.delivery_charge)}</span></div>
                      <div className="flex justify-between font-bold text-sm pt-2 border-t">
                        <span>Total ({selectedOrder.payment_status})</span>
                        <span>{formatINR(selectedOrder.total_amount)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : loadingOrders ? (
                <p className="text-sm text-stone-500">Loading orders...</p>
              ) : orders.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-stone-200 rounded-xl">
                  <p className="text-stone-600">You haven&apos;t placed any orders yet.</p>
                  <Link to="/shop" className="inline-block mt-3 text-sm text-accent font-medium underline">
                    Start Shopping
                  </Link>
                </div>
              ) : (
                orders.map((o) => (
                  <div
                    key={o.id}
                    className="border border-stone-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-stone-300 transition"
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-stone-900">{o.order_number}</span>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-stone-100 font-medium">
                          {o.status}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-1">
                        {formatDateIN(o.created_at)} • {o.order_items?.length || 0} item(s) • {o.payment_status}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-bold text-stone-900">{formatINR(o.total_amount)}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(o)}
                        className="px-4 py-1.5 border border-stone-300 rounded-lg text-xs font-medium hover:border-accent hover:text-accent"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="border border-stone-200 rounded-xl p-6 max-w-lg space-y-4">
              <h2 className="font-semibold text-lg">Personal Information</h2>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Email</label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="w-full px-3 py-2 bg-stone-100 border border-stone-200 rounded-lg text-sm text-stone-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Phone (+91)</label>
                <input
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-2.5 bg-accent text-white text-sm font-medium rounded-lg"
              >
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          )}

          {/* ADDRESSES TAB */}
          {activeTab === 'addresses' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-lg">Saved Addresses</h2>
                <Link to="/checkout" className="text-sm text-accent hover:underline">
                  + Add at Checkout
                </Link>
              </div>
              {addresses.length === 0 ? (
                <p className="text-sm text-stone-500">No saved addresses yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {addresses.map((a) => (
                    <div key={a.id} className="border border-stone-200 rounded-xl p-4 text-sm">
                      <div className="flex justify-between items-start">
                        <span className="font-semibold">{a.full_name}</span>
                        <span className="text-xs px-2 py-0.5 bg-stone-100 rounded">{a.address_type}</span>
                      </div>
                      <p className="text-xs text-stone-600 mt-2">
                        {a.address_line1}, {a.city}, {a.state} - {a.pin_code}
                      </p>
                      <p className="text-xs text-stone-600 mt-1">Phone: +91 {a.phone}</p>
                      <div className="flex items-center gap-4 mt-3 pt-3 border-t border-stone-100 text-xs">
                        {!a.is_default && (
                          <button
                            type="button"
                            onClick={async () => {
                              await supabase
                                .from('addresses')
                                .update({ is_default: true })
                                .eq('id', a.id);
                              queryClient.invalidateQueries({ queryKey: ['addresses', user?.id] });
                            }}
                            className="text-accent hover:underline"
                          >
                            Set Default
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await supabase.from('addresses').delete().eq('id', a.id);
                            queryClient.invalidateQueries({ queryKey: ['addresses', user?.id] });
                          }}
                          className="text-red-600 inline-flex items-center gap-1 hover:underline"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* WISHLIST TAB */}
          {activeTab === 'wishlist' && (
            <div>
              <h2 className="font-semibold text-lg mb-4">My Wishlist</h2>
              {wishlist.length === 0 ? (
                <p className="text-sm text-stone-500">Your wishlist is empty.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {wishlist.map((w) =>
                    w.product ? <ProductCard key={w.id} product={w.product} /> : null
                  )}
                </div>
              )}
            </div>
          )}

          {/* PASSWORD TAB */}
          {activeTab === 'security' && (
            <form onSubmit={handleChangePassword} className="border border-stone-200 rounded-xl p-6 max-w-md space-y-4">
              <h2 className="font-semibold text-lg">Change Password</h2>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">New Password</label>
                <input
                  type="password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 bg-accent text-white text-sm font-medium rounded-lg"
              >
                Update Password
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
