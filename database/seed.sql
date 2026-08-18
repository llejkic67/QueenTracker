-- =====================================================================
--  Queen Tracker — početni podaci (katalozi)
--  Pokretanje (kao root):  mysql -u root < database/seed.sql
--  INSERT IGNORE => bezbedno se može pokrenuti više puta (name je UNIQUE).
-- =====================================================================
USE queen_tracker;

-- Tipovi košnica
INSERT IGNORE INTO hive_types (name) VALUES
  ('Langstroth-Root (LR)'),
  ('Dadan-Blat (DB)'),
  ('Alberti-Znidersic (AZ)'),
  ('Poloska'),
  ('Nukleus');

-- Rase matica
INSERT IGNORE INTO queen_breeds (name) VALUES
  ('Kranjska (Apis mellifera carnica)'),
  ('Italijanska (Apis mellifera ligustica)'),
  ('Bakfast (Buckfast)'),
  ('Kavkaska (Apis mellifera caucasica)');
