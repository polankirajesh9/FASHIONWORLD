import React, { useState } from 'react';
import { Check, Edit2, Plus, Trash2, Upload, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import type { Category, Product, ProductColor } from '../../types';
import { FashionMedia } from '../../components/FashionMedia';

async function uploadImageFile(file: File, token: string): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
  const res = await apiFetch<{ url: string }>(
    '/api/admin/upload',
    { method: 'POST', body: JSON.stringify({ dataUrl }) },
    token
  );
  return res.url;
}

export function AdminProductsSection({
  products,
  categories,
  adminToken,
  onMutated,
  notify,
}: {
  products: Product[];
  categories: Category[];
  adminToken: string;
  onMutated: () => Promise<void>;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [details, setDetails] = useState('');
  const [materials, setMaterials] = useState('');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [stock, setStock] = useState('15');
  const [sizes, setSizes] = useState<string[]>(['S', 'M', 'L', 'XL']);
  const [colorsText, setColorsText] = useState('Obsidian:#141414, Ivory:#F2EFE9');
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [featured, setFeatured] = useState(false);
  const [newArrival, setNewArrival] = useState(true);
  const [bestSeller, setBestSeller] = useState(false);
  const [trending, setTrending] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setDetails('');
    setMaterials('');
    setPrice('');
    setDiscountPrice('');
    setCategoryId(categories[0]?.id || '');
    setStock('15');
    setSizes(['S', 'M', 'L', 'XL']);
    setColorsText('Obsidian:#141414, Ivory:#F2EFE9');
    setImages([]);
    setImageUrlInput('');
    setFeatured(false);
    setNewArrival(true);
    setBestSeller(false);
    setTrending(false);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setDescription(p.description);
    setDetails(p.details);
    setMaterials(p.materials);
    setPrice(String(p.price));
    setDiscountPrice(p.discountPrice !== null ? String(p.discountPrice) : '');
    setCategoryId(p.categoryId);
    setStock(String(p.stock));
    setSizes(p.sizes);
    setColorsText(p.colors.map((c) => `${c.name}:${c.hex}`).join(', '));
    setImages(p.images);
    setImageUrlInput('');
    setFeatured(p.featured);
    setNewArrival(p.newArrival);
    setBestSeller(p.bestSeller);
    setTrending(p.trending);
    setModalOpen(true);
  };

  const parseColors = (): ProductColor[] => {
    const parsed = colorsText
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((pair) => {
        const [cName, cHex] = pair.split(':').map((s) => s.trim());
        return { name: cName || 'Obsidian', hex: cHex || '#141414' };
      });
    return parsed.length > 0 ? parsed : [{ name: 'Obsidian', hex: '#141414' }];
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file, adminToken);
      setImages((prev) => [url, ...prev]);
      notify('Image uploaded successfully.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        description,
        details,
        materials,
        price: Number(price),
        discountPrice: discountPrice ? Number(discountPrice) : null,
        categoryId,
        stock: Number(stock),
        sizes,
        colors: parseColors(),
        images: images.length > 0 ? images : ['svg:trench-coat'],
        featured,
        newArrival,
        bestSeller,
        trending,
      };
      if (editing) {
        await apiFetch(
          `/api/admin/products/${editing.id}`,
          { method: 'PUT', body: JSON.stringify(payload) },
          adminToken
        );
        notify('Product updated.', 'success');
      } else {
        await apiFetch(
          '/api/admin/products',
          { method: 'POST', body: JSON.stringify(payload) },
          adminToken
        );
        notify('Product published to storefront.', 'success');
      }
      setModalOpen(false);
      await onMutated();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, pName: string) => {
    try {
      await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' }, adminToken);
      notify(`Deleted "${pName}".`, 'info');
      await onMutated();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${p.name} ${p.categoryName}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products..."
          className="h-10 px-3.5 bg-white border border-neutral-300 text-sm w-full sm:w-72 focus:outline-none focus:border-neutral-950"
        />
        <button
          type="button"
          onClick={openCreate}
          className="h-10 px-5 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add New Product
        </button>
      </div>

      <div className="bg-white border border-neutral-200 overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-500 bg-neutral-50">
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4 text-right">Price</th>
              <th className="py-3 px-4 text-right">Stock</th>
              <th className="py-3 px-4">Flags</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-neutral-50">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 shrink-0">
                      <FashionMedia src={p.images[0]} alt={p.name} aspect="3/4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-neutral-950 truncate max-w-[240px]">
                        {p.name}
                      </p>
                      <p className="text-xs text-neutral-500">{p.sizes.join(', ')}</p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 text-neutral-600">{p.categoryName}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums">
                  {p.discountPrice ? (
                    <span>
                      ${p.discountPrice.toFixed(2)}{' '}
                      <span className="text-xs text-neutral-400 line-through">
                        ${p.price.toFixed(2)}
                      </span>
                    </span>
                  ) : (
                    `$${p.price.toFixed(2)}`
                  )}
                </td>
                <td
                  className={`py-3 px-4 text-right font-mono tabular-nums font-medium ${
                    p.stock === 0
                      ? 'text-red-600'
                      : p.stock <= 8
                        ? 'text-amber-600'
                        : 'text-neutral-950'
                  }`}
                >
                  {p.stock}
                </td>
                <td className="py-3 px-4 text-xs text-neutral-500">
                  {[
                    p.featured && 'Featured',
                    p.newArrival && 'New',
                    p.bestSeller && 'Best Seller',
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Standard'}
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      aria-label={`Edit ${p.name}`}
                      className="p-1.5 text-neutral-600 hover:text-neutral-950"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id, p.name)}
                      aria-label={`Delete ${p.name}`}
                      className="p-1.5 text-neutral-500 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-neutral-200 p-6 sm:p-8 space-y-5 relative"
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-neutral-500 hover:text-neutral-950"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-editorial text-2xl font-medium text-neutral-950">
              {editing ? 'Edit Product' : 'Add New Product'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Category *
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 bg-white text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Stock Quantity *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Price ($) *
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Discount Price ($ optional)
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  value={discountPrice}
                  onChange={(e) => setDiscountPrice(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 font-mono text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 border border-neutral-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Construction Details
                </label>
                <input
                  type="text"
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Materials & Care
                </label>
                <input
                  type="text"
                  value={materials}
                  onChange={(e) => setMaterials(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Available Sizes
                </label>
                <div className="flex flex-wrap gap-2">
                  {['S', 'M', 'L', 'XL', 'XXL'].map((sz) => {
                    const active = sizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          setSizes((prev) =>
                            prev.includes(sz) ? prev.filter((s) => s !== sz) : [...prev, sz]
                          )
                        }
                        className={`px-3 py-1.5 text-xs font-medium border ${
                          active
                            ? 'border-neutral-950 bg-neutral-950 text-white'
                            : 'border-neutral-300 text-neutral-700'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Colors (Name:#Hex, comma-separated)
                </label>
                <input
                  type="text"
                  value={colorsText}
                  onChange={(e) => setColorsText(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 font-mono text-xs"
                />
              </div>

              {/* Images & Upload */}
              <div className="sm:col-span-2 space-y-2">
                <label className="block text-xs font-medium text-neutral-700">
                  Product Images
                </label>
                <div className="flex flex-wrap gap-2">
                  <label className="h-10 px-4 border border-neutral-950 text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer hover:bg-neutral-950 hover:text-white transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Or paste /uploads/... or https://... URL"
                    className="flex-1 h-10 px-3 border border-neutral-300 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (imageUrlInput.trim()) {
                        setImages((prev) => [...prev, imageUrlInput.trim()]);
                        setImageUrlInput('');
                      }
                    }}
                    className="h-10 px-4 border border-neutral-300 text-xs font-medium"
                  >
                    Add URL
                  </button>
                </div>
                {images.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {images.map((img, i) => (
                      <div key={i} className="relative w-16 border border-neutral-200">
                        <FashionMedia src={img} alt="Preview" aspect="3/4" />
                        <button
                          type="button"
                          onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-neutral-950 text-white rounded-full flex items-center justify-center text-[10px]"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="sm:col-span-2 flex flex-wrap gap-5 pt-1 text-xs">
                {[
                  { label: 'Featured', checked: featured, set: setFeatured },
                  { label: 'New Arrival', checked: newArrival, set: setNewArrival },
                  { label: 'Best Seller', checked: bestSeller, set: setBestSeller },
                  { label: 'Trending', checked: trending, set: setTrending },
                ].map((f) => (
                  <label key={f.label} className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={f.checked}
                      onChange={(e) => f.set(e.target.checked)}
                      className="accent-neutral-950"
                    />
                    <span>{f.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-neutral-200">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-10 px-5 border border-neutral-300 text-xs font-semibold uppercase tracking-wider"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-10 px-6 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider"
              >
                {saving ? 'Saving...' : editing ? 'Save Product' : 'Publish Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AdminCategoriesSection({
  categories,
  adminToken,
  onMutated,
  notify,
}: {
  categories: Category[];
  adminToken: string;
  onMutated: () => Promise<void>;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImageFile(file, adminToken);
      setImage(url);
      notify('Category image uploaded.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await apiFetch(
          `/api/admin/categories/${editingId}`,
          { method: 'PUT', body: JSON.stringify({ name, description, image }) },
          adminToken
        );
        notify('Category updated.', 'success');
      } else {
        await apiFetch(
          '/api/admin/categories',
          { method: 'POST', body: JSON.stringify({ name, description, image }) },
          adminToken
        );
        notify('Category added.', 'success');
      }
      setEditingId(null);
      setName('');
      setDescription('');
      setImage('');
      await onMutated();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Operation failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/api/admin/categories/${id}`, { method: 'DELETE' }, adminToken);
      notify('Category deleted.', 'info');
      await onMutated();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete category.', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-4 bg-white border border-neutral-200 p-6 space-y-4"
      >
        <h3 className="font-editorial text-2xl font-medium text-neutral-950">
          {editingId ? 'Edit Category' : 'Add Category'}
        </h3>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Category Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Tailored Outerwear"
            className="w-full h-10 px-3 border border-neutral-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3 border border-neutral-300 text-sm"
          />
        </div>
        <div className="space-y-2">
          <label className="block text-xs font-medium text-neutral-700">
            Category Image
          </label>
          <input
            type="text"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            placeholder="Image URL or upload"
            className="w-full h-10 px-3 border border-neutral-300 text-xs"
          />
          <label className="h-9 px-4 border border-neutral-300 text-xs font-medium inline-flex items-center gap-2 cursor-pointer hover:border-neutral-950">
            <Upload className="w-3.5 h-3.5" />
            Upload Image
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleUpload}
              className="hidden"
            />
          </label>
        </div>
        <div className="flex gap-2 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="flex-1 h-10 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider"
          >
            {saving ? 'Saving...' : editingId ? 'Update Category' : 'Create Category'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setName('');
                setDescription('');
                setImage('');
              }}
              className="h-10 px-4 border border-neutral-300 text-xs"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {categories.map((cat) => (
          <div key={cat.id} className="bg-white border border-neutral-200 p-4 flex gap-4">
            <div className="w-24 shrink-0">
              <FashionMedia src={cat.image} alt={cat.name} aspect="4/3" />
            </div>
            <div className="flex-1 flex flex-col justify-between min-w-0">
              <div>
                <h4 className="font-semibold text-neutral-950 truncate">{cat.name}</h4>
                <p className="text-xs text-neutral-500 line-clamp-2 mt-1">{cat.description}</p>
              </div>
              <div className="flex items-center gap-3 pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(cat.id);
                    setName(cat.name);
                    setDescription(cat.description);
                    setImage(cat.image);
                  }}
                  className="text-neutral-700 hover:text-neutral-950 underline"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat.id)}
                  className="text-red-600 hover:underline"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminInventorySection({
  products,
  adminToken,
  onMutated,
  notify,
}: {
  products: Product[];
  adminToken: string;
  onMutated: () => Promise<void>;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all');
  const [draftStock, setDraftStock] = useState<Record<string, string>>({});

  const visible = products.filter((p) => {
    if (filter === 'low') return p.stock > 0 && p.stock <= 8;
    if (filter === 'out') return p.stock === 0;
    return true;
  });

  const handleSaveStock = async (p: Product) => {
    const val = Number(draftStock[p.id] ?? p.stock);
    if (!Number.isInteger(val) || val < 0) {
      notify('Enter a valid non-negative integer.', 'error');
      return;
    }
    try {
      await apiFetch(
        `/api/admin/products/${p.id}`,
        { method: 'PUT', body: JSON.stringify({ stock: val }) },
        adminToken
      );
      notify(`Updated ${p.name} stock to ${val}.`, 'success');
      await onMutated();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Stock update failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'all' as const, label: `All SKUs (${products.length})` },
          {
            key: 'low' as const,
            label: `Low Stock (${products.filter((p) => p.stock > 0 && p.stock <= 8).length})`,
          },
          {
            key: 'out' as const,
            label: `Out of Stock (${products.filter((p) => p.stock === 0).length})`,
          },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 text-xs font-medium border ${
              filter === tab.key
                ? 'border-neutral-950 bg-neutral-950 text-white'
                : 'border-neutral-300 bg-white text-neutral-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-neutral-200 overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-500 bg-neutral-50">
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Stock Units</th>
              <th className="py-3 px-4 text-right">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {visible.map((p) => (
              <tr key={p.id}>
                <td className="py-3 px-4 font-medium text-neutral-950">{p.name}</td>
                <td className="py-3 px-4 text-neutral-600">{p.categoryName}</td>
                <td className="py-3 px-4 text-xs">
                  {p.stock === 0 ? (
                    <span className="text-red-600 font-semibold">Out of Stock</span>
                  ) : p.stock <= 8 ? (
                    <span className="text-amber-600 font-semibold">Low Stock Alert</span>
                  ) : (
                    <span className="text-emerald-700 font-medium">In Stock</span>
                  )}
                </td>
                <td className="py-3 px-4 text-right">
                  <input
                    type="number"
                    min={0}
                    value={draftStock[p.id] ?? String(p.stock)}
                    onChange={(e) =>
                      setDraftStock((prev) => ({ ...prev, [p.id]: e.target.value }))
                    }
                    className="w-20 h-9 px-2 border border-neutral-300 text-right font-mono text-sm"
                  />
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSaveStock(p)}
                    className="h-9 px-3 bg-neutral-950 text-white text-xs font-medium inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Save
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
