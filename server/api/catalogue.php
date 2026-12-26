<?php
// Catalogue public lu par la boutique.
require __DIR__ . '/commun.php';
$c = config();
try {
    $db = base($c);
    $produits = $db->query('SELECT id, marque, nom, categorie, prix, ancien_prix AS ancienPrix, image, description, actif FROM produits WHERE actif = 1 ORDER BY id')->fetchAll(PDO::FETCH_ASSOC);
    $frais = $db->query('SELECT cle, valeur FROM reglages')->fetchAll(PDO::FETCH_KEY_PAIR);
} catch (PDOException $e) {
    error_log($e->getMessage());
    repondre(503, ['erreur' => 'Catalogue indisponible.']);
}
foreach ($produits as &$p) {
    foreach (['id', 'prix', 'ancienPrix'] as $k) if ($p[$k] !== null) $p[$k] = (int) $p[$k];
    $p['actif'] = true;
}
repondre(200, ['produits' => $produits, 'frais' => array_map(fn($v) => $v === null ? null : (int) $v, $frais)]);
