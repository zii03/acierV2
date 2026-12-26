<?php
// Enregistre une commande payée à la livraison.
require __DIR__ . '/commun.php';
$c = config();
$cmd = lire_commande($c);
limiter($c);
$cmd['id'] = enregistrer(base($c), $cmd, 'livraison', 'à confirmer');
repondre(200, ['ref' => $cmd['ref'], 'id' => $cmd['id'], 'total' => $cmd['total']]);
