import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Edit } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { slugify } from '../../lib/constants';
import { Category } from '../../types/database';
import { SEO } from '../../components/common/SEO';

export function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [parentId, setParentId] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);

  const { data: categories = [] } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const { data } = await supabase.from('categories').select('*').order('display_order');
      return (data || []) as Category[];
    },
  });

  const resetForm = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setParentId('');
    setImageUrl('');
    setDisplayOrder(0);
    setIsActive(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: name.trim(),
      slug: slug.trim() || slugify(name),
      parent_id: parentId || null,
      image_url: imageUrl.trim(),
      display_order: Number(displayOrder),
      is_active: isActive,
    };

    const { error } = editing
      ? await supabase.from('categories').update(payload).eq('id', editing.id)
      : await supabase.from('categories').insert(payload);

    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(editing ? 'Category updated' : 'Category created');
    resetForm();
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this category?')) return;
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) toast.error(error.message);
    else {
      toast.success('Category deleted');
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    }
  };

  return (
    <div className="space-y-6">
      <SEO title="Categories | Admin" />
      <h1 className="font-serif text-2xl font-bold text-stone-900">Categories</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleSave} className="bg-white border border-stone-200 rounded-xl p-5 space-y-4 h-fit text-sm">
          <h2 className="font-semibold text-base">{editing ? 'Edit Category' : 'Add Category'}</h2>
          <div>
            <label className="block font-medium mb-1">Name</label>
            <input
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editing) setSlug(slugify(e.target.value));
              }}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Slug</label>
            <input
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Parent Category (Optional)</label>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="">None (Top-level)</option>
              {categories
                .filter((c) => !c.parent_id && c.id !== editing?.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Image URL</label>
            <input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              Active
            </label>
            <div className="flex items-center gap-2">
              <span>Order:</span>
              <input
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="w-16 px-2 py-1 border rounded"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 inline-flex items-center justify-center gap-1 bg-accent text-white py-2 rounded-lg font-medium">
              <Plus className="w-4 h-4" /> {editing ? 'Update' : 'Create'}
            </button>
            {editing && (
              <button type="button" onClick={resetForm} className="px-3 py-2 border rounded-lg">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 bg-white border border-stone-200 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-stone-50 border-b text-xs uppercase text-stone-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {categories.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium">
                    {c.parent_id ? '↳ ' : ''}
                    {c.name}
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-500">{c.slug}</td>
                  <td className="px-4 py-3 text-xs">{c.display_order}</td>
                  <td className="px-4 py-3 text-xs">{c.is_active ? 'Active' : 'Hidden'}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(c);
                        setName(c.name);
                        setSlug(c.slug);
                        setParentId(c.parent_id || '');
                        setImageUrl(c.image_url || '');
                        setDisplayOrder(c.display_order);
                        setIsActive(c.is_active);
                      }}
                      className="text-stone-600 hover:text-accent"
                    >
                      <Edit className="w-4 h-4 inline" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="text-red-600"
                    >
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
