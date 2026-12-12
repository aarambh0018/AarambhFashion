import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { WhatsAppFloat, CookieBanner } from '../common/Widgets';
import { useSiteSettings } from '../../hooks/useStoreData';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabase';

export function StorefrontLayout() {
  const { data: settings } = useSiteSettings();
  const { isAdmin } = useAuth();

  if (settings?.maintenance_mode && !isAdmin) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
        <h1 className="font-serif text-3xl font-bold text-stone-900">Aarambh Fashion</h1>
        <p className="mt-3 text-stone-600 max-w-md">
          We are currently refreshing our collection and will be back shortly. Thank you for your patience!
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {!isSupabaseConfigured && (
        <div className="bg-red-600 text-white text-xs text-center py-1.5 px-4">
          Supabase environment variables are not configured. Set <code>VITE_SUPABASE_URL</code> and{' '}
          <code>VITE_SUPABASE_ANON_KEY</code> in <code>.env</code>.
        </div>
      )}
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <WhatsAppFloat />
      <CookieBanner />
    </div>
  );
}
