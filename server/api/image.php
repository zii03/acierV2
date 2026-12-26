<?php
// Sert une photo ajoutée depuis l'administration.
require __DIR__ . '/commun.php';
$nom = (string) ($_GET['f'] ?? '');
if (!preg_match('/^[a-f0-9]{16}\.(jpg|png|webp)$/', $nom, $m) || !is_file($f = dossier_photos() . '/' . $nom)) { http_response_code(404); exit; }
header('Content-Type: image/' . ($m[1] === 'jpg' ? 'jpeg' : $m[1]));
header('Cache-Control: public, max-age=604800');
readfile($f);
