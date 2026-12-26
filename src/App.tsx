import { useEffect, useMemo, useState } from 'react';
import { Menu, Moon, Sun, CheckCircle2, X } from 'lucide-react';
import {
  STATUS_TRANSITIONS,
  type AdminPage,
  type AdminStoreState,
  type Order,
  type OrderStatus,
  type PeriodDays,
  type Product,
  type ShippingSettings,
} from './types/admin';
import {
  THEME_KEY,
  createInitialState,
  loadAdminState,
  saveAdminState,
} from './data/seed';
import { Sidebar } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { OrdersView } from './components/OrdersView';
import { CustomersView } from './components/CustomersView';
import { ProductsView } from './components/ProductsView';
import { SettingsView } from './components/SettingsView';
import { DeliverySlipModal } from './components/DeliverySlipModal';
import { LoginScreen } from './components/LoginScreen';
import { StorefrontView } from './components/StorefrontView';

const PAGE_TITLES: Record<AdminPage, string> = {
  accueil: 'Accueil',
  commandes: 'Commandes',
  clients: 'Clients',
  produits: 'Montres',
  reglages: 'Livraison',
};

export default function App() {
  const [state, setState] = useState<AdminStoreState>(() => loadAdminState());
  const [mode, setMode] = useState<'boutique' | 'admin'>(() =>
    window.location.hash === '#admin' ? 'admin' : 'boutique'
  );
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'sombre';
    } catch {
      return false;
    }
  });
  const [authenticated, setAuthenticated] = useState(true);
  const [activePage, setActivePage] = useState<AdminPage>('accueil');
  const [period, setPeriod] = useState<PeriodDays>(30);
  const [ordersSearch, setOrdersSearch] = useState('');
  const [ordersStatusFilter, setOrdersStatusFilter] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [slipOrder, setSlipOrder] = useState<Order | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveAdminState(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (mode === 'admin' && darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'sombre' : 'clair');
    } catch {
      // ignore
    }
  }, [darkMode, mode]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (msg: string) => setToast(msg);

  const pendingCount = useMemo(
    () => state.orders.filter((o) => o.statut === 'à confirmer').length,
    [state.orders]
  );

  const handleUpdateOrderStatus = (orderId: number, nextStatus: OrderStatus) => {
    let updated = false;
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        const allowed = STATUS_TRANSITIONS[o.paiement]?.[o.statut] ?? [];
        if (!allowed.includes(nextStatus)) return o;
        updated = true;
        return { ...o, statut: nextStatus };
      }),
    }));
    if (updated) showToast(`Commande #${orderId} passée en « ${nextStatus} ».`);
  };

  const handleBulkUpdateStatus = (orderIds: number[], nextStatus: OrderStatus) => {
    let count = 0;
    const idSet = new Set(orderIds);
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (!idSet.has(o.id)) return o;
        const allowed = STATUS_TRANSITIONS[o.paiement]?.[o.statut] ?? [];
        if (!allowed.includes(nextStatus)) return o;
        count += 1;
        return { ...o, statut: nextStatus };
      }),
    }));
    const suffix = count < orderIds.length ? ' Les autres ne permettent pas ce changement.' : '';
    showToast(`${count} commande(s) passée(s) en « ${nextStatus} ».${suffix}`);
  };

  const handleSaveNote = (orderId: number, note: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? { ...o, note } : o)),
    }));
    showToast(note ? 'Note enregistrée.' : 'Note supprimée.');
  };

  const handleCreateOrder = (payload: Omit<Order, 'id' | 'ref' | 'creeLe'>): Order => {
    const nextId = state.orders.reduce((max, o) => Math.max(max, o.id), 1000) + 1;
    const newOrder: Order = {
      ...payload,
      id: nextId,
      ref: `AC-${new Date().getFullYear()}-${String(nextId).padStart(6, '0')}`,
      creeLe: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      orders: [newOrder, ...prev.orders],
    }));
    showToast(`Nouvelle commande #${nextId} créée.`);
    return newOrder;
  };

  const handleSaveProduct = (product: Omit<Product, 'id'> & { id?: number }) => {
    setState((prev) => {
      if (product.id) {
        return {
          ...prev,
          products: prev.products.map((p) =>
            p.id === product.id ? { ...product, id: p.id } : p
          ),
        };
      }
      const nextId = prev.products.reduce((max, p) => Math.max(max, p.id), 199) + 1;
      return {
        ...prev,
        products: [...prev.products, { ...product, id: nextId }],
      };
    });
    showToast('Montre enregistrée.');
  };

  const handleToggleProductVisibility = (productId: number) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, actif: !p.actif } : p
      ),
    }));
    showToast('Visibilité modifiée.');
  };

  const handleSaveShipping = (shipping: ShippingSettings) => {
    setState((prev) => ({ ...prev, shipping }));
    showToast('Frais de livraison enregistrés.');
  };

  const handleResetDemoData = () => {
    const fresh = createInitialState();
    setState(fresh);
    setOrdersSearch('');
    setOrdersStatusFilter('');
    showToast('Données de démonstration réinitialisées.');
  };

  const handleJumpToOrders = (opts: { statut?: string; q?: string }) => {
    setOrdersStatusFilter(opts.statut ?? '');
    setOrdersSearch(opts.q ?? '');
    setActivePage('commandes');
  };

  const openAdmin = () => {
    window.history.replaceState(null, '', '#admin');
    setMode('admin');
    window.scrollTo({ top: 0 });
  };

  const openStorefront = () => {
    window.history.replaceState(null, '', window.location.pathname);
    setMode('boutique');
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      {mode === 'boutique' ? (
        <StorefrontView
          products={state.products}
          shipping={state.shipping}
          onPlaceOrder={handleCreateOrder}
          onOpenAdmin={openAdmin}
          onToast={showToast}
        />
      ) : !authenticated ? (
        <LoginScreen onLogin={() => setAuthenticated(true)} />
      ) : (
        <div className="flex min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
          <Sidebar
            activePage={activePage}
            onNavigate={setActivePage}
            pendingCount={pendingCount}
            darkMode={darkMode}
            onToggleTheme={() => setDarkMode((d) => !d)}
            onOpenStorefront={openStorefront}
            onLogout={() => setAuthenticated(false)}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-[#13171e]/95 px-4 py-3.5 backdrop-blur-sm sm:px-6 lg:px-8">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="md:hidden rounded-lg border border-neutral-200 dark:border-neutral-700 p-2 text-neutral-700 dark:text-neutral-200 cursor-pointer"
                  aria-label="Ouvrir le menu"
                >
                  <Menu className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-2 text-sm min-w-0">
                  <span className="text-neutral-400 dark:text-neutral-500 whitespace-nowrap shrink-0">
                    Administration
                  </span>
                  <span className="text-neutral-300 dark:text-neutral-600" aria-hidden="true">
                    /
                  </span>
                  <span className="font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                    {PAGE_TITLES[activePage]}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setDarkMode((d) => !d)}
                  className="rounded-lg border border-neutral-200 dark:border-neutral-700 p-2 text-neutral-600 dark:text-neutral-300 hover:border-[#d8a657] hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                  aria-label={darkMode ? 'Activer le mode clair' : 'Activer le mode sombre'}
                >
                  {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
              </div>
            </header>

            <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
              {activePage === 'accueil' && (
                <OverviewView
                  orders={state.orders}
                  products={state.products}
                  period={period}
                  onPeriodChange={setPeriod}
                  onNavigate={setActivePage}
                  onJumpToOrdersFilter={handleJumpToOrders}
                  darkMode={darkMode}
                />
              )}

              {activePage === 'commandes' && (
                <OrdersView
                  orders={state.orders}
                  products={state.products}
                  shipping={state.shipping}
                  searchQuery={ordersSearch}
                  onSearchChange={setOrdersSearch}
                  statusFilter={ordersStatusFilter}
                  onStatusFilterChange={setOrdersStatusFilter}
                  onUpdateStatus={handleUpdateOrderStatus}
                  onBulkUpdateStatus={handleBulkUpdateStatus}
                  onSaveNote={handleSaveNote}
                  onCreateOrder={handleCreateOrder}
                  onOpenSlip={(o) => setSlipOrder(o)}
                />
              )}

              {activePage === 'clients' && (
                <CustomersView
                  orders={state.orders}
                  onViewCustomerOrders={(tel) => handleJumpToOrders({ q: tel })}
                />
              )}

              {activePage === 'produits' && (
                <ProductsView
                  products={state.products}
                  orders={state.orders}
                  onSaveProduct={handleSaveProduct}
                  onToggleVisibility={handleToggleProductVisibility}
                />
              )}

              {activePage === 'reglages' && (
                <SettingsView
                  shipping={state.shipping}
                  orders={state.orders}
                  onSaveShipping={handleSaveShipping}
                  onResetDemoData={handleResetDemoData}
                />
              )}
            </main>
          </div>

          <DeliverySlipModal order={slipOrder} onClose={() => setSlipOrder(null)} />
        </div>
      )}

      {/* Global Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 border border-white/10 bg-[#0b0d11] px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#d8a657]" />
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 rounded p-0.5 text-neutral-400 hover:text-white cursor-pointer"
            aria-label="Fermer la notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
