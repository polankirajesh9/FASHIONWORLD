import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Boxes,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  Shield,
  ShoppingBag,
  Tag,
  Users,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import type { Category, Coupon, Order, Product, UserProfile } from '../types';
import {
  AdminCategoriesSection,
  AdminInventorySection,
  AdminProductsSection,
} from './admin/AdminCatalogSections';
import {
  AdminCouponsSection,
  AdminCustomersSection,
  AdminOrdersSection,
  AdminSettingsSection,
} from './admin/AdminOperationsSections';
import type { CustomerSummary } from './admin/AdminOperationsSections';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'inventory'
  | 'coupons'
  | 'settings';

interface OverviewData {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    totalProducts: number;
    totalCustomers: number;
    pendingOrders: number;
    completedOrders: number;
    lowStockCount: number;
  };
  dailySales: { label: string; revenue: number; orders: number }[];
  weeklySales: { label: string; revenue: number; orders: number }[];
  monthlySales: { label: string; revenue: number }[];
  recentOrders: Order[];
  bestSellingProducts: { id: string; name: string; units: number; revenue: number; image: string }[];
  lowStockProducts: Product[];
}

export function AdminDashboardPage() {
  const {
    adminToken,
    adminUser,
    setAdminSession,
    logoutAdmin,
    products,
    settings,
    navigate,
    refreshStorefront,
    notify,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [chartMode, setChartMode] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Auth gate states
  const [bootstrapChecking, setBootstrapChecking] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [hasEnvPasscode, setHasEnvPasscode] = useState(false);
  const [adminName, setAdminName] = useState('Store Administrator');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Admin data states
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    apiFetch<{ configured: boolean; hasEnvPasscode: boolean }>('/api/admin/bootstrap-status')
      .then((res) => {
        setConfigured(res.configured);
        setHasEnvPasscode(res.hasEnvPasscode);
      })
      .catch(() => {})
      .finally(() => setBootstrapChecking(false));
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!adminToken) return;
    setLoadingData(true);
    try {
      const [ov, cats, ords, custs, coups] = await Promise.all([
        apiFetch<OverviewData>('/api/admin/overview', {}, adminToken),
        apiFetch<{ categories: Category[] }>('/api/admin/categories', {}, adminToken),
        apiFetch<{ orders: Order[] }>('/api/admin/orders', {}, adminToken),
        apiFetch<{ customers: CustomerSummary[] }>('/api/admin/customers', {}, adminToken),
        apiFetch<{ coupons: Coupon[] }>('/api/admin/coupons', {}, adminToken),
      ]);
      setOverview(ov);
      setAllCategories(cats.categories);
      setOrders(ords.orders);
      setCustomers(custs.customers);
      setCoupons(coups.coupons);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load admin metrics.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [adminToken, notify]);

  useEffect(() => {
    if (adminToken && adminUser?.role === 'admin') {
      loadAdminData();
    }
  }, [adminToken, adminUser, loadAdminData]);

  const handleMutationRefresh = async () => {
    await Promise.all([refreshStorefront(), loadAdminData()]);
  };

  const handleFirstRunSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    try {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/api/admin/bootstrap', {
        method: 'POST',
        body: JSON.stringify({ name: adminName, email: adminEmail, password: adminPassword }),
      });
      setAdminSession(res.token, res.user);
      setConfigured(true);
      notify('Administrator account claimed and active.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Setup failed.', 'error');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    try {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email: adminEmail, password: adminPassword }),
      });
      setAdminSession(res.token, res.user);
      notify('Signed in to Admin Console.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid admin credentials.', 'error');
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Unauthorized / Admin Auth Gate
  if (!adminToken || adminUser?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#F7F7F7] flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-md bg-white border border-neutral-200 p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">
                MY FASHION WORLD
              </p>
              <h1 className="font-editorial text-3xl font-medium text-neutral-950 mt-0.5">
                Admin Console
              </h1>
            </div>
            <Shield className="w-6 h-6 text-neutral-950" strokeWidth={1.5} />
          </div>

          {bootstrapChecking ? (
            <p className="text-sm text-neutral-500">Verifying console configuration...</p>
          ) : !configured ? (
            <form onSubmit={handleFirstRunSetup} className="space-y-4">
              <div className="bg-neutral-50 border border-neutral-200 p-3.5 text-xs text-neutral-700 leading-relaxed">
                First-run setup: claim the primary administrator account for this store. Once
                saved, this setup form locks permanently.
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Administrator Name
                </label>
                <input
                  type="text"
                  required
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Administrator Email
                </label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="owner@myfashionworld.com"
                  className="w-full h-10 px-3 border border-neutral-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Create Admin Password (min 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full h-11 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-[0.14em]"
              >
                {authSubmitting ? 'Initializing...' : 'Claim Admin Console'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              {!hasEnvPasscode && (
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Administrator Email
                  </label>
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full h-10 px-3 border border-neutral-300 text-sm"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  {hasEnvPasscode ? 'Admin Passcode' : 'Administrator Password'}
                </label>
                <input
                  type="password"
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full h-10 px-3 border border-neutral-300 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full h-11 bg-neutral-950 text-white text-xs font-semibold uppercase tracking-[0.14em]"
              >
                {authSubmitting ? 'Signing In...' : 'Sign In to Admin'}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={() => navigate('home')}
            className="w-full text-center text-xs text-neutral-500 hover:text-neutral-950 inline-flex items-center justify-center gap-1.5 pt-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  const navItems: { key: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'products', label: 'Products', icon: Package },
    { key: 'categories', label: 'Categories', icon: FolderTree },
    { key: 'orders', label: 'Orders', icon: ShoppingBag },
    { key: 'customers', label: 'Customers', icon: Users },
    { key: 'inventory', label: 'Inventory', icon: Boxes },
    { key: 'coupons', label: 'Offers & Coupons', icon: Tag },
    { key: 'settings', label: 'Website Settings', icon: Settings },
  ];

  const activeNavLabel = navItems.find((n) => n.key === tab)?.label || 'Overview';
  const activeChartData =
    chartMode === 'daily'
      ? overview?.dailySales || []
      : chartMode === 'weekly'
        ? overview?.weeklySales || []
        : overview?.monthlySales || [];

  return (
    <div className="min-h-screen bg-[#F5F5F6] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-neutral-950 text-neutral-300 flex-col justify-between shrink-0 border-r border-neutral-800">
        <div>
          <div className="h-16 px-6 flex items-center border-b border-neutral-800">
            <span className="font-editorial text-lg tracking-[0.14em] uppercase text-white">
              MY FASHION WORLD
            </span>
          </div>
          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm transition-colors ${
                    active
                      ? 'bg-white text-neutral-950 font-medium'
                      : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-neutral-800 space-y-2 text-xs">
          <div className="px-2 py-1">
            <p className="text-white font-medium truncate">{adminUser.name}</p>
            <p className="text-neutral-500 truncate">{adminUser.email}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="w-full h-9 px-3 border border-neutral-700 text-neutral-200 hover:bg-neutral-900 flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Storefront
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-black/50">
          <aside className="w-64 bg-neutral-950 text-white h-full flex flex-col p-4 space-y-2">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
              <span className="font-editorial text-lg uppercase tracking-widest">Admin</span>
              <button type="button" onClick={() => setSidebarOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setTab(item.key);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm ${
                    tab === item.key ? 'bg-white text-neutral-950 font-medium' : 'text-neutral-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-neutral-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-neutral-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-neutral-500 truncate">
              <span>Admin Console</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-neutral-950">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="hidden sm:inline-flex h-9 px-3.5 border border-neutral-300 text-xs font-medium text-neutral-800 hover:border-neutral-950 items-center gap-1.5 whitespace-nowrap"
            >
              View Storefront
            </button>
            <button
              type="button"
              onClick={logoutAdmin}
              className="h-9 px-3.5 bg-neutral-950 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1400px] w-full mx-auto space-y-8">
          {loadingData && !overview ? (
            <p className="text-sm text-neutral-500">Loading operations metrics...</p>
          ) : (
            <>
              {tab === 'overview' && overview && (
                <div className="space-y-8">
                  {/* KPI Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                    {[
                      {
                        label: 'Total Revenue',
                        val: `$${overview.kpis.totalRevenue.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`,
                      },
                      { label: 'Total Orders', val: String(overview.kpis.totalOrders) },
                      { label: 'Products', val: String(overview.kpis.totalProducts) },
                      { label: 'Customers', val: String(overview.kpis.totalCustomers) },
                      { label: 'Pending Orders', val: String(overview.kpis.pendingOrders) },
                      { label: 'Completed', val: String(overview.kpis.completedOrders) },
                      {
                        label: 'Low Stock',
                        val: String(overview.kpis.lowStockCount),
                        alert: overview.kpis.lowStockCount > 0,
                      },
                    ].map((kpi) => (
                      <div
                        key={kpi.label}
                        className="bg-white border border-neutral-200 p-4 flex flex-col justify-between"
                      >
                        <span className="text-[11px] uppercase tracking-wider text-neutral-500">
                          {kpi.label}
                        </span>
                        <span
                          className={`font-mono tabular-nums text-xl font-semibold mt-2 ${
                            kpi.alert ? 'text-amber-600' : 'text-neutral-950'
                          }`}
                        >
                          {kpi.val}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Sales & Revenue Chart */}
                  <div className="bg-white border border-neutral-200 p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                      <div className="flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-neutral-950" />
                        <h2 className="font-editorial text-2xl font-medium text-neutral-950">
                          Revenue & Sales Analytics
                        </h2>
                      </div>
                      <div className="flex items-center gap-1 bg-neutral-100 p-1 self-start sm:self-auto">
                        {[
                          { key: 'daily' as const, label: 'Daily Sales' },
                          { key: 'weekly' as const, label: 'Weekly Sales' },
                          { key: 'monthly' as const, label: 'Monthly Revenue' },
                        ].map((m) => (
                          <button
                            key={m.key}
                            type="button"
                            onClick={() => setChartMode(m.key)}
                            className={`px-3 py-1.5 text-xs font-medium ${
                              chartMode === m.key
                                ? 'bg-white text-neutral-950 shadow-xs'
                                : 'text-neutral-600'
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        {chartMode === 'monthly' ? (
                          <AreaChart data={activeChartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" />
                            <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#525252' }} />
                            <YAxis tick={{ fontSize: 12, fill: '#525252' }} />
                            <Tooltip />
                            <Area
                              type="monotone"
                              dataKey="revenue"
                              stroke="#0A0A0A"
                              fill="#0A0A0A"
                              fillOpacity={0.08}
                              strokeWidth={2}
                            />
                          </AreaChart>
                        ) : (
                          <BarChart data={activeChartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" />
                            <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#525252' }} />
                            <YAxis tick={{ fontSize: 12, fill: '#525252' }} />
                            <Tooltip />
                            <Bar dataKey="revenue" fill="#0A0A0A" radius={[2, 2, 0, 0]} />
                          </BarChart>
                        )}
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Recent Orders + Best Sellers & Low Stock */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 bg-white border border-neutral-200 p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-editorial text-xl font-medium text-neutral-950">
                          Recent Orders
                        </h3>
                        <button
                          type="button"
                          onClick={() => setTab('orders')}
                          className="text-xs underline text-neutral-600 hover:text-neutral-950"
                        >
                          View All
                        </button>
                      </div>
                      <div className="divide-y divide-neutral-200">
                        {overview.recentOrders.map((o) => (
                          <div key={o.id} className="py-3 flex items-center justify-between text-sm">
                            <div>
                              <p className="font-mono text-xs font-semibold text-neutral-950">
                                {o.orderNumber} · {o.customerName}
                              </p>
                              <p className="text-xs text-neutral-500">
                                {o.orderStatus} · {o.paymentMethod.toUpperCase()}
                              </p>
                            </div>
                            <span className="font-mono tabular-nums font-semibold text-neutral-950">
                              ${o.total.toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="lg:col-span-5 space-y-6">
                      <div className="bg-white border border-neutral-200 p-6">
                        <h3 className="font-editorial text-xl font-medium text-neutral-950 mb-4">
                          Best-Selling Products
                        </h3>
                        <div className="space-y-3">
                          {overview.bestSellingProducts.map((b) => (
                            <div key={b.id} className="flex items-center justify-between text-sm">
                              <div className="min-w-0 pr-3">
                                <p className="font-medium text-neutral-950 truncate">{b.name}</p>
                                <p className="text-xs text-neutral-500 tabular-nums">
                                  {b.units} units sold
                                </p>
                              </div>
                              <span className="font-mono tabular-nums font-semibold">
                                ${b.revenue.toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {overview.lowStockProducts.length > 0 && (
                        <div className="bg-white border border-amber-300 p-6">
                          <div className="flex items-center gap-2 text-amber-700 mb-3">
                            <AlertTriangle className="w-4 h-4" />
                            <h3 className="text-xs font-semibold uppercase tracking-wider">
                              Low Stock Alerts
                            </h3>
                          </div>
                          <div className="space-y-2 text-sm">
                            {overview.lowStockProducts.map((p) => (
                              <div key={p.id} className="flex justify-between">
                                <span className="truncate pr-2 text-neutral-800">{p.name}</span>
                                <span className="font-mono tabular-nums text-amber-700 font-semibold">
                                  {p.stock} left
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'products' && (
                <AdminProductsSection
                  products={products}
                  categories={allCategories}
                  adminToken={adminToken}
                  onMutated={handleMutationRefresh}
                  notify={notify}
                />
              )}

              {tab === 'categories' && (
                <AdminCategoriesSection
                  categories={allCategories}
                  adminToken={adminToken}
                  onMutated={handleMutationRefresh}
                  notify={notify}
                />
              )}

              {tab === 'orders' && (
                <AdminOrdersSection
                  orders={orders}
                  adminToken={adminToken}
                  onMutated={handleMutationRefresh}
                  notify={notify}
                />
              )}

              {tab === 'customers' && <AdminCustomersSection customers={customers} />}

              {tab === 'inventory' && (
                <AdminInventorySection
                  products={products}
                  adminToken={adminToken}
                  onMutated={handleMutationRefresh}
                  notify={notify}
                />
              )}

              {tab === 'coupons' && (
                <AdminCouponsSection
                  coupons={coupons}
                  adminToken={adminToken}
                  onMutated={handleMutationRefresh}
                  notify={notify}
                />
              )}

              {tab === 'settings' && settings && (
                <AdminSettingsSection
                  settings={settings}
                  adminToken={adminToken}
                  onMutated={handleMutationRefresh}
                  notify={notify}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
