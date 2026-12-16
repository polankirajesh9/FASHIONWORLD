import React, { useState } from 'react';
import { CheckCircle2, PackageSearch } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { OrderItem, OrderStatus, OrderStatusEntry, PaymentMethod, PaymentStatus } from '../types';

interface TrackedOrder {
  orderNumber: string;
  orderStatus: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  city: string;
  state: string;
  items: OrderItem[];
  total: number;
  statusHistory: OrderStatusEntry[];
  createdAt: string;
}

export function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tracked, setTracked] = useState<TrackedOrder | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ order: TrackedOrder }>('/api/orders/track', {
        method: 'POST',
        body: JSON.stringify({ orderNumber, email }),
      });
      setTracked(res.order);
    } catch (err) {
      setTracked(null);
      setError(err instanceof Error ? err.message : 'Unable to locate order.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-8 py-14">
      <div className="space-y-2 mb-8">
        <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">Order Lookup</p>
        <h1 className="font-editorial text-4xl font-medium text-neutral-950">
          Track Your Order
        </h1>
        <p className="text-sm text-neutral-600">
          Enter your order number (for example <span className="font-mono">MFW-1002</span>) and
          checkout email address.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="border border-neutral-200 bg-neutral-50 p-6 grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <input
          type="text"
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="Order Number (e.g. MFW-1002)"
          className="sm:col-span-5 h-11 px-3.5 bg-white border border-neutral-300 font-mono text-sm focus:outline-none focus:border-neutral-950"
        />
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Checkout Email"
          className="sm:col-span-5 h-11 px-3.5 bg-white border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
        />
        <button
          type="submit"
          disabled={loading}
          className="sm:col-span-2 h-11 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider hover:bg-neutral-800"
        >
          {loading ? '...' : 'Track'}
        </button>
      </form>

      {error && (
        <div className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {tracked ? (
        <div className="mt-8 border border-neutral-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-5">
            <div>
              <p className="font-mono text-lg font-semibold text-neutral-950">
                {tracked.orderNumber}
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                Destination: {tracked.city}, {tracked.state} · Placed{' '}
                {new Date(tracked.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wider font-semibold text-neutral-950">
                {tracked.orderStatus}
              </p>
              <p className="text-xs text-neutral-500 uppercase mt-0.5">
                {tracked.paymentMethod} · {tracked.paymentStatus}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500">
              Shipment Timeline
            </h2>
            <div className="space-y-4">
              {tracked.statusHistory.map((step, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-neutral-950 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-neutral-950">{step.status}</span>
                      <span className="text-xs font-mono text-neutral-500">
                        {new Date(step.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-600 mt-0.5">{step.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-neutral-200 pt-5 space-y-2 text-sm">
            {tracked.items.map((item, idx) => (
              <div key={idx} className="flex justify-between text-neutral-700">
                <span>
                  {item.productName} ({item.size}, {item.color}) × {item.quantity}
                </span>
                <span className="font-mono tabular-nums">
                  ${(item.unitPrice * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
            <div className="flex justify-between font-semibold text-neutral-950 pt-2 border-t border-neutral-100 tabular-nums">
              <span>Order Total</span>
              <span>${tracked.total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-8 border border-neutral-200 p-10 text-center text-neutral-500">
          <PackageSearch className="w-8 h-8 text-neutral-300 mx-auto mb-3" strokeWidth={1.25} />
          <p className="text-sm">
            Sample order lookup available: <span className="font-mono">MFW-1002</span> with{' '}
            <span className="font-mono">marcus.vance@example.com</span>
          </p>
        </div>
      )}
    </main>
  );
}
