<?php
require __DIR__ . '/commun.php';
$c = config();
if ($c['cle_secrete'] === '') repondre(503, ['erreur' => 'Paiement pas encore configuré.']);
$cmd = lire_commande($c);
if ($cmd['total'] === null) repondre(400, ['erreur' => "Le prix d'un article n'est pas encore défini."]);
limiter($c);
$id = enregistrer(base($c), $cmd, 'edahabia', 'en attente');

$ch = curl_init($c['base_api'] . '/checkouts');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true, CURLOPT_POST => true, CURLOPT_TIMEOUT => 20,
    CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $c['cle_secrete'], 'Content-Type: application/json'],
    CURLOPT_POSTFIELDS => json_encode([
        'amount' => $cmd['total'], 'currency' => 'dzd', 'payment_method' => 'edahabia', 'locale' => 'fr',
        'success_url' => $c['site'] . '/?paiement=retour',
        'failure_url' => $c['site'] . '/?paiement=echec',
        'webhook_endpoint' => $c['site'] . '/api/webhook.php',
        'metadata' => ['ref' => $cmd['ref']],
    ]),
]);
$rep = curl_exec($ch);
$code = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
$url = json_decode((string) $rep, true)['checkout_url'] ?? null;
if ($code < 200 || $code >= 300 || !$url) {
    error_log("Chargily $code : $rep");
    repondre(502, ['erreur' => 'Le service de paiement ne répond pas.']);
}
repondre(200, ['url' => $url, 'ref' => $cmd['ref'], 'id' => $id, 'total' => $cmd['total']]);
