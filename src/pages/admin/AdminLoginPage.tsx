import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { SEO } from '../../components/common/SEO';

export function AdminLoginPage() {
  const { isAdmin, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [isAdmin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setLoading(false);
      toast.error(error.message);
      return;
    }

    const { data: prof, error: profError } = await supabase
      .from('profiles')
      .select('role, is_blocked')
      .eq('id', data.user.id)
      .maybeSingle();

    setLoading(false);

    if (profError || !prof || prof.role !== 'admin' || prof.is_blocked) {
      await supabase.auth.signOut();
      toast.error(
        profError
          ? `Profile lookup failed: ${profError.message}`
          : 'Access denied. This account does not have administrator privileges.'
      );
      return;
    }

    await refreshProfile();
    toast.success('Signed in to Admin Panel');
    navigate('/admin', { replace: true });
  };

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center px-4">
      <SEO title="Admin Login" />
      <div className="max-w-md w-full bg-white border border-stone-200 rounded-2xl p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-accent-light text-accent rounded-xl flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-stone-900">Admin Access</h1>
          <p className="text-xs text-stone-500 mt-1">Aarambh Fashion Store Management</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Admin Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 border border-stone-300 rounded-lg text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 border border-stone-300 rounded-lg text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent hover:bg-accent-hover text-white font-medium py-2.5 rounded-lg transition disabled:opacity-60"
          >
            {loading ? 'Verifying...' : 'Sign In to Admin'}
          </button>
        </form>
      </div>
    </div>
  );
}
