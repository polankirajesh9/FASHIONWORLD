import React, { useEffect, useState } from 'react';
import { ArrowRight, Heart, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { FashionMedia } from './FashionMedia';

export function QuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    addToCart,
    wishlist,
    toggleWishlist,
    navigate,
  } = useStore();

  const [size, setSize] = useState('M');
  const [color, setColor] = useState('');

  useEffect(() => {
    if (quickViewProduct) {
      setSize(quickViewProduct.sizes[0] || 'M');
      setColor(quickViewProduct.colors[0]?.name || 'Default');
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const hasDiscount =
    quickViewProduct.discountPrice !== null &&
    quickViewProduct.discountPrice < quickViewProduct.price;
  const price = hasDiscount ? quickViewProduct.discountPrice! : quickViewProduct.price;
  const isWishlisted = wishlist.includes(quickViewProduct.id);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white max-w-3xl w-full grid grid-cols-1 md:grid-cols-12 border border-neutral-200 relative overflow-hidden">
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-10 w-9 h-9 bg-white/95 flex items-center justify-center text-neutral-600 hover:text-neutral-950"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="md:col-span-6 bg-[#F4F4F5]">
          <FashionMedia
            src={quickViewProduct.images[0]}
            alt={quickViewProduct.name}
            aspect="3/4"
          />
        </div>

        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">
              {quickViewProduct.categoryName}
            </p>
            <h3 className="font-editorial text-2xl sm:text-3xl font-medium text-neutral-950">
              {quickViewProduct.name}
            </h3>
            <div className="flex items-baseline gap-2.5 tabular-nums">
              <span className="text-xl font-semibold text-neutral-950">
                ${price.toFixed(2)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-neutral-400 line-through">
                  ${quickViewProduct.price.toFixed(2)}
                </span>
              )}
            </div>
            <p className="text-sm text-neutral-600 line-clamp-3 leading-relaxed">
              {quickViewProduct.description}
            </p>

            {/* Color */}
            <div className="pt-2">
              <p className="text-xs text-neutral-500 mb-2">Color: {color}</p>
              <div className="flex gap-2">
                {quickViewProduct.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setColor(c.name)}
                    aria-label={c.name}
                    className={`w-7 h-7 rounded-full border p-0.5 ${
                      color === c.name ? 'border-neutral-950' : 'border-neutral-300'
                    }`}
                  >
                    <span
                      className="block w-full h-full rounded-full"
                      style={{ backgroundColor: c.hex }}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Size */}
            <div className="pt-1">
              <p className="text-xs text-neutral-500 mb-2">Size: {size}</p>
              <div className="flex flex-wrap gap-1.5">
                {quickViewProduct.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSize(sz)}
                    className={`px-3 py-1.5 text-xs font-medium border ${
                      size === sz
                        ? 'border-neutral-950 bg-neutral-950 text-white'
                        : 'border-neutral-300 text-neutral-800 hover:border-neutral-950'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={quickViewProduct.stock === 0}
                onClick={() => {
                  addToCart(quickViewProduct, size, color, 1);
                  setQuickViewProduct(null);
                }}
                className="flex-1 h-11 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider hover:bg-neutral-800 disabled:bg-neutral-300 flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                {quickViewProduct.stock === 0 ? 'Sold Out' : 'Add to Bag'}
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(quickViewProduct.id)}
                aria-label="Toggle wishlist"
                className={`w-11 h-11 border flex items-center justify-center ${
                  isWishlisted
                    ? 'border-neutral-950 bg-neutral-950 text-white'
                    : 'border-neutral-300 text-neutral-800'
                }`}
              >
                <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const id = quickViewProduct.id;
                setQuickViewProduct(null);
                navigate('product', { productId: id });
              }}
              className="w-full h-10 border border-neutral-300 text-xs font-medium text-neutral-800 hover:border-neutral-950 flex items-center justify-center gap-1.5"
            >
              View Full Product Details
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
