# ACIER — Boutique & Administration

Boutique en ligne de montres pour homme et tableau de bord d'administration moderne pour le marché algérien (69 wilayas, paiement à la livraison ou Edahabia).

## Fonctionnalités

- **Boutique vitrine** : présentation éditoriale avec animations fluides au défilement, filtrage par catégorie (`Classique`, `Sport`, `Luxe`) et recherche.
- **Fiche produit & panier** : vue détaillée, choix de la quantité, panier coulissant et tunnel de commande avec sélection de la wilaya et de la commune (69 wilayas).
- **Livraison transparente** : parcours de commande en 3 étapes, choix **À domicile** ou **Point relais / Bureau** avec frais selon la société de livraison.
- **Administration intégrée** : tableau de bord statistique, gestion des commandes (filtres, statuts, actions groupées, WhatsApp, notes internes, export CSV, bon de livraison imprimable), suivi clients, gestion du catalogue et réglages livraison.
- **Thème clair / sombre** dans l'espace d'administration.

Les commandes, le catalogue et les réglages sont enregistrés dans MariaDB/MySQL par une API PHP (`server/api/`). Les prix sont toujours recalculés par le serveur.

## Accès

- **Boutique** : `/`
- **Administration** : `/#admin` (mot de passe vérifié par le serveur)

## Installation

Prérequis : Node.js 20.19+, PHP 8 (`curl`, `pdo_mysql`, `mbstring`), MariaDB ou MySQL.

1. Base de données (remplacez `MonMotDePasse`) :

```bash
sudo mysql -e "CREATE DATABASE IF NOT EXISTS acier CHARACTER SET utf8mb4; CREATE USER IF NOT EXISTS 'acier'@'localhost' IDENTIFIED BY 'MonMotDePasse'; GRANT SELECT, INSERT, UPDATE, DELETE ON acier.* TO 'acier'@'localhost';"
sudo mysql --default-character-set=utf8mb4 acier -e "source server/base.sql"
sudo mysql --default-character-set=utf8mb4 acier -e "source server/admin.sql"
```

2. Configuration et mot de passe administrateur :

```bash
cp server/config.exemple.php server/config.php   # puis renseignez db_pass
php server/api/motdepasse.php
```

3. Compiler et lancer :

```bash
npm install
npm run build
php -S localhost:8000 -t dist
```

## Développement

Dans deux terminaux :

```bash
php -S 127.0.0.1:8000 -t server
npm run dev        # http://localhost:3000
```

Vérification TypeScript : `npm run lint`.

## Mise en ligne

Hébergement Apache avec PHP, MySQL et HTTPS (GitHub Pages, Vercel ou Netlify n'exécutent pas ce PHP).

- Envoyez le contenu de `dist/` dans le dossier public.
- Créez `api/config.php` sur le serveur, avec `'origines' => []` et `'commandes'` placé hors du dossier public.
- Importez `server/base.sql` puis `server/admin.sql`.
- Le serveur doit pouvoir écrire dans `api/uploads` (photos ajoutées). Ne supprimez pas ce dossier lors d'une mise à jour.

Le numéro WhatsApp de la boutique se règle dans `src/config.ts`.

Ne publiez jamais `config.php` ni les sauvegardes de la base.

## Technologies

React 19, TypeScript, Vite, Tailwind CSS, PHP 8, MariaDB.
