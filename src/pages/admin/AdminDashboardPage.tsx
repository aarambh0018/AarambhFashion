import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingBag,
  Clock,
  Users,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { supabase } from '../../lib/supabase';
import { formatINR, formatDateIN } from '../../lib/constants';
import { Order, Product } from '../../types/database';
import { SEO } from '../../components/common/SEO';

export function AdminDashboardPage() {
  const { data: orders = [] } = useQuery({
    queryKey: ['admin-dashboard-orders'],
    queryFn: async () => {
      const { data } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      return (data || []) as Order[];
    },
  });

  const { data: products = [] } = useQuery({
    queryKey: ['admin-dashboard-products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*, product_variants(id, size, color, stock)')
        .order('sold_count', { ascending: false });
      if (error) throw error;
      return (data || []) as Product[];
    },
  });

  const { data: customerCount = 0 } = useQuery({
    queryKey: ['admin-customer-count'],
    queryFn: async () => {
      const { count } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'customer');
      return count || 0;
    },
  });

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfWeek = startOfToday - 6 * 86400000;
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  const validOrders = orders.filter((o) => o.status !== 'Cancelled' && o.status !== 'Returned');
  const todayRevenue = validOrders
    .filter((o) => new Date(o.created_at).getTime() >= startOfToday)
    .reduce((s, o) => s + Number(o.total_amount), 0);
  const weekRevenue = validOrders
    .filter((o) => new Date(o.created_at).getTime() >= startOfWeek)
    .reduce((s, o) => s + Number(o.total_amount), 0);
  const monthRevenue = validOrders
    .filter((o) => new Date(o.created_at).getTime() >= startOfMonth)
    .reduce((s, o) => s + Number(o.total_amount), 0);

  const pendingCount = orders.filter((o) => o.status === 'Pending').length;
  const lowStockAlerts = products
    .flatMap((p) => {
      const threshold = p.low_stock_threshold ?? 5;
      const variants = p.product_variants || [];

      if (variants.length === 0) {
        const stock = Number(p.total_stock ?? 0);
        if (stock <= threshold) {
          return [{ key: p.id, name: p.name, variantLabel: null as string | null, stock }];
        }
        return [];
      }

      const sumStock = variants.reduce((s, v) => s + Number(v.stock ?? 0), 0);
      if (sumStock <= threshold) {
        return [
          {
            key: p.id,
            name: p.name,
            variantLabel: sumStock === 0 ? 'All variants out of stock' : null,
            stock: sumStock,
          },
        ];
      }

      return variants
        .filter((v) => Number(v.stock ?? 0) <= threshold)
        .map((v) => ({
          key: `${p.id}-${v.id}`,
          name: p.name,
          variantLabel: `${v.size} / ${v.color}`,
          stock: Number(v.stock ?? 0),
        }));
    })
    .sort((a, b) => a.stock - b.stock);

  // Chart data (last 7 days)
  const chartData = Array.from({ length: 7 }).map((_, idx) => {
    const d = new Date(startOfToday - (6 - idx) * 86400000);
    const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    const dayStart = d.getTime();
    const dayEnd = dayStart + 86400000;
    const rev = validOrders
      .filter((o) => {
        const t = new Date(o.created_at).getTime();
        return t >= dayStart && t < dayEnd;
      })
      .reduce((s, o) => s + Number(o.total_amount), 0);
    return { date: label, revenue: rev };
  });

  return (
    <div className="space-y-6">
      <SEO title="Admin Dashboard" />
      <h1 className="font-serif text-2xl font-bold text-stone-900">Dashboard Overview</h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-stone-200">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
            <span>Month Revenue</span>
            <IndianRupee className="w-4 h-4 text-accent" />
          </div>
          <p className="text-2xl font-bold text-stone-900 mt-2">{formatINR(monthRevenue)}</p>
          <p className="text-xs text-stone-500 mt-1">
            Today: {formatINR(todayRevenue)} • 7d: {formatINR(weekRevenue)}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-stone-200">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
            <span>Total Orders</span>
            <ShoppingBag className="w-4 h-4 text-accent" />
          </div>
          <p className="text-2xl font-bold text-stone-900 mt-2">{orders.length}</p>
          <p className="text-xs text-stone-500 mt-1">Active &amp; completed orders</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-stone-200">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
            <span>Pending Confirmation</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-stone-900 mt-2">{pendingCount}</p>
          <Link to="/admin/orders" className="text-xs text-accent hover:underline mt-1 inline-block">
            Review pending orders →
          </Link>
        </div>

        <div className="bg-white p-5 rounded-xl border border-stone-200">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
            <span>Total Customers</span>
            <Users className="w-4 h-4 text-accent" />
          </div>
          <p className="text-2xl font-bold text-stone-900 mt-2">{customerCount}</p>
          <p className="text-xs text-stone-500 mt-1">Registered accounts</p>
        </div>
      </div>

      {/* Revenue Chart + Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-stone-200">
          <h2 className="font-semibold text-stone-900 mb-4">7-Day Revenue Trend</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v: number) => formatINR(v)} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#7C2D12"
                  fill="#FEF2F2"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-stone-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-stone-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" /> Low Stock Alerts ({lowStockAlerts.length})
            </h2>
            <Link to="/admin/inventory" className="text-xs text-accent hover:underline whitespace-nowrap">
              Inventory →
            </Link>
          </div>
          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {lowStockAlerts.length === 0 ? (
              <p className="text-sm text-stone-500">All products are well stocked.</p>
            ) : (
              lowStockAlerts.map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-2 text-sm border-b border-stone-100 pb-2">
                  <div className="min-w-0">
                    <p className="truncate text-stone-800 font-medium">{item.name}</p>
                    {item.variantLabel && (
                      <p className="text-[11px] text-stone-500 truncate">{item.variantLabel}</p>
                    )}
                  </div>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded shrink-0 ${
                      item.stock === 0
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.stock === 0 ? '0 left (Out)' : `${item.stock} left`}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders & Top Selling */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-stone-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-stone-900">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs text-accent hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-3">
            {orders.slice(0, 5).map((o) => (
              <div key={o.id} className="flex items-center justify-between text-sm border-b border-stone-100 pb-2">
                <div>
                  <p className="font-medium text-stone-900">{o.order_number}</p>
                  <p className="text-xs text-stone-500">
                    {o.shipping_address?.full_name} • {formatDateIN(o.created_at)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatINR(o.total_amount)}</p>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-stone-100 text-stone-700">
                    {o.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-stone-200">
          <h2 className="font-semibold text-stone-900 mb-4">Top Selling Products</h2>
          <div className="space-y-3">
            {products.slice(0, 5).map((p) => (
              <div key={p.id} className="flex items-center justify-between text-sm border-b border-stone-100 pb-2">
                <span className="truncate pr-3 text-stone-800">{p.name}</span>
                <span className="text-xs font-semibold text-stone-600 shrink-0">
                  {p.sold_count} sold
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
