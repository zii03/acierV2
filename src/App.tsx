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
import { api, ApiError } from './utils/api';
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

const THEME_KEY = 'acier-theme';
const VIDE: AdminStoreState = { orders: [], products: [], shipping: { domicile: null, bureau: null } };

export default function App() {
  const [state, setState] = useState<AdminStoreState>(VIDE);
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
  // null = vérification en cours. L'accès est toujours décidé par le serveur.
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [activePage, setActivePage] = useState<AdminPage>('accueil');
  const [period, setPeriod] = useState<PeriodDays>(30);
  const [ordersSearch, setOrdersSearch] = useState('');
  const [ordersStatusFilter, setOrdersStatusFilter] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [slipOrder, setSlipOrder] = useState<Order | null>(null);
  const [toast, setToast] = useState<string | null>(null);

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

  const fail = (e: unknown) => {
    if (e instanceof ApiError && e.statut === 401) {
      setAuthenticated(false);
      setLoaded(false);
      setState(VIDE);
    }
    showToast(e instanceof Error ? e.message : 'Une erreur est survenue.');
  };

  const loadCatalogue = () =>
    api.catalogue<{ produits: Product[]; frais: ShippingSettings }>()
      .then((d) => setState({ orders: [], products: d.produits, shipping: { domicile: d.frais.domicile ?? null, bureau: d.frais.bureau ?? null } }))
      .catch(fail);

  const loadAdmin = async (auto = false) => {
    const d = await api.etat<AdminStoreState>(auto);
    setState((prev) => {
      const last = prev.orders[0]?.id ?? 0;
      if (auto && last && (d.orders[0]?.id ?? 0) > last) showToast('🔔 Nouvelle commande');
      return d;
    });
    setLoaded(true);
  };

  useEffect(() => {
    if (mode === 'boutique') {
      loadCatalogue();
      return;
    }
    api.session()
      .then(async (ok) => {
        setAuthenticated(ok);
        if (ok) await loadAdmin();
      })
      .catch((e) => { setAuthenticated(false); fail(e); });
  }, [mode]);

  useEffect(() => {
    if (mode !== 'admin' || !authenticated) return;
    const timer = window.setInterval(() => loadAdmin(true).catch(fail), 30000);
    return () => window.clearInterval(timer);
  }, [mode, authenticated]);

  // Retour de la page de paiement : seul le serveur sait si la commande est payée.
  useEffect(() => {
    const back = new URLSearchParams(window.location.search).get('paiement');
    if (!back) return;
    showToast(back === 'retour' ? 'Paiement en cours de vérification.' : 'Paiement non abouti.');
    window.history.replaceState(null, '', window.location.pathname);
  }, []);

  const handleLogin = async (mdp: string): Promise<string | null> => {
    try {
      await api.session();
      await api.admin('entrer', { mdp });
      await api.session();
      await loadAdmin();
      setAuthenticated(true);
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : 'Connexion impossible.';
    }
  };

  const handleLogout = async () => {
    try {
      await api.admin('sortir');
    } catch (e) {
      fail(e);
      return;
    }
    setAuthenticated(false);
    setLoaded(false);
    setState(VIDE);
    await api.session().catch(fail);
  };

  const run = async <T,>(action: string, body: unknown, message: (r: T) => string) => {
    try {
      const r = await api.admin<T>(action, body);
      await loadAdmin();
      showToast(message(r));
    } catch (e) {
      fail(e);
    }
  };

  const orderBody = (o: Omit<Order, 'id' | 'ref' | 'creeLe'>) => ({
    items: Object.fromEntries(o.lignes.map((l) => [l.produitId, l.quantite])),
    mode: o.mode, nom: o.nom, tel: o.tel, wilaya: o.wilaya, commune: o.commune,
    paiement: o.paiement, note: o.note,
  });

  const handleUpdateOrderStatus = (orderId: number, nextStatus: OrderStatus) =>
    run('statut', { ids: [orderId], statut: nextStatus }, () => `Commande #${orderId} passée en « ${nextStatus} ».`);

  const handleBulkUpdateStatus = (orderIds: number[], nextStatus: OrderStatus) =>
    run<{ modifiees: number }>('statut', { ids: orderIds, statut: nextStatus }, (r) =>
      `${r.modifiees} commande(s) passée(s) en « ${nextStatus} ».` +
      (r.modifiees < orderIds.length ? ' Les autres ne permettent pas ce changement.' : ''));

  const handleSaveNote = (orderId: number, note: string) =>
    run('note', { id: orderId, note }, () => (note ? 'Note enregistrée.' : 'Note supprimée.'));

  // Commande du client : le serveur recalcule les prix et renvoie le numéro.
  const handlePlaceOrder = async (payload: Omit<Order, 'id' | 'ref' | 'creeLe'>): Promise<Order | null> => {
    const r = await api.commander<{ id: number; ref: string; total: number | null; url?: string }>(payload.paiement, orderBody(payload));
    if (r.url) {
      window.location.assign(r.url);
      return null;
    }
    return { ...payload, id: r.id, ref: r.ref, total: r.total, creeLe: new Date().toISOString() };
  };

  const handleCreateOrder = (payload: Omit<Order, 'id' | 'ref' | 'creeLe'>) =>
    run<{ id: number }>('commande', orderBody(payload), (r) => `Nouvelle commande #${r.id} créée.`);

  const handleSaveProduct = (product: Omit<Product, 'id'> & { id?: number }) =>
    run('produit', product, () => 'Montre enregistrée.');

  const handleToggleProductVisibility = (productId: number) =>
    run('visible', { id: productId }, () => 'Visibilité modifiée.');

  const handleSaveShipping = (shipping: ShippingSettings) =>
    run('livraison', shipping, () => 'Frais de livraison enregistrés.');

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
          onPlaceOrder={handlePlaceOrder}
          onOpenAdmin={openAdmin}
          onToast={showToast}
        />
      ) : authenticated === null || (authenticated && !loaded) ? (
        <div className="flex min-h-screen items-center justify-center bg-[#0b0d11] text-sm text-neutral-400">Chargement…</div>
      ) : !authenticated ? (
        <LoginScreen onLogin={handleLogin} />
      ) : (
        <div className="flex min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
          <Sidebar
            activePage={activePage}
            onNavigate={setActivePage}
            pendingCount={pendingCount}
            darkMode={darkMode}
            onToggleTheme={() => setDarkMode((d) => !d)}
            onOpenStorefront={openStorefront}
            onLogout={handleLogout}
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
