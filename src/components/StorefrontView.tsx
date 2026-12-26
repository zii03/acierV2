import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ShoppingBag,
  Search,
  ArrowRight,
  ArrowDown,
  ShieldCheck,
  Truck,
  CreditCard,
  Plus,
  Lock,
} from 'lucide-react';
import {
  WATCH_CATEGORIES,
  type Order,
  type Product,
  type ShippingSettings,
} from '../types/admin';
import { formatDA } from '../utils/format';
import { WatchImage } from './WatchImage';
import {
  CartCheckoutDrawer,
  ProductDetailModal,
  type CartEntry,
} from './StorefrontOverlays';

const HERO_IMG = '/src/assets/images/hero_watch_editorial_1798288010539.jpg';
const CRAFT_IMG = '/src/assets/images/craft_macro_bezel_1798288010539.jpg';
const LUXURY_EASE = [0.22, 1, 0.36, 1] as const;

interface StorefrontViewProps {
  products: Product[];
  shipping: ShippingSettings;
  onPlaceOrder: (payload: Omit<Order, 'id' | 'ref' | 'creeLe'>) => Promise<Order | null>;
  onOpenAdmin: () => void;
  onToast: (msg: string) => void;
}

export function StorefrontView({
  products,
  shipping,
  onPlaceOrder,
  onOpenAdmin,
  onToast,
}: StorefrontViewProps) {
  const [scrolled, setScrolled] = useState(false);
  const [category, setCategory] = useState<string>('');
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartEntry[]>([]);

  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(heroScroll, [0, 1], ['0%', '14%']);
  const heroImageScale = useTransform(heroScroll, [0, 1], [1.02, 1.1]);
  const heroTextY = useTransform(heroScroll, [0, 1], ['0%', '18%']);
  const heroTextOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.15]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const visibleProducts = useMemo(
    () => products.filter((p) => p.actif),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleProducts.filter((p) => {
      if (category && p.categorie !== category) return false;
      if (q) {
        const hay = `${p.marque} ${p.nom} ${p.categorie} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [visibleProducts, category, search]);

  const cartCount = useMemo(
    () => cart.reduce((acc, entry) => acc + entry.qty, 0),
    [cart]
  );

  const handleAddToCart = (productId: number, qty = 1, openDrawer = false) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId ? { ...i, qty: Math.min(10, i.qty + qty) } : i
        );
      }
      return [...prev, { productId, qty }];
    });
    if (openDrawer) {
      setCartOpen(true);
    } else {
      const p = products.find((x) => x.id === productId);
      onToast(`${p ? `${p.marque} ${p.nom}` : 'Article'} ajouté au panier.`);
    }
  };

  const handleUpdateQty = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const handleRemoveItem = (productId: number) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  };

  return (
    <div className="min-h-screen bg-[#f7f6f3] text-[#111318]">
      {/* Strict 3-zone top bar */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
          scrolled
            ? 'border-b border-neutral-200/80 bg-[#f7f6f3]/92 text-[#0b0d11] backdrop-blur-md'
            : 'border-b border-white/10 bg-[#0b0d11]/45 text-white backdrop-blur-sm'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-5 sm:px-8">
          <a
            href="#top"
            className="text-lg font-extrabold tracking-[0.32em] whitespace-nowrap shrink-0"
          >
            ACIER
          </a>

          <nav
            className="hidden md:flex items-center gap-7 text-[13px] font-medium"
            aria-label="Navigation boutique"
          >
            <a
              href="#collection"
              className="whitespace-nowrap shrink-0 opacity-85 transition-opacity hover:opacity-100"
            >
              Collection
            </a>
            <a
              href="#savoir-faire"
              className="whitespace-nowrap shrink-0 opacity-85 transition-opacity hover:opacity-100"
            >
              Savoir-faire
            </a>
            <a
              href="#livraison"
              className="whitespace-nowrap shrink-0 opacity-85 transition-opacity hover:opacity-100"
            >
              Livraison
            </a>
            <a
              href="#contact"
              className="whitespace-nowrap shrink-0 opacity-85 transition-opacity hover:opacity-100"
            >
              Contact
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className={`inline-flex items-center gap-2 border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              scrolled
                ? 'border-[#0b0d11] bg-[#0b0d11] text-white hover:bg-[#1e222b]'
                : 'border-white/30 bg-white/10 text-white hover:bg-white hover:text-[#0b0d11]'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Panier</span>
            {cartCount > 0 && (
              <span className="font-mono tabular-nums text-[#d8a657]">{cartCount}</span>
            )}
          </button>
        </div>
      </header>

      {/* Hero campaign with parallax */}
      <section
        id="top"
        ref={heroRef}
        className="relative flex min-h-[88vh] items-center overflow-hidden bg-[#0b0d11] pt-16 text-white"
      >
        <motion.div
          style={{ y: heroImageY, scale: heroImageScale }}
          className="absolute inset-0 will-change-transform"
        >
          <img
            src={HERO_IMG}
            alt="Chronographe ACIER en acier inoxydable et cadran bleu nuit"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-right md:object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0b0d11]/95 via-[#0b0d11]/68 to-[#0b0d11]/15"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0b0d11] to-transparent"
          />
        </motion.div>

        <motion.div
          style={{ y: heroTextY, opacity: heroTextOpacity }}
          className="relative z-10 mx-auto w-full max-w-[1280px] px-5 py-20 sm:px-8"
        >
          <div className="max-w-xl">
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: LUXURY_EASE }}
              className="text-xs font-medium tracking-[0.22em] text-[#d8a657]"
            >
              Maison horlogère · Algérie
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.08, ease: LUXURY_EASE }}
              className="mt-5 font-editorial text-[clamp(2.85rem,6vw,5.25rem)] font-medium leading-[0.98] tracking-[-0.02em] text-white text-balance"
            >
              L&apos;allure gravée dans l&apos;acier.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.18, ease: LUXURY_EASE }}
              className="mt-6 max-w-md text-[15px] leading-relaxed text-neutral-300"
            >
              Une sélection restreinte de chronographes et pièces classiques choisis pour la justesse de leurs lignes et la tenue de leurs finitions.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.28, ease: LUXURY_EASE }}
              className="mt-9 flex flex-wrap items-center gap-6"
            >
              <a
                href="#collection"
                className="group inline-flex items-center gap-3 bg-[#d8a657] px-7 py-3.5 text-sm font-semibold text-[#140f08] transition-colors hover:bg-[#c99442] whitespace-nowrap shrink-0"
              >
                <span>Découvrir la collection</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </a>
              <a
                href="#savoir-faire"
                className="inline-flex items-center gap-2 border-b border-white/30 pb-1 text-xs font-medium text-neutral-200 transition-colors hover:border-[#d8a657] hover:text-white whitespace-nowrap shrink-0"
              >
                <span>Notre exigence</span>
              </a>
            </motion.div>
          </div>
        </motion.div>

        <a
          href="#collection"
          aria-label="Défiler vers la collection"
          className="absolute bottom-7 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-1.5 text-[11px] text-neutral-400 transition-colors hover:text-white sm:flex"
        >
          <ArrowDown className="h-4 w-4 animate-bounce" />
        </a>
      </section>

      {/* Quiet trust strip */}
      <section className="border-b border-neutral-200 bg-white">
        <div className="mx-auto grid max-w-[1280px] divide-y divide-neutral-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            {
              icon: Truck,
              title: 'Expédition 69 wilayas',
              sub: 'À domicile ou en point relais sous 24 à 72h',
            },
            {
              icon: ShieldCheck,
              title: 'Vérification avant paiement',
              sub: 'Contrôlez la montre à la réception du colis',
            },
            {
              icon: CreditCard,
              title: 'Paiement flexible',
              sub: 'À la livraison ou en ligne par carte Edahabia',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3.5 px-6 py-6 sm:px-8">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#b58330]" strokeWidth={1.6} />
                <div>
                  <p className="text-sm font-semibold text-[#0b0d11]">{item.title}</p>
                  <p className="mt-0.5 text-xs text-neutral-500">{item.sub}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Collection section */}
      <section id="collection" className="mx-auto max-w-[1280px] px-5 py-20 sm:px-8 md:py-24">
        <div className="flex flex-col gap-6 border-b border-neutral-200 pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] text-[#9c6f21]">
              Collection permanente
            </p>
            <h2 className="mt-2 font-editorial text-4xl md:text-5xl font-medium tracking-tight text-[#0b0d11]">
              Les garde-temps
            </h2>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex items-center border border-neutral-200 bg-white p-1 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setCategory('')}
                className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === ''
                    ? 'bg-[#0b0d11] text-white'
                    : 'text-neutral-600 hover:text-[#0b0d11]'
                }`}
              >
                Toutes
              </button>
              {WATCH_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    category === cat
                      ? 'bg-[#0b0d11] text-white'
                      : 'text-neutral-600 hover:text-[#0b0d11]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un modèle..."
                className="w-full border border-neutral-200 bg-white pl-9 pr-3 py-2 text-xs text-[#111318] placeholder:text-neutral-400 focus:border-[#0b0d11] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product, index) => (
            <motion.article
              key={product.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: index * 0.06, ease: LUXURY_EASE }}
              className="group flex flex-col"
            >
              <div
                onClick={() => setSelectedProduct(product)}
                className="relative aspect-[4/3] w-full overflow-hidden bg-[#e8e3da] cursor-pointer"
              >
                <WatchImage
                  src={product.image}
                  alt={`${product.marque} ${product.nom}`}
                  className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.045]"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAddToCart(product.id, 1, false);
                  }}
                  aria-label={`Ajouter ${product.marque} ${product.nom} au panier`}
                  className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center bg-[#0b0d11]/90 text-white opacity-95 transition-all duration-300 hover:bg-[#d8a657] hover:text-[#140f08] sm:opacity-0 sm:translate-y-2 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 flex flex-1 flex-col">
                <div className="flex items-center justify-between text-[11px] text-neutral-500">
                  <span className="font-medium tracking-wide">{product.marque}</span>
                  <span>{product.categorie}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedProduct(product)}
                  className="mt-1 text-left font-editorial text-[22px] font-semibold leading-tight text-[#0b0d11] transition-colors group-hover:text-[#9c6f21] cursor-pointer"
                >
                  {product.nom}
                </button>

                <div className="mt-auto flex items-baseline justify-between gap-2 pt-3 border-t border-neutral-200/80">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#0b0d11]">
                      {formatDA(product.prix)}
                    </span>
                    {product.ancienPrix !== null && (
                      <span className="font-mono text-xs tabular-nums text-neutral-400 line-through">
                        {formatDA(product.ancienPrix)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(product)}
                    className="text-xs font-medium text-neutral-600 transition-colors hover:text-[#0b0d11] cursor-pointer"
                  >
                    Voir →
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        {filteredProducts.length === 0 && (
          <div className="py-16 text-center">
            <p className="font-editorial text-2xl text-neutral-700">
              Aucun modèle trouvé
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('');
                setSearch('');
              }}
              className="mt-4 border border-neutral-300 px-5 py-2 text-xs font-medium text-[#111318] hover:border-[#0b0d11] cursor-pointer"
            >
              Réinitialiser le filtre
            </button>
          </div>
        )}
      </section>

      {/* Savoir-faire editorial split */}
      <section id="savoir-faire" className="bg-[#0b0d11] text-white">
        <div className="mx-auto grid max-w-[1280px] items-stretch lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.9, ease: LUXURY_EASE }}
            className="relative min-h-[360px] overflow-hidden lg:min-h-[580px]"
          >
            <img
              src={CRAFT_IMG}
              alt="Détail macro de la couronne et de la lunette brossée"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-1000 hover:scale-[1.03]"
            />
          </motion.div>

          <div className="flex flex-col justify-center px-6 py-16 sm:px-12 lg:px-16">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.75, ease: LUXURY_EASE }}
            >
              <p className="text-xs font-medium tracking-[0.2em] text-[#d8a657]">
                Savoir-faire
              </p>
              <h2 className="mt-4 font-editorial text-4xl md:text-5xl font-medium leading-[1.05] text-white text-balance">
                La précision se reconnaît au premier regard.
              </h2>
              <p className="mt-6 max-w-md text-sm leading-relaxed text-neutral-300">
                Chaque pièce est inspectée avant expédition : alignement des aiguilles, fermoir, état du verre et tenue du cadran sous la lumière.
              </p>

              <div className="mt-10 divide-y divide-white/12 border-t border-white/12">
                {[
                  ['01. Acier brossé et poli', 'Contrastes nets sur le boîtier et les maillons pour un porté durable au quotidien.'],
                  ['02. Cadrans bleu profond', 'Reflets soleillés et index lisibles de jour comme en soirée.'],
                  ['03. Contrôle avant envoi', 'Préparation soignée et vérification complète avant remise au transporteur.'],
                ].map(([title, desc]) => (
                  <div key={title} className="py-5">
                    <h3 className="text-sm font-semibold text-white">{title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-400">{desc}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Ordering journey in 3 steps */}
      <section id="livraison" className="mx-auto max-w-[1280px] px-5 py-20 sm:px-8 md:py-24">
        <div className="border-b border-neutral-200 pb-16">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <p className="text-xs font-medium tracking-[0.18em] text-[#9c6f21]">
                Comment commander
              </p>
              <h2 className="mt-2 font-editorial text-4xl md:text-5xl font-medium leading-[1.06] text-[#0b0d11] text-balance">
                Un parcours simple, de la sélection au poignet.
              </h2>
            </div>
            <a
              href="#collection"
              className="group inline-flex items-center gap-2 border-b border-neutral-400 pb-1 text-xs font-medium text-[#0b0d11] transition-colors hover:border-[#9c6f21] hover:text-[#9c6f21] self-start sm:self-auto whitespace-nowrap shrink-0"
            >
              <span>Découvrir les garde-temps</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
            </a>
          </div>

          <div className="mt-14 grid gap-10 border-t border-neutral-200 pt-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-neutral-200">
            {[
              {
                num: '01',
                title: 'Choisissez votre montre',
                text: 'Parcourez la collection, consultez les détails et validez votre commande (à la livraison ou Edahabia) en indiquant votre wilaya et votre commune.',
              },
              {
                num: '02',
                title: 'Confirmation & préparation',
                text: 'Notre équipe vous contacte pour confirmer le modèle, le mode de réception (domicile ou point relais) et les frais appliqués par la société de livraison.',
              },
              {
                num: '03',
                title: 'Réception & vérification',
                text: 'Votre colis est expédié dans les 69 wilayas. Vous contrôlez votre montre avant de régler le montant final au livreur.',
              },
            ].map((step, index) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.65, delay: index * 0.08, ease: LUXURY_EASE }}
                className="md:px-8 first:md:pl-0 last:md:pr-0"
              >
                <span className="font-editorial text-5xl font-medium leading-none text-[#b58330] tabular-nums">
                  {step.num}
                </span>
                <h3 className="mt-5 text-base font-semibold tracking-tight text-[#0b0d11]">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
                  {step.text}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Footer */}
      <footer id="contact" className="bg-[#f7f6f3] pb-12">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="text-base font-extrabold tracking-[0.3em] text-[#0b0d11]">ACIER</p>
            <p className="mt-1 text-xs text-neutral-500">
              Montres pour homme · Algérie · © {new Date().getFullYear()} ACIER
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-neutral-600">
            <a href="#collection" className="hover:text-[#0b0d11]">
              Collection
            </a>
            <a href="#savoir-faire" className="hover:text-[#0b0d11]">
              Savoir-faire
            </a>
            <a href="#livraison" className="hover:text-[#0b0d11]">
              Livraison
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 border border-neutral-300 px-3.5 py-1.5 text-xs font-medium text-[#0b0d11] transition-colors hover:border-[#0b0d11] hover:bg-[#0b0d11] hover:text-white cursor-pointer"
            >
              <Lock className="h-3 w-3" />
              <span>Espace Admin</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <ProductDetailModal
        product={selectedProduct}
        shipping={shipping}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartCheckoutDrawer
        open={cartOpen}
        cart={cart}
        products={products}
        shipping={shipping}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onPlaceOrder={onPlaceOrder}
      />
    </div>
  );
}
