-- =====================================================================
--  MICRON ERP — DATABASE UPDATE FOR THIS RELEASE
-- =====================================================================
--  Run this ONLY if you already have a working `micron_erp` database.
--
--  Starting fresh instead?  Import `micron-erp-full-schema.sql` on its
--  own — it already contains everything below. Do not run both.
--
--  BACK UP FIRST:
--      mysqldump -u root micron_erp > micron_erp-backup.sql
--
--  How to run (XAMPP):
--      phpMyAdmin -> select `micron_erp` -> Import -> this file
--  or:
--      mysql -u root micron_erp < micron-erp-update.sql
--
--  Every statement is guarded, so running this twice is harmless.
--
--  WHAT THIS ADDS
--  --------------
--   1. Returns / repair workflow      product_return    (the three Return sections)
--   2. Job level + contact number     support_job       (admin IT jobs)
--   3. Logistics job fields           delivery_job      (priority, expected date,
--                                                        officer lock, customer link)
--   4. Customer priority              customer
--   5. Supplier VAT / BR / addresses  supplier
--   6. Two new leave types            leave_request     (data only — no DDL needed)
--   7. The Accounts section login     roles / employee / app_user
-- =====================================================================

USE micron_erp;

SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------------------------
--  Helpers. MySQL/MariaDB have no portable "ADD COLUMN IF NOT EXISTS",
--  so each change goes through a guarded prepared statement.
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS erp_add_col;
DROP PROCEDURE IF EXISTS erp_add_index;
DROP PROCEDURE IF EXISTS erp_drop_notnull;

DELIMITER //

CREATE PROCEDURE erp_add_col(IN tbl VARCHAR(64), IN col VARCHAR(64), IN spec TEXT)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS
                 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = tbl AND COLUMN_NAME = col)
  THEN
    SET @s = CONCAT('ALTER TABLE `', tbl, '` ADD COLUMN `', col, '` ', spec);
    PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
    SELECT CONCAT('added column  ', tbl, '.', col) AS applied;
  END IF;
END //

CREATE PROCEDURE erp_add_index(IN tbl VARCHAR(64), IN idx VARCHAR(64), IN cols TEXT)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.STATISTICS
                 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = tbl AND INDEX_NAME = idx)
  THEN
    SET @s = CONCAT('ALTER TABLE `', tbl, '` ADD INDEX `', idx, '` (', cols, ')');
    PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
    SELECT CONCAT('added index   ', tbl, '.', idx) AS applied;
  END IF;
END //

/* Make a NOT NULL column nullable, keeping whatever type it already has. */
CREATE PROCEDURE erp_drop_notnull(IN tbl VARCHAR(64), IN col VARCHAR(64))
BEGIN
  DECLARE coltype TEXT;
  SELECT COLUMN_TYPE INTO coltype FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = tbl AND COLUMN_NAME = col
     AND IS_NULLABLE = 'NO';
  IF coltype IS NOT NULL THEN
    SET @s = CONCAT('ALTER TABLE `', tbl, '` MODIFY `', col, '` ', coltype, ' NULL DEFAULT NULL');
    PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
    SELECT CONCAT('made nullable ', tbl, '.', col) AS applied;
  END IF;
END //

DELIMITER ;


-- =====================================================================
--  1. RETURNS / REPAIR WORKFLOW  (product_return)
--     Drives the Return sections in IT, IT Admin and Logistics:
--     Repair Pending -> In Progress (save as draft) -> Completed,
--     with one row per serial so each unit is tracked on its own.
-- =====================================================================

CALL erp_add_col('product_return', 'customer_text',       'VARCHAR(255)  DEFAULT NULL');
CALL erp_add_col('product_return', 'brand',               'VARCHAR(255)  DEFAULT NULL');
CALL erp_add_col('product_return', 'model',               'VARCHAR(255)  DEFAULT NULL');
CALL erp_add_col('product_return', 'item_code',           'VARCHAR(255)  DEFAULT NULL');
CALL erp_add_col('product_return', 'repair_stage',        "VARCHAR(40)   DEFAULT 'REPAIR_PENDING'");
CALL erp_add_col('product_return', 'source',              "VARCHAR(40)   DEFAULT 'IT'");
CALL erp_add_col('product_return', 'assigned_to',         'BIGINT        DEFAULT NULL');
CALL erp_add_col('product_return', 'diagnosis',           'VARCHAR(2000) DEFAULT NULL');
CALL erp_add_col('product_return', 'repair_notes',        'VARCHAR(2000) DEFAULT NULL');
CALL erp_add_col('product_return', 'parts_used',          'VARCHAR(1000) DEFAULT NULL');
CALL erp_add_col('product_return', 'draft',               'TINYINT(1)    NOT NULL DEFAULT 0');
CALL erp_add_col('product_return', 'repair_started_at',   'DATETIME      DEFAULT NULL');
CALL erp_add_col('product_return', 'repair_completed_at', 'DATETIME      DEFAULT NULL');
CALL erp_add_col('product_return', 'completed_by_name',   'VARCHAR(255)  DEFAULT NULL');
CALL erp_add_col('product_return', 'batch_no',            'VARCHAR(255)  DEFAULT NULL');

-- IT and Logistics log returns before the customer account is known, so the
-- customer link has to be optional. The old FK was ON DELETE RESTRICT with a
-- NOT NULL column; both change.
CALL erp_drop_notnull('product_return', 'customer_id');

SET @fk := (SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'product_return'
              AND COLUMN_NAME = 'customer_id' AND REFERENCED_TABLE_NAME = 'customer'
            LIMIT 1);
SET @s := IF(@fk IS NULL, 'DO 0',
             CONCAT('ALTER TABLE product_return DROP FOREIGN KEY `', @fk, '`'));
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @exists := (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'product_return'
                  AND CONSTRAINT_NAME = 'fk_product_return_customer');
SET @s := IF(@exists > 0, 'DO 0',
  'ALTER TABLE product_return ADD CONSTRAINT fk_product_return_customer
     FOREIGN KEY (customer_id) REFERENCES customer (id) ON DELETE SET NULL');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @exists := (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'product_return'
                  AND CONSTRAINT_NAME = 'fk_product_return_assigned');
SET @s := IF(@exists > 0, 'DO 0',
  'ALTER TABLE product_return ADD CONSTRAINT fk_product_return_assigned
     FOREIGN KEY (assigned_to) REFERENCES employee (id) ON DELETE SET NULL');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

CALL erp_add_index('product_return', 'idx_product_return_repair_stage', '`repair_stage`');
CALL erp_add_index('product_return', 'idx_product_return_source',       '`source`');
CALL erp_add_index('product_return', 'idx_product_return_assigned_to',  '`assigned_to`');
CALL erp_add_index('product_return', 'idx_product_return_serial',       '`serial`');
CALL erp_add_index('product_return', 'idx_product_return_batch_no',     '`batch_no`');

-- Existing returns: put them in the right repair tab.
--
-- NOTE the condition. ADD COLUMN ... DEFAULT 'REPAIR_PENDING' writes that
-- default into every existing row, so these rows are NOT null and a
-- "WHERE repair_stage IS NULL" backfill would silently do nothing — leaving
-- finished repairs sitting in the Repair Pending tab. Instead the stage is
-- derived from the status the row already had, limited to rows that predate
-- the repair workflow (no findings and no start time recorded), which is
-- exactly the set this migration is responsible for.
UPDATE product_return
   SET repair_stage = 'COMPLETED'
 WHERE status = 'COMPLETED'
   AND repair_started_at IS NULL AND diagnosis IS NULL;

UPDATE product_return
   SET repair_stage = 'IN_PROGRESS'
 WHERE status = 'INSPECTING'
   AND repair_started_at IS NULL AND diagnosis IS NULL;

UPDATE product_return
   SET repair_stage = 'REPAIR_PENDING'
 WHERE status IN ('RECEIVED', 'APPROVED', 'REJECTED')
   AND repair_started_at IS NULL AND diagnosis IS NULL;

-- Everything that existed before this release came in through Customer
-- Management, so tag it that way rather than leaving it as the 'IT' default.
UPDATE product_return
   SET source = 'CUSTOMER'
 WHERE repair_started_at IS NULL AND diagnosis IS NULL AND batch_no IS NULL;


-- =====================================================================
--  2. ADMIN IT JOBS  (support_job)
--     Contact number and "Job level" (priority).
-- =====================================================================

CALL erp_add_col('support_job', 'contact_no', 'VARCHAR(255) DEFAULT NULL');
CALL erp_add_col('support_job', 'priority',   "VARCHAR(40)  DEFAULT 'MEDIUM'");
CALL erp_add_index('support_job', 'idx_support_job_priority', '`priority`');

-- (The column default already wrote MEDIUM into every existing row; this line
--  only covers a column that somehow pre-existed without a default.)
UPDATE support_job SET priority = 'MEDIUM' WHERE priority IS NULL OR priority = '';
-- Emergency jobs were always urgent; reflect that now there is a field for it.
UPDATE support_job SET priority = 'HIGH' WHERE emergency = 1;


-- =====================================================================
--  3. ADMIN LOGISTICS JOBS  (delivery_job)
--     Priority, expected delivery date, delivery-officer lock and the
--     link to a customer record when the name came from the database.
-- =====================================================================

CALL erp_add_col('delivery_job', 'customer_id',            'BIGINT      DEFAULT NULL');
CALL erp_add_col('delivery_job', 'expected_delivery_date', 'DATE        DEFAULT NULL');
CALL erp_add_col('delivery_job', 'priority',               "VARCHAR(40) DEFAULT 'MEDIUM'");
CALL erp_add_col('delivery_job', 'officer_locked',         'TINYINT(1)  NOT NULL DEFAULT 0');

CALL erp_add_index('delivery_job', 'idx_delivery_job_customer', '`customer_id`');
CALL erp_add_index('delivery_job', 'idx_delivery_job_priority', '`priority`');
CALL erp_add_index('delivery_job', 'idx_delivery_job_expected', '`expected_delivery_date`');

SET @exists := (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'delivery_job'
                  AND CONSTRAINT_NAME = 'fk_delivery_job_customer');
SET @s := IF(@exists > 0, 'DO 0',
  'ALTER TABLE delivery_job ADD CONSTRAINT fk_delivery_job_customer
     FOREIGN KEY (customer_id) REFERENCES customer (id) ON DELETE SET NULL');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

-- (As above — the column default covers existing rows.)
UPDATE delivery_job SET priority = 'MEDIUM' WHERE priority IS NULL OR priority = '';

-- Back-fill the customer link where the typed name matches a register entry
-- exactly, so existing jobs benefit from the new customer connection.
UPDATE delivery_job j
  JOIN customer c ON c.customer_name = j.customer_name
   SET j.customer_id = c.id
 WHERE j.customer_id IS NULL;


-- =====================================================================
--  4. CUSTOMERS  (customer)
--     Priority column. The Corporate/Individual "client type" is dropped
--     from the screen but the column stays, so history is preserved.
-- =====================================================================

CALL erp_add_col('customer', 'priority', "VARCHAR(40) DEFAULT 'MEDIUM'");
CALL erp_add_index('customer', 'idx_customer_priority', '`priority`');

-- (As above — the column default covers existing rows.)
UPDATE customer SET priority = 'MEDIUM' WHERE priority IS NULL OR priority = '';
-- Key accounts start on High — they are the ones the register should surface.
UPDATE customer SET priority = 'HIGH' WHERE customer_type = 'KEY';


-- =====================================================================
--  5. SUPPLIERS  (supplier)
--     VAT number, BR number, store address, office address.
--     Warranty is off the form; its columns are left untouched.
-- =====================================================================

CALL erp_add_col('supplier', 'vat_no',         'VARCHAR(255) DEFAULT NULL');
CALL erp_add_col('supplier', 'br_no',          'VARCHAR(255) DEFAULT NULL');
CALL erp_add_col('supplier', 'store_address',  'VARCHAR(500) DEFAULT NULL');
CALL erp_add_col('supplier', 'office_address', 'VARCHAR(500) DEFAULT NULL');

-- Seed the new address fields from the single old address so nothing is blank.
UPDATE supplier SET office_address = address
 WHERE (office_address IS NULL OR office_address = '') AND address IS NOT NULL AND address <> '';


-- =====================================================================
--  6. LEAVE TYPES  (leave_request)
--     MATERNITY and PARENTS were added. leave_type is already a VARCHAR,
--     so there is no DDL — this only records the yearly entitlements the
--     backend now applies:
--         casual 7 · medical 7 · maternity 84 · parents 3
--     SHORT, ANNUAL and NO_PAY stay uncapped; short leave and half days
--     are deducted in fractions of a day (half day = 0.5).
-- =====================================================================
-- (no statements required)


-- =====================================================================
--  7. CUSTOMER ORDERS  (customer_order, customer_order_line)
--     "customer order with order no, quotation no, expected delivery
--      date, warranty and the assigned job (IT / Logistics /
--      Procurement)". Order no already existed; these four are new, and
--      each line can carry its own warranty.
--     All four are plain NULL-able columns, so existing orders simply
--      show them blank — there is nothing to back-fill.
-- =====================================================================

CALL erp_add_col('customer_order', 'quotation_no',           'VARCHAR(255) DEFAULT NULL');
CALL erp_add_col('customer_order', 'expected_delivery_date', 'DATE DEFAULT NULL');
CALL erp_add_col('customer_order', 'warranty',               'VARCHAR(255) DEFAULT NULL');
CALL erp_add_col('customer_order', 'assigned_job',           'VARCHAR(40) DEFAULT NULL');

CALL erp_add_index('customer_order', 'idx_customer_order_quotation_no',      '`quotation_no`');
CALL erp_add_index('customer_order', 'idx_customer_order_expected_delivery', '`expected_delivery_date`');
CALL erp_add_index('customer_order', 'idx_customer_order_assigned_job',      '`assigned_job`');

CALL erp_add_col('customer_order_line', 'warranty', 'VARCHAR(255) DEFAULT NULL');


-- =====================================================================
--  8. THE ACCOUNTS SECTION
--     Read-only stock visibility, CSV export, own leave and profile.
--     Login: Acc01 / acc123
-- =====================================================================

UPDATE roles SET description = 'Stock visibility, CSV exports, invoices & payments'
 WHERE role_name = 'ACCOUNTS_OFFICER';

INSERT INTO roles (role_name, description, status)
SELECT 'ACCOUNTS_OFFICER', 'Stock visibility, CSV exports, invoices & payments', 'Active'
 WHERE NOT EXISTS (SELECT 1 FROM roles WHERE role_name = 'ACCOUNTS_OFFICER');

INSERT INTO departments (department_name, description)
SELECT 'Accounts', 'Accounts & finance'
 WHERE NOT EXISTS (SELECT 1 FROM departments WHERE department_name = 'Accounts');

-- Every login needs an employee record: My Profile and My Leaves both resolve
-- the logged-in employee.
INSERT INTO employee (first_name, last_name, designation, department_id, joined_date, status)
SELECT 'Accounts', 'Officer', 'Accounts Officer',
       (SELECT id FROM departments WHERE department_name = 'Accounts' LIMIT 1),
       CURDATE(), 'Active'
 WHERE NOT EXISTS (SELECT 1 FROM employee
                   WHERE first_name = 'Accounts' AND last_name = 'Officer');

-- BCrypt($2a$, cost 10) hash of "acc123", verified before being written here.
INSERT INTO app_user (username, password, role_id, employee_id)
SELECT 'Acc01',
       '$2a$10$jWPF5AfrhReURLKG7QfG8.xya9Qo3Rop99ecvEMMaz.o3SQaec08u',
       (SELECT id FROM roles WHERE role_name = 'ACCOUNTS_OFFICER' LIMIT 1),
       (SELECT id FROM employee WHERE first_name = 'Accounts' AND last_name = 'Officer' LIMIT 1)
 WHERE NOT EXISTS (SELECT 1 FROM app_user WHERE username = 'Acc01');


-- ---------------------------------------------------------------------
--  Clean up the helper procedures.
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS erp_add_col;
DROP PROCEDURE IF EXISTS erp_add_index;
DROP PROCEDURE IF EXISTS erp_drop_notnull;

SET FOREIGN_KEY_CHECKS = 1;


-- =====================================================================
--  VERIFY — every line below should report OK
-- =====================================================================

SELECT 'product_return repair workflow (want 15)' AS check_name,
       COUNT(*) AS columns_present,
       IF(COUNT(*) = 15, 'OK', 'MISSING COLUMNS') AS result
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'product_return'
   AND COLUMN_NAME IN ('customer_text','brand','model','item_code','repair_stage','source',
                       'assigned_to','diagnosis','repair_notes','parts_used','draft',
                       'repair_started_at','repair_completed_at','completed_by_name','batch_no');

SELECT 'product_return.customer_id is nullable' AS check_name,
       IS_NULLABLE AS value, IF(IS_NULLABLE = 'YES', 'OK', 'STILL NOT NULL') AS result
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'product_return' AND COLUMN_NAME = 'customer_id';

SELECT 'support_job job level + contact no (want 2)' AS check_name,
       COUNT(*) AS columns_present, IF(COUNT(*) = 2, 'OK', 'MISSING') AS result
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'support_job'
   AND COLUMN_NAME IN ('contact_no','priority');

SELECT 'delivery_job new fields (want 4)' AS check_name,
       COUNT(*) AS columns_present, IF(COUNT(*) = 4, 'OK', 'MISSING') AS result
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'delivery_job'
   AND COLUMN_NAME IN ('customer_id','expected_delivery_date','priority','officer_locked');

SELECT 'supplier VAT / BR / addresses (want 4)' AS check_name,
       COUNT(*) AS columns_present, IF(COUNT(*) = 4, 'OK', 'MISSING') AS result
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'supplier'
   AND COLUMN_NAME IN ('vat_no','br_no','store_address','office_address');

SELECT 'customer.priority' AS check_name,
       COUNT(*) AS columns_present, IF(COUNT(*) = 1, 'OK', 'MISSING') AS result
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'customer' AND COLUMN_NAME = 'priority';

SELECT 'customer_order new fields (want 4)' AS check_name,
       COUNT(*) AS columns_present, IF(COUNT(*) = 4, 'OK', 'MISSING') AS result
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'customer_order'
   AND COLUMN_NAME IN ('quotation_no','expected_delivery_date','warranty','assigned_job');

SELECT 'customer_order_line.warranty' AS check_name,
       COUNT(*) AS columns_present, IF(COUNT(*) = 1, 'OK', 'MISSING') AS result
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'customer_order_line'
   AND COLUMN_NAME = 'warranty';

SELECT 'Accounts login Acc01' AS check_name,
       COUNT(*) AS rows_present, IF(COUNT(*) = 1, 'OK', 'MISSING') AS result
  FROM app_user WHERE username = 'Acc01';

SELECT 'returns by repair stage' AS check_name, repair_stage, status, COUNT(*) AS rows_present
  FROM product_return GROUP BY repair_stage, status ORDER BY repair_stage;

SELECT 'returns by source' AS check_name, source, COUNT(*) AS rows_present
  FROM product_return GROUP BY source;
