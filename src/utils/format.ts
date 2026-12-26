import type { Order, OrderStatus, Product } from '../types/admin';

export function formatDA(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return 'À confirmer';
  }
  return `${Math.round(amount).toLocaleString('fr-FR')} DA`;
}

export function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('fr-FR');
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) +
    ' ' +
    d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function buildWhatsappUrl(tel: string, orderId?: number, customerName?: string): string {
  const digits = tel.replace(/\D/g, '');
  const intl = digits.startsWith('0') ? `213${digits.slice(1)}` : digits.startsWith('213') ? digits : `213${digits}`;
  const msg = orderId
    ? `Bonjour ${customerName ?? ''}, nous vous contactons concernant votre commande #${orderId} chez ACIER.`
    : '';
  return msg
    ? `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/${intl}`;
}

export function getStatusLabel(status: OrderStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function getStatusToneClass(status: OrderStatus): string {
  switch (status) {
    case 'livrée':
    case 'payée':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'confirmée':
    case 'expédiée':
      return 'text-sky-700 dark:text-sky-400';
    case 'à confirmer':
    case 'en attente':
      return 'text-amber-700 dark:text-amber-400';
    case 'annulée':
    case 'non payée':
      return 'text-rose-700 dark:text-rose-400';
  }
}

export function getStatusBarColor(status: OrderStatus): string {
  switch (status) {
    case 'livrée':
    case 'payée':
      return '#16a34a';
    case 'confirmée':
    case 'expédiée':
      return '#0284c7';
    case 'à confirmer':
    case 'en attente':
      return '#d97706';
    case 'annulée':
    case 'non payée':
      return '#dc2626';
  }
}

function escapeCsvCell(value: string | number | null): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportOrdersToCsv(orders: Order[], filename = 'commandes-acier.csv'): void {
  const headers = [
    'N°',
    'Référence',
    'Date',
    'Nom',
    'Téléphone',
    'Wilaya',
    'Commune',
    'Mode',
    'Total DA',
    'Paiement',
    'Statut',
    'Note',
  ];
  const rows = orders.map((o) => [
    o.id,
    o.ref,
    formatShortDate(o.creeLe),
    o.nom,
    o.tel,
    o.wilaya,
    o.commune,
    o.mode === 'bureau' ? 'Point relais' : 'À domicile',
    o.total ?? '',
    o.paiement === 'edahabia' ? 'Edahabia' : 'À la livraison',
    o.statut,
    o.note,
  ]);
  const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(';')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function computeOrderTotal(
  items: { produitId: number; quantite: number; prix: number | null }[],
  shippingFee: number | null
): number | null {
  if (items.length === 0) return null;
  if (items.some((i) => i.prix === null)) return null;
  const sub = items.reduce((acc, i) => acc + (i.prix ?? 0) * i.quantite, 0);
  return sub + (shippingFee ?? 0);
}

export function findProductById(products: Product[], id: number): Product | undefined {
  return products.find((p) => p.id === id);
}
