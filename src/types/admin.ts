export type AdminPage = 'accueil' | 'commandes' | 'clients' | 'produits' | 'reglages';

export type WatchCategory = 'Classique' | 'Sport' | 'Luxe';

export const WATCH_CATEGORIES: WatchCategory[] = ['Classique', 'Sport', 'Luxe'];

export type PaymentMethod = 'livraison' | 'edahabia';
export type DeliveryMode = 'domicile' | 'bureau';

export type OrderStatus =
  | 'à confirmer'
  | 'en attente'
  | 'confirmée'
  | 'expédiée'
  | 'payée'
  | 'livrée'
  | 'annulée'
  | 'non payée';

export const ALL_STATUSES: OrderStatus[] = [
  'à confirmer',
  'en attente',
  'confirmée',
  'expédiée',
  'payée',
  'livrée',
  'annulée',
  'non payée',
];

/**
 * Transitions autorisées reproduisant exactement le workflow de admin.php (SUITE).
 */
export const STATUS_TRANSITIONS: Record<PaymentMethod, Partial<Record<OrderStatus, OrderStatus[]>>> = {
  livraison: {
    'à confirmer': ['confirmée', 'annulée'],
    'confirmée': ['expédiée', 'annulée'],
    'expédiée': ['livrée', 'annulée'],
    'annulée': ['à confirmer'],
  },
  edahabia: {
    'en attente': ['annulée'],
    'non payée': ['annulée'],
    'payée': ['expédiée', 'annulée'],
    'expédiée': ['livrée'],
  },
};

export interface OrderItem {
  produitId: number;
  nom: string;
  quantite: number;
  prix: number | null;
}

export interface Order {
  id: number;
  ref: string;
  creeLe: string; // ISO string
  statut: OrderStatus;
  paiement: PaymentMethod;
  mode: DeliveryMode;
  nom: string;
  tel: string;
  wilaya: string;
  commune: string;
  total: number | null;
  lignes: OrderItem[];
  note: string;
}

export interface Product {
  id: number;
  marque: string;
  nom: string;
  categorie: WatchCategory;
  prix: number | null;
  ancienPrix: number | null;
  image: string;
  description: string;
  actif: boolean;
}

export interface ShippingSettings {
  domicile: number | null;
  bureau: number | null;
}

export interface AdminStoreState {
  orders: Order[];
  products: Product[];
  shipping: ShippingSettings;
}

export interface CustomerSummary {
  tel: string;
  nom: string;
  wilaya: string;
  totalCommandes: number;
  totalLivre: number;
  livrees: number;
  annulees: number;
  dernierAchat: string;
  profil: 'fidèle' | 'à vérifier' | 'nouveau';
}

export type PeriodDays = 7 | 30 | 90 | 0; // 0 = Tout
