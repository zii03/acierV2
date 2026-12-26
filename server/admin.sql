CREATE TABLE IF NOT EXISTS produits (
  id INT AUTO_INCREMENT PRIMARY KEY,
  marque VARCHAR(60) NOT NULL,
  nom VARCHAR(100) NOT NULL,
  categorie VARCHAR(20) NOT NULL,
  prix INT NULL,
  ancien_prix INT NULL,
  image VARCHAR(160) NOT NULL,
  description VARCHAR(300) NOT NULL DEFAULT '',
  actif TINYINT NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 AUTO_INCREMENT=200;

CREATE TABLE IF NOT EXISTS reglages (
  cle VARCHAR(30) PRIMARY KEY,
  valeur INT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO produits (id, marque, nom, categorie, image, description) VALUES
 (101,'Diesel','Chronographe bleu et doré','Sport','img/diesel.jpg','Cadran bleu, boîtier doré, bracelet en cuir noir.'),
 (102,'Citizen','Radio Controlled acier','Sport','img/citizen.jpg','Cadran bleu à compteurs, bracelet en métal argenté.'),
 (103,'Gc','Chronographe bleu et or rose','Luxe','img/gc.jpg','Lunette et bracelet bleus, détails or rose.'),
 (104,'Casio','Classique cadran bleu','Classique','img/casio.jpg','Style sobre, bracelet en métal argenté, affichage de la date.');
INSERT IGNORE INTO reglages (cle, valeur) VALUES ('domicile', NULL), ('bureau', NULL);

CREATE TABLE IF NOT EXISTS notes (
  commande_id INT PRIMARY KEY,
  texte VARCHAR(500) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
