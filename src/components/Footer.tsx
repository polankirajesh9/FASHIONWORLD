import React, { useState } from 'react';
import { ArrowRight, Download, Shield } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';

export function Footer() {
  const { settings, categories, navigate, notify } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      notify(res.message, 'success');
      setEmail('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Subscription failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-neutral-950 text-neutral-300 border-t border-neutral-800">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 pb-12 border-b border-neutral-800">
          {/* Brand column */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="font-editorial text-2xl tracking-[0.14em] uppercase text-white">
              {settings?.siteName || 'MY FASHION WORLD'}
            </h3>
            <p className="text-sm text-neutral-400 leading-relaxed max-w-sm">
              {settings?.tagline || 'Discover Your Style. Define Your World.'} Contemporary
              tailoring, quiet luxury essentials, and small-batch craftsmanship.
            </p>
            <div className="pt-2 space-y-1 text-xs text-neutral-400">
              <p>{settings?.contactAddress || '450 Mercer Street, SoHo, New York, NY 10013'}</p>
              <p>
                {settings?.contactEmail || 'concierge@myfashionworld.com'} ·{' '}
                {settings?.contactPhone || '+1 (800) 555-0199'}
              </p>
            </div>
          </div>

          {/* Categories */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-white">
              Collections
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('shop', { categorySlug: 'all' })}
                  className="hover:text-white transition-colors"
                >
                  All Products
                </button>
              </li>
              {categories.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => navigate('shop', { categorySlug: cat.slug })}
                    className="hover:text-white transition-colors"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Client Care */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-white">
              Client Care
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('account')}
                  className="hover:text-white transition-colors"
                >
                  My Profile
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('account')}
                  className="hover:text-white transition-colors"
                >
                  My Orders & Wishlist
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('track')}
                  className="hover:text-white transition-colors"
                >
                  Track Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('checkout')}
                  className="hover:text-white transition-colors"
                >
                  Checkout
                </button>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-white">
              Private Dispatch
            </h4>
            <p className="text-sm text-neutral-400">
              Receive early access to seasonal releases, archival drops, and private atelier
              events.
            </p>
            <form onSubmit={handleSubscribe} className="flex items-stretch pt-1">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="flex-1 bg-neutral-900 border border-neutral-700 px-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-white"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-5 bg-white text-neutral-950 text-xs font-semibold uppercase tracking-wider hover:bg-neutral-200 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {submitting ? 'Joining' : 'Subscribe'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>
            © {new Date().getFullYear()} {settings?.siteName || 'MY FASHION WORLD'}. All rights
            reserved.
          </p>
          <div className="flex items-center gap-6">
            <a
              href="/api/export-vscode-zip"
              download="my-fashion-world-vscode.zip"
              className="inline-flex items-center gap-1.5 text-neutral-400 hover:text-white transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download VS Code (.zip)
            </a>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="inline-flex items-center gap-1.5 text-neutral-400 hover:text-white transition-colors"
            >
              <Shield className="w-3.5 h-3.5" />
              Admin Console
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
