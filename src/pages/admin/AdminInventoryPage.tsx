import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { ProductVariant } from '../../types/database';
import { SEO } from '../../components/common/SEO';

interface VariantRow extends ProductVariant {
  product?: { name: string; sku: string | null; low_stock_threshold: number };
}

export function AdminInventoryPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all');
  const [editingStock, setEditingStock] = useState<Record<string, number>>({});

  const { data: variants = [], isLoading } = useQuery({
    queryKey: ['admin-inventory'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('product_variants')
        .select('*, product:products(name, sku, low_stock_threshold)')
        .order('stock', { ascending: true });
      if (error) throw error;
      return (data || []) as unknown as VariantRow[];
    },
  });

  const filtered = variants.filter((v) => {
    const thresh = v.product?.low_stock_threshold ?? 5;
    if (filter === 'out') return v.stock === 0;
    if (filter === 'low') return v.stock > 0 && v.stock <= thresh;
    return true;
  });

  const handleSaveStock = async (variantId: string) => {
    const newStock = editingStock[variantId];
    if (newStock === undefined || newStock < 0) return;
    const { error } = await supabase
      .from('product_variants')
      .update({ stock: newStock })
      .eq('id', variantId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Stock updated');
    queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard-products'] });
    queryClient.invalidateQueries({ queryKey: ['admin-products'] });
  };

  return (
    <div className="space-y-6">
      <SEO title="Inventory | Admin" />
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="font-serif text-2xl font-bold text-stone-900">Inventory Management</h1>
        <div className="flex gap-2">
          {(['all', 'low', 'out'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize ${
                filter === f
                  ? 'bg-accent text-white'
                  : 'bg-white border border-stone-300 text-stone-700'
              }`}
            >
              {f === 'all' ? 'All Variants' : f === 'low' ? 'Low Stock' : 'Out of Stock'}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Size / Color</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3 text-right">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {isLoading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-stone-500">Loading...</td></tr>
            ) : (
              filtered.map((v) => {
                const val = editingStock[v.id] ?? v.stock;
                return (
                  <tr key={v.id}>
                    <td className="px-4 py-3 font-medium text-stone-900">{v.product?.name}</td>
                    <td className="px-4 py-3 text-xs text-stone-500">{v.sku || v.product?.sku}</td>
                    <td className="px-4 py-3 text-xs">{v.size} / {v.color}</td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={0}
                        value={val}
                        onChange={(e) =>
                          setEditingStock({ ...editingStock, [v.id]: Number(e.target.value) })
                        }
                        className="w-20 px-2 py-1 border border-stone-300 rounded text-sm"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleSaveStock(v.id)}
                        className="px-3 py-1 bg-stone-900 text-white rounded text-xs font-medium"
                      >
                        Save
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
