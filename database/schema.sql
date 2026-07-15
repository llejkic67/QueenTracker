-- =====================================================================
--  Queen Tracker — šema baze podataka (MySQL 8.4)
--  Pokretanje (kao root):  mysql -u root < database/schema.sql
-- =====================================================================

CREATE DATABASE IF NOT EXISTS queen_tracker
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE queen_tracker;

-- Brisanje u obrnutom redosledu zavisnosti (radi ponovnog pokretanja skripte).
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS audit_log;
DROP TABLE IF EXISTS queen_quality_checks;
DROP TABLE IF EXISTS queen_hive_assignments;
DROP TABLE IF EXISTS queens;
DROP TABLE IF EXISTS hive;
DROP TABLE IF EXISTS queen_breeds;
DROP TABLE IF EXISTS hive_types;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- 1) KORISNICI
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id             INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  username       VARCHAR(40)     NOT NULL,
  first_name     VARCHAR(80)     NOT NULL,
  last_name      VARCHAR(80)     NOT NULL,
  email          VARCHAR(255)    NOT NULL,
  password_hash  VARCHAR(255)    NOT NULL,             -- bcrypt hash (~60 znakova)
  profile_image  MEDIUMBLOB      NULL,                 -- slika (multer/binarno), opciono
  profile_image_type VARCHAR(100) NULL,                -- MIME tip slike (npr. image/png)
  role           ENUM('pcelar','admin') NOT NULL DEFAULT 'pcelar',
  is_active      BOOLEAN         NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2) KATALOG: tipovi košnica  (popunjava admin)
-- ---------------------------------------------------------------------
CREATE TABLE hive_types (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name       VARCHAR(80)  NOT NULL,
  is_active  BOOLEAN      NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id),
  UNIQUE KEY uq_hive_types_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3) KATALOG: rase matica  (popunjava admin)
-- ---------------------------------------------------------------------
CREATE TABLE queen_breeds (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name       VARCHAR(80)  NOT NULL,
  is_active  BOOLEAN      NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id),
  UNIQUE KEY uq_queen_breeds_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4) KOŠNICE  (svaka pripada tačno jednom pčelaru)
-- ---------------------------------------------------------------------
CREATE TABLE hive (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  owner_id      INT UNSIGNED NOT NULL,
  code          VARCHAR(20)  NOT NULL,                 -- oznaka, format SLOVOBROJ (npr. A01)
  hive_type_id  INT UNSIGNED NOT NULL,
  apiary_name   VARCHAR(80)  NOT NULL,
  location      VARCHAR(255) NULL,
  note          TEXT         NULL,
  is_archived   BOOLEAN      NOT NULL DEFAULT FALSE,    -- logičko brisanje
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_hive_owner_code (owner_id, code),      -- oznaka jedinstvena PO korisniku
  KEY idx_hive_type (hive_type_id),
  CONSTRAINT fk_hive_owner FOREIGN KEY (owner_id)     REFERENCES users(id),
  CONSTRAINT fk_hive_type  FOREIGN KEY (hive_type_id) REFERENCES hive_types(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 5) MATICE  (svaka pripada tačno jednom pčelaru)
--    Napomena: trenutna košnica se NE čuva ovde — izvodi se iz aktivne
--    dodele u queen_hive_assignments (jedan izvor istine).
-- ---------------------------------------------------------------------
CREATE TABLE queens (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  owner_id       INT UNSIGNED NOT NULL,
  queen_code     VARCHAR(20)  NOT NULL,                -- format QGODINABROJ (npr. Q2026001)
  breed_id       INT UNSIGNED NOT NULL,
  birth_year     SMALLINT UNSIGNED NOT NULL,
  marking_color  ENUM('bela','zuta','crvena','zelena','plava','neoznacena')
                 NOT NULL DEFAULT 'neoznacena',
  origin         ENUM('kupljena','rojena','selekcionisana','nepoznato')
                 NOT NULL DEFAULT 'nepoznato',
  status         ENUM('aktivna','uginula','prodata') NOT NULL DEFAULT 'aktivna',
  note           TEXT         NULL,
  is_archived    BOOLEAN      NOT NULL DEFAULT FALSE,   -- logičko brisanje (arhiviranje matice)
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_queen_owner_code (owner_id, queen_code),
  KEY idx_queen_breed (breed_id),
  CONSTRAINT fk_queen_owner FOREIGN KEY (owner_id) REFERENCES users(id),
  CONSTRAINT fk_queen_breed FOREIGN KEY (breed_id) REFERENCES queen_breeds(id),
  CONSTRAINT chk_queen_birth_year CHECK (birth_year BETWEEN 2000 AND 2100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 6) DODELE MATICA KOŠNICAMA  (M:N veza + istorija)
--    Pravilo: samo JEDNA aktivna dodela po matici i po košnici.
--    Sprovodi se preko generisanih kolona + UNIQUE indeksa:
--    kad je dodela aktivna, ključ = id matice/košnice; kad je završena,
--    ključ = NULL (a NULL vrednosti se u UNIQUE indeksu ne sudaraju).
-- ---------------------------------------------------------------------
CREATE TABLE queen_hive_assignments (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  queen_id          INT UNSIGNED NOT NULL,
  hive_id           INT UNSIGNED NOT NULL,
  assigned_at       DATE         NOT NULL,
  ended_at          DATE         NULL,
  assignment_status ENUM('active','ended') NOT NULL DEFAULT 'active',
  note              TEXT         NULL,
  created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- generisani ključevi za pravilo "samo jedna aktivna"
  active_queen_key  INT UNSIGNED GENERATED ALWAYS AS
                    (IF(assignment_status = 'active', queen_id, NULL)) STORED,
  active_hive_key   INT UNSIGNED GENERATED ALWAYS AS
                    (IF(assignment_status = 'active', hive_id, NULL)) STORED,
  PRIMARY KEY (id),
  UNIQUE KEY uq_active_queen (active_queen_key),
  UNIQUE KEY uq_active_hive  (active_hive_key),
  KEY idx_assign_queen (queen_id),
  KEY idx_assign_hive  (hive_id),
  CONSTRAINT fk_assign_queen FOREIGN KEY (queen_id) REFERENCES queens(id),
  CONSTRAINT fk_assign_hive  FOREIGN KEY (hive_id)  REFERENCES hive(id),
  -- aktivna => bez datuma završetka; završena => mora imati datum završetka
  CONSTRAINT chk_assign_dates CHECK (
    (assignment_status = 'active' AND ended_at IS NULL) OR
    (assignment_status = 'ended'  AND ended_at IS NOT NULL AND ended_at >= assigned_at)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 7) KONTROLE KVALITETA MATICE  (srce sistema)
--    total_score i recommendation su GENERISANE kolone — bazi računa,
--    pa ne mogu da se "razmimoiđu" sa unetim ocenama.
-- ---------------------------------------------------------------------
CREATE TABLE queen_quality_checks (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  assignment_id      INT UNSIGNED NOT NULL,            -- na koju dodelu (matica u košnici) se odnosi
  checked_by         INT UNSIGNED NOT NULL,            -- koji pčelar je uneo kontrolu
  check_date         DATE         NOT NULL,
  queen_seen         BOOLEAN      NOT NULL DEFAULT FALSE,
  eggs_seen          BOOLEAN      NOT NULL DEFAULT FALSE,
  brood_score        TINYINT UNSIGNED NOT NULL,        -- leglo 1..5
  laying_score       TINYINT UNSIGNED NOT NULL,        -- zaleganje 1..5
  calmness_score     TINYINT UNSIGNED NOT NULL,        -- mirnoća 1..5
  productivity_score TINYINT UNSIGNED NOT NULL,        -- produktivnost 1..5
  health_score       TINYINT UNSIGNED NOT NULL,        -- zdravlje 1..5
  total_score        DECIMAL(3,2) GENERATED ALWAYS AS (
                       (brood_score + laying_score + calmness_score +
                        productivity_score + health_score) / 5
                     ) STORED,
  recommendation     VARCHAR(16) GENERATED ALWAYS AS (
                       CASE
                         WHEN queen_seen = 0        THEN 'dodati'
                         WHEN total_score >= 4.0     THEN 'zadrzati'
                         WHEN total_score >= 3.0     THEN 'pratiti'
                         WHEN total_score >= 2.0     THEN 'zameniti'
                         ELSE 'hitno_zameniti'
                       END
                     ) STORED,
  note               VARCHAR(2000) NULL,
  created_at         TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_check_assignment (assignment_id, check_date),
  KEY idx_check_user (checked_by),
  CONSTRAINT fk_check_assignment FOREIGN KEY (assignment_id) REFERENCES queen_hive_assignments(id),
  CONSTRAINT fk_check_user       FOREIGN KEY (checked_by)    REFERENCES users(id),
  CONSTRAINT chk_scores CHECK (
    brood_score        BETWEEN 1 AND 5 AND
    laying_score       BETWEEN 1 AND 5 AND
    calmness_score     BETWEEN 1 AND 5 AND
    productivity_score BETWEEN 1 AND 5 AND
    health_score       BETWEEN 1 AND 5
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 8) AUDIT LOG  (evidencija aktivnosti — logout, admin akcije, itd.)
-- ---------------------------------------------------------------------
CREATE TABLE audit_log (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id      INT UNSIGNED    NULL,                   -- ko je izazvao akciju (NULL = sistem/neautentifikovan)
  action       VARCHAR(80)     NOT NULL,               -- npr. 'login', 'logout', 'create_hive'
  entity_type  VARCHAR(50)     NULL,                   -- npr. 'hive', 'queen'
  entity_id    INT UNSIGNED    NULL,
  details      JSON            NULL,
  ip_address   VARCHAR(45)     NULL,
  created_at   TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_user (user_id),
  KEY idx_audit_created (created_at),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
