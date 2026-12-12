import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SEO } from '../../components/common/SEO';

export function VerifySuccessPage() {
  const { refreshProfile } = useAuth();

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 bg-white">
      <SEO title="Email Verified" />
      <div className="w-full max-w-md border border-stone-200 rounded-xl p-8 text-center shadow-sm">
        <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h1 className="font-serif text-2xl font-semibold text-stone-900">Email Verified!</h1>
        <p className="text-sm text-stone-600 mt-2">
          Your Aarambh Fashion account is now active. You can add items to your cart and place Cash on Delivery orders.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Link
            to="/shop"
            className="w-full bg-accent hover:bg-accent-hover text-white font-medium py-2.5 rounded-lg transition"
          >
            Start Shopping
          </Link>
          <Link
            to="/account"
            className="w-full border border-stone-300 hover:bg-stone-50 text-stone-700 font-medium py-2.5 rounded-lg transition"
          >
            Go to My Account
          </Link>
        </div>
      </div>
    </div>
  );
}
