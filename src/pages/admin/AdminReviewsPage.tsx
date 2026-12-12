import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Trash2, Star } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { formatDateIN } from '../../lib/constants';
import { Review } from '../../types/database';
import { SEO } from '../../components/common/SEO';

export function AdminReviewsPage() {
  const queryClient = useQueryClient();

  const { data: reviews = [] } = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: async () => {
      const { data } = await supabase
        .from('reviews')
        .select('*, profile:profiles(full_name), product:products(name, slug)')
        .order('created_at', { ascending: false });
      return (data || []) as unknown as Review[];
    },
  });

  return (
    <div className="space-y-6">
      <SEO title="Reviews Moderation | Admin" />
      <h1 className="font-serif text-2xl font-bold text-stone-900">Reviews Moderation</h1>

      <div className="space-y-3">
        {reviews.length === 0 ? (
          <p className="text-sm text-stone-500">No customer reviews submitted yet.</p>
        ) : (
          reviews.map((r) => (
            <div key={r.id} className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col sm:flex-row justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{r.product?.name}</span>
                  <span className="flex items-center gap-0.5 text-xs text-amber-600 font-semibold">
                    {r.rating} <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  </span>
                  <span className={`text-[11px] px-2 py-0.5 rounded-full ${r.is_approved ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                    {r.is_approved ? 'Approved' : 'Pending'}
                  </span>
                </div>
                {r.title && <p className="font-medium text-sm mt-1">{r.title}</p>}
                <p className="text-sm text-stone-600 mt-1">{r.comment}</p>
                <p className="text-xs text-stone-400 mt-2">
                  By {r.profile?.full_name || 'Customer'} • {formatDateIN(r.created_at)}
                </p>
              </div>
              <div className="flex items-start gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from('reviews').update({ is_approved: !r.is_approved }).eq('id', r.id);
                    toast.success(r.is_approved ? 'Review hidden' : 'Review approved');
                    queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-stone-900 text-white rounded-lg text-xs"
                >
                  <Check className="w-3.5 h-3.5" /> {r.is_approved ? 'Unpublish' : 'Approve'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from('reviews').delete().eq('id', r.id);
                    toast.success('Review deleted');
                    queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
                  }}
                  className="p-1.5 border border-red-200 text-red-600 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
