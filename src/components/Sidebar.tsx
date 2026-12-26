import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  Watch,
  Truck,
  Moon,
  Sun,
  LogOut,
  X,
  ExternalLink,
} from 'lucide-react';
import type { AdminPage } from '../types/admin';

interface SidebarProps {
  activePage: AdminPage;
  onNavigate: (page: AdminPage) => void;
  pendingCount: number;
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenStorefront: () => void;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: AdminPage; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'accueil', label: 'Accueil', icon: LayoutDashboard },
  { id: 'commandes', label: 'Commandes', icon: ShoppingBag },
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'produits', label: 'Montres', icon: Watch },
  { id: 'reglages', label: 'Livraison', icon: Truck },
];

export function Sidebar({
  activePage,
  onNavigate,
  pendingCount,
  darkMode,
  onToggleTheme,
  onOpenStorefront,
  onLogout,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const content = (
    <div className="flex h-full flex-col bg-[#0e1014] text-neutral-300">
      <div className="flex items-center justify-between px-6 py-6 border-b border-white/10">
        <button
          type="button"
          onClick={() => {
            onNavigate('accueil');
            onCloseMobile();
          }}
          className="text-xl font-extrabold tracking-[0.28em] text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          ACIER
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="md:hidden rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white cursor-pointer"
          aria-label="Fermer le menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Navigation principale">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#d8a657] text-[#17110a] font-semibold'
                  : 'text-neutral-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" strokeWidth={active ? 2.2 : 1.75} />
                <span>{item.label}</span>
              </span>
              {item.id === 'commandes' && pendingCount > 0 && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    active ? 'text-[#17110a]/80 font-semibold' : 'text-[#d8a657]'
                  }`}
                >
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-white/10 px-3 py-4">
        <button
          type="button"
          onClick={() => {
            onOpenStorefront();
            onCloseMobile();
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#d8a657] hover:bg-white/8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ExternalLink className="w-4 h-4 shrink-0" />
          <span>Voir la boutique</span>
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-neutral-300 hover:bg-white/8 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {darkMode ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
          <span>{darkMode ? 'Mode clair' : 'Mode sombre'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onLogout();
            onCloseMobile();
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-neutral-400 hover:bg-white/8 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Déconnexion</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:block w-60 shrink-0 sticky top-0 h-screen border-r border-white/10">
        {content}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-black/60 backdrop-blur-[2px]"
          onClick={onCloseMobile}
        >
          <aside
            className="h-full w-64 max-w-[82vw]"
            onClick={(e) => e.stopPropagation()}
          >
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
