import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import type { Order, PaymentMethod } from '../types';
import { FashionMedia } from '../components/FashionMedia';

export function CheckoutPage() {
  const {
    cart,
    products,
    settings,
    cartSubtotal,
    appliedCouponCode,
    appliedDiscount,
    applyCoupon,
    removeCoupon,
    clearCart,
    customerToken,
    customerUser,
    navigate,
    notify,
    refreshStorefront,
    lastPlacedOrder,
    setLastPlacedOrder,
  } = useStore();

  const [customerName, setCustomerName] = useState(customerUser?.name || '');
  const [customerEmail, setCustomerEmail] = useState(customerUser?.email || '');
  const [customerPhone, setCustomerPhone] = useState(customerUser?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(customerUser?.address || '');
  const [city, setCity] = useState(customerUser?.city || '');
  const [stateName, setStateName] = useState(customerUser?.state || '');
  const [pinCode, setPinCode] = useState(customerUser?.pinCode || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [couponInput, setCouponInput] = useState('');

  // Tokenized gateway state (never stores raw card numbers or CVV in DB)
  const [gatewayOpen, setGatewayOpen] = useState(false);
  const [gatewayChannel, setGatewayChannel] = useState<'card' | 'upi'>('card');
  const [cardLast4Input, setCardLast4Input] = useState('4242');
  const [upiHandle, setUpiHandle] = useState('client@upi');
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null);
  const [paymentVerifiedRef, setPaymentVerifiedRef] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (customerUser) {
      if (!customerName) setCustomerName(customerUser.name);
      if (!customerEmail) setCustomerEmail(customerUser.email);
      if (!customerPhone) setCustomerPhone(customerUser.phone);
      if (!shippingAddress) setShippingAddress(customerUser.address);
      if (!city) setCity(customerUser.city);
      if (!stateName) setStateName(customerUser.state);
      if (!pinCode) setPinCode(customerUser.pinCode);
    }
  }, [customerUser]);

  const freeThreshold = settings?.freeShippingThreshold ?? 250;
  const standardShipping = settings?.standardShippingFee ?? 18;
  const afterDiscount = Math.max(0, cartSubtotal - appliedDiscount);
  const shippingFee = afterDiscount === 0 ? 0 : afterDiscount >= freeThreshold ? 0 : standardShipping;
  const total = Math.round((afterDiscount + shippingFee) * 100) / 100;

  if (lastPlacedOrder && cart.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-8 py-16">
        <div className="border border-neutral-200 bg-white p-8 sm:p-12 space-y-6">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="w-7 h-7" />
            <span className="text-xs font-semibold uppercase tracking-[0.16em]">
              Order Confirmed
            </span>
          </div>
          <h1 className="font-editorial text-4xl font-medium text-neutral-950">
            Thank you, {lastPlacedOrder.customerName}
          </h1>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Order{' '}
            <span className="font-mono font-semibold text-neutral-950">
              {lastPlacedOrder.orderNumber}
            </span>{' '}
            has been received. A confirmation record is ready for{' '}
            <span className="font-medium text-neutral-950">
              {lastPlacedOrder.customerEmail}
            </span>
            .
          </p>

          <div className="border-t border-b border-neutral-200 py-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <p className="text-neutral-500">Order Number</p>
              <p className="font-mono font-semibold text-neutral-950 mt-1">
                {lastPlacedOrder.orderNumber}
              </p>
            </div>
            <div>
              <p className="text-neutral-500">Status</p>
              <p className="font-semibold text-neutral-950 mt-1">
                {lastPlacedOrder.orderStatus}
              </p>
            </div>
            <div>
              <p className="text-neutral-500">Payment</p>
              <p className="font-semibold text-neutral-950 mt-1 uppercase">
                {lastPlacedOrder.paymentMethod} · {lastPlacedOrder.paymentStatus}
              </p>
            </div>
            <div>
              <p className="text-neutral-500">Total</p>
              <p className="font-mono tabular-nums font-semibold text-neutral-950 mt-1">
                ${lastPlacedOrder.total.toFixed(2)}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {lastPlacedOrder.items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm">
                <span className="text-neutral-800">
                  {item.productName} ({item.size}, {item.color}) × {item.quantity}
                </span>
                <span className="font-mono tabular-nums text-neutral-950">
                  ${(item.unitPrice * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setLastPlacedOrder(null);
                navigate('track');
              }}
              className="h-11 px-6 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => {
                setLastPlacedOrder(null);
                navigate('shop');
              }}
              className="h-11 px-6 border border-neutral-300 text-xs font-semibold uppercase tracking-wider text-neutral-950 hover:border-neutral-950"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-8 py-20 text-center">
        <h1 className="font-editorial text-4xl font-medium text-neutral-950">
          Your Shopping Bag is Empty
        </h1>
        <p className="text-sm text-neutral-500 mt-2">
          Add garments or accessories before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate('shop')}
          className="mt-6 h-11 px-7 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider"
        >
          Browse Catalog
        </button>
      </main>
    );
  }

  const startOnlinePaymentGateway = async () => {
    setProcessing(true);
    try {
      const intent = await apiFetch<{ paymentIntentId: string; amount: number }>(
        '/api/payments/create-intent',
        {
          method: 'POST',
          body: JSON.stringify({ items: cart, couponCode: appliedCouponCode }),
        }
      );
      setPaymentIntentId(intent.paymentIntentId);
      setGatewayOpen(true);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to initialize gateway.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const confirmGatewayAuthorization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentIntentId) return;
    setProcessing(true);
    try {
      const res = await apiFetch<{
        verified: boolean;
        paymentIntentId: string;
        paymentReference: string;
      }>('/api/payments/verify', {
        method: 'POST',
        body: JSON.stringify({
          paymentIntentId,
          channel: gatewayChannel,
          last4: gatewayChannel === 'card' ? cardLast4Input.replace(/\D/g, '').slice(-4) || '4242' : '',
          upiHandle: gatewayChannel === 'upi' ? upiHandle : '',
        }),
      });
      setPaymentVerifiedRef(res.paymentReference);
      setGatewayOpen(false);
      notify('Payment authorized securely by gateway.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Payment authorization failed.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentMethod === 'online' && (!paymentIntentId || !paymentVerifiedRef)) {
      await startOnlinePaymentGateway();
      return;
    }

    setProcessing(true);
    try {
      const res = await apiFetch<{ order: Order }>(
        '/api/orders',
        {
          method: 'POST',
          body: JSON.stringify({
            customerName,
            customerEmail,
            customerPhone,
            shippingAddress,
            city,
            state: stateName,
            pinCode,
            items: cart,
            couponCode: appliedCouponCode,
            paymentMethod,
            paymentIntentId,
          }),
        },
        customerToken
      );
      clearCart();
      setLastPlacedOrder(res.order);
      await refreshStorefront();
      notify(`Order ${res.order.orderNumber} placed successfully.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to place order.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 lg:py-14">
      <button
        type="button"
        onClick={() => navigate('shop')}
        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-neutral-500 hover:text-neutral-950 mb-8"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Continue Shopping
      </button>

      <h1 className="font-editorial text-4xl font-medium text-neutral-950 mb-8">Checkout</h1>

      <form
        onSubmit={handlePlaceOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start"
      >
        {/* Left: Shipping & Payment */}
        <div className="lg:col-span-7 space-y-10">
          {/* Contact & Shipping */}
          <section className="border border-neutral-200 p-6 sm:p-8 space-y-5">
            <h2 className="font-editorial text-2xl font-medium text-neutral-950">
              1. Shipping Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Claire Moreau"
                  className="w-full h-11 px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="claire@example.com"
                  className="w-full h-11 px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  minLength={7}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+1 555-0142"
                  className="w-full h-11 px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="412 Mercer Street, Apt 4B"
                  className="w-full h-11 px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="New York"
                  className="w-full h-11 px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="NY"
                    className="w-full h-11 px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                    PIN / Postal Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    placeholder="10013"
                    className="w-full h-11 px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Payment Method */}
          <section className="border border-neutral-200 p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl font-medium text-neutral-950">
                2. Payment Method
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
                <Lock className="w-3.5 h-3.5" /> Tokenized Checkout
              </span>
            </div>

            <div className="space-y-3">
              <label
                className={`flex items-start gap-4 p-4 border cursor-pointer transition-colors ${
                  paymentMethod === 'cod'
                    ? 'border-neutral-950 bg-neutral-50'
                    : 'border-neutral-200 hover:border-neutral-400'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="mt-1 accent-neutral-950"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-neutral-950">
                      Cash on Delivery (COD)
                    </span>
                    <Truck className="w-4 h-4 text-neutral-600" />
                  </div>
                  <p className="text-xs text-neutral-500 mt-1">
                    Pay in cash or contactless terminal upon doorstep delivery.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-4 p-4 border cursor-pointer transition-colors ${
                  paymentMethod === 'online'
                    ? 'border-neutral-950 bg-neutral-50'
                    : 'border-neutral-200 hover:border-neutral-400'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'online'}
                  onChange={() => setPaymentMethod('online')}
                  className="mt-1 accent-neutral-950"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-neutral-950">
                      Online Payment Gateway (Card / UPI)
                    </span>
                    <CreditCard className="w-4 h-4 text-neutral-600" />
                  </div>
                  <p className="text-xs text-neutral-500 mt-1">
                    Verified via secure hosted payment intent. Card numbers and CVVs are never
                    stored by our servers.
                  </p>
                  {paymentMethod === 'online' && paymentVerifiedRef && (
                    <p className="text-xs font-mono text-emerald-700 mt-2">
                      Authorized Reference: {paymentVerifiedRef}
                    </p>
                  )}
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 border border-neutral-200 bg-neutral-50 p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
          <h2 className="font-editorial text-2xl font-medium text-neutral-950">
            Order Summary
          </h2>

          <div className="divide-y divide-neutral-200 max-h-80 overflow-y-auto pr-1">
            {cart.map((item) => {
              const product = products.find((p) => p.id === item.productId);
              if (!product) return null;
              const unitPrice = product.discountPrice ?? product.price;
              return (
                <div
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="py-3.5 flex items-center gap-3.5"
                >
                  <div className="w-14 shrink-0">
                    <FashionMedia src={product.images[0]} alt={product.name} aspect="3/4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-neutral-950 truncate">{product.name}</p>
                    <p className="text-xs text-neutral-500">
                      {item.color} · {item.size} × {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-mono tabular-nums font-medium text-neutral-950">
                    ${(unitPrice * item.quantity).toFixed(2)}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Coupon */}
          {appliedCouponCode ? (
            <div className="flex items-center justify-between bg-white border border-neutral-300 px-3 py-2 text-xs">
              <span className="font-mono text-emerald-700 font-medium">
                {appliedCouponCode} (-${appliedDiscount.toFixed(2)})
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
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Promo code"
                className="flex-1 h-10 px-3 bg-white border border-neutral-300 text-xs focus:outline-none focus:border-neutral-950"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!couponInput.trim()) return;
                  try {
                    await applyCoupon(couponInput);
                    setCouponInput('');
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Invalid coupon.', 'error');
                  }
                }}
                className="h-10 px-4 border border-neutral-950 text-xs font-semibold uppercase tracking-wider hover:bg-neutral-950 hover:text-white transition-colors"
              >
                Apply
              </button>
            </div>
          )}

          <div className="space-y-2 text-sm border-t border-neutral-200 pt-4 tabular-nums">
            <div className="flex justify-between text-neutral-600">
              <span>Subtotal</span>
              <span>${cartSubtotal.toFixed(2)}</span>
            </div>
            {appliedDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>-${appliedDiscount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-neutral-600">
              <span>Shipping</span>
              <span>{shippingFee === 0 ? 'Complimentary' : `$${shippingFee.toFixed(2)}`}</span>
            </div>
            <div className="flex justify-between text-lg font-semibold text-neutral-950 pt-3 border-t border-neutral-200">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={processing}
            className="w-full h-12 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-[0.14em] hover:bg-neutral-800 disabled:bg-neutral-400 transition-colors"
          >
            {processing
              ? 'Processing...'
              : paymentMethod === 'online' && !paymentVerifiedRef
                ? `Authorize $${total.toFixed(2)} & Place Order`
                : `Place Order · $${total.toFixed(2)}`}
          </button>

          <p className="text-[11px] text-neutral-500 flex items-center gap-1.5 justify-center">
            <ShieldCheck className="w-3.5 h-3.5" />
            Order totals and payment status are verified server-side.
          </p>
        </aside>
      </form>

      {/* Tokenized Online Payment Gateway Modal */}
      {gatewayOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={confirmGatewayAuthorization}
            className="bg-white max-w-md w-full border border-neutral-200 p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">
                  Hosted Gateway
                </p>
                <h3 className="font-editorial text-2xl font-medium text-neutral-950">
                  Authorize Payment
                </h3>
              </div>
              <span className="font-mono tabular-nums text-lg font-semibold text-neutral-950">
                ${total.toFixed(2)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-neutral-100 p-1">
              <button
                type="button"
                onClick={() => setGatewayChannel('card')}
                className={`py-2 text-xs font-medium ${
                  gatewayChannel === 'card' ? 'bg-white text-neutral-950 shadow-xs' : 'text-neutral-600'
                }`}
              >
                Card Token
              </button>
              <button
                type="button"
                onClick={() => setGatewayChannel('upi')}
                className={`py-2 text-xs font-medium ${
                  gatewayChannel === 'upi' ? 'bg-white text-neutral-950 shadow-xs' : 'text-neutral-600'
                }`}
              >
                UPI Collect
              </button>
            </div>

            {gatewayChannel === 'card' ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-neutral-600 mb-1">
                    Last 4 Digits (Tokenized Reference)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={4}
                    pattern="\d{4}"
                    value={cardLast4Input}
                    onChange={(e) => setCardLast4Input(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="4242"
                    className="w-full h-10 px-3 border border-neutral-300 font-mono text-sm focus:outline-none focus:border-neutral-950"
                  />
                </div>
                <p className="text-[11px] text-neutral-500">
                  For PCI safety, raw PAN and CVV digits are tokenized in-gateway and never
                  transmitted to or stored in our database.
                </p>
              </div>
            ) : (
              <div>
                <label className="block text-xs text-neutral-600 mb-1">UPI ID</label>
                <input
                  type="text"
                  required
                  value={upiHandle}
                  onChange={(e) => setUpiHandle(e.target.value)}
                  placeholder="name@bank"
                  className="w-full h-10 px-3 border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
                />
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setGatewayOpen(false)}
                className="flex-1 h-11 border border-neutral-300 text-xs font-semibold uppercase tracking-wider"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={processing}
                className="flex-1 h-11 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider"
              >
                {processing ? 'Verifying...' : 'Authorize Payment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
