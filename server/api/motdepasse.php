<?php
// À lancer dans un terminal : php api/motdepasse.php
if (PHP_SAPI !== 'cli') { http_response_code(403); exit; }
echo "Nouveau mot de passe admin (10 caractères minimum, saisie masquée) : ";
system('stty -echo'); $mdp = rtrim((string) fgets(STDIN), "\r\n"); system('stty echo'); echo "\n";
if (strlen($mdp) < 10) exit("Trop court, rien n'a été changé.\n");
$ligne = "    'admin_hash' => '" . password_hash($mdp, PASSWORD_DEFAULT) . "',";
require __DIR__ . '/commun.php';
$f = fichier_config();
if (!$f) exit("config.php est introuvable.\n");
$code = preg_replace("/^\s*'admin_hash'.*\R/m", '', file_get_contents($f));
$fin = strrpos($code, '];');
if ($fin === false) exit("Ajoutez cette ligne dans config.php :\n$ligne\n");
$avant = rtrim(substr($code, 0, $fin));
if (!str_ends_with($avant, ',') && !str_ends_with($avant, '[')) $avant .= ',';
file_put_contents($f, $avant . "\n" . $ligne . "\n" . substr($code, $fin));
echo "Mot de passe enregistré dans config.php.\n";
