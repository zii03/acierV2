import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Plus,
  Minus,
  Trash2,
  Check,
  ShieldCheck,
  Truck,
  MessageCircle,
  ArrowRight,
  CreditCard,
  Banknote,
} from 'lucide-react';
import type {
  DeliveryMode,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ShippingSettings,
} from '../types/admin';
import { GEO } from '../data/geo';
import { computeOrderTotal, formatDA } from '../utils/format';
import { WHATSAPP } from '../config';
import { WatchImage } from './WatchImage';

export interface CartEntry {
  productId: number;
  qty: number;
}

const LUXURY_EASE = [0.22, 1, 0.36, 1] as const;

interface ProductDetailModalProps {
  product: Product | null;
  shipping: ShippingSettings;
  onClose: () => void;
  onAddToCart: (productId: number, qty: number, openCart: boolean) => void;
}

export function ProductDetailModal({
  product,
  shipping,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setQty(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          key="pdp-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={`${product.marque} ${product.nom}`}
        >
          <motion.div
            key="pdp-panel"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.35, ease: LUXURY_EASE }}
            className="relative grid w-full max-w-4xl overflow-hidden bg-[#f7f6f3] text-[#111318] md:grid-cols-2 max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center bg-white/85 text-[#111318] backdrop-blur-sm transition-colors hover:bg-[#0b0d11] hover:text-white cursor-pointer"
              aria-label="Fermer la fiche produit"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative bg-[#e8e3da] aspect-[4/3] md:aspect-auto md:min-h-[480px]">
              <WatchImage
                src={product.image}
                alt={`${product.marque} ${product.nom}`}
                className="h-full w-full"
              />
            </div>

            <div className="flex flex-col overflow-y-auto p-7 md:p-10">
              <div className="flex items-center gap-2 text-xs text-neutral-500">
                <span className="font-semibold text-[#111318]">{product.marque}</span>
                <span aria-hidden="true">·</span>
                <span>{product.categorie}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Réf. AC-{product.id}</span>
              </div>

              <h2 className="mt-3 font-editorial text-3xl md:text-4xl font-semibold leading-[1.08] tracking-tight text-[#0b0d11]">
                {product.nom}
              </h2>

              <div className="mt-5 flex items-baseline gap-3">
                <span className="font-mono text-xl font-semibold tabular-nums text-[#0b0d11]">
                  {formatDA(product.prix)}
                </span>
                {product.ancienPrix !== null && (
                  <span className="font-mono text-sm tabular-nums text-neutral-400 line-through">
                    {formatDA(product.ancienPrix)}
                  </span>
                )}
              </div>

              <p className="mt-5 text-sm leading-relaxed text-neutral-600">
                {product.description || 'Pièce sélectionnée pour son équilibre, la netteté de son cadran et la solidité de ses finitions en acier.'}
              </p>

              <dl className="mt-6 space-y-2.5 border-y border-neutral-200/90 py-5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Boîtier & finitions</dt>
                  <dd className="font-medium text-[#111318]">Acier inoxydable brossé</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Expédition</dt>
                  <dd className="font-medium text-[#111318]">
                    24h à 72h · 69 wilayas
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-500 shrink-0">Frais de livraison</dt>
                  <dd className="text-right font-medium text-[#111318]">
                    Selon la société de livraison
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex items-center gap-4">
                <span className="text-xs font-medium text-neutral-500">Quantité</span>
                <div className="inline-flex items-center border border-neutral-300 bg-white">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="flex h-10 w-10 items-center justify-center text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                    aria-label="Diminuer la quantité"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center font-mono text-sm tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(10, q + 1))}
                    className="flex h-10 w-10 items-center justify-center text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                    aria-label="Augmenter la quantité"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product.id, qty, true);
                    onClose();
                  }}
                  className="flex w-full items-center justify-center gap-2 bg-[#0b0d11] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#1b1f27] cursor-pointer"
                >
                  <span>Commander maintenant</span>
                  <ArrowRight className="h-4 w-4 text-[#d8a657]" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product.id, qty, false);
                    onClose();
                  }}
                  className="w-full border border-neutral-300 bg-transparent px-6 py-3 text-sm font-medium text-[#111318] transition-colors hover:border-[#0b0d11] cursor-pointer"
                >
                  Ajouter au panier
                </button>
              </div>

              <div className="mt-auto pt-6 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-neutral-500">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#b58330]" />
                  Vérification avant paiement
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-[#b58330]" />
                  Paiement à la livraison ou Edahabia
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface CartCheckoutDrawerProps {
  open: boolean;
  cart: CartEntry[];
  products: Product[];
  shipping: ShippingSettings;
  onClose: () => void;
  onUpdateQty: (productId: number, delta: number) => void;
  onRemoveItem: (productId: number) => void;
  onClearCart: () => void;
  onPlaceOrder: (payload: Omit<Order, 'id' | 'ref' | 'creeLe'>) => Promise<Order | null>;
}

export function CartCheckoutDrawer({
  open,
  cart,
  products,
  shipping,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onPlaceOrder,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'done'>('bag');
  const [mode, setMode] = useState<DeliveryMode>('domicile');
  const [payment, setPayment] = useState<PaymentMethod>('livraison');
  const [nom, setNom] = useState('');
  const [tel, setTel] = useState('');
  const [wilayaCode, setWilayaCode] = useState(16); // Alger
  const [commune, setCommune] = useState('Hydra');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open && step === 'done' && cart.length > 0) {
      setStep('bag');
      setConfirmedOrder(null);
    }
  }, [open, cart.length, step]);

  const enrichedItems = useMemo(() => {
    return cart
      .map((entry) => {
        const product = products.find((p) => p.id === entry.productId);
        if (!product) return null;
        return { product, qty: entry.qty };
      })
      .filter((x): x is { product: Product; qty: number } => Boolean(x));
  }, [cart, products]);

  const subtotal = useMemo(() => {
    if (enrichedItems.length === 0) return 0;
    if (enrichedItems.some((i) => i.product.prix === null)) return null;
    return enrichedItems.reduce((acc, i) => acc + (i.product.prix ?? 0) * i.qty, 0);
  }, [enrichedItems]);

  const total = useMemo(() => {
    return computeOrderTotal(
      enrichedItems.map((i) => ({
        produitId: i.product.id,
        quantite: i.qty,
        prix: i.product.prix,
      })),
      null
    );
  }, [enrichedItems]);

  const selectedWilaya = useMemo(
    () => GEO.find((w) => w[0] === wilayaCode) ?? GEO[0],
    [wilayaCode]
  );

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNom = nom.trim();
    const cleanTel = tel.trim().replace(/\s+/g, '');
    if (cleanNom.length < 3) {
      setError('Veuillez renseigner votre nom complet.');
      return;
    }
    if (!/^0[567]\d{8}$/.test(cleanTel)) {
      setError('Entrez un numéro de téléphone algérien valide (ex : 0551489210).');
      return;
    }
    if (enrichedItems.length === 0) {
      setError('Votre panier est vide.');
      return;
    }

    const lignes = enrichedItems.map((i) => ({
      produitId: i.product.id,
      nom: `${i.product.marque} — ${i.product.nom}`,
      quantite: i.qty,
      prix: i.product.prix,
    }));

    const initialStatus: OrderStatus = payment === 'edahabia' ? 'en attente' : 'à confirmer';
    if (sending) return;
    setSending(true);
    setError('');
    let created: Order | null;
    try {
      created = await onPlaceOrder({
      statut: initialStatus,
      paiement: payment,
      mode,
      nom: cleanNom,
      tel: cleanTel,
      wilaya: selectedWilaya[1],
      commune: commune || selectedWilaya[2][0] || selectedWilaya[1],
      total,
      lignes,
      note: '',
      });
    } catch (err) {
      // La commande n'est pas perdue en silence : le panier reste et le client est prévenu.
      setError(err instanceof Error ? err.message : 'Commande non enregistrée, réessayez.');
      setSending(false);
      return;
    }
    if (!created) return; // redirection vers la page de paiement
    setSending(false);

    setConfirmedOrder(created);
    onClearCart();
    setError('');
    setStep('done');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="cart-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.aside
            key="cart-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.38, ease: LUXURY_EASE }}
            className="flex h-full w-full max-w-md flex-col bg-[#f7f6f3] text-[#111318] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            aria-label="Panier et commande"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5">
              <div>
                <h2 className="font-editorial text-2xl font-semibold leading-none text-[#0b0d11]">
                  {step === 'bag'
                    ? 'Votre panier'
                    : step === 'checkout'
                    ? 'Finaliser la commande'
                    : 'Commande enregistrée'}
                </h2>
                {step !== 'done' && (
                  <p className="mt-1 text-xs text-neutral-500">
                    {enrichedItems.reduce((acc, i) => acc + i.qty, 0)} article
                    {enrichedItems.reduce((acc, i) => acc + i.qty, 0) > 1 ? 's' : ''}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center text-neutral-500 transition-colors hover:text-[#0b0d11] cursor-pointer"
                aria-label="Fermer le panier"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              {step === 'bag' && (
                <>
                  {enrichedItems.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                      <p className="font-editorial text-2xl text-neutral-800">
                        Votre panier est vide
                      </p>
                      <p className="mt-2 max-w-xs text-sm text-neutral-500">
                        Explorez la collection ACIER pour sélectionner votre prochaine montre.
                      </p>
                      <button
                        type="button"
                        onClick={onClose}
                        className="mt-6 bg-[#0b0d11] px-6 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#1e222b] cursor-pointer"
                      >
                        Voir la collection
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-neutral-200">
                      {enrichedItems.map(({ product, qty }) => (
                        <div key={product.id} className="flex gap-4 py-4 first:pt-0">
                          <div className="h-20 w-24 shrink-0 overflow-hidden bg-[#e8e3da]">
                            <WatchImage
                              src={product.image}
                              alt={`${product.marque} ${product.nom}`}
                              className="h-full w-full"
                            />
                          </div>
                          <div className="flex flex-1 flex-col justify-between min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-[11px] font-medium text-neutral-500">
                                  {product.marque}
                                </p>
                                <p className="truncate font-editorial text-lg font-semibold leading-tight text-[#0b0d11]">
                                  {product.nom}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onRemoveItem(product.id)}
                                className="p-1 text-neutral-400 hover:text-rose-600 cursor-pointer"
                                aria-label={`Retirer ${product.nom}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="mt-2 flex items-center justify-between">
                              <div className="inline-flex items-center border border-neutral-300 bg-white">
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(product.id, -1)}
                                  className="flex h-7 w-7 items-center justify-center text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                                  aria-label="Retirer un exemplaire"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="w-7 text-center font-mono text-xs tabular-nums">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(product.id, 1)}
                                  className="flex h-7 w-7 items-center justify-center text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                                  aria-label="Ajouter un exemplaire"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                              <span className="font-mono text-xs font-semibold tabular-nums text-[#0b0d11]">
                                {product.prix === null ? 'Sur demande' : formatDA(product.prix * qty)}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {step === 'checkout' && (
                <form id="acier-checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
                  {error && (
                    <p className="border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                      {error}
                    </p>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-medium text-neutral-600">
                      Nom complet
                    </label>
                    <input
                      type="text"
                      required
                      value={nom}
                      onChange={(e) => setNom(e.target.value)}
                      placeholder="Ex : Yacine Benali"
                      className="w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-[#111318] focus:border-[#0b0d11] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-neutral-600">
                      Téléphone (Algérie)
                    </label>
                    <input
                      type="tel"
                      required
                      value={tel}
                      onChange={(e) => setTel(e.target.value)}
                      placeholder="0551489210"
                      className="w-full border border-neutral-300 bg-white px-3.5 py-2.5 font-mono text-sm text-[#111318] focus:border-[#0b0d11] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-neutral-600">
                        Wilaya
                      </label>
                      <select
                        value={wilayaCode}
                        onChange={(e) => {
                          const code = Number(e.target.value);
                          setWilayaCode(code);
                          const w = GEO.find((x) => x[0] === code);
                          setCommune(w?.[2]?.[0] ?? '');
                        }}
                        className="w-full border border-neutral-300 bg-white px-3 py-2.5 text-sm text-[#111318] focus:border-[#0b0d11] focus:outline-none"
                      >
                        {GEO.map(([code, name]) => (
                          <option key={code} value={code}>
                            {String(code).padStart(2, '0')} — {name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-neutral-600">
                        Commune
                      </label>
                      <select
                        value={commune}
                        onChange={(e) => setCommune(e.target.value)}
                        className="w-full border border-neutral-300 bg-white px-3 py-2.5 text-sm text-[#111318] focus:border-[#0b0d11] focus:outline-none"
                      >
                        {selectedWilaya[2].map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="pt-1">
                    <p className="mb-2 text-xs font-medium text-neutral-600">Mode de livraison</p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {([
                        ['domicile', 'À domicile', 'Tarif selon transporteur'],
                        ['bureau', 'Point relais', 'Tarif selon transporteur'],
                      ] as const).map(([val, label, subtitle]) => {
                        const active = mode === val;
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setMode(val)}
                            className={`border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-[#0b0d11] bg-[#0b0d11] text-white'
                                : 'border-neutral-300 bg-white text-[#111318] hover:border-neutral-500'
                            }`}
                          >
                            <span className="block text-xs font-semibold">{label}</span>
                            <span
                              className={`mt-0.5 block text-[11px] ${
                                active ? 'text-[#d8a657]' : 'text-neutral-500'
                              }`}
                            >
                              {subtitle}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-1">
                    <p className="mb-2 text-xs font-medium text-neutral-600">Mode de paiement</p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setPayment('livraison')}
                        className={`flex items-center gap-2 border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                          payment === 'livraison'
                            ? 'border-[#0b0d11] bg-[#0b0d11] text-white'
                            : 'border-neutral-300 bg-white text-[#111318] hover:border-neutral-500'
                        }`}
                      >
                        <Banknote className="h-3.5 w-3.5 shrink-0" />
                        <span>À la livraison</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPayment('edahabia')}
                        className={`flex items-center gap-2 border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                          payment === 'edahabia'
                            ? 'border-[#0b0d11] bg-[#0b0d11] text-white'
                            : 'border-neutral-300 bg-white text-[#111318] hover:border-neutral-500'
                        }`}
                      >
                        <CreditCard className="h-3.5 w-3.5 shrink-0" />
                        <span>Edahabia</span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep('bag')}
                    className="text-xs font-medium text-neutral-500 underline hover:text-[#0b0d11] cursor-pointer"
                  >
                    ← Modifier mon panier
                  </button>
                </form>
              )}

              {step === 'done' && confirmedOrder && (
                <div className="flex flex-col items-center py-6 text-center">
                  <div className="flex h-12 w-12 items-center justify-center bg-[#0b0d11] text-[#d8a657]">
                    <Check className="h-6 w-6" strokeWidth={2} />
                  </div>
                  <h3 className="mt-5 font-editorial text-3xl font-semibold text-[#0b0d11]">
                    Merci, {confirmedOrder.nom}
                  </h3>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-neutral-600">
                    Votre commande <span className="font-mono font-semibold text-[#0b0d11]">#{confirmedOrder.id}</span> est bien enregistrée et transmise à notre équipe.
                  </p>

                  <div className="mt-6 w-full border-y border-neutral-200 py-4 text-left text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Référence</span>
                      <span className="font-mono font-medium">{confirmedOrder.ref}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Livraison</span>
                      <span className="font-medium">
                        {confirmedOrder.commune}, {confirmedOrder.wilaya}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Paiement</span>
                      <span className="font-medium">
                        {confirmedOrder.paiement === 'edahabia' ? 'Edahabia' : 'À la livraison'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Mode de réception</span>
                      <span className="font-medium">
                        {confirmedOrder.mode === 'bureau' ? 'Point relais' : 'À domicile'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Frais de livraison</span>
                      <span className="font-medium">Selon la société de livraison</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-neutral-200 text-sm">
                      <span className="font-semibold text-[#0b0d11]">Total montres</span>
                      <span className="font-mono font-bold tabular-nums text-[#0b0d11]">
                        {formatDA(confirmedOrder.total)}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Hors frais de livraison, communiqués lors de la confirmation.
                    </p>
                  </div>

                  <div className="mt-6 w-full space-y-2.5">
                    <a
                      href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(
                        `Bonjour, je confirme ma commande #${confirmedOrder.id} :\n` +
                          confirmedOrder.lignes.map((l) => `- ${l.quantite} × ${l.nom}`).join('\n') +
                          `\nTotal montres : ${formatDA(confirmedOrder.total)}\n${confirmedOrder.nom}, ${confirmedOrder.commune}, ${confirmedOrder.wilaya}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 bg-[#0b0d11] px-5 py-3 text-xs font-semibold text-white hover:bg-[#1e222b]"
                    >
                      <MessageCircle className="h-4 w-4 text-[#d8a657]" />
                      <span>Confirmer sur WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setStep('bag');
                        onClose();
                      }}
                      className="w-full border border-neutral-300 px-5 py-2.5 text-xs font-medium text-[#111318] hover:border-[#0b0d11] cursor-pointer"
                    >
                      Retour à la boutique
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer totals + CTA */}
            {step !== 'done' && enrichedItems.length > 0 && (
              <div className="border-t border-neutral-200 bg-white px-6 py-5 space-y-3">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-neutral-500">
                    <span>Sous-total</span>
                    <span className="font-mono tabular-nums text-[#111318]">
                      {formatDA(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-neutral-500">
                    <span>Frais de livraison</span>
                    <span className="font-medium text-[#111318]">
                      Selon la société de livraison
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-neutral-100 text-sm font-semibold text-[#0b0d11]">
                    <span>Total montres</span>
                    <span className="font-mono tabular-nums">
                      {formatDA(step === 'checkout' ? total : subtotal)}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500">
                    Hors frais de livraison (fixés par le transporteur).
                  </p>
                </div>

                {step === 'bag' ? (
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="flex w-full items-center justify-center gap-2 bg-[#0b0d11] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#1e222b] cursor-pointer"
                  >
                    <span>Passer la commande</span>
                    <ArrowRight className="h-4 w-4 text-[#d8a657]" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="acier-checkout-form"
                    disabled={sending}
                    className="flex w-full items-center justify-center gap-2 bg-[#0b0d11] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#1e222b] cursor-pointer"
                  >
                    <span>{sending ? 'Envoi…' : 'Confirmer la commande'}</span>
                    <ArrowRight className="h-4 w-4 text-[#d8a657]" />
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
