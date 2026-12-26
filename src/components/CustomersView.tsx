import { useMemo, useState } from 'react';
import { Search, MessageCircle, Phone } from 'lucide-react';
import type { CustomerSummary, Order } from '../types/admin';
import { buildWhatsappUrl, formatDA, formatFullDate } from '../utils/format';

interface CustomersViewProps {
  orders: Order[];
  onViewCustomerOrders: (tel: string) => void;
}

export function CustomersView({ orders, onViewCustomerOrders }: CustomersViewProps) {
  const [search, setSearch] = useState('');
  const [profileFilter, setProfileFilter] = useState<'tous' | 'fidèle' | 'à vérifier' | 'nouveau'>('tous');

  const customers = useMemo<CustomerSummary[]>(() => {
    const map = new Map<string, CustomerSummary>();
    orders.forEach((o) => {
      const existing = map.get(o.tel);
      const isDelivered = o.statut === 'livrée';
      const isCancelled = o.statut === 'annulée' || o.statut === 'non payée';
      if (!existing) {
        map.set(o.tel, {
          tel: o.tel,
          nom: o.nom,
          wilaya: o.wilaya,
          totalCommandes: 1,
          totalLivre: isDelivered ? o.total ?? 0 : 0,
          livrees: isDelivered ? 1 : 0,
          annulees: isCancelled ? 1 : 0,
          dernierAchat: o.creeLe,
          profil: 'nouveau',
        });
      } else {
        existing.totalCommandes += 1;
        if (isDelivered) {
          existing.livrees += 1;
          existing.totalLivre += o.total ?? 0;
        }
        if (isCancelled) {
          existing.annulees += 1;
        }
        if (new Date(o.creeLe) > new Date(existing.dernierAchat)) {
          existing.dernierAchat = o.creeLe;
          existing.nom = o.nom;
          existing.wilaya = o.wilaya;
        }
      }
    });

    const list = Array.from(map.values()).map((c) => {
      let profil: CustomerSummary['profil'] = 'nouveau';
      if (c.annulees >= 2) profil = 'à vérifier';
      else if (c.livrees >= 2) profil = 'fidèle';
      return { ...c, profil };
    });

    return list.sort((a, b) => b.totalLivre - a.totalLivre || b.totalCommandes - a.totalCommandes);
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (profileFilter !== 'tous' && c.profil !== profileFilter) return false;
      if (q) {
        const hay = `${c.nom} ${c.tel} ${c.wilaya}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [customers, search, profileFilter]);

  const profileCounts = useMemo(() => {
    return {
      tous: customers.length,
      fidèle: customers.filter((c) => c.profil === 'fidèle').length,
      'à vérifier': customers.filter((c) => c.profil === 'à vérifier').length,
      nouveau: customers.filter((c) => c.profil === 'nouveau').length,
    };
  }, [customers]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
          Clients
        </h1>
        <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">
          Historique consolidé par numéro de téléphone (<span className="font-mono tabular-nums">{customers.length}</span> clients).
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un client..."
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#13171e] pl-9 pr-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:border-[#d8a657] focus:outline-none"
          />
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] p-1">
          {([
            ['tous', 'Tous'],
            ['fidèle', 'Fidèles'],
            ['à vérifier', 'À vérifier'],
            ['nouveau', 'Nouveaux'],
          ] as const).map(([key, label]) => {
            const active = profileFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setProfileFilter(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0e1014] text-white dark:bg-[#d8a657] dark:text-[#17110a]'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                {label}{' '}
                <span className="font-mono tabular-nums opacity-75">{profileCounts[key]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                <th className="px-5 py-3">Client</th>
                <th className="px-5 py-3">Téléphone</th>
                <th className="px-5 py-3">Wilaya</th>
                <th className="px-5 py-3 text-right">Commandes</th>
                <th className="px-5 py-3 text-right">Livré</th>
                <th className="px-5 py-3">Dernière</th>
                <th className="px-5 py-3">Profil</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {filtered.map((c) => (
                <tr
                  key={c.tel}
                  className="hover:bg-neutral-50/80 dark:hover:bg-white/[0.02] transition-colors"
                >
                  <td className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => onViewCustomerOrders(c.tel)}
                      className="font-medium text-neutral-900 dark:text-neutral-100 hover:text-[#9c6f21] dark:hover:text-[#d8a657] hover:underline text-left cursor-pointer"
                    >
                      {c.nom}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2 text-xs">
                      <a
                        href={`tel:${c.tel}`}
                        className="inline-flex items-center gap-1 font-mono tabular-nums text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white"
                      >
                        <Phone className="w-3 h-3 text-neutral-400" />
                        {c.tel}
                      </a>
                      <a
                        href={buildWhatsappUrl(c.tel)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-700 dark:text-emerald-400 hover:underline"
                        aria-label={`Contacter ${c.nom} sur WhatsApp`}
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-neutral-600 dark:text-neutral-400">
                    {c.wilaya}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums text-neutral-900 dark:text-neutral-100">
                    {c.totalCommandes}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                    {formatDA(c.totalLivre)}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
                    {formatFullDate(c.dernierAchat)}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap text-xs font-semibold">
                    {c.profil === 'à vérifier' ? (
                      <span className="text-rose-700 dark:text-rose-400">
                        À vérifier ({c.annulees} annulée{c.annulees > 1 ? 's' : ''})
                      </span>
                    ) : c.profil === 'fidèle' ? (
                      <span className="text-emerald-700 dark:text-emerald-400">Fidèle</span>
                    ) : (
                      <span className="text-sky-700 dark:text-sky-400">Nouveau</span>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
                    Aucun client trouvé.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
