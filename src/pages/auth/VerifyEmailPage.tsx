import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { MailCheck, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { SEO } from '../../components/common/SEO';

export function VerifyEmailPage() {
  const { user, isEmailVerified, refreshProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const email = user?.email || (location.state as { email?: string })?.email || '';

  const [cooldown, setCooldown] = useState(0);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (isEmailVerified) {
      navigate('/', { replace: true });
    }
  }, [isEmailVerified, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleResend = async () => {
    if (!email || cooldown > 0) return;
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${window.location.origin}/verify-success` },
    });
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Verification email sent! Please check your inbox and spam folder.');
      setCooldown(60);
    }
  };

  const handleCheckStatus = async () => {
    setChecking(true);
    await refreshProfile();
    setChecking(false);
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 bg-white">
      <SEO title="Verify Your Email" />
      <div className="w-full max-w-md border border-stone-200 rounded-xl p-8 text-center shadow-sm">
        <div className="w-14 h-14 bg-accent-light text-accent rounded-full flex items-center justify-center mx-auto mb-5">
          <MailCheck className="w-7 h-7" />
        </div>
        <h1 className="font-serif text-2xl font-semibold text-stone-900">Check Your Inbox</h1>
        <p className="text-sm text-stone-600 mt-3 leading-relaxed">
          We&apos;ve sent a verification link to{' '}
          <span className="font-medium text-stone-900">{email || 'your email address'}</span>.
          Please verify your email to add items to your cart and place Cash on Delivery orders.
        </p>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0 || !email}
            className="w-full bg-accent hover:bg-accent-hover text-white font-medium py-2.5 rounded-lg transition disabled:opacity-50"
          >
            {cooldown > 0 ? `Resend available in ${cooldown}s` : 'Resend Verification Email'}
          </button>

          <button
            type="button"
            onClick={handleCheckStatus}
            disabled={checking}
            className="w-full border border-stone-300 hover:bg-stone-50 text-stone-700 font-medium py-2.5 rounded-lg transition flex items-center justify-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            I&apos;ve Verified My Email
          </button>
        </div>

        <Link to="/shop" className="inline-block mt-6 text-sm text-stone-500 hover:text-stone-900">
          Continue browsing catalog →
        </Link>
      </div>
    </div>
  );
}
