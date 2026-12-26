<?php
ini_set('display_errors', '0');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

// Limite les envois répétés depuis une même adresse.
function limiter(array $c, int $max = 5, int $duree = 600, string $cle = ''): void {
    $dossier = $c['commandes'] . '/limites';
    if (!is_dir($dossier) && !mkdir($dossier, 0700, true)) repondre(500, ['erreur' => 'Enregistrement impossible.']);
    $f = fopen($dossier . '/' . hash('sha256', $cle . ($_SERVER['REMOTE_ADDR'] ?? '')), 'c+');
    if (!$f) repondre(500, ['erreur' => 'Enregistrement impossible.']);
    flock($f, LOCK_EX);
    $essais = array_filter(json_decode((string) stream_get_contents($f), true) ?: [], fn($t) => $t > time() - $duree);
    if (count($essais) >= $max) repondre(429, ['erreur' => 'Trop de tentatives, réessayez dans quelques minutes.']);
    $essais[] = time();
    ftruncate($f, 0); rewind($f); fwrite($f, json_encode(array_values($essais))); fclose($f);
}
function repondre(int $code, array $corps): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($corps, JSON_UNESCAPED_UNICODE);
    exit;
}
// Sur l'ordinateur : server/config.php. Chez un hébergeur : api/config.php.
function fichier_config(): ?string {
    foreach ([__DIR__ . '/config.php', __DIR__ . '/../config.php', __DIR__ . '/../../server/config.php'] as $f)
        if (is_file($f)) return $f;
    return null;
}
// Les photos ajoutées restent à côté de config.php : une nouvelle compilation ne les efface pas.
function dossier_photos(): string { return dirname((string) fichier_config()) . '/uploads'; }

function verifier_origine(array $c): void {
    $admises = [];
    foreach ([$c['site'], ...($c['origines'] ?? [])] as $u) {
        $p = parse_url($u);
        $admises[] = ($p['scheme'] ?? '') . '://' . ($p['host'] ?? '') . (isset($p['port']) ? ':' . $p['port'] : '');
    }
    if (!in_array($_SERVER['HTTP_ORIGIN'] ?? '', $admises, true)) repondre(403, ['erreur' => 'Origine refusée : vérifiez « site » dans config.php.']);
}

function config(): array {
    $f = fichier_config();
    if (!$f) repondre(503, ['erreur' => 'Serveur pas encore configuré (config.php).']);
    $c = require $f;
    return $c;
}

function base(array $c): PDO {
    try {
        return new PDO($c['db_dsn'] ?? '', $c['db_user'] ?? '', $c['db_pass'] ?? '',
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]);
    } catch (PDOException $e) {
        error_log($e->getMessage());
        repondre(503, ['erreur' => 'Base de données indisponible.']);
    }
}

// Les montres et les frais gérés dans l'administration remplacent ceux de config.php.
function catalogue(array $c): array {
    try {
        $db = base($c);
        $produits = $db->query('SELECT id, marque, prix FROM produits WHERE actif = 1')->fetchAll(PDO::FETCH_ASSOC);
        $frais = $db->query('SELECT cle, valeur FROM reglages')->fetchAll(PDO::FETCH_KEY_PAIR);
    } catch (PDOException $e) {
        error_log($e->getMessage());
        repondre(503, ['erreur' => 'Catalogue indisponible.']);
    }
    $c['noms'] = $c['prix'] = [];
    foreach ($produits as $p) { $c['noms'][$p['id']] = $p['marque']; $c['prix'][$p['id']] = $p['prix'] === null ? null : (int) $p['prix']; }
    $c['frais'] = array_map(fn($v) => $v === null ? null : (int) $v, $frais);
    return $c;
}

// Contrôle la demande envoyée par le site et renvoie la commande propre.
function lire_commande(array $c, bool $avecFrais = false): array {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') repondre(405, ['erreur' => 'Méthode non autorisée.']);
    verifier_origine($c);
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) repondre(415, ['erreur' => 'Format refusé.']);
    $brut = file_get_contents('php://input', false, null, 0, 5001);
    if (strlen($brut) > 5000) repondre(413, ['erreur' => 'Demande trop grande.']);
    $d = json_decode($brut, true);
    if (!is_array($d) || !is_array($d['items'] ?? null) || !$d['items']) repondre(400, ['erreur' => 'Panier vide.']);

    $champ = fn(string $k) => is_string($d[$k] ?? null) ? trim($d[$k]) : '';
    $cmd = ['ref' => bin2hex(random_bytes(8))];
    foreach (['nom' => 120, 'wilaya' => 80, 'commune' => 120] as $k => $max) {
        $v = $champ($k);
        if ($v === '' || strlen($v) > $max) repondre(400, ['erreur' => 'Coordonnées incomplètes ou trop longues.']);
        $cmd[$k] = $v;
    }
    $cmd['tel'] = str_replace(' ', '', $champ('tel'));
    if (!preg_match('/^0[567]\d{8}$/', $cmd['tel'])) repondre(400, ['erreur' => 'Téléphone invalide.']);
    $cmd['mode'] = $champ('mode');
    if (!in_array($cmd['mode'], ['domicile', 'bureau'], true)) repondre(400, ['erreur' => 'Mode de livraison invalide.']);

    // Les prix viennent toujours du serveur, jamais du navigateur.
    $c = catalogue($c);
    $cmd['lignes'] = []; $total = 0; $complet = true;
    foreach ($d['items'] as $id => $qte) {
        if (!isset($c['noms'][$id])) repondre(400, ['erreur' => 'Article inconnu.']);
        if (!is_int($qte) || $qte < 1 || $qte > 10) repondre(400, ['erreur' => 'Quantité invalide.']);
        $prix = $c['prix'][$id] ?? null;
        if ($prix === null) $complet = false; else $total += $prix * $qte;
        $cmd['lignes'][] = [(int) $id, $c['noms'][$id], $qte, $prix];
    }
    $frais = $c['frais'][$cmd['mode']] ?? null;
    // La boutique affiche le total des montres, les frais étant réglés au transporteur.
    // Une commande saisie dans l'administration ajoute les frais s'ils sont définis.
    $cmd['total'] = $complet ? $total + ($avecFrais ? (int) $frais : 0) : null;
    return $cmd;
}

function enregistrer(PDO $db, array $cmd, string $paiement, string $statut): int {
    try {
        $db->beginTransaction();
        $db->prepare('INSERT INTO commandes (ref, statut, paiement, mode, nom, tel, wilaya, commune, total) VALUES (?,?,?,?,?,?,?,?,?)')
           ->execute([$cmd['ref'], $statut, $paiement, $cmd['mode'], $cmd['nom'], $cmd['tel'], $cmd['wilaya'], $cmd['commune'], $cmd['total']]);
        $id = $db->lastInsertId();
        $q = $db->prepare('INSERT INTO lignes (commande_id, produit_id, nom, quantite, prix) VALUES (?,?,?,?,?)');
        foreach ($cmd['lignes'] as $l) $q->execute([$id, ...$l]);
        $db->commit();
        return (int) $id;
    } catch (PDOException $e) {
        if ($db->inTransaction()) $db->rollBack();
        error_log($e->getMessage());
        repondre(500, ['erreur' => 'Enregistrement impossible.']);
    }
}
