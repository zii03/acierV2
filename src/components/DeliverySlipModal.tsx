import { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import type { Order } from '../types/admin';
import { formatDA, formatFullDate } from '../utils/format';

interface DeliverySlipModalProps {
  order: Order | null;
  onClose: () => void;
}

export function DeliverySlipModal({ order, onClose }: DeliverySlipModalProps) {
  useEffect(() => {
    if (!order) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [order, onClose]);

  if (!order) return null;

  const isPaidOnline =
    order.paiement === 'edahabia' &&
    (order.statut === 'payée' || order.statut === 'expédiée' || order.statut === 'livrée');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Bon de livraison numéro ${order.id}`}
    >
      <div
        id="bon-livraison-print"
        className="w-full max-w-xl rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white text-neutral-900 p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-neutral-200 pb-5">
          <div>
            <p className="text-xl font-extrabold tracking-[0.28em] text-[#0e1014]">ACIER</p>
            <p className="mt-1 text-xs text-neutral-500">
              Bon de livraison n° <span className="font-mono font-semibold">{order.id}</span> ·{' '}
              <span className="font-mono">{formatFullDate(order.creeLe)}</span>
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-neutral-400">{order.ref}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="print:hidden rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900 cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 text-sm">
          <div>
            <p className="text-xs font-medium text-neutral-500">Destinataire</p>
            <p className="mt-1 text-base font-semibold text-neutral-900">{order.nom}</p>
            <p className="mt-0.5 font-mono text-xs text-neutral-700">{order.tel}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-neutral-500">Adresse de livraison</p>
            <p className="mt-1 text-sm font-medium text-neutral-900">
              {order.commune}, {order.wilaya}
            </p>
            <p className="mt-0.5 text-xs text-neutral-600">
              {order.mode === 'bureau' ? 'Point relais / Bureau' : 'Livraison à domicile'}
            </p>
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-lg border border-neutral-200">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-medium text-neutral-500">
                <th className="px-4 py-2.5">Article</th>
                <th className="px-4 py-2.5 text-center">Qté</th>
                <th className="px-4 py-2.5 text-right">Prix unitaire</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {order.lignes.map((line, i) => (
                <tr key={i}>
                  <td className="px-4 py-2.5 font-medium text-neutral-900">{line.nom}</td>
                  <td className="px-4 py-2.5 text-center font-mono tabular-nums text-neutral-700">
                    {line.quantite}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-neutral-900">
                    {formatDA(line.prix)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {order.note && (
          <div className="mt-4 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs text-neutral-700">
            <span className="font-semibold">Note :</span> {order.note}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-neutral-200 pt-5">
          <div>
            <p className="text-xs font-medium text-neutral-500">Règlement</p>
            <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-neutral-900">
              {isPaidOnline ? 'Déjà payé en ligne' : `À encaisser : ${formatDA(order.total)}`}
            </p>
          </div>
          <div className="print:hidden flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-neutral-200 px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              Retour
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0e1014] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimer</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
