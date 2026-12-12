import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { compressImageToWebP } from '../../lib/imageCompressor';
import { useSiteSettings } from '../../hooks/useStoreData';
import { Banner, HomepageSectionConfig } from '../../types/database';
import { ASSETS, resolveImageUrl } from '../../lib/assets';
import { SEO } from '../../components/common/SEO';

export function AdminBannersPage() {
  const queryClient = useQueryClient();
  const { data: settings } = useSiteSettings();

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [buttonText, setButtonText] = useState('Shop Now');
  const [buttonLink, setButtonLink] = useState('/shop');
  const [imageDesktop, setImageDesktop] = useState('');
  const [imageMobile, setImageMobile] = useState('');

  const [announcementText, setAnnouncementText] = useState('');
  const [announcementActive, setAnnouncementActive] = useState(true);
  const [sections, setSections] = useState<HomepageSectionConfig[]>([]);

  useEffect(() => {
    if (settings) {
      setAnnouncementText(settings.announcement_text || '');
      setAnnouncementActive(settings.announcement_active);
      setSections(settings.homepage_sections || []);
    }
  }, [settings]);

  const { data: banners = [] } = useQuery({
    queryKey: ['admin-banners'],
    queryFn: async () => {
      const { data } = await supabase.from('banners').select('*').order('display_order');
      return (data || []) as Banner[];
    },
  });

  const handleUploadBanner = async (file: File, target: 'desktop' | 'mobile') => {
    const webp = await compressImageToWebP(file, 1600, 0.85);
    const path = `banners/${Date.now()}-${target}.webp`;
    const { error } = await supabase.storage.from('banners').upload(path, webp);
    if (error) {
      toast.error(error.message);
      return;
    }
    const { data } = supabase.storage.from('banners').getPublicUrl(path);
    if (target === 'desktop') setImageDesktop(data.publicUrl);
    else setImageMobile(data.publicUrl);
    toast.success('Banner image uploaded');
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageDesktop) {
      toast.error('Desktop image URL is required');
      return;
    }
    const { error } = await supabase.from('banners').insert({
      title,
      subtitle,
      button_text: buttonText,
      button_link: buttonLink,
      image_desktop: imageDesktop,
      image_mobile: imageMobile || imageDesktop,
      display_order: banners.length + 1,
      is_active: true,
    });
    if (error) toast.error(error.message);
    else {
      toast.success('Banner added');
      setTitle('');
      setSubtitle('');
      setImageDesktop('');
      setImageMobile('');
      queryClient.invalidateQueries({ queryKey: ['admin-banners'] });
    }
  };

  const handleSaveCms = async () => {
    const { error } = await supabase
      .from('site_settings')
      .update({
        announcement_text: announcementText,
        announcement_active: announcementActive,
        homepage_sections: sections,
      })
      .eq('id', 1);
    if (error) toast.error(error.message);
    else {
      toast.success('Homepage CMS updated');
      queryClient.invalidateQueries({ queryKey: ['site_settings'] });
    }
  };

  return (
    <div className="space-y-8">
      <SEO title="Banners & Homepage CMS | Admin" />
      <h1 className="font-serif text-2xl font-bold text-stone-900">Banners &amp; Homepage CMS</h1>

      {/* Announcement & Sections */}
      <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-5 text-sm">
        <h2 className="font-semibold text-lg">Announcement Bar &amp; Section Visibility</h2>
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <input
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
            placeholder="Top announcement text..."
            className="flex-1 w-full px-3 py-2 border rounded-lg"
          />
          <label className="flex items-center gap-2 shrink-0">
            <input
              type="checkbox"
              checked={announcementActive}
              onChange={(e) => setAnnouncementActive(e.target.checked)}
            />
            Show Bar
          </label>
        </div>

        <div className="space-y-2">
          <p className="font-medium text-stone-700">Homepage Sections</p>
          {sections.map((sec, idx) => (
            <div key={sec.key} className="flex items-center gap-3 p-2.5 bg-stone-50 rounded-lg">
              <input
                type="checkbox"
                checked={sec.visible}
                onChange={(e) => {
                  const next = [...sections];
                  next[idx].visible = e.target.checked;
                  setSections(next);
                }}
              />
              <input
                value={sec.title}
                onChange={(e) => {
                  const next = [...sections];
                  next[idx].title = e.target.value;
                  setSections(next);
                }}
                className="flex-1 px-2.5 py-1 bg-white border rounded text-sm"
              />
              <input
                type="number"
                value={sec.order}
                onChange={(e) => {
                  const next = [...sections];
                  next[idx].order = Number(e.target.value);
                  setSections(next);
                }}
                className="w-16 px-2 py-1 bg-white border rounded text-sm"
                title="Display order"
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={handleSaveCms}
          className="px-5 py-2 bg-accent text-white rounded-lg font-medium"
        >
          Save CMS Settings
        </button>
      </div>

      {/* Add Banner */}
      <form onSubmit={handleAddBanner} className="bg-white border border-stone-200 rounded-xl p-6 space-y-4 text-sm">
        <h2 className="font-semibold text-lg">Add Hero Banner</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input required placeholder="Heading" value={title} onChange={(e) => setTitle(e.target.value)} className="px-3 py-2 border rounded-lg" />
          <input placeholder="Subtitle" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="px-3 py-2 border rounded-lg" />
          <input placeholder="Button Text" value={buttonText} onChange={(e) => setButtonText(e.target.value)} className="px-3 py-2 border rounded-lg" />
          <input placeholder="Button Link (e.g. /shop)" value={buttonLink} onChange={(e) => setButtonLink(e.target.value)} className="px-3 py-2 border rounded-lg" />
          <div className="flex gap-2">
            <input required placeholder="Desktop Image URL" value={imageDesktop} onChange={(e) => setImageDesktop(e.target.value)} className="flex-1 px-3 py-2 border rounded-lg" />
            <label className="px-3 py-2 bg-stone-900 text-white rounded-lg cursor-pointer inline-flex items-center gap-1 text-xs">
              <Upload className="w-3.5 h-3.5" />
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleUploadBanner(e.target.files[0], 'desktop')} />
            </label>
          </div>
          <div className="flex gap-2">
            <input placeholder="Mobile Image URL (optional)" value={imageMobile} onChange={(e) => setImageMobile(e.target.value)} className="flex-1 px-3 py-2 border rounded-lg" />
            <label className="px-3 py-2 bg-stone-900 text-white rounded-lg cursor-pointer inline-flex items-center gap-1 text-xs">
              <Upload className="w-3.5 h-3.5" />
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleUploadBanner(e.target.files[0], 'mobile')} />
            </label>
          </div>
        </div>
        <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2 bg-accent text-white rounded-lg font-medium">
          <Plus className="w-4 h-4" /> Add Banner
        </button>
      </form>

      {/* Banner List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {banners.map((b) => (
          <div key={b.id} className="bg-white border border-stone-200 rounded-xl overflow-hidden">
            <img
              src={resolveImageUrl(b.image_desktop, ASSETS.heroFestiveEthnic)}
              alt={b.title}
              referrerPolicy="no-referrer"
              className="w-full h-40 object-cover"
            />
            <div className="p-4 flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm">{b.title}</p>
                <p className="text-xs text-stone-500">{b.button_link}</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from('banners').update({ is_active: !b.is_active }).eq('id', b.id);
                    queryClient.invalidateQueries({ queryKey: ['admin-banners'] });
                  }}
                  className={`text-xs px-2.5 py-1 rounded ${
                    b.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'
                  }`}
                >
                  {b.is_active ? 'Active' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from('banners').delete().eq('id', b.id);
                    queryClient.invalidateQueries({ queryKey: ['admin-banners'] });
                  }}
                  className="text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
