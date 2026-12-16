import React from 'react';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { FashionMedia } from './FashionMedia';

export function ProductCard({ product }: { product: Product }) {
  const { navigate, wishlist, toggleWishlist, setQuickViewProduct, addToCart } = useStore();
  const isWishlisted = wishlist.includes(product.id);
  const hasDiscount =
    product.discountPrice !== null && product.discountPrice < product.price;
  const displayPrice = hasDiscount ? product.discountPrice! : product.price;

  return (
    <article className="group flex flex-col bg-white">
      <div className="relative overflow-hidden bg-[#F4F4F5]">
        <button
          type="button"
          onClick={() => navigate('product', { productId: product.id })}
          className="block w-full text-left focus-visible:outline-2 focus-visible:outline-neutral-950"
          aria-label={`View ${product.name}`}
        >
          <FashionMedia
            src={product.images[0]}
            alt={product.name}
            aspect="3/4"
          />
        </button>

        {/* Quiet top-left editorial text tag (never a pill) */}
        {(product.stock === 0 || product.newArrival || hasDiscount) && (
          <div className="pointer-events-none absolute top-3 left-3 bg-white/95 px-2.5 py-1 text-[11px] font-medium tracking-wider uppercase text-neutral-900">
            {product.stock === 0
              ? 'Sold Out'
              : hasDiscount
                ? `Save ${Math.round(((product.price - displayPrice) / product.price) * 100)}%`
                : 'New Arrival'}
          </div>
        )}

        {/* Wishlist icon button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-3 right-3 w-10 h-10 flex items-center justify-center bg-white/95 text-neutral-900 hover:bg-neutral-950 hover:text-white transition-colors"
        >
          <Heart
            className="w-4 h-4"
            fill={isWishlisted ? 'currentColor' : 'none'}
            strokeWidth={1.6}
          />
        </button>

        {/* Hover action strip */}
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-within:opacity-100 focus-within:translate-y-0 transition-all duration-200">
          <button
            type="button"
            disabled={product.stock === 0}
            onClick={() =>
              addToCart(
                product,
                product.sizes[0] || 'M',
                product.colors[0]?.name || 'Default',
                1
              )
            }
            className="flex-1 h-10 bg-neutral-950 text-white text-xs font-medium tracking-wide flex items-center justify-center gap-1.5 hover:bg-neutral-800 disabled:bg-neutral-400 transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {product.stock === 0 ? 'Out of Stock' : 'Quick Add'}
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label={`Quick view ${product.name}`}
            className="w-10 h-10 bg-white text-neutral-950 border border-neutral-200 flex items-center justify-center hover:bg-neutral-100 transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Metadata block - clean unboxed typography */}
      <div className="pt-4 flex flex-col gap-1">
        <div className="flex items-center justify-between text-xs text-neutral-500">
          <span className="uppercase tracking-wider">{product.categoryName}</span>
          <span className="tabular-nums">
            {product.colors.length} {product.colors.length === 1 ? 'shade' : 'shades'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate('product', { productId: product.id })}
          className="text-left text-[15px] font-medium text-neutral-950 hover:underline underline-offset-4 line-clamp-1"
        >
          {product.name}
        </button>

        <div className="flex items-baseline gap-2.5 pt-0.5 tabular-nums">
          <span className="text-sm font-semibold text-neutral-950">
            ${displayPrice.toFixed(2)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-neutral-400 line-through">
              ${product.price.toFixed(2)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
