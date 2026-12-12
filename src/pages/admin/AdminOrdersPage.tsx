import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Download, Printer, X, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import {
  ALL_ORDER_STATUSES,
  formatINR,
  formatDateTimeIN,
} from '../../lib/constants';
import { Order, OrderStatus } from '../../types/database';
import { SEO } from '../../components/common/SEO';

export function AdminOrdersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [newStatus, setNewStatus] = useState<OrderStatus>('Confirmed');
  const [statusNote, setStatusNote] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(*), order_status_history(*), profile:profiles(full_name, email, phone)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as Order[];
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.order_number.toLowerCase().includes(q) ||
        o.shipping_address?.full_name?.toLowerCase().includes(q) ||
        o.shipping_address?.phone?.includes(q) ||
        o.shipping_address?.pin_code?.includes(q)
      );
    });
  }, [orders, statusFilter, search]);

  const openOrder = (o: Order) => {
    setSelectedOrder(o);
    setNewStatus(o.status);
    setStatusNote('');
    setAdminNotes(o.admin_notes || '');
  };

  const handleUpdateStatus = async () => {
    if (!selectedOrder) return;
    setUpdating(true);
    const { error } = await supabase.rpc('admin_update_order_status', {
      p_order_id: selectedOrder.id,
      p_status: newStatus,
      p_payment_status: null,
      p_note: statusNote,
    });
    if (!error && adminNotes !== selectedOrder.admin_notes) {
      await supabase
        .from('orders')
        .update({ admin_notes: adminNotes })
        .eq('id', selectedOrder.id);
    }
    setUpdating(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Order ${selectedOrder.order_number} updated to ${newStatus}`);
    queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
    setSelectedOrder(null);
  };

  const handleMarkCodCollected = async () => {
    if (!selectedOrder) return;
    const { error } = await supabase.rpc('admin_update_order_status', {
      p_order_id: selectedOrder.id,
      p_status: selectedOrder.status,
      p_payment_status: 'COD – Collected',
      p_note: 'COD payment marked as collected',
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Payment marked as COD – Collected');
    queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
    setSelectedOrder(null);
  };

  const exportCsv = () => {
    const headers = [
      'Order Number',
      'Date',
      'Customer',
      'Phone',
      'City',
      'PIN',
      'Status',
      'Payment Status',
      'Total INR',
    ];
    const rows = filtered.map((o) => [
      o.order_number,
      new Date(o.created_at).toISOString(),
      `"${o.shipping_address?.full_name || ''}"`,
      o.shipping_address?.phone || '',
      `"${o.shipping_address?.city || ''}"`,
      o.shipping_address?.pin_code || '',
      o.status,
      o.payment_status,
      o.total_amount,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aarambh-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <SEO title="Manage Orders | Admin" />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <h1 className="font-serif text-2xl font-bold text-stone-900">Orders ({filtered.length})</h1>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 border border-stone-300 bg-white rounded-lg text-sm font-medium hover:bg-stone-50"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 no-print">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order #, customer name, phone, or PIN..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
        >
          <option value="ALL">All Statuses</option>
          {ALL_ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto no-print">
        <table className="w-full text-sm text-left">
          <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-stone-500">
                  Loading orders...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-stone-500">
                  No orders found.
                </td>
              </tr>
            ) : (
              filtered.map((o) => (
                <tr key={o.id} className="hover:bg-stone-50">
                  <td className="px-4 py-3 font-semibold text-stone-900">
                    {o.order_number}
                    <span className="block text-[11px] font-normal text-stone-500">
                      {formatDateTimeIN(o.created_at)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {o.shipping_address?.full_name}
                    <span className="block text-xs text-stone-500">
                      +91 {o.shipping_address?.phone}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-600">
                    {o.shipping_address?.city}, {o.shipping_address?.pin_code}
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatINR(o.total_amount)}</td>
                  <td className="px-4 py-3">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-stone-100 text-stone-800">
                      {o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">{o.payment_status}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openOrder(o)}
                      className="text-accent font-medium hover:underline text-xs"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Order Detail / Printable Invoice Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 sm:p-8 max-h-[92vh] overflow-y-auto space-y-6">
            <div className="flex items-start justify-between border-b border-stone-200 pb-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-stone-900">
                  Invoice / Order {selectedOrder.order_number}
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  Placed: {formatDateTimeIN(selectedOrder.created_at)} • {selectedOrder.payment_method} ({selectedOrder.payment_status})
                </p>
              </div>
              <div className="flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-300 rounded-lg text-xs font-medium hover:bg-stone-50"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Invoice
                </button>
                <button type="button" onClick={() => setSelectedOrder(null)}>
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Full Delivery Address */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-stone-50 p-4 rounded-xl text-sm">
              <div>
                <p className="text-xs uppercase font-semibold text-stone-500 mb-1">
                  Ship To ({selectedOrder.shipping_address.address_type})
                </p>
                <p className="font-semibold text-stone-900">
                  {selectedOrder.shipping_address.full_name}
                </p>
                <p className="text-xs text-stone-700 mt-1 leading-relaxed">
                  {selectedOrder.shipping_address.address_line1}
                  {selectedOrder.shipping_address.address_line2
                    ? `, ${selectedOrder.shipping_address.address_line2}`
                    : ''}
                  {selectedOrder.shipping_address.landmark
                    ? ` (Landmark: ${selectedOrder.shipping_address.landmark})`
                    : ''}
                  <br />
                  {selectedOrder.shipping_address.city}, {selectedOrder.shipping_address.state} -{' '}
                  <strong>{selectedOrder.shipping_address.pin_code}</strong>
                </p>
                <p className="text-xs font-medium text-stone-900 mt-1">
                  Phone: +91 {selectedOrder.shipping_address.phone}
                </p>
              </div>
              <div className="text-xs space-y-1">
                <p className="uppercase font-semibold text-stone-500 mb-1">Order Totals</p>
                <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(selectedOrder.subtotal)}</span></div>
                <div className="flex justify-between"><span>Discount</span><span>-{formatINR(selectedOrder.discount_amount)}</span></div>
                <div className="flex justify-between"><span>Delivery</span><span>{formatINR(selectedOrder.delivery_charge)}</span></div>
                <div className="flex justify-between font-bold text-sm pt-2 border-t border-stone-200">
                  <span>Total Payable</span>
                  <span>{formatINR(selectedOrder.total_amount)}</span>
                </div>
                {selectedOrder.notes && (
                  <p className="pt-2 text-amber-800">Customer Note: {selectedOrder.notes}</p>
                )}
              </div>
            </div>

            {/* Order Items */}
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500 text-left">
                  <th className="py-2">Product</th>
                  <th className="py-2">Variant</th>
                  <th className="py-2">Qty</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {selectedOrder.order_items?.map((oi) => (
                  <tr key={oi.id}>
                    <td className="py-2 font-medium text-stone-900">{oi.product_name}</td>
                    <td className="py-2 text-stone-600">{oi.size} / {oi.color}</td>
                    <td className="py-2">{oi.quantity}</td>
                    <td className="py-2 text-right font-semibold">{formatINR(oi.total_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Admin Controls */}
            <div className="border-t border-stone-200 pt-4 space-y-4 no-print">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Update Order Status
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as OrderStatus)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  >
                    {ALL_ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Status Update Note (Visible in Timeline)
                  </label>
                  <input
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="e.g., Dispatched via Delhivery AWB..."
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Internal Admin Notes
                </label>
                <input
                  type="text"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                {selectedOrder.payment_status !== 'COD – Collected' && (
                  <button
                    type="button"
                    onClick={handleMarkCodCollected}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-emerald-600 text-emerald-700 rounded-lg text-xs font-medium hover:bg-emerald-50"
                  >
                    <CheckCircle className="w-4 h-4" /> Mark COD Collected
                  </button>
                )}
                <button
                  type="button"
                  disabled={updating}
                  onClick={handleUpdateStatus}
                  className="ml-auto px-6 py-2 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg"
                >
                  {updating ? 'Saving...' : 'Save Order Update'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
