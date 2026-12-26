<?php
// Copiez ce fichier en config.php (même dossier). Ne publiez jamais config.php.
return [
    'site'        => 'http://localhost:8000',   // en ligne : https://www.votre-domaine.dz
    'origines'    => ['http://localhost:3000'], // développement avec npm run dev ; videz [] en ligne
    'db_dsn'      => 'mysql:host=localhost;dbname=acier;charset=utf8mb4',
    'db_user'     => 'acier',
    'db_pass'     => '',
    'cle_secrete' => '',   // clé secrète Chargily (test_sk_...), seulement pour Edahabia
    'base_api'    => 'https://pay.chargily.net/test/api/v2',  // réel : https://pay.chargily.net/api/v2
    'email'       => '',   // e-mail prévenu à chaque paiement (facultatif)
    'commandes'   => __DIR__ . '/../../commandes', // dossier de sécurité, hors du site public
];
