import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { formatDateTimeIN } from '../../lib/constants';
import { ContactMessage } from '../../types/database';
import { SEO } from '../../components/common/SEO';

export function AdminMessagesPage() {
  const queryClient = useQueryClient();

  const { data: messages = [] } = useQuery({
    queryKey: ['admin-messages'],
    queryFn: async () => {
      const { data } = await supabase
        .from('contact_messages')
        .select('*')
        .order('created_at', { ascending: false });
      return (data || []) as ContactMessage[];
    },
  });

  return (
    <div className="space-y-6">
      <SEO title="Contact Messages | Admin" />
      <h1 className="font-serif text-2xl font-bold text-stone-900">Contact Messages</h1>

      <div className="space-y-3">
        {messages.length === 0 ? (
          <p className="text-sm text-stone-500">No messages yet.</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col sm:flex-row justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{m.subject}</span>
                  <span className={`text-[11px] px-2 py-0.5 rounded-full ${m.status === 'resolved' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                    {m.status}
                  </span>
                </div>
                <p className="text-sm text-stone-700 mt-2">{m.message}</p>
                <p className="text-xs text-stone-500 mt-2">
                  {m.name} ({m.email}{m.phone ? `, ${m.phone}` : ''}) • {formatDateTimeIN(m.created_at)}
                </p>
              </div>
              {m.status !== 'resolved' && (
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from('contact_messages').update({ status: 'resolved' }).eq('id', m.id);
                    toast.success('Marked as resolved');
                    queryClient.invalidateQueries({ queryKey: ['admin-messages'] });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 text-white rounded-lg text-xs font-medium h-fit shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" /> Mark Resolved
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
