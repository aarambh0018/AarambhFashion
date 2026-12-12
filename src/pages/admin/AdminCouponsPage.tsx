import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { formatINR } from '../../lib/constants';
import { Coupon } from '../../types/database';
import { SEO } from '../../components/common/SEO';

export function AdminCouponsPage() {
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'flat'>('percentage');
  const [discountValue, setDiscountValue] = useState(10);
  const [minOrder, setMinOrder] = useState(1999);
  const [maxDiscount, setMaxDiscount] = useState('');
  const [usageLimit, setUsageLimit] = useState('');

  const { data: coupons = [] } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: async () => {
      const { data } = await supabase.from('coupons').select('*').order('created_at', { ascending: false });
      return (data || []) as Coupon[];
    },
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('coupons').insert({
      code: code.trim().toUpperCase(),
      discount_type: discountType,
      discount_value: Number(discountValue),
      min_order_amount: Number(minOrder),
      max_discount: maxDiscount ? Number(maxDiscount) : null,
      usage_limit: usageLimit ? Number(usageLimit) : null,
      is_active: true,
    });
    if (error) toast.error(error.message);
    else {
      toast.success('Coupon created');
      setCode('');
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
    }
  };

  return (
    <div className="space-y-6">
      <SEO title="Coupons | Admin" />
      <h1 className="font-serif text-2xl font-bold text-stone-900">Coupons</h1>

      <form onSubmit={handleCreate} className="bg-white border border-stone-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-sm items-end">
        <div>
          <label className="block text-xs font-medium mb-1">Code</label>
          <input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="FESTIVE15" className="w-full px-3 py-2 border rounded-lg uppercase" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Type</label>
          <select value={discountType} onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'flat')} className="w-full px-3 py-2 border rounded-lg">
            <option value="percentage">Percentage (%)</option>
            <option value="flat">Flat (₹)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Value</label>
          <input required type="number" min={1} value={discountValue} onChange={(e) => setDiscountValue(Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Min Order (₹)</label>
          <input type="number" min={0} value={minOrder} onChange={(e) => setMinOrder(Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Max Discount (₹)</label>
          <input type="number" min={0} value={maxDiscount} onChange={(e) => setMaxDiscount(e.target.value)} placeholder="Optional" className="w-full px-3 py-2 border rounded-lg" />
        </div>
        <button type="submit" className="inline-flex items-center justify-center gap-1 bg-accent text-white py-2 px-4 rounded-lg font-medium">
          <Plus className="w-4 h-4" /> Create
        </button>
      </form>

      <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-stone-50 border-b text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Min Order</th>
              <th className="px-4 py-3">Used</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-bold">{c.code}</td>
                <td className="px-4 py-3">
                  {c.discount_type === 'percentage' ? `${c.discount_value}%` : formatINR(c.discount_value)}
                  {c.max_discount ? ` (max ${formatINR(c.max_discount)})` : ''}
                </td>
                <td className="px-4 py-3">{formatINR(c.min_order_amount)}</td>
                <td className="px-4 py-3 text-xs">{c.used_count}{c.usage_limit ? ` / ${c.usage_limit}` : ''}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from('coupons').update({ is_active: !c.is_active }).eq('id', c.id);
                      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
                    }}
                    className={`text-xs px-2 py-0.5 rounded ${c.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}
                  >
                    {c.is_active ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from('coupons').delete().eq('id', c.id);
                      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
                    }}
                    className="text-red-600"
                  >
                    <Trash2 className="w-4 h-4 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
