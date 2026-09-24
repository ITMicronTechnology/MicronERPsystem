-- =====================================================================
-- Micron ERP - Stock module / Office internal barcode  schema additions
-- =====================================================================
-- IMPORTANT: you normally do NOT need to run this file.
--
-- The backend runs with  spring.jpa.hibernate.ddl-auto=update  so Hibernate
-- adds these columns automatically the first time the app boots. This script
-- exists for reference, for a manual/controlled rollout, or for DBAs who keep
-- schema changes under version control.
--
-- Do NOT set hibernate.dialect explicitly in application.properties: XAMPP's
-- MariaDB reports its version as "5.5.5-" and an explicit dialect breaks the
-- connection. The bundled application.properties correctly omits it.
--
-- Run against the existing `micron_erp` database.
-- =====================================================================

USE micron_erp;

-- ---------------------------------------------------------------------
-- 1. Office internal barcode / asset sticker columns on `item`
--
--    These are for internal asset identification only. They are NOT the
--    manufacturer serial (that stays in item.serial).
--
--      office_serial_no   12 digits: YYMMDD + 6-digit daily sequence,
--                         e.g. 260730000123. Unique across all items.
--                         This is the value encoded into the barcode.
--      barcode_format     symbology used on the sticker (CODE128 default)
--      sticker_size_key   chosen preset key, e.g. '30x15', or 'custom'
--      sticker_width_mm   resolved label width  in millimetres
--      sticker_height_mm  resolved label height in millimetres
--
-- MariaDB/MySQL 5.x has no "ADD COLUMN IF NOT EXISTS" in all builds, so run
-- these one at a time and ignore a "duplicate column" error if you have
-- already booted the app once (Hibernate will have added them).
-- ---------------------------------------------------------------------

ALTER TABLE item ADD COLUMN office_serial_no  VARCHAR(32);
ALTER TABLE item ADD COLUMN barcode_format    VARCHAR(16) DEFAULT 'CODE128';
ALTER TABLE item ADD COLUMN sticker_size_key  VARCHAR(16);
ALTER TABLE item ADD COLUMN sticker_width_mm  INT;
ALTER TABLE item ADD COLUMN sticker_height_mm INT;

-- Every asset sticker must carry a unique number.
ALTER TABLE item ADD CONSTRAINT uk_item_office_serial UNIQUE (office_serial_no);

-- Lookups by scanned barcode go straight through the unique index above.
-- The item code sequence is read with  max(item_code) LIKE 'LAP-DEL-%'
-- so an index on item_code helps once the catalogue grows.
CREATE INDEX idx_item_item_code ON item (item_code);


-- ---------------------------------------------------------------------
-- 2. Branch warehouses used by the Stock page warehouse dropdown
--
--    The seeder (DataSeeder) creates these on boot as well; this is only
--    for a manual setup. "Main Store" is left in place so existing stock
--    rows and transactions keep the warehouse they already point to.
-- ---------------------------------------------------------------------

INSERT INTO warehouses (warehouse_name, location, description)
SELECT 'Maharagama', 'Maharagama', 'Maharagama branch stores'
WHERE NOT EXISTS (SELECT 1 FROM warehouses WHERE lower(warehouse_name) = 'maharagama');

INSERT INTO warehouses (warehouse_name, location, description)
SELECT 'Seeduwa', 'Seeduwa', 'Seeduwa branch stores'
WHERE NOT EXISTS (SELECT 1 FROM warehouses WHERE lower(warehouse_name) = 'seeduwa');

INSERT INTO warehouses (warehouse_name, location, description)
SELECT 'Head Office', 'Head Office', 'Head office stores'
WHERE NOT EXISTS (SELECT 1 FROM warehouses WHERE lower(warehouse_name) = 'head office');


-- ---------------------------------------------------------------------
-- 3. Optional: backfill office serials for pre-existing items
--
--    New items always get a serial on save. Older rows keep NULL, which is
--    allowed (the unique constraint permits multiple NULLs in MySQL/MariaDB).
--    Assign one from the UI by editing the item, or backfill here.
--
--    The backend format is YYMMDD + 6-digit sequence. The statement below
--    uses a fixed day prefix so the numbers stay 12 digits; change it to the
--    day you run the backfill.
-- ---------------------------------------------------------------------

-- SET @day = DATE_FORMAT(CURDATE(), '%y%m%d');
-- SET @n = 0;
-- UPDATE item
--    SET office_serial_no = CONCAT(@day, LPAD((@n := @n + 1), 6, '0'))
--  WHERE office_serial_no IS NULL
--  ORDER BY id;


-- ---------------------------------------------------------------------
-- 4. Verification
-- ---------------------------------------------------------------------

-- SHOW COLUMNS FROM item LIKE '%sticker%';
-- SHOW COLUMNS FROM item LIKE 'office_serial_no';
-- SELECT id, item_code, name, category, brand, office_serial_no,
--        barcode_format, sticker_size_key, sticker_width_mm, sticker_height_mm
--   FROM item ORDER BY id DESC LIMIT 20;
-- SELECT warehouse_name, location FROM warehouses ORDER BY id;
