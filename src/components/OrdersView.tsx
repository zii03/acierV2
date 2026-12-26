import { useMemo, useState } from 'react';
import {
  Search,
  Download,
  Printer,
  Phone,
  MessageCircle,
  Plus,
  StickyNote,
  X,
  RotateCcw,
} from 'lucide-react';
import {
  ALL_STATUSES,
  STATUS_TRANSITIONS,
  type DeliveryMode,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type Product,
  type ShippingSettings,
} from '../types/admin';
import {
  buildWhatsappUrl,
  computeOrderTotal,
  exportOrdersToCsv,
  formatDA,
  formatShortDate,
  getStatusLabel,
  getStatusToneClass,
} from '../utils/format';
import { GEO } from '../data/geo';
import { ConfirmModal } from './ConfirmModal';

interface OrdersViewProps {
  orders: Order[];
  products: Product[];
  shipping: ShippingSettings;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  statusFilter: string;
  onStatusFilterChange: (s: string) => void;
  onUpdateStatus: (orderId: number, nextStatus: OrderStatus) => void;
  onBulkUpdateStatus: (orderIds: number[], nextStatus: OrderStatus) => void;
  onSaveNote: (orderId: number, note: string) => void;
  onCreateOrder: (order: Omit<Order, 'id' | 'ref' | 'creeLe'>) => void;
  onOpenSlip: (order: Order) => void;
}

const PAGE_SIZE = 15;

export function OrdersView({
  orders,
  products,
  shipping,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onUpdateStatus,
  onBulkUpdateStatus,
  onSaveNote,
  onCreateOrder,
  onOpenSlip,
}: OrdersViewProps) {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkStatus, setBulkStatus] = useState<OrderStatus>('confirmée');
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    description: string;
    destructive?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const [noteOrder, setNoteOrder] = useState<Order | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  // New Order Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newNom, setNewNom] = useState('');
  const [newTel, setNewTel] = useState('');
  const [newWilayaCode, setNewWilayaCode] = useState(16); // Alger
  const [newCommune, setNewCommune] = useState('Hydra');
  const [newMode, setNewMode] = useState<DeliveryMode>('domicile');
  const [newPayment, setNewPayment] = useState<PaymentMethod>('livraison');
  const [newProductId, setNewProductId] = useState<number>(products[0]?.id ?? 101);
  const [newQty, setNewQty] = useState(1);
  const [newNote, setNewNote] = useState('');
  const [newError, setNewError] = useState('');

  const selectedWilaya = useMemo(
    () => GEO.find((w) => w[0] === newWilayaCode) ?? GEO[0],
    [newWilayaCode]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => b.id - a.id)
      .filter((o) => {
        if (statusFilter && o.statut !== statusFilter) return false;
        if (q) {
          const hay = `${o.id} ${o.ref} ${o.nom} ${o.tel} ${o.wilaya} ${o.commune}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (dateFrom) {
          const d = new Date(o.creeLe);
          if (d < new Date(`${dateFrom}T00:00:00`)) return false;
        }
        if (dateTo) {
          const d = new Date(o.creeLe);
          if (d > new Date(`${dateTo}T23:59:59`)) return false;
        }
        return true;
      });
  }, [orders, searchQuery, statusFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const allVisibleSelected =
    paginated.length > 0 && paginated.every((o) => selectedIds.includes(o.id));

  const toggleAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !paginated.some((o) => o.id === id)));
    } else {
      const next = new Set([...selectedIds, ...paginated.map((o) => o.id)]);
      setSelectedIds(Array.from(next));
    }
  };

  const toggleOne = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleResetFilters = () => {
    onSearchChange('');
    onStatusFilterChange('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const handleStatusClick = (order: Order, nextStatus: OrderStatus) => {
    if (nextStatus === 'annulée') {
      setPendingConfirm({
        title: `Annuler la commande #${order.id} ?`,
        description: `La commande de ${order.nom} (${formatDA(order.total)}) sera marquée comme annulée.`,
        destructive: true,
        onConfirm: () => {
          onUpdateStatus(order.id, nextStatus);
          setPendingConfirm(null);
        },
      });
      return;
    }
    onUpdateStatus(order.id, nextStatus);
  };

  const handleApplyBulk = () => {
    if (selectedIds.length === 0) return;
    setPendingConfirm({
      title: `Modifier ${selectedIds.length} commande${selectedIds.length > 1 ? 's' : ''} ?`,
      description: `Les commandes sélectionnées compatibles seront passées au statut « ${bulkStatus} ».`,
      destructive: bulkStatus === 'annulée',
      onConfirm: () => {
        onBulkUpdateStatus(selectedIds, bulkStatus);
        setSelectedIds([]);
        setPendingConfirm(null);
      },
    });
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nom = newNom.trim();
    const tel = newTel.trim().replace(/\s+/g, '');
    if (!nom) {
      setNewError('Le nom du client est obligatoire.');
      return;
    }
    if (!/^0[567]\d{8}$/.test(tel)) {
      setNewError('Entrez un numéro algérien valide (ex : 0551489210).');
      return;
    }
    const product = products.find((p) => p.id === newProductId) ?? products[0];
    if (!product) {
      setNewError('Sélectionnez une montre.');
      return;
    }
    const qty = Math.max(1, Math.min(20, Math.round(newQty)));
    const lignes = [
      {
        produitId: product.id,
        nom: `${product.marque} — ${product.nom}`,
        quantite: qty,
        prix: product.prix,
      },
    ];
    const fee = newMode === 'bureau' ? shipping.bureau : shipping.domicile;
    const total = computeOrderTotal(lignes, fee);
    const initialStatus: OrderStatus = newPayment === 'edahabia' ? 'en attente' : 'à confirmer';

    onCreateOrder({
      statut: initialStatus,
      paiement: newPayment,
      mode: newMode,
      nom,
      tel,
      wilaya: selectedWilaya[1],
      commune: newCommune || selectedWilaya[2][0] || selectedWilaya[1],
      total,
      lignes,
      note: newNote.trim(),
    });
    setNewNom('');
    setNewTel('');
    setNewQty(1);
    setNewNote('');
    setNewError('');
    setDrawerOpen(false);
    setPage(1);
  };

  const hasFilters = Boolean(searchQuery || statusFilter || dateFrom || dateTo);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Commandes
          </h1>
          <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">
            <span className="font-mono tabular-nums">{filtered.length}</span> commande{filtered.length > 1 ? 's' : ''} trouvée{filtered.length > 1 ? 's' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportOrdersToCsv(filtered)}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#13171e] px-3.5 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:border-[#d8a657] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exporter CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0e1014] dark:bg-[#d8a657] px-3.5 py-2 text-xs font-semibold text-white dark:text-[#17110a] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nouvelle commande</span>
          </button>
        </div>
      </div>

      {/* Filters bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setPage(1);
            }}
            placeholder="Nom, téléphone, wilaya, commune..."
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] pl-9 pr-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:border-[#d8a657] focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            onStatusFilterChange(e.target.value);
            setPage(1);
          }}
          aria-label="Filtrer par statut"
          className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
        >
          <option value="">Tous les statuts</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {getStatusLabel(s)}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
          <span>Du</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-2.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
          />
          <span>au</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-2.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
          />
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 px-3 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Effacer</span>
          </button>
        )}
      </div>

      {/* Bulk action bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d8a657]/50 bg-[#d8a657]/10 px-4 py-2.5">
          <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
            <span className="font-mono tabular-nums font-semibold">{selectedIds.length}</span> commande{selectedIds.length > 1 ? 's' : ''} sélectionnée{selectedIds.length > 1 ? 's' : ''}
          </p>
          <div className="flex items-center gap-2">
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value as OrderStatus)}
              aria-label="Nouveau statut groupé"
              className="rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-[#13171e] px-3 py-1.5 text-xs font-medium text-neutral-900 dark:text-neutral-100"
            >
              {(['confirmée', 'expédiée', 'livrée', 'annulée'] as OrderStatus[]).map((s) => (
                <option key={s} value={s}>
                  {getStatusLabel(s)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleApplyBulk}
              className="rounded-lg bg-[#0e1014] dark:bg-[#d8a657] px-3.5 py-1.5 text-xs font-semibold text-white dark:text-[#17110a] hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Appliquer
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-lg px-2 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Désélectionner
            </button>
          </div>
        </div>
      )}

      {/* Orders Table */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleAllVisible}
                    aria-label="Tout cocher"
                    className="rounded border-neutral-300 accent-[#d8a657] cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3">Commande</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Articles</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {paginated.map((order) => {
                const nextOptions = STATUS_TRANSITIONS[order.paiement]?.[order.statut] ?? [];
                const checked = selectedIds.includes(order.id);
                return (
                  <tr
                    key={order.id}
                    className={`align-top transition-colors ${
                      checked
                        ? 'bg-[#d8a657]/6'
                        : 'hover:bg-neutral-50/70 dark:hover:bg-white/[0.02]'
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOne(order.id)}
                        aria-label={`Sélectionner la commande ${order.id}`}
                        className="mt-0.5 rounded border-neutral-300 accent-[#d8a657] cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                        #{order.id}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
                        {formatShortDate(order.creeLe)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 min-w-[180px]">
                      <div className="font-medium text-neutral-900 dark:text-neutral-100">
                        {order.nom}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                        <a
                          href={`tel:${order.tel}`}
                          className="inline-flex items-center gap-1 font-mono tabular-nums hover:text-neutral-900 dark:hover:text-white"
                        >
                          <Phone className="w-3 h-3" />
                          {order.tel}
                        </a>
                        <span aria-hidden="true">·</span>
                        <a
                          href={buildWhatsappUrl(order.tel, order.id, order.nom)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:underline"
                        >
                          <MessageCircle className="w-3 h-3" />
                          WhatsApp
                        </a>
                      </div>
                      <div className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                        {order.wilaya} · {order.commune}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 min-w-[190px]">
                      <div className="space-y-1 text-xs text-neutral-700 dark:text-neutral-300">
                        {order.lignes.map((line, idx) => (
                          <div key={`${order.id}-${idx}`}>
                            <span className="font-mono font-semibold tabular-nums">{line.quantite} ×</span>{' '}
                            <span>{line.nom}</span>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                        {formatDA(order.total)}
                      </div>
                      <div className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                        {order.paiement === 'edahabia' ? 'Edahabia' : 'Livraison'} ·{' '}
                        {order.mode === 'bureau' ? 'Relais' : 'Domicile'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className={`text-xs font-semibold ${getStatusToneClass(order.statut)}`}>
                        {getStatusLabel(order.statut)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 min-w-[210px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {nextOptions.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => handleStatusClick(order, s)}
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              s === 'annulée'
                                ? 'border-neutral-200 dark:border-neutral-700 text-rose-700 dark:text-rose-400 hover:border-rose-400 dark:hover:border-rose-500'
                                : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:border-[#d8a657] hover:text-neutral-900 dark:hover:text-white'
                            }`}
                          >
                            → {s}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => onOpenSlip(order)}
                          className="inline-flex items-center gap-1 rounded-md border border-neutral-200 dark:border-neutral-700 px-2.5 py-1 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:border-[#d8a657] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          title="Bon de livraison"
                        >
                          <Printer className="w-3 h-3" />
                          <span>Bon</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setNoteOrder(order);
                            setNoteDraft(order.note);
                          }}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            order.note
                              ? 'border-[#d8a657]/60 text-[#9c6f21] dark:text-[#d8a657]'
                              : 'border-neutral-200 dark:border-neutral-700 text-neutral-500 dark:text-neutral-400 hover:border-[#d8a657]'
                          }`}
                          title="Note interne"
                        >
                          <StickyNote className="w-3 h-3" />
                          <span>{order.note ? 'Note' : '+ note'}</span>
                        </button>
                      </div>
                      {order.note && (
                        <p className="mt-1.5 max-w-[260px] truncate text-[11px] text-neutral-500 dark:text-neutral-400" title={order.note}>
                          {order.note}
                        </p>
                      )}
                    </td>
                  </tr>
                );
              })}

              {paginated.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                      Aucune commande ne correspond à vos filtres.
                    </p>
                    {hasFilters && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="mt-3 rounded-lg border border-neutral-200 dark:border-neutral-700 px-3.5 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:border-[#d8a657] cursor-pointer"
                      >
                        Réinitialiser les filtres
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filtered.length > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-neutral-200 dark:border-neutral-800 px-4 py-3 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="tabular-nums">
              {filtered.length} commande(s) · page {safePage}/{totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-md border border-neutral-200 dark:border-neutral-700 px-3 py-1.5 font-medium text-neutral-700 dark:text-neutral-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                ← Précédent
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-md border border-neutral-200 dark:border-neutral-700 px-3 py-1.5 font-medium text-neutral-700 dark:text-neutral-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Suivant →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Note modal */}
      {noteOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
          onClick={() => setNoteOrder(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                Note interne — Commande #{noteOrder.id}
              </h3>
              <button
                type="button"
                onClick={() => setNoteOrder(null)}
                className="rounded-lg p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              {noteOrder.nom} · {noteOrder.tel}
            </p>
            <textarea
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              maxLength={500}
              rows={4}
              placeholder="Ajouter un commentaire interne (horaire de rappel, adresse précise...)"
              className="mt-4 w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] p-3 text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
            />
            <div className="mt-1 flex justify-between text-[11px] text-neutral-400">
              <span>Laissez vide pour supprimer la note.</span>
              <span className="font-mono tabular-nums">{noteDraft.length}/500</span>
            </div>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setNoteOrder(null)}
                className="rounded-lg border border-neutral-200 dark:border-neutral-700 px-4 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveNote(noteOrder.id, noteDraft.trim());
                  setNoteOrder(null);
                }}
                className="rounded-lg bg-[#0e1014] dark:bg-[#d8a657] px-4 py-2 text-xs font-semibold text-white dark:text-[#17110a] cursor-pointer"
              >
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New order drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col border-l border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 px-6 py-4">
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                Nouvelle commande manuelle
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {newError && (
                <p className="rounded-lg border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-xs font-medium text-rose-800 dark:text-rose-200">
                  {newError}
                </p>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  Nom complet
                </label>
                <input
                  type="text"
                  value={newNom}
                  onChange={(e) => setNewNom(e.target.value)}
                  required
                  placeholder="Ex : Yacine Benali"
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  Téléphone
                </label>
                <input
                  type="tel"
                  value={newTel}
                  onChange={(e) => setNewTel(e.target.value)}
                  required
                  placeholder="0551489210"
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 font-mono text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    Wilaya
                  </label>
                  <select
                    value={newWilayaCode}
                    onChange={(e) => {
                      const code = Number(e.target.value);
                      setNewWilayaCode(code);
                      const w = GEO.find((x) => x[0] === code);
                      setNewCommune(w?.[2]?.[0] ?? '');
                    }}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
                  >
                    {GEO.map(([code, name]) => (
                      <option key={code} value={code}>
                        {String(code).padStart(2, '0')} — {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    Commune
                  </label>
                  <select
                    value={newCommune}
                    onChange={(e) => setNewCommune(e.target.value)}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
                  >
                    {selectedWilaya[2].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    Montre
                  </label>
                  <select
                    value={newProductId}
                    onChange={(e) => setNewProductId(Number(e.target.value))}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.marque} — {p.nom} ({formatDA(p.prix)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    Qté
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={newQty}
                    onChange={(e) => setNewQty(Number(e.target.value))}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 font-mono text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    Livraison
                  </label>
                  <select
                    value={newMode}
                    onChange={(e) => setNewMode(e.target.value as DeliveryMode)}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
                  >
                    <option value="domicile">
                      À domicile ({shipping.domicile === null ? 'selon transporteur' : formatDA(shipping.domicile)})
                    </option>
                    <option value="bureau">
                      Point relais ({shipping.bureau === null ? 'selon transporteur' : formatDA(shipping.bureau)})
                    </option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    Paiement
                  </label>
                  <select
                    value={newPayment}
                    onChange={(e) => setNewPayment(e.target.value as PaymentMethod)}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
                  >
                    <option value="livraison">À la livraison</option>
                    <option value="edahabia">Edahabia</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  Note interne (facultatif)
                </label>
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  rows={2}
                  maxLength={500}
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
                />
              </div>

              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0b0d11] p-3 flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  Total estimé
                </span>
                <span className="font-mono text-base font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                  {formatDA(
                    computeOrderTotal(
                      [
                        {
                          produitId: newProductId,
                          quantite: Math.max(1, newQty),
                          prix: products.find((p) => p.id === newProductId)?.prix ?? null,
                        },
                      ],
                      newMode === 'bureau' ? shipping.bureau : shipping.domicile
                    )
                  )}
                </span>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg border border-neutral-200 dark:border-neutral-700 px-4 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0e1014] dark:bg-[#d8a657] px-4 py-2 text-xs font-semibold text-white dark:text-[#17110a] hover:opacity-90 cursor-pointer"
                >
                  Créer la commande
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingConfirm)}
        title={pendingConfirm?.title ?? ''}
        description={pendingConfirm?.description ?? ''}
        destructive={pendingConfirm?.destructive}
        onConfirm={() => pendingConfirm?.onConfirm()}
        onCancel={() => setPendingConfirm(null)}
      />
    </div>
  );
}
