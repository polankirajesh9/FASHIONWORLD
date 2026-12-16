/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { QuickViewModal } from './components/QuickViewModal';
import { ToastContainer } from './components/ToastContainer';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { AccountPage } from './pages/AccountPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function AppShell() {
  const { view, loading, error, refreshStorefront } = useStore();

  if (view === 'admin') {
    return (
      <>
        <AdminDashboardPage />
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-950">
      <Navbar />

      {loading ? (
        <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-16 animate-pulse space-y-10">
          <div className="h-[460px] bg-neutral-100" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="aspect-[3/4] bg-neutral-100" />
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="flex-1 max-w-lg mx-auto px-4 py-24 text-center space-y-4">
          <h1 className="font-editorial text-3xl text-neutral-950">
            Unable to Load Storefront
          </h1>
          <p className="text-sm text-neutral-600">{error}</p>
          <button
            type="button"
            onClick={refreshStorefront}
            className="h-10 px-6 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-wider"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="flex-1">
          {view === 'home' && <HomePage />}
          {view === 'shop' && <ShopPage />}
          {view === 'product' && <ProductDetailsPage />}
          {view === 'checkout' && <CheckoutPage />}
          {view === 'account' && <AccountPage />}
          {view === 'track' && <TrackOrderPage />}
        </div>
      )}

      <Footer />
      <CartDrawer />
      <QuickViewModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
