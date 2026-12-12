import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, Copy, Check, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { SEO } from '../../components/common/SEO';

const PERMISSION_FIX_SQL = `GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT SELECT ON public.categories, public.products, public.product_images, public.product_variants, public.banners, public.site_settings, public.static_pages, public.serviceable_pincodes, public.reviews TO anon;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;`;

export function AdminLoginPage() {
  const { isAdmin, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [permissionHelp, setPermissionHelp] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [isAdmin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setPermissionHelp(false);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setLoading(false);
      toast.error(error.message);
      return;
    }

    // 1. Try direct profiles lookup
    const { data: prof, error: profError } = await supabase
      .from('profiles')
      .select('role, is_blocked')
      .eq('id', data.user.id)
      .maybeSingle();

    let resolvedProf = prof as { role?: string; is_blocked?: boolean } | null;
    let lookupError = profError;

    // 2. Fallback to SECURITY DEFINER RPC if table GRANT is missing
    if (lookupError || !resolvedProf) {
      const { data: rpcProf, error: rpcErr } = await supabase.rpc('get_my_profile');
      if (!rpcErr && rpcProf) {
        resolvedProf = rpcProf as { role?: string; is_blocked?: boolean };
        lookupError = null;
      }
    }

    // 3. Fallback to app_metadata role if profiles table still lacks GRANT
    const isMetadataAdmin = data.user.app_metadata?.role === 'admin';

    setLoading(false);

    if (isMetadataAdmin) {
      await refreshProfile();
      toast.success('Signed in to Admin Panel');
      navigate('/admin', { replace: true });
      return;
    }

    if (lookupError || !resolvedProf || resolvedProf.role !== 'admin' || resolvedProf.is_blocked) {
      await supabase.auth.signOut();
      if (lookupError?.code === '42501' || lookupError?.message?.toLowerCase().includes('permission denied')) {
        setPermissionHelp(true);
        toast.error('Database table permissions need to be granted in Supabase SQL Editor.');
      } else {
        toast.error(
          lookupError
            ? `Profile lookup failed: ${lookupError.message}`
            : 'Access denied. This account does not have administrator privileges.'
        );
      }
      return;
    }

    await refreshProfile();
    toast.success('Signed in to Admin Panel');
    navigate('/admin', { replace: true });
  };

  const handleCopySql = async () => {
    await navigator.clipboard.writeText(PERMISSION_FIX_SQL);
    setCopiedSql(true);
    toast.success('SQL copied to clipboard');
    setTimeout(() => setCopiedSql(false), 2500);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center px-4 py-12">
      <SEO title="Admin Login" />
      <div className="max-w-md w-full bg-white border border-stone-200/90 rounded-2xl p-8 sm:p-10 shadow-sm">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-accent-light text-accent rounded-xl flex items-center justify-center mx-auto mb-4 border border-accent/15">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900">
            Admin Access
          </h1>
          <p className="text-xs text-stone-500 mt-1.5 tracking-wide">
            Aarambh Fashion Store Management
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 bg-[#FAF8F5] border border-stone-300 rounded-lg text-sm focus:outline-none focus:bg-white focus:border-accent"
              />
            </div>
          </div>
          <div>
            <label htmlFor="admin-password" className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 bg-[#FAF8F5] border border-stone-300 rounded-lg text-sm focus:outline-none focus:bg-white focus:border-accent"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent hover:bg-accent-hover text-white font-medium py-3 rounded-lg transition disabled:opacity-60 text-sm tracking-wide"
          >
            {loading ? 'Verifying...' : 'Sign In to Admin'}
          </button>
        </form>

        {permissionHelp && (
          <div className="mt-6 p-4 bg-amber-50/80 border border-amber-200 rounded-xl text-xs text-stone-800 space-y-2.5">
            <p className="font-semibold text-amber-900">
              One-Time Supabase Permission Fix Required
            </p>
            <p className="text-stone-600 leading-relaxed">
              Your Postgres <code className="bg-white px-1 rounded">authenticated</code> role lacks{' '}
              <code className="bg-white px-1 rounded">GRANT</code> access on{' '}
              <code className="bg-white px-1 rounded">public.profiles</code>. Run this in your
              Supabase SQL Editor (or run <code className="bg-white px-1 rounded">004_fix_permissions_and_updates.sql</code>):
            </p>
            <pre className="bg-stone-900 text-stone-100 p-3 rounded-lg overflow-x-auto text-[11px] leading-relaxed font-mono">
              {PERMISSION_FIX_SQL}
            </pre>
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-stone-300 rounded-md font-medium text-stone-800 hover:bg-stone-50"
            >
              {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedSql ? 'Copied SQL' : 'Copy SQL'}
            </button>
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-stone-100 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-accent transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
