import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useSiteSettings } from '../../hooks/useStoreData';
import { ServiceablePincode, StaticPage } from '../../types/database';
import { SEO } from '../../components/common/SEO';

export function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const { data: settings } = useSiteSettings();

  const [storeName, setStoreName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [storeAddress, setStoreAddress] = useState('');
  const [deliveryCharge, setDeliveryCharge] = useState(49);
  const [freeThreshold, setFreeThreshold] = useState(1999);
  const [codFee, setCodFee] = useState(0);
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  // Static Page editor
  const [selectedPageId, setSelectedPageId] = useState('');
  const [pageContent, setPageContent] = useState('');

  // Pincode form
  const [newPin, setNewPin] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newState, setNewState] = useState('');
  const [newDays, setNewDays] = useState('3-5 business days');

  useEffect(() => {
    if (settings) {
      setStoreName(settings.store_name);
      setContactEmail(settings.contact_email);
      setContactPhone(settings.contact_phone);
      setWhatsappNumber(settings.whatsapp_number);
      setStoreAddress(settings.store_address);
      setDeliveryCharge(settings.delivery_charge);
      setFreeThreshold(settings.free_delivery_threshold);
      setCodFee(settings.cod_fee);
      setMaintenanceMode(settings.maintenance_mode);
    }
  }, [settings]);

  const { data: pages = [] } = useQuery({
    queryKey: ['admin-static-pages'],
    queryFn: async () => {
      const { data } = await supabase.from('static_pages').select('*').order('title');
      return (data || []) as StaticPage[];
    },
  });

  const { data: pincodes = [] } = useQuery({
    queryKey: ['admin-pincodes'],
    queryFn: async () => {
      const { data } = await supabase.from('serviceable_pincodes').select('*').order('pin_code');
      return (data || []) as ServiceablePincode[];
    },
  });

  useEffect(() => {
    if (pages.length > 0 && !selectedPageId) {
      setSelectedPageId(pages[0].id);
      setPageContent(pages[0].content);
    }
  }, [pages, selectedPageId]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase
      .from('site_settings')
      .update({
        store_name: storeName,
        contact_email: contactEmail,
        contact_phone: contactPhone,
        whatsapp_number: whatsappNumber,
        store_address: storeAddress,
        delivery_charge: Number(deliveryCharge),
        free_delivery_threshold: Number(freeThreshold),
        cod_fee: Number(codFee),
        maintenance_mode: maintenanceMode,
      })
      .eq('id', 1);
    if (error) toast.error(error.message);
    else {
      toast.success('Store settings saved');
      queryClient.invalidateQueries({ queryKey: ['site_settings'] });
    }
  };

  const handleSavePage = async () => {
    if (!selectedPageId) return;
    const { error } = await supabase
      .from('static_pages')
      .update({ content: pageContent })
      .eq('id', selectedPageId);
    if (error) toast.error(error.message);
    else {
      toast.success('Page content updated');
      queryClient.invalidateQueries({ queryKey: ['admin-static-pages'] });
    }
  };

  const handleAddPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('serviceable_pincodes').insert({
      pin_code: newPin.trim(),
      city: newCity.trim(),
      state: newState.trim(),
      estimated_days: newDays.trim(),
      cod_available: true,
      is_active: true,
    });
    if (error) toast.error(error.message);
    else {
      toast.success('PIN code added');
      setNewPin('');
      setNewCity('');
      setNewState('');
      queryClient.invalidateQueries({ queryKey: ['admin-pincodes'] });
    }
  };

  return (
    <div className="space-y-8">
      <SEO title="Store Settings | Admin" />
      <h1 className="font-serif text-2xl font-bold text-stone-900">Store Settings &amp; Pages</h1>

      {/* Store & Delivery Settings */}
      <form onSubmit={handleSaveSettings} className="bg-white border border-stone-200 rounded-xl p-6 space-y-4 text-sm">
        <h2 className="font-semibold text-lg">General &amp; Delivery Rules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Store Name</label>
            <input value={storeName} onChange={(e) => setStoreName(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Contact Email</label>
            <input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Contact Phone</label>
            <input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">WhatsApp Number (digits only, e.g. 919408682274)</label>
            <input value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Store Address</label>
          <input value={storeAddress} onChange={(e) => setStoreAddress(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Standard Delivery Charge (₹)</label>
            <input type="number" value={deliveryCharge} onChange={(e) => setDeliveryCharge(Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Free Delivery Threshold (₹)</label>
            <input type="number" value={freeThreshold} onChange={(e) => setFreeThreshold(Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Optional COD Fee (₹)</label>
            <input type="number" value={codFee} onChange={(e) => setCodFee(Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg" />
          </div>
        </div>
        <label className="flex items-center gap-2 pt-2">
          <input type="checkbox" checked={maintenanceMode} onChange={(e) => setMaintenanceMode(e.target.checked)} />
          <span className="font-medium text-red-700">Enable Maintenance Mode (hides storefront from customers)</span>
        </label>
        <button type="submit" className="px-6 py-2 bg-accent text-white rounded-lg font-medium">
          Save Store Settings
        </button>
      </form>

      {/* Static Pages Editor */}
      <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4 text-sm">
        <h2 className="font-semibold text-lg">Edit Static Pages</h2>
        <select
          value={selectedPageId}
          onChange={(e) => {
            setSelectedPageId(e.target.value);
            const found = pages.find((p) => p.id === e.target.value);
            setPageContent(found?.content || '');
          }}
          className="px-3 py-2 border rounded-lg"
        >
          {pages.map((p) => (
            <option key={p.id} value={p.id}>{p.title} (/{p.slug})</option>
          ))}
        </select>
        <textarea
          rows={8}
          value={pageContent}
          onChange={(e) => setPageContent(e.target.value)}
          className="w-full px-3 py-2 border rounded-lg font-mono text-xs"
        />
        <button type="button" onClick={handleSavePage} className="px-5 py-2 bg-stone-900 text-white rounded-lg font-medium">
          Save Page Content
        </button>
      </div>

      {/* Serviceable PIN Codes */}
      <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4 text-sm">
        <h2 className="font-semibold text-lg">Serviceable PIN Codes</h2>
        <form onSubmit={handleAddPincode} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          <input required maxLength={6} placeholder="PIN (400001)" value={newPin} onChange={(e) => setNewPin(e.target.value)} className="px-3 py-2 border rounded-lg" />
          <input required placeholder="City" value={newCity} onChange={(e) => setNewCity(e.target.value)} className="px-3 py-2 border rounded-lg" />
          <input required placeholder="State" value={newState} onChange={(e) => setNewState(e.target.value)} className="px-3 py-2 border rounded-lg" />
          <input required placeholder="Est. Days" value={newDays} onChange={(e) => setNewDays(e.target.value)} className="px-3 py-2 border rounded-lg" />
          <button type="submit" className="bg-accent text-white rounded-lg font-medium py-2">Add PIN</button>
        </form>
        <div className="flex flex-wrap gap-2">
          {pincodes.map((pin) => (
            <span key={pin.id} className="inline-flex items-center gap-2 px-3 py-1 bg-stone-100 rounded-full text-xs">
              <strong>{pin.pin_code}</strong> ({pin.city})
              <button
                type="button"
                onClick={async () => {
                  await supabase.from('serviceable_pincodes').delete().eq('id', pin.id);
                  queryClient.invalidateQueries({ queryKey: ['admin-pincodes'] });
                }}
                className="text-red-600 font-bold"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
