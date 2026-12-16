import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Heart,
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import type { Product, Review } from '../types';
import { FashionMedia } from '../components/FashionMedia';
import { ProductCard } from '../components/ProductCard';

export function ProductDetailsPage() {
  const {
    selectedProductId,
    products,
    navigate,
    addToCart,
    wishlist,
    toggleWishlist,
    customerToken,
    customerUser,
    notify,
    refreshStorefront,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(
    () => products.find((p) => p.id === selectedProductId) || null
  );
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<'details' | 'materials' | 'shipping'>(
    'details'
  );
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Review form
  const [reviewName, setReviewName] = useState(customerUser?.name || '');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!selectedProductId) return;
    setLoadingDetail(true);
    setActiveImageIdx(0);
    setQuantity(1);
    apiFetch<{ product: Product; reviews: Review[] }>(`/api/products/${selectedProductId}`)
      .then((res) => {
        setProduct(res.product);
        setReviews(res.reviews);
        setSelectedColor(res.product.colors[0]?.name || 'Default');
        setSelectedSize(res.product.sizes[0] || 'M');
      })
      .catch((err) => {
        notify(err instanceof Error ? err.message : 'Unable to load product.', 'error');
      })
      .finally(() => setLoadingDetail(false));
  }, [selectedProductId, notify]);

  if (loadingDetail && !product) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 animate-pulse">
          <div className="lg:col-span-7 aspect-[3/4] bg-neutral-100" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-4 w-32 bg-neutral-100" />
            <div className="h-10 w-3/4 bg-neutral-100" />
            <div className="h-6 w-24 bg-neutral-100" />
            <div className="h-28 w-full bg-neutral-100" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-20 text-center">
        <p className="font-editorial text-3xl text-neutral-950">Piece Not Found</p>
        <button
          type="button"
          onClick={() => navigate('shop')}
          className="mt-6 h-11 px-6 bg-neutral-950 text-white text-xs uppercase tracking-wider"
        >
          Return to Shop
        </button>
      </div>
    );
  }

  const hasDiscount =
    product.discountPrice !== null && product.discountPrice < product.price;
  const displayPrice = hasDiscount ? product.discountPrice! : product.price;
  const isWishlisted = wishlist.includes(product.id);
  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.categoryId === product.categoryId)
    .slice(0, 4);
  const fallbackRelated =
    relatedProducts.length > 0
      ? relatedProducts
      : products.filter((p) => p.id !== product.id).slice(0, 4);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await apiFetch<{ review: Review; product: Product }>(
        `/api/products/${product.id}/reviews`,
        {
          method: 'POST',
          body: JSON.stringify({
            authorName: reviewName || customerUser?.name || 'Guest',
            rating: reviewRating,
            title: reviewTitle,
            comment: reviewComment,
          }),
        },
        customerToken
      );
      setReviews((prev) => [res.review, ...prev]);
      setProduct(res.product);
      setReviewTitle('');
      setReviewComment('');
      notify('Thank you — your review has been published.', 'success');
      refreshStorefront();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 lg:py-14">
      {/* Breadcrumb */}
      <button
        type="button"
        onClick={() => navigate('shop')}
        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-neutral-500 hover:text-neutral-950 mb-8"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to {product.categoryName}
      </button>

      {/* Main Split: Sticky Gallery + Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Product Image Gallery */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-4 lg:sticky lg:top-24">
          {/* Thumbnails */}
          <div className="sm:col-span-2 order-2 sm:order-1 flex sm:flex-col gap-3 overflow-x-auto">
            {product.images.map((img, idx) => (
              <button
                key={`${img}-${idx}`}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`w-20 sm:w-full shrink-0 border transition-colors ${
                  activeImageIdx === idx
                    ? 'border-neutral-950'
                    : 'border-neutral-200 hover:border-neutral-400'
                }`}
              >
                <FashionMedia src={img} alt={`${product.name} view ${idx + 1}`} aspect="3/4" />
              </button>
            ))}
          </div>

          {/* Primary Large Frame */}
          <div className="sm:col-span-10 order-1 sm:order-2">
            <FashionMedia
              src={product.images[activeImageIdx] || product.images[0]}
              alt={product.name}
              aspect="3/4"
            />
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2 border-b border-neutral-200 pb-6">
            <div className="flex items-center justify-between text-xs text-neutral-500">
              <span className="uppercase tracking-[0.16em]">{product.categoryName}</span>
              <span className="inline-flex items-center gap-1 tabular-nums text-neutral-800">
                <Star className="w-3.5 h-3.5 fill-neutral-950 text-neutral-950" />
                {product.rating.toFixed(1)} · {product.reviewCount}{' '}
                {product.reviewCount === 1 ? 'review' : 'reviews'}
              </span>
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-neutral-950 leading-tight [text-wrap:balance]">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3 pt-1 tabular-nums">
              <span className="text-2xl font-semibold text-neutral-950">
                ${displayPrice.toFixed(2)}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-base text-neutral-400 line-through">
                    ${product.price.toFixed(2)}
                  </span>
                  <span className="text-xs font-medium text-emerald-700">
                    Save ${(product.price - displayPrice).toFixed(2)}
                  </span>
                </>
              )}
            </div>

            <p className="text-sm text-neutral-600 leading-relaxed pt-2">
              {product.description}
            </p>
          </div>

          {/* Color Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="uppercase tracking-[0.14em] text-neutral-500">Color</span>
              <span className="font-medium text-neutral-950">{selectedColor}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {product.colors.map((c) => {
                const active = selectedColor === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    aria-label={`Select color ${c.name}`}
                    className={`w-9 h-9 rounded-full border p-0.5 transition-all ${
                      active ? 'border-neutral-950 scale-105' : 'border-neutral-300 hover:border-neutral-500'
                    }`}
                  >
                    <span
                      className="block w-full h-full rounded-full border border-black/10"
                      style={{ backgroundColor: c.hex }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="uppercase tracking-[0.14em] text-neutral-500">
                Select Size ({selectedSize})
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-neutral-700 hover:text-neutral-950 underline underline-offset-4"
              >
                <Ruler className="w-3.5 h-3.5" />
                Size Guide
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {['S', 'M', 'L', 'XL', 'XXL'].map((sz) => {
                const available = product.sizes.includes(sz);
                const active = selectedSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    disabled={!available}
                    onClick={() => setSelectedSize(sz)}
                    className={`h-11 text-xs font-semibold border transition-colors ${
                      !available
                        ? 'border-neutral-200 text-neutral-300 bg-neutral-50 cursor-not-allowed line-through'
                        : active
                          ? 'border-neutral-950 bg-neutral-950 text-white'
                          : 'border-neutral-300 text-neutral-900 hover:border-neutral-950'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between text-xs text-neutral-600">
              <span>
                {product.stock === 0
                  ? 'Out of stock'
                  : product.stock <= 6
                    ? `Low stock — only ${product.stock} left`
                    : `In stock (${product.stock} available)`}
              </span>
            </div>

            <div className="flex items-stretch gap-3">
              {/* Quantity Stepper */}
              <div className="flex items-center border border-neutral-300 h-12">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-full flex items-center justify-center text-neutral-700 hover:bg-neutral-100"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-mono tabular-nums font-medium">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  aria-label="Increase quantity"
                  className="w-10 h-full flex items-center justify-center text-neutral-700 hover:bg-neutral-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock === 0}
                onClick={() => addToCart(product, selectedSize, selectedColor, quantity)}
                className="flex-1 h-12 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-[0.14em] hover:bg-neutral-800 disabled:bg-neutral-300 transition-colors flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                {product.stock === 0 ? 'Sold Out' : 'Add to Bag'}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className={`w-12 h-12 border flex items-center justify-center transition-colors ${
                  isWishlisted
                    ? 'border-neutral-950 bg-neutral-950 text-white'
                    : 'border-neutral-300 text-neutral-900 hover:border-neutral-950'
                }`}
              >
                <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>

          {/* Product Details / Materials / Shipping Accordions */}
          <div className="border-t border-neutral-200 pt-2 divide-y divide-neutral-200">
            {[
              {
                key: 'details' as const,
                title: 'Product Details',
                content: product.details,
              },
              {
                key: 'materials' as const,
                title: 'Materials & Care',
                content: product.materials,
              },
              {
                key: 'shipping' as const,
                title: 'Shipping & Returns',
                content:
                  'Complimentary express delivery on orders over $250. All full-price items may be returned or exchanged within 30 days in unworn condition with tags attached.',
              },
            ].map((sec) => {
              const isOpen = openAccordion === sec.key;
              return (
                <div key={sec.key} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(sec.key)}
                    className="w-full flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-neutral-950"
                  >
                    <span>{sec.title}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-neutral-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-neutral-500" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm text-neutral-600 leading-relaxed">{sec.content}</p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="bg-neutral-50 border border-neutral-200 p-4 flex items-center gap-3 text-xs text-neutral-700">
            <Truck className="w-4 h-4 text-neutral-950 shrink-0" />
            <span>Dispatched within 24 hours · Cash on Delivery & Secure Online Checkout available</span>
          </div>
        </div>
      </div>

      {/* Customer Reviews */}
      <section className="mt-20 pt-14 border-t border-neutral-200 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">Client Feedback</p>
            <h2 className="font-editorial text-3xl font-medium text-neutral-950 mt-1">
              Reviews ({reviews.length})
            </h2>
          </div>

          <form
            onSubmit={handleReviewSubmit}
            className="border border-neutral-200 bg-neutral-50 p-6 space-y-4"
          >
            <h3 className="text-sm font-semibold text-neutral-950">Write a Review</h3>
            <div>
              <label className="block text-xs text-neutral-600 mb-1">Your Name</label>
              <input
                type="text"
                required
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
                placeholder="e.g. Sophia Lin"
                className="w-full h-10 px-3 bg-white border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-600 mb-1">Rating</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-1"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= reviewRating
                          ? 'fill-neutral-950 text-neutral-950'
                          : 'text-neutral-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs text-neutral-600 mb-1">Headline</label>
              <input
                type="text"
                required
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Summarize your impression"
                className="w-full h-10 px-3 bg-white border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-600 mb-1">Review</label>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share details on fit, fabric, and finish..."
                className="w-full p-3 bg-white border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="h-10 px-6 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider hover:bg-neutral-800 transition-colors"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-6">
          {reviews.length === 0 ? (
            <div className="border border-neutral-200 p-8 text-center text-sm text-neutral-500">
              No reviews yet. Be the first client to share your experience with this piece.
            </div>
          ) : (
            <div className="divide-y divide-neutral-200 border-t border-b border-neutral-200">
              {reviews.map((rev) => (
                <article key={rev.id} className="py-6 space-y-2">
                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-neutral-950">{rev.authorName}</span>
                      {rev.verifiedPurchase && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <Check className="w-3 h-3" /> Verified
                          </span>
                        </>
                      )}
                    </div>
                    <span className="tabular-nums">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating
                            ? 'fill-neutral-950 text-neutral-950'
                            : 'text-neutral-300'
                        }`}
                      />
                    ))}
                  </div>
                  <h4 className="text-sm font-semibold text-neutral-950">{rev.title}</h4>
                  <p className="text-sm text-neutral-600 leading-relaxed">{rev.comment}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Related Products */}
      <section className="mt-20 pt-14 border-t border-neutral-200">
        <div className="mb-8">
          <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">Complete the Look</p>
          <h2 className="font-editorial text-3xl font-medium text-neutral-950 mt-1">
            Related Pieces
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {fallbackRelated.map((rel) => (
            <ProductCard key={rel.id} product={rel} />
          ))}
        </div>
      </section>

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full p-6 sm:p-8 border border-neutral-200 relative">
            <button
              type="button"
              onClick={() => setSizeGuideOpen(false)}
              aria-label="Close size guide"
              className="absolute top-4 right-4 p-2 text-neutral-500 hover:text-neutral-950"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-editorial text-2xl font-medium text-neutral-950">
              Atelier Size Guide
            </h3>
            <p className="text-xs text-neutral-500 mt-1">
              Measurements reflect standard garment body fit in inches.
            </p>
            <table className="w-full mt-5 text-sm border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                  <th className="py-2 text-left">Size</th>
                  <th className="py-2 text-right">Chest</th>
                  <th className="py-2 text-right">Waist</th>
                  <th className="py-2 text-right">Hip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {[
                  { sz: 'S', c: '35–37"', w: '28–30"', h: '36–38"' },
                  { sz: 'M', c: '38–40"', w: '31–33"', h: '39–41"' },
                  { sz: 'L', c: '41–43"', w: '34–36"', h: '42–44"' },
                  { sz: 'XL', c: '44–46"', w: '37–39"', h: '45–47"' },
                  { sz: 'XXL', c: '47–49"', w: '40–42"', h: '48–50"' },
                ].map((row) => (
                  <tr key={row.sz}>
                    <td className="py-2.5 font-semibold text-neutral-950">{row.sz}</td>
                    <td className="py-2.5 text-right text-neutral-700">{row.c}</td>
                    <td className="py-2.5 text-right text-neutral-700">{row.w}</td>
                    <td className="py-2.5 text-right text-neutral-700">{row.h}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
