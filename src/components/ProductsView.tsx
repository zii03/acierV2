import { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Eye, EyeOff, X, Upload } from 'lucide-react';
import {
  WATCH_CATEGORIES,
  type Order,
  type Product,
  type WatchCategory,
} from '../types/admin';
import { formatDA } from '../utils/format';
import { WatchImage } from './WatchImage';

interface ProductsViewProps {
  products: Product[];
  orders: Order[];
  onSaveProduct: (product: Omit<Product, 'id'> & { id?: number }) => void;
  onToggleVisibility: (productId: number) => void;
}

export function ProductsView({
  products,
  orders,
  onSaveProduct,
  onToggleVisibility,
}: ProductsViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [editing, setEditing] = useState<(Omit<Product, 'id'> & { id?: number }) | null>(null);
  const [prixInput, setPrixInput] = useState('');
  const [ancienPrixInput, setAncienPrixInput] = useState('');
  const [formError, setFormError] = useState('');

  const deliveredCounts = useMemo(() => {
    const counts = new Map<number, number>();
    orders
      .filter((o) => o.statut === 'livrée')
      .forEach((o) =>
        o.lignes.forEach((l) => {
          counts.set(l.produitId, (counts.get(l.produitId) ?? 0) + l.quantite);
        })
      );
    return counts;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter && p.categorie !== categoryFilter) return false;
      if (q) {
        const hay = `${p.marque} ${p.nom} ${p.categorie} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, search, categoryFilter]);

  const openCreate = () => {
    setEditing({
      marque: '',
      nom: '',
      categorie: 'Classique',
      prix: null,
      ancienPrix: null,
      image: '',
      description: '',
      actif: true,
    });
    setPrixInput('');
    setAncienPrixInput('');
    setFormError('');
  };

  const openEdit = (p: Product) => {
    setEditing({ ...p });
    setPrixInput(p.prix !== null ? String(p.prix) : '');
    setAncienPrixInput(p.ancienPrix !== null ? String(p.ancienPrix) : '');
    setFormError('');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFormError('Format accepté : JPG, PNG ou WebP.');
      return;
    }
    if (file.size > 2_000_000) {
      setFormError('Photo refusée (2 Mo maximum).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setEditing((prev) => (prev ? { ...prev, image: String(reader.result) } : prev));
      setFormError('');
    };
    reader.readAsDataURL(file);
  };

  const parseAmount = (raw: string): number | null | 'invalid' => {
    const cleaned = raw.replace(/\s+/g, '');
    if (cleaned === '') return null;
    if (!/^\d+$/.test(cleaned) || Number(cleaned) > 10_000_000) return 'invalid';
    return Number(cleaned);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const marque = editing.marque.trim();
    const nom = editing.nom.trim();
    if (!marque || !nom) {
      setFormError('La marque et le nom du modèle sont obligatoires.');
      return;
    }
    const prix = parseAmount(prixInput);
    const ancienPrix = parseAmount(ancienPrixInput);
    if (prix === 'invalid' || ancienPrix === 'invalid') {
      setFormError('Montant invalide : chiffres uniquement.');
      return;
    }
    onSaveProduct({
      ...editing,
      marque,
      nom,
      prix,
      ancienPrix,
      description: editing.description.trim(),
    });
    setEditing(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Catalogue de montres
          </h1>
          <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">
            <span className="font-mono tabular-nums">{products.filter((p) => p.actif).length}</span> en ligne sur{' '}
            <span className="font-mono tabular-nums">{products.length}</span> modèle{products.length > 1 ? 's' : ''}.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0e1014] dark:bg-[#d8a657] px-4 py-2 text-xs font-semibold text-white dark:text-[#17110a] hover:opacity-90 transition-opacity self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Ajouter une montre</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une montre..."
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#13171e] pl-9 pr-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:border-[#d8a657] focus:outline-none"
          />
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setCategoryFilter('')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              categoryFilter === ''
                ? 'bg-[#0e1014] text-white dark:bg-[#d8a657] dark:text-[#17110a]'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
            }`}
          >
            Toutes
          </button>
          {WATCH_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#0e1014] text-white dark:bg-[#d8a657] dark:text-[#17110a]'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Catalog Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map((p) => {
          const sold = deliveredCounts.get(p.id) ?? 0;
          return (
            <article
              key={p.id}
              className="flex flex-col rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] overflow-hidden"
            >
              <div className="aspect-[4/3] w-full overflow-hidden border-b border-neutral-100 dark:border-neutral-800 bg-[#e8e3da]">
                <WatchImage
                  src={p.image}
                  alt={`${p.marque} ${p.nom}`}
                  className="h-full w-full transition-transform duration-500 hover:scale-[1.03]"
                />
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                  <span>{p.categorie}</span>
                  <span
                    className={`font-semibold ${
                      p.actif
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {p.actif ? 'En ligne' : 'Masquée'}
                  </span>
                </div>

                <h3 className="mt-1.5 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  {p.marque} — {p.nom}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                  {p.description || 'Aucune description.'}
                </p>

                <div className="mt-auto pt-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <span
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          p.prix === null
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-neutral-900 dark:text-neutral-100'
                        }`}
                      >
                        {p.prix === null ? 'Sur demande' : formatDA(p.prix)}
                      </span>
                      {p.ancienPrix !== null && (
                        <span className="ml-2 font-mono text-xs tabular-nums text-neutral-400 line-through">
                          {formatDA(p.ancienPrix)}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
                      {sold} livrée{sold > 1 ? 's' : ''}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2 border-t border-neutral-100 dark:border-neutral-800 pt-3">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:border-[#d8a657] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Modifier</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleVisibility(p.id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 px-2.5 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:border-[#d8a657] transition-colors cursor-pointer"
                      title={p.actif ? 'Masquer du site' : 'Remettre en ligne'}
                      aria-label={p.actif ? 'Masquer du site' : 'Remettre en ligne'}
                    >
                      {p.actif ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] py-12 text-center text-sm text-neutral-500 dark:text-neutral-400">
          Aucune montre trouvée.
        </div>
      )}

      {/* Add / Edit Drawer */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]"
          onClick={() => setEditing(null)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col border-l border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13171e] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 px-6 py-4">
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                {editing.id ? 'Modifier la montre' : 'Ajouter une montre'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {formError && (
                <p className="rounded-lg border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-xs font-medium text-rose-800 dark:text-rose-200">
                  {formError}
                </p>
              )}

              <div className="flex items-center gap-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white p-1.5">
                  <WatchImage src={editing.image} alt="Aperçu" className="h-full w-full" />
                </div>
                <label className="flex-1 cursor-pointer rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 px-4 py-3 text-center text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:border-[#d8a657] transition-colors">
                  <span className="inline-flex items-center gap-2">
                    <Upload className="w-3.5 h-3.5" />
                    Importer une photo (JPG, PNG, WebP)
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    Marque
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={editing.marque}
                    onChange={(e) => setEditing({ ...editing, marque: e.target.value })}
                    placeholder="Ex : Seiko"
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    Catégorie
                  </label>
                  <select
                    value={editing.categorie}
                    onChange={(e) =>
                      setEditing({ ...editing, categorie: e.target.value as WatchCategory })
                    }
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
                  >
                    {WATCH_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  Nom du modèle
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={editing.nom}
                  onChange={(e) => setEditing({ ...editing, nom: e.target.value })}
                  placeholder="Ex : Automatique acier bleu"
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    Prix (DA), vide = sur demande
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={prixInput}
                    onChange={(e) => setPrixInput(e.target.value)}
                    placeholder="14500"
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 font-mono text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    Ancien prix (promotion)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={ancienPrixInput}
                    onChange={(e) => setAncienPrixInput(e.target.value)}
                    placeholder="16900"
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 font-mono text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  placeholder="Cadran, boîtier, bracelet, finitions..."
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0b0d11] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:border-[#d8a657] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-neutral-700 dark:text-neutral-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.actif}
                  onChange={(e) => setEditing({ ...editing, actif: e.target.checked })}
                  className="rounded border-neutral-300 accent-[#d8a657]"
                />
                <span>Visible sur la boutique en ligne</span>
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-neutral-200 dark:border-neutral-700 px-4 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0e1014] dark:bg-[#d8a657] px-4 py-2 text-xs font-semibold text-white dark:text-[#17110a] hover:opacity-90 cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
