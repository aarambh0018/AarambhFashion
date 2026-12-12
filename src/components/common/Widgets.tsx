import { useState, useEffect } from 'react';
import { MessageCircle } from 'lucide-react';
import { useSiteSettings } from '../../hooks/useStoreData';

export function WhatsAppFloat() {
  const { data: settings } = useSiteSettings();
  const phone = (settings?.whatsapp_number || '919876543210').replace(/\D/g, '');
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(
    'Hi Aarambh Fashion! I have a question about a product.'
  )}`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex items-center gap-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white px-4 py-3 rounded-full shadow-lg transition transform hover:scale-105"
    >
      <MessageCircle className="w-5 h-5" />
      <span className="hidden sm:inline text-sm font-medium">Chat on WhatsApp</span>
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
    <div className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-50 bg-stone-900 text-white p-4 rounded-xl shadow-2xl flex flex-col sm:flex-row items-start sm:items-center gap-3 text-xs">
      <p className="text-stone-200 leading-relaxed">
        We use essential cookies &amp; local storage to keep your cart and preferences saved.
      </p>
      <button
        type="button"
        onClick={accept}
        className="shrink-0 bg-white text-stone-900 font-semibold px-3.5 py-1.5 rounded-lg hover:bg-stone-100"
      >
        Got it
      </button>
    </div>
  );
}
