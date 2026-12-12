import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { CookieBanner, WhatsAppFloat } from '../common/Widgets';
import { useSiteSettings } from '../../hooks/useStoreData';
import { useAuth } from '../../context/AuthContext';

export function StorefrontLayout() {
  const { data: settings } = useSiteSettings();
  const { isAdmin } = useAuth();

  if (settings?.maintenance_mode && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-xs uppercase tracking-[0.25em] text-accent-gold font-medium mb-3">
          Atelier Refresh
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900">
          Aarambh Fashion
        </h1>
        <p className="mt-3 text-stone-600 max-w-md text-sm leading-relaxed">
          We are currently curating new seasonal weaves and will be back shortly. Thank you for your patience.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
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
