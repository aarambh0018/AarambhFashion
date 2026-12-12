import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { formatDateIN } from '../../lib/constants';
import { Profile } from '../../types/database';
import { SEO } from '../../components/common/SEO';

export function AdminCustomersPage() {
  const queryClient = useQueryClient();

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      return (data || []) as Profile[];
    },
  });

  const toggleBlock = async (p: Profile) => {
    const { error } = await supabase
      .from('profiles')
      .update({ is_blocked: !p.is_blocked })
      .eq('id', p.id);
    if (error) toast.error(error.message);
    else {
      toast.success(p.is_blocked ? 'Customer unblocked' : 'Customer blocked');
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
    }
  };

  return (
    <div className="space-y-6">
      <SEO title="Customers | Admin" />
      <h1 className="font-serif text-2xl font-bold text-stone-900">Customers ({customers.length})</h1>

      <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-stone-50 border-b text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {isLoading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-stone-500">Loading...</td></tr>
            ) : (
              customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium">{c.full_name || '-'}</td>
                  <td className="px-4 py-3 text-xs text-stone-600">{c.email}</td>
                  <td className="px-4 py-3 text-xs">{c.phone || '-'}</td>
                  <td className="px-4 py-3 text-xs uppercase font-semibold">{c.role}</td>
                  <td className="px-4 py-3 text-xs text-stone-500">{formatDateIN(c.created_at)}</td>
                  <td className="px-4 py-3 text-right">
                    {c.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => toggleBlock(c)}
                        className={`px-3 py-1 rounded text-xs font-medium ${
                          c.is_blocked
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {c.is_blocked ? 'Blocked (Unblock)' : 'Active (Block)'}
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
