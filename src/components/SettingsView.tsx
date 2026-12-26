import { useState } from 'react';
import { Download, RotateCcw, Home, Building2 } from 'lucide-react';
import type { Order, ShippingSettings } from '../types/admin';
import { exportOrdersToCsv, formatDA } from '../utils/format';
import { ConfirmModal } from './ConfirmModal';

interface SettingsViewProps {
  shipping: ShippingSettings;
  orders: Order[];
  onSaveShipping: (next: ShippingSettings) => void;
  onResetDemoData: () => void;
}

export function SettingsView({
  shipping,
  orders,
  onSaveShipping,
  onResetDemoData,
}: SettingsViewProps) {
  const [domicile, setDomicile] = useState(shipping.domicile !== null ? String(shipping.domicile) : '');
  const [bureau, setBureau] = useState(shipping.bureau !== null ? String(shipping.bureau) : '');
  const [error, setError] = useState('');
  const [resetOpen, setResetOpen] = useState(false);

  const parseFee = (val: string): number | null | 'invalid' => {
    const cleaned = val.replace(/\s+/g, '');
    if (cleaned === '') return null;
    if (!/^\d+$/.test(cleaned) || Number(cleaned) > 100_000) return 'invalid';
    return Number(cleaned);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const d = parseFee(domicile);
    const b = parseFee(bureau);
    if (d === 'invalid' || b === 'invalid') {
      setError('Montant invalide : chiffres uniquement.');
      return;
    }
    setError('');
    onSaveShipping({ domicile: d, bureau: b });
  };

  const previewDomicile = parseFee(domicile);
  const previewBureau = parseFee(bureau);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
          Livraison & Réglages
        </h1>
        <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">
          Tarifs uniques appliqués sur la boutique et gestion locale des données.
        </p>
      </div>

      {/* Shipping form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] p-6 space-y-5"
      >
        <div>
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            Frais de livraison (tarif unique)
          </h2>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            Laissez vide si les frais sont définis directement par la société de livraison.
          </p>
        </div>

        {error && (
          <p className="rounded-lg border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-xs font-medium text-rose-800 dark:text-rose-200">
            {error}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="fee-domicile"
              className="mb-1.5 flex items-center gap-2 text-xs font-medium text-neutral-600 dark:text-neutral-300"
            >
              <Home className="w-3.5 h-3.5 text-neutral-400" />
              <span>Livraison à domicile (DA)</span>
            </label>
            <input
              id="fee-domicile"
              type="text"
              inputMode="numeric"
              value={domicile}
              onChange={(e) => setDomicile(e.target.value)}
              placeholder="Selon transporteur"
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3.5 py-2.5 font-mono text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
              Affiché :{' '}
              <span className="font-mono font-medium text-neutral-700 dark:text-neutral-200">
                {previewDomicile === 'invalid' ? '—' : previewDomicile === null ? 'Selon la société de livraison' : formatDA(previewDomicile)}
              </span>
            </p>
          </div>

          <div>
            <label
              htmlFor="fee-bureau"
              className="mb-1.5 flex items-center gap-2 text-xs font-medium text-neutral-600 dark:text-neutral-300"
            >
              <Building2 className="w-3.5 h-3.5 text-neutral-400" />
              <span>Point relais / Bureau (DA)</span>
            </label>
            <input
              id="fee-bureau"
              type="text"
              inputMode="numeric"
              value={bureau}
              onChange={(e) => setBureau(e.target.value)}
              placeholder="Selon transporteur"
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3.5 py-2.5 font-mono text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
              Affiché :{' '}
              <span className="font-mono font-medium text-neutral-700 dark:text-neutral-200">
                {previewBureau === 'invalid' ? '—' : previewBureau === null ? 'Selon la société de livraison' : formatDA(previewBureau)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex justify-end border-t border-neutral-100 dark:border-neutral-800 pt-4">
          <button
            type="submit"
            className="rounded-lg bg-[#0e1014] dark:bg-[#d8a657] px-5 py-2 text-xs font-semibold text-white dark:text-[#17110a] hover:opacity-90 transition-opacity cursor-pointer"
          >
            Enregistrer les tarifs
          </button>
        </div>
      </form>

      {/* Data actions */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            Données de la boutique
          </h2>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            Les modifications effectuées ici sont sauvegardées automatiquement dans votre navigateur.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => exportOrdersToCsv(orders)}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 dark:border-neutral-700 px-4 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:border-[#d8a657] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exporter toutes les commandes (CSV)</span>
          </button>
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-200 dark:border-rose-500/30 px-4 py-2 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser les données de démo</span>
          </button>
        </div>
      </div>

      <ConfirmModal
        open={resetOpen}
        title="Réinitialiser les données de démonstration ?"
        description="Toutes les commandes, notes, modifications de catalogue et tarifs de livraison enregistrés localement seront remplacés par les données initiales ACIER."
        confirmLabel="Réinitialiser"
        destructive
        onConfirm={() => {
          onResetDemoData();
          setResetOpen(false);
        }}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}
