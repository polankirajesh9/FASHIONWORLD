import React, { useState } from 'react';
import { Eye, Plus, Trash2, Upload, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import type { Coupon, Order, OrderStatus, WebsiteSettings } from '../../types';

export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  registered: boolean;
  orderCount: number;
  totalSpent: number;
  orders: Order[];
  joinedAt: string;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export function AdminOrdersSection({
  orders,
  adminToken,
  onMutated,
  notify,
}: {
  orders: Order[];
  adminToken: string;
  onMutated: () => Promise<void>;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [nextStatus, setNextStatus] = useState<OrderStatus>('Confirmed');
  const [note, setNote] = useState('');
  const [updating, setUpdating] = useState(false);

  const filtered = orders.filter((o) =>
    statusFilter === 'all' ? true : o.orderStatus === statusFilter
  );

  const openOrder = (o: Order) => {
    setSelectedOrder(o);
    setNextStatus(o.orderStatus);
    setNote('');
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setUpdating(true);
    try {
      const res = await apiFetch<{ order: Order }>(
        `/api/admin/orders/${selectedOrder.id}/status`,
        {
          method: 'PUT',
          body: JSON.stringify({ orderStatus: nextStatus, note }),
        },
        adminToken
      );
      setSelectedOrder(res.order);
      notify(`Order ${res.order.orderNumber} updated to ${nextStatus}.`, 'success');
      await onMutated();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Status update failed.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`px-3.5 py-2 text-xs font-medium border ${
            statusFilter === 'all'
              ? 'border-neutral-950 bg-neutral-950 text-white'
              : 'border-neutral-300 bg-white text-neutral-700'
          }`}
        >
          All ({orders.length})
        </button>
        {ORDER_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-2 text-xs font-medium border ${
              statusFilter === st
                ? 'border-neutral-950 bg-neutral-950 text-white'
                : 'border-neutral-300 bg-white text-neutral-700'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="bg-white border border-neutral-200 overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-500 bg-neutral-50">
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Payment</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Total</th>
              <th className="py-3 px-4 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {filtered.map((o) => (
              <tr key={o.id} className="hover:bg-neutral-50">
                <td className="py-3 px-4 font-mono text-xs font-semibold text-neutral-950">
                  {o.orderNumber}
                </td>
                <td className="py-3 px-4">
                  <p className="font-medium text-neutral-950">{o.customerName}</p>
                  <p className="text-xs text-neutral-500">{o.customerEmail}</p>
                </td>
                <td className="py-3 px-4 text-xs uppercase text-neutral-700">
                  {o.paymentMethod} ·{' '}
                  <span
                    className={
                      o.paymentStatus === 'paid' ? 'text-emerald-700 font-semibold' : 'text-amber-700'
                    }
                  >
                    {o.paymentStatus}
                  </span>
                </td>
                <td className="py-3 px-4 text-xs font-semibold text-neutral-950">
                  {o.orderStatus}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums font-medium">
                  ${o.total.toFixed(2)}
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => openOrder(o)}
                    className="h-8 px-3 border border-neutral-300 text-xs font-medium inline-flex items-center gap-1.5 hover:border-neutral-950"
                  >
                    <Eye className="w-3.5 h-3.5" /> Manage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-neutral-200 p-6 sm:p-8 space-y-6 relative">
            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              className="absolute top-4 right-4 p-2 text-neutral-500 hover:text-neutral-950"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-neutral-200 pb-4">
              <p className="font-mono text-xs text-neutral-500">{selectedOrder.orderNumber}</p>
              <h3 className="font-editorial text-2xl font-medium text-neutral-950 mt-0.5">
                {selectedOrder.customerName}
              </h3>
              <p className="text-xs text-neutral-600 mt-1">
                {selectedOrder.customerEmail} · {selectedOrder.customerPhone}
              </p>
              <p className="text-xs text-neutral-600 mt-0.5">
                {selectedOrder.shippingAddress}, {selectedOrder.city}, {selectedOrder.state}{' '}
                {selectedOrder.pinCode}
              </p>
            </div>

            <div className="space-y-2 text-sm">
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>
                    {item.productName} ({item.size}, {item.color}) × {item.quantity}
                  </span>
                  <span className="font-mono tabular-nums">
                    ${(item.unitPrice * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between font-semibold pt-2 border-t border-neutral-200 tabular-nums">
                <span>Total ({selectedOrder.paymentMethod.toUpperCase()} · {selectedOrder.paymentStatus})</span>
                <span>${selectedOrder.total.toFixed(2)}</span>
              </div>
            </div>

            <form
              onSubmit={handleUpdateStatus}
              className="border-t border-neutral-200 pt-5 space-y-4"
            >
              <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-700">
                Update Order Status
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                  className="h-10 px-3 border border-neutral-300 bg-white text-sm"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional tracking or dispatch note"
                  className="h-10 px-3 border border-neutral-300 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={updating}
                className="h-10 px-6 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider"
              >
                {updating ? 'Updating...' : 'Save Status'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminCustomersSection({ customers }: { customers: CustomerSummary[] }) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<CustomerSummary | null>(null);

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${c.name} ${c.email} ${c.city}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search customers by name, email, or city..."
        className="h-10 px-3.5 bg-white border border-neutral-300 text-sm w-full sm:w-80 focus:outline-none focus:border-neutral-950"
      />

      <div className="bg-white border border-neutral-200 overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-500 bg-neutral-50">
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Location</th>
              <th className="py-3 px-4 text-right">Orders</th>
              <th className="py-3 px-4 text-right">Total Spent</th>
              <th className="py-3 px-4 text-right">History</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {filtered.map((c) => (
              <tr key={c.id} className="hover:bg-neutral-50">
                <td className="py-3 px-4">
                  <p className="font-medium text-neutral-950">{c.name}</p>
                  <p className="text-xs text-neutral-500">{c.email}</p>
                </td>
                <td className="py-3 px-4 text-neutral-600">
                  {c.city ? `${c.city}, ${c.state}` : '—'}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums">{c.orderCount}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums font-medium">
                  ${c.totalSpent.toFixed(2)}
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => setSelected(c)}
                    className="h-8 px-3 border border-neutral-300 text-xs hover:border-neutral-950"
                  >
                    View Orders
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white max-w-xl w-full border border-neutral-200 p-6 sm:p-8 space-y-4 relative max-h-[85vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute top-4 right-4 p-2 text-neutral-500 hover:text-neutral-950"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-editorial text-2xl font-medium text-neutral-950">
              {selected.name}
            </h3>
            <p className="text-xs text-neutral-500">
              {selected.email} · {selected.phone || 'No phone on file'}
            </p>
            <div className="divide-y divide-neutral-200 border-t border-neutral-200 pt-2">
              {selected.orders.length === 0 ? (
                <p className="py-6 text-sm text-neutral-500">No orders placed yet.</p>
              ) : (
                selected.orders.map((o) => (
                  <div key={o.id} className="py-3 flex justify-between text-sm">
                    <div>
                      <p className="font-mono font-semibold text-neutral-950">{o.orderNumber}</p>
                      <p className="text-xs text-neutral-500">
                        {new Date(o.createdAt).toLocaleDateString()} · {o.orderStatus}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums font-medium">
                      ${o.total.toFixed(2)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminCouponsSection({
  coupons,
  adminToken,
  onMutated,
  notify,
}: {
  coupons: Coupon[];
  adminToken: string;
  onMutated: () => Promise<void>;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('15');
  const [minOrderAmount, setMinOrderAmount] = useState('100');
  const [expiryDate, setExpiryDate] = useState('2027-12-31');
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch(
        '/api/admin/coupons',
        {
          method: 'POST',
          body: JSON.stringify({
            code,
            discountType,
            discountValue: Number(discountValue),
            minOrderAmount: Number(minOrderAmount),
            expiryDate,
          }),
        },
        adminToken
      );
      setCode('');
      notify('Coupon created.', 'success');
      await onMutated();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create coupon.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c: Coupon) => {
    try {
      await apiFetch(
        `/api/admin/coupons/${c.id}`,
        { method: 'PUT', body: JSON.stringify({ active: !c.active }) },
        adminToken
      );
      notify(`${c.code} ${c.active ? 'disabled' : 'enabled'}.`, 'info');
      await onMutated();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/api/admin/coupons/${id}`, { method: 'DELETE' }, adminToken);
      notify('Coupon deleted.', 'info');
      await onMutated();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <form
        onSubmit={handleCreate}
        className="lg:col-span-4 bg-white border border-neutral-200 p-6 space-y-4"
      >
        <h3 className="font-editorial text-2xl font-medium text-neutral-950">
          Create Discount Coupon
        </h3>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">Code *</label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="WINTER20"
            className="w-full h-10 px-3 border border-neutral-300 font-mono text-sm uppercase"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Type</label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
              className="w-full h-10 px-3 border border-neutral-300 bg-white text-sm"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed ($)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Value</label>
            <input
              type="number"
              min={1}
              required
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-full h-10 px-3 border border-neutral-300 font-mono text-sm"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Min Order ($)
            </label>
            <input
              type="number"
              min={0}
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              className="w-full h-10 px-3 border border-neutral-300 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Expiry Date
            </label>
            <input
              type="date"
              required
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full h-10 px-3 border border-neutral-300 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="w-full h-10 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          {saving ? 'Creating...' : 'Create Coupon'}
        </button>
      </form>

      <div className="lg:col-span-8 bg-white border border-neutral-200 overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-500 bg-neutral-50">
              <th className="py-3 px-4">Code</th>
              <th className="py-3 px-4">Discount</th>
              <th className="py-3 px-4">Min Order</th>
              <th className="py-3 px-4">Expiry</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="py-3 px-4 font-mono font-semibold text-neutral-950">{c.code}</td>
                <td className="py-3 px-4 font-mono tabular-nums">
                  {c.discountType === 'percentage' ? `${c.discountValue}%` : `$${c.discountValue}`}
                </td>
                <td className="py-3 px-4 font-mono tabular-nums">${c.minOrderAmount}</td>
                <td className="py-3 px-4 text-xs font-mono text-neutral-600">{c.expiryDate}</td>
                <td className="py-3 px-4 text-xs">
                  <button
                    type="button"
                    onClick={() => toggleActive(c)}
                    className={`px-2.5 py-1 border text-xs font-medium ${
                      c.active
                        ? 'border-emerald-700 text-emerald-700'
                        : 'border-neutral-300 text-neutral-500'
                    }`}
                  >
                    {c.active ? 'Enabled' : 'Disabled'}
                  </button>
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    aria-label={`Delete ${c.code}`}
                    className="p-1.5 text-neutral-500 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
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

export function AdminSettingsSection({
  settings,
  adminToken,
  onMutated,
  notify,
}: {
  settings: WebsiteSettings;
  adminToken: string;
  onMutated: () => Promise<void>;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [form, setForm] = useState<WebsiteSettings>(settings);
  const [saving, setSaving] = useState(false);

  const handleHeroUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Read error'));
        reader.readAsDataURL(file);
      });
      const res = await apiFetch<{ url: string }>(
        '/api/admin/upload',
        { method: 'POST', body: JSON.stringify({ dataUrl }) },
        adminToken
      );
      setForm((prev) => ({ ...prev, heroImage: res.url }));
      notify('Hero banner image uploaded.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch(
        '/api/admin/settings',
        { method: 'PUT', body: JSON.stringify(form) },
        adminToken
      );
      notify('Website settings saved and live on storefront.', 'success');
      await onMutated();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="max-w-3xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-6"
    >
      <h3 className="font-editorial text-2xl font-medium text-neutral-950">
        Storefront Branding & Configuration
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">Website Name</label>
          <input
            type="text"
            value={form.siteName}
            onChange={(e) => setForm({ ...form, siteName: e.target.value })}
            className="w-full h-10 px-3 border border-neutral-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">Logo Wordmark</label>
          <input
            type="text"
            value={form.logoText}
            onChange={(e) => setForm({ ...form, logoText: e.target.value })}
            className="w-full h-10 px-3 border border-neutral-300 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-neutral-700 mb-1">Tagline</label>
          <input
            type="text"
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className="w-full h-10 px-3 border border-neutral-300 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Announcement Bar Text
          </label>
          <input
            type="text"
            value={form.announcementText}
            onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
            className="w-full h-10 px-3 border border-neutral-300 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-neutral-700 mb-1">Hero Headline</label>
          <input
            type="text"
            value={form.heroTitle}
            onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
            className="w-full h-10 px-3 border border-neutral-300 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-neutral-700 mb-1">Hero Subtitle</label>
          <textarea
            rows={2}
            value={form.heroSubtitle}
            onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
            className="w-full p-3 border border-neutral-300 text-sm"
          />
        </div>
        <div className="sm:col-span-2 space-y-2">
          <label className="block text-xs font-medium text-neutral-700">
            Hero Banner Image URL
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={form.heroImage}
              onChange={(e) => setForm({ ...form, heroImage: e.target.value })}
              className="flex-1 h-10 px-3 border border-neutral-300 text-xs"
            />
            <label className="h-10 px-4 border border-neutral-300 text-xs font-medium inline-flex items-center gap-2 cursor-pointer hover:border-neutral-950">
              <Upload className="w-3.5 h-3.5" /> Upload
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleHeroUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">Contact Email</label>
          <input
            type="email"
            value={form.contactEmail}
            onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            className="w-full h-10 px-3 border border-neutral-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">Contact Phone</label>
          <input
            type="text"
            value={form.contactPhone}
            onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
            className="w-full h-10 px-3 border border-neutral-300 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Flagship Address
          </label>
          <input
            type="text"
            value={form.contactAddress}
            onChange={(e) => setForm({ ...form, contactAddress: e.target.value })}
            className="w-full h-10 px-3 border border-neutral-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Free Shipping Threshold ($)
          </label>
          <input
            type="number"
            min={0}
            value={form.freeShippingThreshold}
            onChange={(e) =>
              setForm({ ...form, freeShippingThreshold: Number(e.target.value) })
            }
            className="w-full h-10 px-3 border border-neutral-300 font-mono text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Standard Shipping Fee ($)
          </label>
          <input
            type="number"
            min={0}
            value={form.standardShippingFee}
            onChange={(e) => setForm({ ...form, standardShippingFee: Number(e.target.value) })}
            className="w-full h-10 px-3 border border-neutral-300 font-mono text-sm"
          />
        </div>
      </div>

      <div className="border-t border-neutral-200 pt-4 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-700">
          Homepage Sections
        </p>
        <div className="flex flex-wrap gap-5 text-xs">
          {[
            { key: 'showFeaturedCollections' as const, label: 'Featured Collections' },
            { key: 'showNewArrivals' as const, label: 'New Arrivals' },
            { key: 'showTrending' as const, label: 'Trending Products' },
            { key: 'showSpecialOffers' as const, label: 'Special Offers' },
          ].map((item) => (
            <label key={item.key} className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form[item.key]}
                onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
                className="accent-neutral-950"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="h-11 px-7 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider"
      >
        {saving ? 'Saving...' : 'Save Settings'}
      </button>
    </form>
  );
}
