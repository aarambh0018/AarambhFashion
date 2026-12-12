import { useState, useEffect } from 'react';
import { MessageCircle } from 'lucide-react';
import { useSiteSettings } from '../../hooks/useStoreData';

export function WhatsAppFloat() {
  const { data: settings } = useSiteSettings();
  const phone = (settings?.whatsapp_number || '919408682274').replace(/\D/g, '');
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(
    'Hi Aarambh Fashion! I would like to know more about your collection.'
  )}`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp Me"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 bg-[#1B5E3A] hover:bg-[#154A2E] text-white px-4 py-2.5 rounded-full shadow-lg border border-white/15 transition duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
    >
      <MessageCircle className="w-4 h-4 shrink-0" />
      <span className="text-xs sm:text-sm font-medium tracking-wide">WhatsApp Me</span>
    </a>
  );
}

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const accepted = localStorage.getItem('aarambh-cookie-consent');
    if (!accepted) setVisible(true);
  }, []);

  if (!visible) return null;

  const accept = () => {
    localStorage.setItem('aarambh-cookie-consent', 'true');
    setVisible(false);
  };

  return (
    <div className="fixed bottom-5 left-5 right-5 sm:right-auto sm:max-w-sm z-40 bg-stone-900/95 backdrop-blur-sm text-white px-4 py-3.5 rounded-xl shadow-xl border border-stone-800 flex items-center justify-between gap-3 text-xs">
      <p className="text-stone-200 leading-relaxed">
        We use essential storage to keep your shopping bag and preferences saved.
      </p>
      <button
        type="button"
        onClick={accept}
        className="shrink-0 bg-white text-stone-900 font-semibold px-3 py-1.5 rounded-lg hover:bg-stone-100 transition whitespace-nowrap"
      >
        Got it
      </button>
    </div>
  );
}
