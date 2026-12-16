import React, { useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Navbar() {
  const {
    view,
    navigate,
    settings,
    cartCount,
    wishlist,
    customerUser,
    setCartDrawerOpen,
    setShopSearchQuery,
    setShopCategoryFilter,
  } = useStore();

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShopSearchQuery(searchInput.trim());
    setShopCategoryFilter('all');
    setSearchOpen(false);
    navigate('shop');
  };

  return (
    <div className="sticky top-0 z-40 bg-white border-b border-neutral-200">
      {!bannerDismissed && settings?.announcementText && (
        <div className="bg-neutral-950 text-white text-xs px-4 h-9 flex items-center justify-center relative">
          <p className="truncate pr-8 text-center tracking-wide">
            {settings.announcementText}
          </p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 -ml-2 text-neutral-900 hover:bg-neutral-100 rounded-md"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-editorial text-xl sm:text-2xl font-semibold tracking-[0.14em] uppercase text-neutral-950 whitespace-nowrap shrink-0"
          >
            {settings?.logoText || 'MY FASHION WORLD'}
          </button>
        </div>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-neutral-600">
          <button
            type="button"
            onClick={() => navigate('home')}
            className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
              view === 'home'
                ? 'border-neutral-950 text-neutral-950'
                : 'border-transparent hover:text-neutral-950'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => {
              setShopCategoryFilter('all');
              setShopSearchQuery('');
              navigate('shop', { categorySlug: 'all' });
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
              view === 'shop'
                ? 'border-neutral-950 text-neutral-950'
                : 'border-transparent hover:text-neutral-950'
            }`}
          >
            Shop
          </button>
          <button
            type="button"
            onClick={() => navigate('shop', { categorySlug: 'womens-fashion' })}
            className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:text-neutral-950 transition-colors"
          >
            Women
          </button>
          <button
            type="button"
            onClick={() => navigate('shop', { categorySlug: 'mens-fashion' })}
            className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:text-neutral-950 transition-colors"
          >
            Men
          </button>
          <button
            type="button"
            onClick={() => navigate('track')}
            className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
              view === 'track'
                ? 'border-neutral-950 text-neutral-950'
                : 'border-transparent hover:text-neutral-950'
            }`}
          >
            Track Order
          </button>
        </nav>

        {/* Zone 3: Action cluster */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search products"
            className="w-10 h-10 flex items-center justify-center text-neutral-800 hover:bg-neutral-100 rounded-md transition-colors"
          >
            <Search className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => navigate('account')}
            aria-label="Wishlist"
            className="hidden sm:flex w-10 h-10 items-center justify-center text-neutral-800 hover:bg-neutral-100 rounded-md transition-colors relative"
          >
            <Heart className="w-[18px] h-[18px]" />
            {wishlist.length > 0 && (
              <span className="absolute top-1.5 right-1.5 text-[10px] font-mono tabular-nums font-semibold text-neutral-950">
                {wishlist.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('account')}
            aria-label="Account"
            className="w-10 h-10 flex items-center justify-center text-neutral-800 hover:bg-neutral-100 rounded-md transition-colors"
          >
            <User className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="h-10 px-4 bg-neutral-950 text-white text-xs font-medium tracking-wide flex items-center gap-2 hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Bag</span>
            <span className="font-mono tabular-nums">({cartCount})</span>
          </button>
        </div>
      </header>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-neutral-200 bg-neutral-50 px-4 sm:px-8 py-3">
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-2xl mx-auto flex items-center gap-3"
          >
            <Search className="w-4 h-4 text-neutral-400 shrink-0" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search coats, silk dresses, leather bags, boots..."
              autoFocus
              className="flex-1 bg-transparent text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none py-1.5"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-neutral-950 text-white text-xs font-medium whitespace-nowrap shrink-0"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="p-2 text-neutral-500 hover:text-neutral-950"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <nav className="lg:hidden border-t border-neutral-200 bg-white px-4 py-4 flex flex-col gap-1">
          {[
            { label: 'Home', action: () => navigate('home') },
            { label: 'Shop All', action: () => navigate('shop', { categorySlug: 'all' }) },
            {
              label: "Women's Fashion",
              action: () => navigate('shop', { categorySlug: 'womens-fashion' }),
            },
            {
              label: "Men's Fashion",
              action: () => navigate('shop', { categorySlug: 'mens-fashion' }),
            },
            {
              label: 'Accessories',
              action: () => navigate('shop', { categorySlug: 'accessories' }),
            },
            {
              label: 'Footwear',
              action: () => navigate('shop', { categorySlug: 'footwear' }),
            },
            { label: 'Track Order', action: () => navigate('track') },
            {
              label: customerUser ? `Account (${customerUser.name})` : 'Sign In / Account',
              action: () => navigate('account'),
            },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                item.action();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left py-3 px-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50 border-b border-neutral-100 last:border-0"
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
