import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { FashionMedia } from './FashionMedia';

export function CartDrawer() {
  const {
    cart,
    products,
    settings,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
    cartSubtotal,
    appliedCouponCode,
    appliedDiscount,
    applyCoupon,
    removeCoupon,
    navigate,
    notify,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [applying, setApplying] = useState(false);

  if (!cartDrawerOpen) return null;

  const freeThreshold = settings?.freeShippingThreshold ?? 250;
  const standardShipping = settings?.standardShippingFee ?? 18;
  const afterDiscount = Math.max(0, cartSubtotal - appliedDiscount);
  const shippingFee = afterDiscount === 0 ? 0 : afterDiscount >= freeThreshold ? 0 : standardShipping;
  const total = Math.round((afterDiscount + shippingFee) * 100) / 100;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    try {
      await applyCoupon(couponInput);
      setCouponInput('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid coupon code.', 'error');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45">
      <div
        className="w-full max-w-md bg-white h-full flex flex-col border-l border-neutral-200 shadow-2xl"
        role="dialog"
        aria-label="Shopping Bag"
      >
        <div className="px-6 py-5 border-b border-neutral-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-neutral-950" />
            <h2 className="font-editorial text-2xl font-medium text-neutral-950">
              Shopping Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close bag"
            className="p-2 text-neutral-500 hover:text-neutral-950"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Shipping threshold progress */}
        {cart.length > 0 && (
          <div className="px-6 py-3 bg-neutral-50 border-b border-neutral-200 text-xs text-neutral-600">
            {afterDiscount >= freeThreshold ? (
              <p className="font-medium text-neutral-950">
                You have unlocked complimentary express shipping.
              </p>
            ) : (
              <p>
                Add{' '}
                <span className="font-mono tabular-nums font-semibold text-neutral-950">
                  ${(freeThreshold - afterDiscount).toFixed(2)}
                </span>{' '}
                more for complimentary shipping.
              </p>
            )}
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-neutral-200">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-neutral-300 mb-3" strokeWidth={1.25} />
              <p className="font-editorial text-2xl text-neutral-950">Your bag is empty</p>
              <p className="text-sm text-neutral-500 mt-1 max-w-xs">
                Explore tailored outerwear, mulberry silk dresses, and Italian leather essentials.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('shop');
                }}
                className="mt-6 h-11 px-6 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const product = products.find((p) => p.id === item.productId);
              if (!product) return null;
              const unitPrice =
                product.discountPrice !== null && product.discountPrice < product.price
                  ? product.discountPrice
                  : product.price;

              return (
                <div
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="py-5 flex gap-4"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setCartDrawerOpen(false);
                      navigate('product', { productId: product.id });
                    }}
                    className="w-20 shrink-0"
                  >
                    <FashionMedia src={product.images[0]} alt={product.name} aspect="3/4" />
                  </button>

                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-medium text-neutral-950 truncate">
                          {product.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId, item.size, item.color)}
                          aria-label={`Remove ${product.name}`}
                          className="text-neutral-400 hover:text-neutral-950 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        {item.color} · Size {item.size}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3">
                      <div className="flex items-center border border-neutral-300 h-8">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQuantity(item.productId, item.size, item.color, -1)
                          }
                          aria-label="Decrease quantity"
                          className="w-7 h-full flex items-center justify-center text-neutral-700 hover:bg-neutral-100"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-mono tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQuantity(item.productId, item.size, item.color, 1)
                          }
                          aria-label="Increase quantity"
                          className="w-7 h-full flex items-center justify-center text-neutral-700 hover:bg-neutral-100"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-neutral-950 font-mono tabular-nums">
                        ${(unitPrice * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Totals */}
        {cart.length > 0 && (
          <div className="border-t border-neutral-200 px-6 py-5 bg-neutral-50 space-y-4">
            {/* Coupon Form */}
            {appliedCouponCode ? (
              <div className="flex items-center justify-between bg-white border border-neutral-300 px-3 py-2 text-xs">
                <span className="font-mono font-medium text-emerald-700">
                  {appliedCouponCode} applied (-${appliedDiscount.toFixed(2)})
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-neutral-500 hover:text-neutral-950 underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Promo code (e.g. WELCOME15)"
                  className="flex-1 h-9 px-3 bg-white border border-neutral-300 text-xs focus:outline-none focus:border-neutral-950"
                />
                <button
                  type="submit"
                  disabled={applying}
                  className="h-9 px-4 border border-neutral-950 text-xs font-semibold uppercase tracking-wider hover:bg-neutral-950 hover:text-white transition-colors whitespace-nowrap"
                >
                  {applying ? '...' : 'Apply'}
                </button>
              </form>
            )}

            <div className="space-y-1.5 text-sm tabular-nums">
              <div className="flex justify-between text-neutral-600">
                <span>Subtotal</span>
                <span>${cartSubtotal.toFixed(2)}</span>
              </div>
              {appliedDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({appliedCouponCode})</span>
                  <span>-${appliedDiscount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-600">
                <span>Shipping</span>
                <span>{shippingFee === 0 ? 'Complimentary' : `$${shippingFee.toFixed(2)}`}</span>
              </div>
              <div className="flex justify-between text-base font-semibold text-neutral-950 pt-2 border-t border-neutral-200">
                <span>Estimated Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setCartDrawerOpen(false);
                navigate('checkout');
              }}
              className="w-full h-12 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-[0.14em] hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
