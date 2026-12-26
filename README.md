# ACIER — Boutique & Administration

Boutique en ligne de montres pour homme et tableau de bord d'administration moderne pour le marché algérien (69 wilayas, paiement à la livraison ou Edahabia).

## Fonctionnalités

- **Boutique vitrine** : présentation éditoriale avec animations fluides au défilement, filtrage par catégorie (`Classique`, `Sport`, `Luxe`) et recherche.
- **Fiche produit & panier** : vue détaillée, choix de la quantité, panier coulissant et tunnel de commande avec sélection de la wilaya et de la commune (69 wilayas).
- **Livraison transparente** : parcours de commande en 3 étapes, choix **À domicile** ou **Point relais / Bureau** avec frais selon la société de livraison.
- **Administration intégrée** : tableau de bord statistique, gestion des commandes (filtres, statuts, actions groupées, WhatsApp, notes internes, export CSV, bon de livraison imprimable), suivi clients, gestion du catalogue et réglages livraison.
- **Thème clair / sombre** dans l'espace d'administration.

> Par défaut, les données sont sauvegardées localement dans le navigateur (`localStorage`) pour une prise en main immédiate sans base de données externe.

## Accès

- **Boutique** : `/`
- **Administration** : `/#admin` (ou bouton **Espace Admin** en pied de page)

## Installation en local

Prérequis : **Node.js 20+**.

```bash
npm install
npm run dev
```

L'application est accessible sur `http://localhost:3000`.

## Build de production

```bash
npm run build
npm run preview
```

Les fichiers statiques générés se trouvent dans le dossier `dist/`, prêts à être déployés sur Vercel, Netlify, Cloudflare Pages ou tout hébergeur compatible Vite.

## Vérification TypeScript

```bash
npm run lint
```

## Technologies

- React 19 & TypeScript
- Vite 8
- Tailwind CSS v4
- Framer Motion
- Recharts
- Lucide React
