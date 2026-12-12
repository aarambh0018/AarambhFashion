import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Copy,
  Download,
  Upload,
  X,
  Star,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { compressImageToWebP } from '../../lib/imageCompressor';
import { formatINR, slugify } from '../../lib/constants';
import { ASSETS, resolveImageUrl } from '../../lib/assets';
import { Category, Product } from '../../types/database';
import { SEO } from '../../components/common/SEO';

interface ImageDraft {
  id?: string;
  url: string;
  is_primary: boolean;
}

interface VariantDraft {
  id?: string;
  size: string;
  color: string;
  stock: number;
  sku: string;
}

export function AdminProductsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brand, setBrand] = useState('Aarambh');
  const [price, setPrice] = useState(1999);
  const [salePrice, setSalePrice] = useState<string>('');
  const [sku, setSku] = useState('');
  const [fabric, setFabric] = useState('');
  const [care, setCare] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [images, setImages] = useState<ImageDraft[]>([]);
  const [variants, setVariants] = useState<VariantDraft[]>([
    { size: 'M', color: 'Maroon', stock: 10, sku: '' },
  ]);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*, category:categories!products_category_id_fkey(*), product_images(*), product_variants(*)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as Product[];
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['admin-categories-list'],
    queryFn: async () => {
      const { data } = await supabase.from('categories').select('*').order('name');
      return (data || []) as Category[];
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
    );
  }, [products, search]);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setSlug('');
    setDescription('');
    setCategoryId(categories[0]?.id || '');
    setBrand('Aarambh');
    setPrice(1999);
    setSalePrice('');
    setSku('');
    setFabric('');
    setCare('');
    setIsActive(true);
    setIsFeatured(false);
    setIsNewArrival(true);
    setIsBestSeller(false);
    setImages([]);
    setVariants([{ size: 'M', color: 'Maroon', stock: 10, sku: '' }]);
    setModalOpen(true);
  };

  const openEdit = (p: Product, duplicate = false) => {
    setEditingId(duplicate ? null : p.id);
    setName(duplicate ? `${p.name} (Copy)` : p.name);
    setSlug(duplicate ? `${p.slug}-copy-${Date.now().toString().slice(-4)}` : p.slug);
    setDescription(p.description);
    setCategoryId(p.category_id || '');
    setBrand(p.brand);
    setPrice(p.price);
    setSalePrice(p.sale_price ? String(p.sale_price) : '');
    setSku(duplicate ? `${p.sku || 'SKU'}-COPY` : p.sku || '');
    setFabric(p.fabric || '');
    setCare(p.care_instructions || '');
    setIsActive(p.is_active);
    setIsFeatured(p.is_featured);
    setIsNewArrival(p.is_new_arrival);
    setIsBestSeller(p.is_best_seller);
    setImages(
      (p.product_images || [])
        .sort((a, b) => a.display_order - b.display_order)
        .map((img) => ({ id: duplicate ? undefined : img.id, url: img.url, is_primary: img.is_primary }))
    );
    setVariants(
      (p.product_variants || []).map((v) => ({
        id: duplicate ? undefined : v.id,
        size: v.size,
        color: v.color,
        stock: v.stock,
        sku: v.sku || '',
      }))
    );
    setModalOpen(true);
  };

  const handleImageUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingImg(true);
    const uploaded: ImageDraft[] = [];

    for (const file of Array.from(files)) {
      try {
        const webp = await compressImageToWebP(file, 1200, 0.82);
        const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
        const { error } = await supabase.storage.from('product-images').upload(path, webp);
        if (error) {
          toast.error(`Upload failed: ${error.message}`);
          continue;
        }
        const { data: pub } = supabase.storage.from('product-images').getPublicUrl(path);
        uploaded.push({
          url: pub.publicUrl,
          is_primary: images.length === 0 && uploaded.length === 0,
        });
      } catch (err) {
        toast.error(String(err));
      }
    }

    setImages((prev) => [...prev, ...uploaded]);
    setUploadingImg(false);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);

    const sizeOpts = Array.from(new Set(variants.map((v) => v.size.trim()).filter(Boolean)));
    const colorOpts = Array.from(new Set(variants.map((v) => v.color.trim()).filter(Boolean)));

    const payload = {
      name: name.trim(),
      slug: slug.trim() || slugify(name),
      description: description.trim(),
      category_id: categoryId || null,
      brand: brand.trim() || 'Aarambh',
      price: Number(price),
      sale_price: salePrice ? Number(salePrice) : null,
      sku: sku.trim() || null,
      fabric: fabric.trim(),
      care_instructions: care.trim(),
      size_options: sizeOpts,
      color_options: colorOpts,
      is_active: isActive,
      is_featured: isFeatured,
      is_new_arrival: isNewArrival,
      is_best_seller: isBestSeller,
    };

    let productId = editingId;
    if (editingId) {
      const { error } = await supabase.from('products').update(payload).eq('id', editingId);
      if (error) {
        setSaving(false);
        toast.error(error.message);
        return;
      }
    } else {
      const { data, error } = await supabase.from('products').insert(payload).select('id').single();
      if (error) {
        setSaving(false);
        toast.error(error.message);
        return;
      }
      productId = data.id;
    }

    if (productId) {
      // Replace images cleanly
      await supabase.from('product_images').delete().eq('product_id', productId);
      if (images.length > 0) {
        await supabase.from('product_images').insert(
          images.map((img, idx) => ({
            product_id: productId,
            url: img.url,
            alt_text: name.trim(),
            display_order: idx,
            is_primary: img.is_primary,
          }))
        );
      }

      // Sync variants
      await supabase.from('product_variants').delete().eq('product_id', productId);
      if (variants.length > 0) {
        await supabase.from('product_variants').insert(
          variants.map((v) => ({
            product_id: productId,
            size: v.size.trim() || 'Free Size',
            color: v.color.trim() || 'Default',
            stock: Math.max(0, Number(v.stock)),
            sku: v.sku.trim() || null,
          }))
        );
      }
    }

    setSaving(false);
    toast.success(editingId ? 'Product updated' : 'Product created');
    setModalOpen(false);
    queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard-products'] });
    queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this product permanently?')) return;
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) toast.error(error.message);
    else {
      toast.success('Product deleted');
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
    }
  };

  const handleBulkAction = async (action: 'activate' | 'deactivate' | 'delete') => {
    if (selectedIds.length === 0) return;
    if (action === 'delete') {
      if (!confirm(`Delete ${selectedIds.length} products?`)) return;
      await supabase.from('products').delete().in('id', selectedIds);
    } else {
      await supabase
        .from('products')
        .update({ is_active: action === 'activate' })
        .in('id', selectedIds);
    }
    setSelectedIds([]);
    toast.success('Bulk action applied');
    queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard-products'] });
    queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
  };

  const exportCsv = () => {
    const headers = ['Name', 'Slug', 'Brand', 'Price', 'SalePrice', 'SKU', 'Stock', 'Active'];
    const rows = filtered.map((p) => [
      `"${p.name.replace(/"/g, '""')}"`,
      p.slug,
      `"${p.brand}"`,
      p.price,
      p.sale_price || '',
      p.sku || '',
      p.total_stock,
      p.is_active,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aarambh-products-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <SEO title="Products | Admin" />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="font-serif text-2xl font-bold text-stone-900">Products ({filtered.length})</h1>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-stone-300 bg-white rounded-lg text-xs font-medium"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-sm font-medium"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      {/* Search & Bulk Actions */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by name, SKU, brand..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
          />
        </div>
        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-stone-600">{selectedIds.length} selected:</span>
            <button
              type="button"
              onClick={() => handleBulkAction('activate')}
              className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded font-medium"
            >
              Activate
            </button>
            <button
              type="button"
              onClick={() => handleBulkAction('deactivate')}
              className="px-3 py-1.5 bg-amber-50 text-amber-800 rounded font-medium"
            >
              Deactivate
            </button>
            <button
              type="button"
              onClick={() => handleBulkAction('delete')}
              className="px-3 py-1.5 bg-red-50 text-red-700 rounded font-medium"
            >
              Delete
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3 w-8">
                <input
                  type="checkbox"
                  checked={selectedIds.length === filtered.length && filtered.length > 0}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? filtered.map((p) => p.id) : [])
                  }
                />
              </th>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {isLoading ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-stone-500">Loading...</td></tr>
            ) : (
              filtered.map((p) => {
                const img = p.product_images?.find((i) => i.is_primary)?.url || p.product_images?.[0]?.url;
                return (
                  <tr key={p.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p.id)}
                        onChange={(e) =>
                          setSelectedIds(
                            e.target.checked
                              ? [...selectedIds, p.id]
                              : selectedIds.filter((id) => id !== p.id)
                          )
                        }
                      />
                    </td>
                    <td className="px-4 py-3 flex items-center gap-3">
                      {img && (
                        <img
                          src={resolveImageUrl(img, ASSETS.womenChanderiKurta)}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-12 object-cover rounded"
                        />
                      )}
                      <div>
                        <p className="font-medium text-stone-900">{p.name}</p>
                        <p className="text-xs text-stone-500">{p.sku || p.slug}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-600">{p.category?.name || '-'}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold">{formatINR(p.sale_price ?? p.price)}</span>
                      {p.sale_price && (
                        <span className="block text-xs text-stone-400 line-through">
                          {formatINR(p.price)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">{p.total_stock}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          p.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {p.is_active ? 'Active' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        title="Edit"
                        className="p-1.5 text-stone-600 hover:text-accent"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(p, true)}
                        title="Duplicate"
                        className="p-1.5 text-stone-600 hover:text-accent"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        title="Delete"
                        className="p-1.5 text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveProduct}
            className="bg-white rounded-2xl max-w-3xl w-full p-6 sm:p-8 max-h-[92vh] overflow-y-auto space-y-5"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="font-serif text-xl font-bold">
                {editingId ? 'Edit Product' : 'Create Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block font-medium mb-1">Product Name</label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!editingId) setSlug(slugify(e.target.value));
                  }}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Slug</label>
                <input
                  required
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Category</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Brand</label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">MRP (₹)</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Sale Price (₹, optional)</label>
                <input
                  type="number"
                  min={0}
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Fabric / Material</label>
                <input
                  type="text"
                  value={fabric}
                  onChange={(e) => setFabric(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Care Instructions</label>
                <input
                  type="text"
                  value={care}
                  onChange={(e) => setCare(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                />
              </div>
            </div>

            <div className="text-sm">
              <label className="block font-medium mb-1">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg"
              />
            </div>

            {/* Flags */}
            <div className="flex flex-wrap gap-5 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Active</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} /> Featured</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={isNewArrival} onChange={(e) => setIsNewArrival(e.target.checked)} /> New Arrival</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={isBestSeller} onChange={(e) => setIsBestSeller(e.target.checked)} /> Best Seller</label>
            </div>

            {/* Images */}
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Product Images (Auto-compressed to WebP)</span>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-900 text-white rounded-lg text-xs cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> {uploadingImg ? 'Uploading...' : 'Upload Images'}
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files)}
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-3">
                {images.map((img, idx) => (
                  <div key={idx} className="relative w-24 border rounded-lg p-1 bg-stone-50">
                    <img
                      src={resolveImageUrl(img.url, ASSETS.womenChanderiKurta)}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-24 object-cover rounded"
                    />
                    <div className="flex items-center justify-between mt-1 text-[10px]">
                      <button
                        type="button"
                        onClick={() =>
                          setImages(images.map((im, i) => ({ ...im, is_primary: i === idx })))
                        }
                        className={img.is_primary ? 'text-accent font-bold' : 'text-stone-500'}
                        title="Set Primary"
                      >
                        <Star className={`w-3.5 h-3.5 ${img.is_primary ? 'fill-accent' : ''}`} />
                      </button>
                      <div className="flex gap-1">
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const copy = [...images];
                              [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                              setImages(copy);
                            }}
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                        )}
                        {idx < images.length - 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const copy = [...images];
                              [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                              setImages(copy);
                            }}
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setImages(images.filter((_, i) => i !== idx))}
                          className="text-red-600"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Variants */}
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Variants (Size / Color / Stock)</span>
                <button
                  type="button"
                  onClick={() =>
                    setVariants([...variants, { size: 'L', color: 'Default', stock: 10, sku: '' }])
                  }
                  className="text-xs text-accent font-medium hover:underline"
                >
                  + Add Variant
                </button>
              </div>
              <div className="space-y-2">
                {variants.map((v, idx) => (
                  <div key={idx} className="grid grid-cols-4 gap-2 items-center text-xs">
                    <input
                      placeholder="Size (S, M, L)"
                      value={v.size}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].size = e.target.value;
                        setVariants(next);
                      }}
                      className="px-2.5 py-1.5 border rounded"
                    />
                    <input
                      placeholder="Color"
                      value={v.color}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].color = e.target.value;
                        setVariants(next);
                      }}
                      className="px-2.5 py-1.5 border rounded"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Stock"
                      value={v.stock}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].stock = Number(e.target.value);
                        setVariants(next);
                      }}
                      className="px-2.5 py-1.5 border rounded"
                    />
                    <button
                      type="button"
                      onClick={() => setVariants(variants.filter((_, i) => i !== idx))}
                      className="text-red-600 text-left px-2"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 border border-stone-300 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-sm font-medium"
              >
                {saving ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
