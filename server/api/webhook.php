<?php
// Appelé par Chargily : seule cette notification signée prouve qu'une commande est payée.
require __DIR__ . '/commun.php';
$c = config();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') repondre(405, ['erreur' => 'Méthode non autorisée.']);
if ($c['cle_secrete'] === '') repondre(503, ['erreur' => 'Paiement pas encore configuré.']);
$brut = file_get_contents('php://input');
$signature = $_SERVER['HTTP_SIGNATURE'] ?? '';
if ($signature === '') repondre(400, ['erreur' => 'Signature absente.']);
if (!hash_equals(hash_hmac('sha256', $brut, $c['cle_secrete']), $signature)) repondre(403, ['erreur' => 'Signature invalide.']);

$e = json_decode($brut, true);
$ref = $e['data']['metadata']['ref'] ?? '';
if (!is_string($ref) || !preg_match('/^[a-f0-9]{16}$/', $ref)) repondre(200, ['ok' => true]);
$db = base($c);
if (($e['type'] ?? '') === 'checkout.paid') {
    $q = $db->prepare("UPDATE commandes SET statut = 'payée' WHERE ref = ? AND total = ? AND paiement = 'edahabia' AND statut IN ('en attente', 'non payée')");
    $q->execute([$ref, (int) ($e['data']['amount'] ?? 0)]);
    if ($q->rowCount() && $c['email']) @mail($c['email'], "Commande payée $ref", "La commande $ref est payée.");
} elseif (in_array($e['type'] ?? '', ['checkout.failed', 'checkout.canceled'], true)) {
    $db->prepare("UPDATE commandes SET statut = 'non payée' WHERE ref = ? AND statut = 'en attente'")->execute([$ref]);
}
repondre(200, ['ok' => true]);
