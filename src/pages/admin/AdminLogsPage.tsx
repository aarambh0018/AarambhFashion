import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { formatDateTimeIN } from '../../lib/constants';
import { SEO } from '../../components/common/SEO';

interface LogRow {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown>;
  created_at: string;
  admin?: { full_name: string; email: string };
}

export function AdminLogsPage() {
  const { data: logs = [] } = useQuery({
    queryKey: ['admin-logs'],
    queryFn: async () => {
      const { data } = await supabase
        .from('admin_activity_log')
        .select('*, admin:profiles(full_name, email)')
        .order('created_at', { ascending: false })
        .limit(100);
      return (data || []) as unknown as LogRow[];
    },
  });

  return (
    <div className="space-y-6">
      <SEO title="Activity Log | Admin" />
      <h1 className="font-serif text-2xl font-bold text-stone-900">Admin Activity Log</h1>

      <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-stone-50 border-b text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">Admin</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {logs.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-stone-500">No activity logged yet.</td></tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 text-xs text-stone-500">{formatDateTimeIN(l.created_at)}</td>
                  <td className="px-4 py-3 text-xs font-medium">{l.admin?.full_name || l.admin?.email || 'Admin'}</td>
                  <td className="px-4 py-3 text-xs font-semibold">{l.action}</td>
                  <td className="px-4 py-3 text-xs">{l.entity_type}</td>
                  <td className="px-4 py-3 text-xs font-mono text-stone-600">{JSON.stringify(l.details)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
