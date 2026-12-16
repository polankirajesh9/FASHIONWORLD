import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

type SortOption = 'newest' | 'popularity' | 'price_asc' | 'price_desc';
type PriceRange = 'all' | 'under_250' | '250_450' | 'over_450';

export function ShopPage() {
  const {
    products,
    categories,
    shopCategoryFilter,
    setShopCategoryFilter,
    shopSearchQuery,
    setShopSearchQuery,
  } = useStore();

  const [priceRange, setPriceRange] = useState<PriceRange>('all');
  const [sizeFilter, setSizeFilter] = useState<string>('all');
  const [colorFilter, setColorFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const allSizes = ['S', 'M', 'L', 'XL', 'XXL'];
  const availableColors = useMemo(() => {
    const names = new Set<string>();
    products.forEach((p) => p.colors.forEach((c) => names.add(c.name)));
    return Array.from(names).slice(0, 10);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (shopCategoryFilter !== 'all') {
        const cat = categories.find((c) => c.slug === shopCategoryFilter);
        if (cat && p.categoryId !== cat.id) return false;
      }

      if (shopSearchQuery.trim()) {
        const q = shopSearchQuery.trim().toLowerCase();
        const hay = `${p.name} ${p.description} ${p.categoryName} ${p.materials}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      const effectivePrice =
        p.discountPrice !== null && p.discountPrice < p.price ? p.discountPrice : p.price;
      if (priceRange === 'under_250' && effectivePrice >= 250) return false;
      if (priceRange === '250_450' && (effectivePrice < 250 || effectivePrice > 450)) return false;
      if (priceRange === 'over_450' && effectivePrice <= 450) return false;

      if (sizeFilter !== 'all' && !p.sizes.includes(sizeFilter)) return false;

      if (
        colorFilter !== 'all' &&
        !p.colors.some((c) => c.name.toLowerCase() === colorFilter.toLowerCase())
      ) {
        return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      const priceA = a.discountPrice ?? a.price;
      const priceB = b.discountPrice ?? b.price;
      switch (sortBy) {
        case 'price_asc':
          return priceA - priceB;
        case 'price_desc':
          return priceB - priceA;
        case 'popularity':
          return (
            Number(b.bestSeller) * 10 +
            b.reviewCount * 2 +
            b.rating -
            (Number(a.bestSeller) * 10 + a.reviewCount * 2 + a.rating)
          );
        case 'newest':
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
  }, [
    products,
    categories,
    shopCategoryFilter,
    shopSearchQuery,
    priceRange,
    sizeFilter,
    colorFilter,
    sortBy,
  ]);

  const clearFilters = () => {
    setShopCategoryFilter('all');
    setShopSearchQuery('');
    setPriceRange('all');
    setSizeFilter('all');
    setColorFilter('all');
    setSortBy('newest');
  };

  const activeCategoryName =
    shopCategoryFilter === 'all'
      ? 'All Collections'
      : categories.find((c) => c.slug === shopCategoryFilter)?.name || 'Collection';

  const filterPanel = (
    <div className="space-y-8">
      {/* Category */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-950 mb-3">
          Category
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => setShopCategoryFilter('all')}
            className={`w-full text-left py-1.5 text-sm transition-colors ${
              shopCategoryFilter === 'all'
                ? 'font-semibold text-neutral-950 underline underline-offset-4'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            All Collections
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setShopCategoryFilter(cat.slug)}
              className={`w-full text-left py-1.5 text-sm transition-colors ${
                shopCategoryFilter === cat.slug
                  ? 'font-semibold text-neutral-950 underline underline-offset-4'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Price */}
      <div className="pt-6 border-t border-neutral-200">
        <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-950 mb-3">
          Price Range
        </h3>
        <div className="space-y-1.5">
          {[
            { key: 'all', label: 'All Prices' },
            { key: 'under_250', label: 'Under $250' },
            { key: '250_450', label: '$250 – $450' },
            { key: 'over_450', label: '$450+' },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setPriceRange(opt.key as PriceRange)}
              className={`w-full text-left py-1.5 text-sm transition-colors ${
                priceRange === opt.key
                  ? 'font-semibold text-neutral-950 underline underline-offset-4'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Size */}
      <div className="pt-6 border-t border-neutral-200">
        <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-950 mb-3">
          Size
        </h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSizeFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium border transition-colors ${
              sizeFilter === 'all'
                ? 'border-neutral-950 bg-neutral-950 text-white'
                : 'border-neutral-200 text-neutral-700 hover:border-neutral-950'
            }`}
          >
            All
          </button>
          {allSizes.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setSizeFilter(sz)}
              className={`px-3 py-1.5 text-xs font-medium border transition-colors ${
                sizeFilter === sz
                  ? 'border-neutral-950 bg-neutral-950 text-white'
                  : 'border-neutral-200 text-neutral-700 hover:border-neutral-950'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div className="pt-6 border-t border-neutral-200">
        <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-950 mb-3">
          Color
        </h3>
        <select
          value={colorFilter}
          onChange={(e) => setColorFilter(e.target.value)}
          className="w-full h-10 px-3 bg-white border border-neutral-300 text-sm text-neutral-900 focus:outline-none focus:border-neutral-950"
        >
          <option value="all">All Colors</option>
          {availableColors.map((col) => (
            <option key={col} value={col}>
              {col}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={clearFilters}
        className="w-full h-10 border border-neutral-300 text-xs font-semibold uppercase tracking-wider text-neutral-800 hover:border-neutral-950 transition-colors"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 lg:py-14">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-neutral-200">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">
            MY FASHION WORLD Catalog
          </p>
          <h1 className="font-editorial text-3xl sm:text-5xl font-medium text-neutral-950 mt-1">
            {activeCategoryName}
          </h1>
          <p className="text-sm text-neutral-500 mt-2 tabular-nums">
            Showing {filteredProducts.length} of {products.length} pieces
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={shopSearchQuery}
              onChange={(e) => setShopSearchQuery(e.target.value)}
              placeholder="Search catalog..."
              className="w-full h-10 pl-9 pr-8 border border-neutral-300 text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-950"
            />
            {shopSearchQuery && (
              <button
                type="button"
                onClick={() => setShopSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-950"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort products"
            className="h-10 px-3 bg-white border border-neutral-300 text-sm text-neutral-950 focus:outline-none focus:border-neutral-950"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="popularity">Popularity</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden h-10 px-4 border border-neutral-300 text-xs font-semibold uppercase tracking-wider flex items-center gap-2"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">{filterPanel}</aside>

        {/* Mobile Filter Drawer */}
        {mobileFiltersOpen && (
          <div className="lg:hidden p-5 border border-neutral-200 bg-neutral-50">
            {filterPanel}
          </div>
        )}

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {filteredProducts.length === 0 ? (
            <div className="border border-neutral-200 bg-neutral-50 p-12 text-center">
              <p className="font-editorial text-2xl text-neutral-950">
                No pieces match your current filters
              </p>
              <p className="text-sm text-neutral-500 mt-2">
                Try broadening your size, price range, or search terms.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 h-10 px-6 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-10">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
