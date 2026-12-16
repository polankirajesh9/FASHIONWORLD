import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { FashionMedia } from '../components/FashionMedia';
import { ProductCard } from '../components/ProductCard';
import { apiFetch } from '../lib/api';

type EditTab = 'new' | 'trending' | 'women' | 'men' | 'footwear' | 'bestsellers';

export function HomePage() {
  const { settings, categories, products, promos, navigate, notify } = useStore();
  const [activeTab, setActiveTab] = useState<EditTab>('new');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const curatedProducts = useMemo(() => {
    switch (activeTab) {
      case 'new':
        return products.filter((p) => p.newArrival).slice(0, 4);
      case 'trending':
        return products.filter((p) => p.trending).slice(0, 4);
      case 'women':
        return products.filter((p) => p.categoryId === 'cat-women').slice(0, 4);
      case 'men':
        return products.filter((p) => p.categoryId === 'cat-men').slice(0, 4);
      case 'footwear':
        return products.filter((p) => p.categoryId === 'cat-footwear').slice(0, 4);
      case 'bestsellers':
        return products.filter((p) => p.bestSeller).slice(0, 4);
    }
  }, [activeTab, products]);

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    notify(`Copied promo code ${code}. Apply it in your bag or at checkout.`, 'success');
    setTimeout(() => setCopiedCode(null), 2400);
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail }),
      });
      notify(res.message, 'success');
      setNewsletterEmail('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to subscribe.', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  const tabItems: { key: EditTab; label: string; visible: boolean }[] = [
    { key: 'new', label: 'New Arrivals', visible: settings?.showNewArrivals !== false },
    { key: 'trending', label: 'Trending', visible: settings?.showTrending !== false },
    { key: 'women', label: "Women's Fashion", visible: true },
    { key: 'men', label: "Men's Fashion", visible: true },
    { key: 'footwear', label: 'Footwear', visible: true },
    { key: 'bestsellers', label: 'Best Sellers', visible: true },
  ];

  return (
    <main className="bg-white">
      {/* 1. Storefront Editorial Hero */}
      <section className="border-b border-neutral-200 bg-[#F7F7F7]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-5 flex flex-col justify-between py-2 lg:py-6">
              <div className="space-y-6">
                <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">
                  Autumn / Winter Collection
                </p>
                <h1 className="font-editorial text-4xl sm:text-5xl xl:text-[56px] font-medium leading-[1.06] text-neutral-950 [text-wrap:balance]">
                  {settings?.heroTitle || 'Sculpted Tailoring for the Modern Wardrobe'}
                </h1>
                <p className="text-base text-neutral-600 leading-relaxed max-w-md">
                  {settings?.heroSubtitle ||
                    'Discover Your Style. Define Your World. Architectural silhouettes crafted in mulberry silk, virgin wool, and full-grain Italian leather.'}
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => navigate('shop', { categorySlug: 'all' })}
                    className="h-12 px-7 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-[0.14em] hover:bg-neutral-800 transition-colors inline-flex items-center gap-2.5 whitespace-nowrap"
                  >
                    {settings?.heroCtaText || 'Explore Collection'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('shop', { categorySlug: 'womens-fashion' })}
                    className="h-12 px-6 border border-neutral-300 bg-white text-neutral-950 text-xs font-semibold uppercase tracking-[0.14em] hover:border-neutral-950 transition-colors whitespace-nowrap"
                  >
                    Shop Women
                  </button>
                </div>
              </div>

              {/* Clean unboxed editorial highlights */}
              <div className="pt-10 mt-10 border-t border-neutral-200 grid grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="font-mono tabular-nums text-base font-semibold text-neutral-950">
                    {products.length}+
                  </p>
                  <p className="text-neutral-500 mt-0.5">Atelier Pieces</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-base font-semibold text-neutral-950">
                    ${settings?.freeShippingThreshold ?? 250}+
                  </p>
                  <p className="text-neutral-500 mt-0.5">Complimentary Ship</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-base font-semibold text-neutral-950">
                    30 Days
                  </p>
                  <p className="text-neutral-500 mt-0.5">Effortless Returns</p>
                </div>
              </div>
            </div>

            {/* Dual Editorial Lookbook Photography */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
              <div className="relative group overflow-hidden bg-neutral-200">
                <FashionMedia
                  src={settings?.heroImage || '/src/assets/images/product_silk_dress_1797426262870.jpg'}
                  alt="Women's Silk Tailoring Editorial"
                  aspect="3/4"
                  className="h-full"
                />
                <button
                  type="button"
                  onClick={() => navigate('shop', { categorySlug: 'womens-fashion' })}
                  className="absolute inset-x-4 bottom-4 bg-white/95 px-4 py-3 flex items-center justify-between text-xs font-medium text-neutral-950 hover:bg-neutral-950 hover:text-white transition-colors"
                >
                  <span>Women's Edit</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="relative group overflow-hidden bg-neutral-200">
                <FashionMedia
                  src="/src/assets/images/product_mens_blazer_1797426260922.jpg"
                  alt="Men's Structured Suiting Editorial"
                  aspect="3/4"
                  className="h-full"
                />
                <button
                  type="button"
                  onClick={() => navigate('shop', { categorySlug: 'mens-fashion' })}
                  className="absolute inset-x-4 bottom-4 bg-white/95 px-4 py-3 flex items-center justify-between text-xs font-medium text-neutral-950 hover:bg-neutral-950 hover:text-white transition-colors"
                >
                  <span>Men's Tailoring</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Collections Grid */}
      {settings?.showFeaturedCollections !== false && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 lg:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">
                Curated Departments
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-neutral-950 mt-1">
                Featured Collections
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('shop', { categorySlug: 'all' })}
              className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-950 inline-flex items-center gap-2 hover:underline underline-offset-4 self-start sm:self-auto"
            >
              View Full Catalog
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate('shop', { categorySlug: cat.slug })}
                className="group text-left bg-white border border-neutral-200 hover:border-neutral-950 transition-colors"
              >
                <FashionMedia src={cat.image} alt={cat.name} aspect="4/3" />
                <div className="p-5 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-neutral-950">{cat.name}</h3>
                    <p className="text-xs text-neutral-500 mt-1 line-clamp-1">{cat.description}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-neutral-950 group-hover:translate-x-0.5 transition-all shrink-0" />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 3. Tabbed Seasonal Edit (New Arrivals / Trending / Women / Men / Best Sellers) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 pb-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-neutral-200 pb-6 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">
              Seasonal Selection
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-neutral-950 mt-1">
              The Atelier Edit
            </h2>
          </div>

          {/* Interactive segmented filter tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-neutral-100 p-1">
            {tabItems
              .filter((t) => t.visible)
              .map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.key
                      ? 'bg-white text-neutral-950 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {curatedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-12 text-center">
          <button
            type="button"
            onClick={() => navigate('shop', { categorySlug: 'all' })}
            className="h-12 px-8 border border-neutral-950 text-neutral-950 text-xs font-semibold uppercase tracking-[0.14em] hover:bg-neutral-950 hover:text-white transition-colors inline-flex items-center gap-2"
          >
            Shop All {products.length} Pieces
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 4. Special Offers & Newsletter Strip */}
      {settings?.showSpecialOffers !== false && (
        <section className="bg-[#F4F4F5] border-t border-neutral-200">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">
                Atelier Privileges
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-neutral-950 [text-wrap:balance]">
                Seasonal Offers & Private Invitations
              </h2>
              <p className="text-sm text-neutral-600 max-w-lg leading-relaxed">
                Apply an active privilege code at checkout for immediate savings on curated
                tailoring, leather goods, and footwear.
              </p>
              <form
                onSubmit={handleNewsletterSubmit}
                className="flex flex-col sm:flex-row gap-3 pt-2 max-w-md"
              >
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email for private releases"
                  className="flex-1 h-11 px-4 bg-white border border-neutral-300 text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-950"
                />
                <button
                  type="submit"
                  disabled={subscribing}
                  className="h-11 px-6 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-[0.14em] hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {subscribing ? 'Joining...' : 'Join List'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {promos.slice(0, 2).map((promo) => (
                <div
                  key={promo.id}
                  className="bg-white border border-neutral-200 p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">
                      Active Privilege
                    </p>
                    <p className="font-editorial text-3xl font-medium text-neutral-950 mt-2">
                      {promo.discountType === 'percentage'
                        ? `${promo.discountValue}% Off`
                        : `$${promo.discountValue} Off`}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                      Valid on orders over ${promo.minOrderAmount} · Expires{' '}
                      {new Date(promo.expiryDate).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(promo.code)}
                    className="h-10 px-4 border border-neutral-300 hover:border-neutral-950 text-xs font-mono font-medium text-neutral-950 flex items-center justify-between transition-colors"
                  >
                    <span>{promo.code}</span>
                    {copiedCode === promo.code ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-neutral-500" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
