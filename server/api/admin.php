<?php
// API de l'administration. Tout est refusé sans connexion et sans jeton.
require __DIR__ . '/commun.php';
$c = config();
if (empty($c['admin_hash'])) repondre(503, ['erreur' => 'Mot de passe administrateur non défini : lancez php server/api/motdepasse.php']);

session_name('acier_admin');
session_set_cookie_params(['path' => '/', 'httponly' => true, 'samesite' => 'Strict',
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off']);
ini_set('session.use_strict_mode', '1');
session_start();
if (isset($_SESSION['vu']) && time() - $_SESSION['vu'] > 1800) { $_SESSION = []; session_regenerate_id(true); }
$a = (string) ($_GET['a'] ?? 'session');
if (!isset($_GET['auto'])) $_SESSION['vu'] = time(); // l'actualisation automatique ne prolonge pas la session
$_SESSION['jeton'] ??= bin2hex(random_bytes(32));
$connecte = !empty($_SESSION['admin']);

const SUITE = [
    'livraison' => ['à confirmer' => ['confirmée', 'annulée'], 'confirmée' => ['expédiée', 'annulée'],
                    'expédiée' => ['livrée', 'annulée'], 'annulée' => ['à confirmer']],
    'edahabia'  => ['en attente' => ['annulée'], 'non payée' => ['annulée'], 'payée' => ['expédiée', 'annulée'],
                    'expédiée' => ['livrée']],
];

if ($a === 'session') repondre(200, ['connecte' => $connecte, 'jeton' => $_SESSION['jeton']]);

if ($a === 'etat') {
    if (!$connecte) repondre(401, ['erreur' => 'Connexion requise.']);
    $db = base($c);
    $lignes = [];
    foreach ($db->query("SELECT l.commande_id, l.produit_id, COALESCE(CONCAT(p.marque, ' — ', p.nom), l.nom) nom, l.quantite, l.prix FROM lignes l LEFT JOIN produits p ON p.id = l.produit_id") as $l)
        $lignes[$l['commande_id']][] = ['produitId' => (int) $l['produit_id'], 'nom' => $l['nom'], 'quantite' => (int) $l['quantite'], 'prix' => $l['prix'] === null ? null : (int) $l['prix']];
    $orders = [];
    foreach ($db->query('SELECT c.*, UNIX_TIMESTAMP(c.cree_le) t, n.texte note FROM commandes c LEFT JOIN notes n ON n.commande_id = c.id ORDER BY c.id DESC LIMIT 2000') as $o)
        $orders[] = ['id' => (int) $o['id'], 'ref' => $o['ref'], 'creeLe' => gmdate('c', (int) $o['t']), 'statut' => $o['statut'], 'paiement' => $o['paiement'],
            'mode' => $o['mode'], 'nom' => $o['nom'], 'tel' => $o['tel'], 'wilaya' => $o['wilaya'], 'commune' => $o['commune'],
            'total' => $o['total'] === null ? null : (int) $o['total'], 'lignes' => $lignes[$o['id']] ?? [], 'note' => $o['note'] ?? ''];
    $products = [];
    foreach ($db->query('SELECT * FROM produits ORDER BY id') as $p)
        $products[] = ['id' => (int) $p['id'], 'marque' => $p['marque'], 'nom' => $p['nom'], 'categorie' => $p['categorie'],
            'prix' => $p['prix'] === null ? null : (int) $p['prix'], 'ancienPrix' => $p['ancien_prix'] === null ? null : (int) $p['ancien_prix'],
            'image' => $p['image'], 'description' => $p['description'], 'actif' => (bool) $p['actif']];
    $f = $db->query('SELECT cle, valeur FROM reglages')->fetchAll(PDO::FETCH_KEY_PAIR);
    $shipping = [];
    foreach (['domicile', 'bureau'] as $k) $shipping[$k] = isset($f[$k]) ? (int) $f[$k] : null;
    repondre(200, ['orders' => $orders, 'products' => $products, 'shipping' => $shipping]);
}

// À partir d'ici : modifications uniquement.
if ($_SERVER['REQUEST_METHOD'] !== 'POST') repondre(405, ['erreur' => 'Méthode non autorisée.']);
verifier_origine($c);
if (!hash_equals($_SESSION['jeton'], (string) ($_SERVER['HTTP_X_JETON'] ?? ''))) repondre(403, ['erreur' => 'Session expirée : rechargez la page.']);

// Une commande saisie à la main : mêmes contrôles que sur la boutique.
if ($a === 'commande') {
    if (!$connecte) repondre(401, ['erreur' => 'Connexion requise.']);
    $cmd = lire_commande($c, true);
    $d = json_decode((string) file_get_contents('php://input'), true);
    $paiement = ($d['paiement'] ?? '') === 'edahabia' ? 'edahabia' : 'livraison';
    $db = base($c);
    $id = enregistrer($db, $cmd, $paiement, $paiement === 'edahabia' ? 'en attente' : 'à confirmer');
    $note = is_string($d['note'] ?? null) ? mb_substr(trim($d['note']), 0, 500) : '';
    if ($note !== '') $db->prepare('REPLACE INTO notes (commande_id, texte) VALUES (?, ?)')->execute([$id, $note]);
    repondre(200, ['id' => $id]);
}

$brut = file_get_contents('php://input', false, null, 0, 3000001);
if (strlen($brut) > 3000000) repondre(413, ['erreur' => 'Photo trop lourde (2 Mo maximum).']);
$d = json_decode($brut, true);
if (!is_array($d)) $d = [];

if ($a === 'entrer') {
    limiter($c, 5, 600, 'admin');
    if (!password_verify((string) ($d['mdp'] ?? ''), $c['admin_hash'])) repondre(401, ['erreur' => 'Mot de passe incorrect.']);
    session_regenerate_id(true);
    $_SESSION['admin'] = true;
    repondre(200, ['ok' => true]);
}
if (!$connecte) repondre(401, ['erreur' => 'Connexion requise.']);
if ($a === 'sortir') { $_SESSION = []; session_destroy(); repondre(200, ['ok' => true]); }

$db = base($c);
$texte = fn(string $k, int $max) => is_string($d[$k] ?? null) ? mb_substr(trim($d[$k]), 0, $max) : '';
$montant = function (string $k) use ($d): ?int {
    $v = $d[$k] ?? null;
    if ($v === null) return null;
    if (!is_int($v) || $v < 0 || $v > 10000000) repondre(400, ['erreur' => 'Montant invalide.']);
    return $v;
};

try {
    if ($a === 'statut') {
        $n = 0;
        foreach (array_slice((array) ($d['ids'] ?? []), 0, 500) as $id) {
            $q = $db->prepare('SELECT paiement, statut FROM commandes WHERE id = ?');
            $q->execute([(int) $id]);
            $o = $q->fetch(PDO::FETCH_ASSOC);
            $nouveau = $texte('statut', 20);
            if (!$o || !in_array($nouveau, SUITE[$o['paiement']][$o['statut']] ?? [], true)) continue;
            $u = $db->prepare('UPDATE commandes SET statut = ? WHERE id = ? AND statut = ?');
            $u->execute([$nouveau, (int) $id, $o['statut']]);
            $n += $u->rowCount();
        }
        repondre(200, ['modifiees' => $n]);
    }
    if ($a === 'note') {
        $note = $texte('note', 500);
        if ($note === '') $db->prepare('DELETE FROM notes WHERE commande_id = ?')->execute([(int) ($d['id'] ?? 0)]);
        else $db->prepare('REPLACE INTO notes (commande_id, texte) VALUES (?, ?)')->execute([(int) ($d['id'] ?? 0), $note]);
        repondre(200, ['ok' => true]);
    }
    if ($a === 'visible') {
        $db->prepare('UPDATE produits SET actif = 1 - actif WHERE id = ?')->execute([(int) ($d['id'] ?? 0)]);
        repondre(200, ['ok' => true]);
    }
    if ($a === 'livraison') {
        $q = $db->prepare('UPDATE reglages SET valeur = ? WHERE cle = ?');
        foreach (['domicile', 'bureau'] as $k) $q->execute([$montant($k), $k]);
        repondre(200, ['ok' => true]);
    }
    if ($a === 'produit') {
        $id = (int) ($d['id'] ?? 0);
        $v = [$texte('marque', 60), $texte('nom', 100), in_array($d['categorie'] ?? '', ['Classique', 'Sport', 'Luxe'], true) ? $d['categorie'] : 'Classique',
              $montant('prix'), $montant('ancienPrix'), $texte('description', 300), empty($d['actif']) ? 0 : 1];
        if ($v[0] === '' || $v[1] === '') repondre(400, ['erreur' => 'La marque et le nom sont obligatoires.']);

        // Une nouvelle photo arrive en « data:image/... » : son contenu est vérifié avant l'enregistrement.
        $image = null;
        if (preg_match('#^data:image/(?:jpeg|png|webp);base64,#', (string) ($d['image'] ?? ''), $m)) {
            $octets = base64_decode(substr($d['image'], strlen($m[0])), true);
            $type = $octets ? (@getimagesizefromstring($octets)[2] ?? 0) : 0;
            $ext = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'][$type] ?? null;
            if (!$ext || strlen($octets) > 2000000) repondre(400, ['erreur' => 'Photo refusée : JPG, PNG ou WebP, 2 Mo maximum.']);
            $nom = bin2hex(random_bytes(8)) . ".$ext";
            if (!is_dir(dossier_photos())) @mkdir(dossier_photos(), 0755, true);
            if (@file_put_contents(dossier_photos() . "/$nom", $octets) === false) repondre(500, ['erreur' => "Impossible d'enregistrer la photo (droits du dossier uploads)."]);
            $image = "api/image.php?f=$nom";
        }
        if ($id) {
            $db->prepare('UPDATE produits SET marque=?, nom=?, categorie=?, prix=?, ancien_prix=?, description=?, actif=? WHERE id=?')->execute([...$v, $id]);
            if ($image) $db->prepare('UPDATE produits SET image=? WHERE id=?')->execute([$image, $id]);
        } else {
            if (!$image) repondre(400, ['erreur' => 'Ajoutez une photo.']);
            $db->prepare('INSERT INTO produits (marque, nom, categorie, prix, ancien_prix, description, actif, image) VALUES (?,?,?,?,?,?,?,?)')->execute([...$v, $image]);
        }
        repondre(200, ['ok' => true]);
    }
} catch (PDOException $e) {
    error_log($e->getMessage());
    repondre(500, ['erreur' => 'Erreur de base de données.']);
}
repondre(404, ['erreur' => 'Action inconnue.']);
