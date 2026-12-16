import React, { useEffect, useState } from 'react';
import { Heart, LogOut, Package, Trash2, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import type { Order, UserProfile } from '../types';
import { FashionMedia } from '../components/FashionMedia';

type AuthMode = 'login' | 'signup' | 'forgot';
type AccountTab = 'profile' | 'orders' | 'wishlist';

export function AccountPage() {
  const {
    customerToken,
    customerUser,
    setCustomerSession,
    updateCustomerProfileState,
    logoutCustomer,
    wishlist,
    toggleWishlist,
    products,
    addToCart,
    navigate,
    notify,
  } = useStore();

  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [tab, setTab] = useState<AccountTab>('profile');

  // Auth form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [previewResetCode, setPreviewResetCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Profile form states
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileAddress, setProfileAddress] = useState('');
  const [profileCity, setProfileCity] = useState('');
  const [profileState, setProfileState] = useState('');
  const [profilePin, setProfilePin] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    if (customerUser) {
      setProfileName(customerUser.name);
      setProfilePhone(customerUser.phone);
      setProfileAddress(customerUser.address);
      setProfileCity(customerUser.city);
      setProfileState(customerUser.state);
      setProfilePin(customerUser.pinCode);
    }
  }, [customerUser]);

  useEffect(() => {
    if (!customerToken || tab !== 'orders') return;
    setLoadingOrders(true);
    apiFetch<{ orders: Order[] }>('/api/user/orders', {}, customerToken)
      .then((res) => setOrders(res.orders))
      .catch(() => {})
      .finally(() => setLoadingOrders(false));
  }, [customerToken, tab]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{
        token: string;
        user: UserProfile;
        wishlist: string[];
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setCustomerSession(res.token, res.user, res.wishlist);
      notify(`Welcome back, ${res.user.name}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Login failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{
        token: string;
        user: UserProfile;
        wishlist: string[];
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, password }),
      });
      setCustomerSession(res.token, res.user, res.wishlist);
      notify('Account created successfully.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Sign up failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string; previewResetCode?: string }>(
        '/api/auth/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify({ email }),
        }
      );
      if (res.previewResetCode) setPreviewResetCode(res.previewResetCode);
      notify(res.message, 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to process request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, code: resetCode, newPassword: password }),
      });
      notify(res.message, 'success');
      setPreviewResetCode(null);
      setResetCode('');
      setPassword('');
      setAuthMode('login');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Reset failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerToken) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>(
        '/api/auth/profile',
        {
          method: 'PUT',
          body: JSON.stringify({
            name: profileName,
            phone: profilePhone,
            address: profileAddress,
            city: profileCity,
            state: profileState,
            pinCode: profilePin,
          }),
        },
        customerToken
      );
      updateCustomerProfileState(res.user);
      notify('Profile updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save profile.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  if (!customerUser) {
    return (
      <main className="max-w-[1440px] mx-auto px-4 sm:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Auth Form */}
          <div className="lg:col-span-5 border border-neutral-200 p-6 sm:p-8 space-y-6">
            <div className="flex border-b border-neutral-200">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`flex-1 pb-3 text-xs font-semibold uppercase tracking-wider border-b-2 ${
                  authMode === 'login'
                    ? 'border-neutral-950 text-neutral-950'
                    : 'border-transparent text-neutral-500'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('signup')}
                className={`flex-1 pb-3 text-xs font-semibold uppercase tracking-wider border-b-2 ${
                  authMode === 'signup'
                    ? 'border-neutral-950 text-neutral-950'
                    : 'border-transparent text-neutral-500'
                }`}
              >
                Create Account
              </button>
            </div>

            {authMode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-11 px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setAuthMode('forgot')}
                    className="text-xs text-neutral-500 hover:text-neutral-950 underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-[0.14em]"
                >
                  {submitting ? 'Signing In...' : 'Sign In'}
                </button>
              </form>
            )}

            {authMode === 'signup' && (
              <form onSubmit={handleSignup} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-11 px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Password (min 6 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-11 px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-[0.14em]"
                >
                  {submitting ? 'Creating Account...' : 'Create Account'}
                </button>
              </form>
            )}

            {authMode === 'forgot' && (
              <div className="space-y-4">
                <h2 className="font-editorial text-2xl font-medium text-neutral-950">
                  Reset Password
                </h2>
                {!previewResetCode ? (
                  <form onSubmit={handleRequestReset} className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Account Email
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full h-11 px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-neutral-950"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full h-11 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider"
                    >
                      Send Verification Code
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleCompleteReset} className="space-y-4">
                    <div className="bg-neutral-50 border border-neutral-200 p-3 text-xs text-neutral-700">
                      Verification Code:{' '}
                      <span className="font-mono font-semibold text-neutral-950">
                        {previewResetCode}
                      </span>
                    </div>
                    <input
                      type="text"
                      required
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      placeholder="Enter 6-digit code"
                      className="w-full h-11 px-3.5 border border-neutral-300 font-mono text-sm"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="New password (min 6 characters)"
                      className="w-full h-11 px-3.5 border border-neutral-300 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full h-11 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider"
                    >
                      Update Password
                    </button>
                  </form>
                )}
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className="text-xs text-neutral-500 hover:text-neutral-950 underline"
                >
                  Back to Sign In
                </button>
              </div>
            )}
          </div>

          {/* Guest Wishlist Preview */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">
                Saved Pieces
              </p>
              <h2 className="font-editorial text-3xl font-medium text-neutral-950 mt-1">
                Your Wishlist ({wishlistProducts.length})
              </h2>
            </div>

            {wishlistProducts.length === 0 ? (
              <div className="border border-neutral-200 bg-neutral-50 p-10 text-center">
                <Heart className="w-8 h-8 text-neutral-300 mx-auto mb-3" />
                <p className="text-sm text-neutral-600">
                  Save pieces while browsing to revisit them anytime.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {wishlistProducts.map((p) => (
                  <div key={p.id} className="border border-neutral-200 p-4 flex gap-4">
                    <button
                      type="button"
                      onClick={() => navigate('product', { productId: p.id })}
                      className="w-20 shrink-0"
                    >
                      <FashionMedia src={p.images[0]} alt={p.name} aspect="3/4" />
                    </button>
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-sm font-medium text-neutral-950">{p.name}</p>
                        <p className="text-xs font-mono tabular-nums text-neutral-600 mt-1">
                          ${(p.discountPrice ?? p.price).toFixed(2)}
                        </p>
                      </div>
                      <div className="flex gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            addToCart(p, p.sizes[0] || 'M', p.colors[0]?.name || 'Default', 1)
                          }
                          className="flex-1 h-8 bg-neutral-950 text-white text-[11px] font-medium"
                        >
                          Add to Bag
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleWishlist(p.id)}
                          aria-label="Remove from wishlist"
                          className="w-8 h-8 border border-neutral-300 flex items-center justify-center text-neutral-500 hover:text-neutral-950"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-neutral-200">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">Client Account</p>
          <h1 className="font-editorial text-4xl font-medium text-neutral-950 mt-1">
            Welcome, {customerUser.name}
          </h1>
        </div>
        <button
          type="button"
          onClick={logoutCustomer}
          className="h-10 px-4 border border-neutral-300 text-xs font-semibold uppercase tracking-wider text-neutral-800 hover:border-neutral-950 inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-6 border-b border-neutral-200 mt-6">
        {[
          { key: 'profile' as const, label: 'My Profile', icon: User },
          { key: 'orders' as const, label: 'My Orders', icon: Package },
          { key: 'wishlist' as const, label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`py-3.5 text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 border-b-2 transition-colors ${
                tab === item.key
                  ? 'border-neutral-950 text-neutral-950'
                  : 'border-transparent text-neutral-500 hover:text-neutral-950'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="pt-8">
        {tab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-2xl border border-neutral-200 p-6 sm:p-8 space-y-5"
          >
            <h2 className="font-editorial text-2xl font-medium text-neutral-950">
              Personal & Default Shipping Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Email</label>
                <input
                  type="email"
                  disabled
                  value={customerUser.email}
                  className="w-full h-10 px-3 border border-neutral-200 bg-neutral-50 text-sm text-neutral-500"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Phone</label>
                <input
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">PIN Code</label>
                <input
                  type="text"
                  value={profilePin}
                  onChange={(e) => setProfilePin(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-neutral-600 mb-1">Street Address</label>
                <input
                  type="text"
                  value={profileAddress}
                  onChange={(e) => setProfileAddress(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">City</label>
                <input
                  type="text"
                  value={profileCity}
                  onChange={(e) => setProfileCity(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">State</label>
                <input
                  type="text"
                  value={profileState}
                  onChange={(e) => setProfileState(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="h-11 px-7 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider"
            >
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        )}

        {tab === 'orders' && (
          <div className="space-y-4">
            {loadingOrders ? (
              <p className="text-sm text-neutral-500">Loading your orders...</p>
            ) : orders.length === 0 ? (
              <div className="border border-neutral-200 p-10 text-center">
                <p className="font-editorial text-2xl text-neutral-950">No orders placed yet</p>
                <button
                  type="button"
                  onClick={() => navigate('shop')}
                  className="mt-4 h-10 px-6 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              orders.map((order) => (
                <div key={order.id} className="border border-neutral-200 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
                    <div>
                      <p className="font-mono text-sm font-semibold text-neutral-950">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-neutral-500">
                        Placed {new Date(order.createdAt).toLocaleDateString()} ·{' '}
                        {order.paymentMethod.toUpperCase()} ({order.paymentStatus})
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold uppercase tracking-wider text-neutral-950">
                        {order.orderStatus}
                      </p>
                      <p className="font-mono tabular-nums text-sm font-semibold text-neutral-950">
                        ${order.total.toFixed(2)}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    {order.items.map((i, idx) => (
                      <div key={idx} className="flex justify-between text-neutral-700">
                        <span>
                          {i.productName} ({i.size}, {i.color}) × {i.quantity}
                        </span>
                        <span className="font-mono tabular-nums">
                          ${(i.unitPrice * i.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'wishlist' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {wishlistProducts.length === 0 ? (
              <p className="text-sm text-neutral-500 col-span-full">Your wishlist is empty.</p>
            ) : (
              wishlistProducts.map((p) => (
                <div key={p.id} className="border border-neutral-200 p-4 flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('product', { productId: p.id })}
                  >
                    <FashionMedia src={p.images[0]} alt={p.name} aspect="3/4" />
                  </button>
                  <div>
                    <p className="text-sm font-medium text-neutral-950 truncate">{p.name}</p>
                    <p className="text-xs font-mono tabular-nums text-neutral-600 mt-0.5">
                      ${(p.discountPrice ?? p.price).toFixed(2)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        addToCart(p, p.sizes[0] || 'M', p.colors[0]?.name || 'Default', 1)
                      }
                      className="flex-1 h-9 bg-neutral-950 text-white text-xs font-medium"
                    >
                      Add to Bag
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(p.id)}
                      aria-label="Remove"
                      className="w-9 h-9 border border-neutral-300 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </main>
  );
}
