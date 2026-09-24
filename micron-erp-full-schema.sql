-- =====================================================================
-- Micron ERP - COMPLETE database schema + seed data
-- =====================================================================
-- What this is
-- ------------
-- A single, self-contained MySQL / MariaDB script that builds the whole
-- `micron_erp` database used by the Spring Boot backend in ./backend,
-- and then seeds it with exactly the rows DataSeeder.java creates on a
-- fresh boot. Import this and the app is immediately usable - the demo
-- logins work, the six departments and nine roles are there, and the
-- three real stores (Maharagama / Seeduwa / Head Office) exist.
--
-- Every table, column, type, default, unique key and foreign key below was
-- derived from the 50 @Entity classes in
--   backend/src/main/java/com/micron/backend/entity/
-- using Hibernate's default camelCase -> snake_case column mapping, so the
-- schema matches what `spring.jpa.hibernate.ddl-auto=update` would produce.
--
-- Target database name
-- --------------------
--   micron_erp          (matches backend/src/main/resources/application.properties:
--                        jdbc:mysql://localhost:3306/micron_erp)
--
-- How to import (XAMPP / phpMyAdmin)
-- ----------------------------------
--   1. Start Apache + MySQL from the XAMPP control panel.
--   2. Open http://localhost/phpmyadmin
--   3. Import tab -> Choose File -> micron-erp-full-schema.sql -> Import.
--      (No database needs to be selected first; the script creates and
--      selects `micron_erp` itself.)
--   Command line equivalent:
--      mysql -u root < micron-erp-full-schema.sql
--
-- !! WARNING - THIS SCRIPT DROPS TABLES !!
-- ----------------------------------------
-- Section 1 runs DROP TABLE IF EXISTS for all 50 tables of `micron_erp`.
-- ANY EXISTING DATA IN THOSE TABLES IS PERMANENTLY DELETED. Take a
-- phpMyAdmin export first if you are running this against a live database.
-- The script is fully re-runnable: importing it twice leaves you with the
-- same clean, seeded database.
--
-- Notes
-- -----
--  * Engine/charset for every table: InnoDB / utf8mb4 / utf8mb4_unicode_ci.
--  * @Enumerated(EnumType.STRING) fields are VARCHAR(40); the allowed values
--    are listed in a comment on each such column.
--  * @Transient getters (Employee.getFullName, LeaveRequest.getDays,
--    DailyMileage.getTotalKm, and the flattening getCustomerId /
--    getCustomerName / getOrderNo pairs on the Customer Management
--    entities) are computed in Java and are NOT stored.
--  * Do NOT set hibernate.dialect explicitly in application.properties -
--    XAMPP's MariaDB reports "5.5.5-" and an explicit dialect breaks DDL.
-- =====================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';
SET time_zone = '+00:00';

CREATE DATABASE IF NOT EXISTS `micron_erp`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `micron_erp`;


-- #####################################################################
-- ## SECTION 1 - DROP EVERYTHING (reverse dependency order)          ##
-- #####################################################################

-- Audit trail
DROP TABLE IF EXISTS audit_log;

-- Customer management module (orders, invoices, returns, communications)
DROP TABLE IF EXISTS customer_communication;
DROP TABLE IF EXISTS product_return;
DROP TABLE IF EXISTS customer_invoice;
DROP TABLE IF EXISTS customer_order_line;
DROP TABLE IF EXISTS customer_order;

-- Misc
DROP TABLE IF EXISTS todo_item;

-- Logistics
DROP TABLE IF EXISTS daily_mileage;
DROP TABLE IF EXISTS delivery_job;

-- Leave management
DROP TABLE IF EXISTS leave_request;

-- Commercial
DROP TABLE IF EXISTS commission;
DROP TABLE IF EXISTS purchase_order_summary;
DROP TABLE IF EXISTS bid_bond;
DROP TABLE IF EXISTS tender_reading;
DROP TABLE IF EXISTS tender;
DROP TABLE IF EXISTS quotation_line;
DROP TABLE IF EXISTS quotation;

-- Customer management (CM forms)
DROP TABLE IF EXISTS cm_delivery;
DROP TABLE IF EXISTS cm_installation;
DROP TABLE IF EXISTS cm_replaced_part;
DROP TABLE IF EXISTS cm_diagnosis;
DROP TABLE IF EXISTS cm_intake;

-- Service desk / jobs & employee work logs
DROP TABLE IF EXISTS social_media_task;
DROP TABLE IF EXISTS design_creation;
DROP TABLE IF EXISTS hardware_update;
DROP TABLE IF EXISTS software_update;
DROP TABLE IF EXISTS software_job;
DROP TABLE IF EXISTS internal_support;
DROP TABLE IF EXISTS collection_item;
DROP TABLE IF EXISTS technical_response;
DROP TABLE IF EXISTS support_job;

-- Clients
DROP TABLE IF EXISTS client_contacts;
DROP TABLE IF EXISTS customer;

-- Store operations
DROP TABLE IF EXISTS delivery_advice_line;
DROP TABLE IF EXISTS delivery_advice;

-- Catalog & inventory
DROP TABLE IF EXISTS stock_request;
DROP TABLE IF EXISTS stock_transfer;
DROP TABLE IF EXISTS stock_transactions;
DROP TABLE IF EXISTS stock;
DROP TABLE IF EXISTS serial_numbers;
DROP TABLE IF EXISTS item;
DROP TABLE IF EXISTS warehouses;
DROP TABLE IF EXISTS supplier;
DROP TABLE IF EXISTS brands;
DROP TABLE IF EXISTS product_types;
DROP TABLE IF EXISTS product_categories;

-- Core & security
DROP TABLE IF EXISTS app_user;
DROP TABLE IF EXISTS employee;
DROP TABLE IF EXISTS departments;
DROP TABLE IF EXISTS roles;


-- #####################################################################
-- ## SECTION 2 - CORE & SECURITY                                     ##
-- ##   roles -> departments -> employee -> app_user                   ##
-- #####################################################################

-- Configurable security roles (replaces the old ADMIN/EMPLOYEE enum).
CREATE TABLE roles (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  role_name   VARCHAR(255) NOT NULL,
  description VARCHAR(255)          DEFAULT NULL,
  status      VARCHAR(255)          DEFAULT 'Active',
  PRIMARY KEY (id),
  UNIQUE KEY uk_roles_role_name (role_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Company departments an employee can belong to.
CREATE TABLE departments (
  id              BIGINT       NOT NULL AUTO_INCREMENT,
  department_name VARCHAR(255) NOT NULL,
  description     VARCHAR(255)          DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_departments_department_name (department_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Staff master. `image` holds a base64 profile photo (hence LONGTEXT).
CREATE TABLE employee (
  id            BIGINT       NOT NULL AUTO_INCREMENT,
  first_name    VARCHAR(255) NOT NULL,
  last_name     VARCHAR(255) NOT NULL,
  nic           VARCHAR(255)          DEFAULT NULL,
  phone         VARCHAR(255)          DEFAULT NULL,
  mobile        VARCHAR(255)          DEFAULT NULL,
  email         VARCHAR(255)          DEFAULT NULL,
  image         LONGTEXT              DEFAULT NULL,
  designation   VARCHAR(255)          DEFAULT NULL,
  joined_date   DATE                  DEFAULT NULL,
  department_id BIGINT                DEFAULT NULL,
  status        VARCHAR(255)          DEFAULT 'Active',
  PRIMARY KEY (id),
  UNIQUE KEY uk_employee_nic (nic),
  KEY idx_employee_department (department_id),
  KEY idx_employee_status (status),
  KEY idx_employee_name (last_name, first_name),
  CONSTRAINT fk_employee_department FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Login accounts. One optional @OneToOne link to the employee record.
CREATE TABLE app_user (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  username    VARCHAR(255) NOT NULL,
  password    VARCHAR(255) NOT NULL,           -- BCrypt hash
  role_id     BIGINT                DEFAULT NULL,
  employee_id BIGINT                DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_app_user_username (username),
  UNIQUE KEY uk_app_user_employee (employee_id),   -- @OneToOne
  KEY idx_app_user_role (role_id),
  CONSTRAINT fk_app_user_role     FOREIGN KEY (role_id)     REFERENCES roles (id)    ON DELETE SET NULL,
  CONSTRAINT fk_app_user_employee FOREIGN KEY (employee_id) REFERENCES employee (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- #####################################################################
-- ## SECTION 3 - CATALOG & INVENTORY                                 ##
-- #####################################################################

-- Product categories (Laptops, Printers, Networking, ...).
CREATE TABLE product_categories (
  id            BIGINT       NOT NULL AUTO_INCREMENT,
  category_name VARCHAR(255) NOT NULL,
  description   VARCHAR(255)          DEFAULT NULL,
  status        VARCHAR(255)          DEFAULT 'Active',
  PRIMARY KEY (id),
  UNIQUE KEY uk_product_categories_name (category_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Product types (Laptop, Printer, CCTV, ...).
CREATE TABLE product_types (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  type_name   VARCHAR(255) NOT NULL,
  description VARCHAR(255)          DEFAULT NULL,
  status      VARCHAR(255)          DEFAULT 'Active',
  PRIMARY KEY (id),
  UNIQUE KEY uk_product_types_name (type_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Manufacturer / brand master.
CREATE TABLE brands (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  brand_name  VARCHAR(255) NOT NULL,
  description VARCHAR(255)          DEFAULT NULL,
  status      VARCHAR(255)          DEFAULT 'Active',
  PRIMARY KEY (id),
  UNIQUE KEY uk_brands_brand_name (brand_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Suppliers, including the dedicated warranty-claim contact.
CREATE TABLE supplier (
  id                       BIGINT       NOT NULL AUTO_INCREMENT,
  supplier_code            VARCHAR(255)          DEFAULT NULL,
  supplier_name            VARCHAR(255) NOT NULL,
  contact_person           VARCHAR(255)          DEFAULT NULL,
  phone                    VARCHAR(255)          DEFAULT NULL,
  mobile                   VARCHAR(255)          DEFAULT NULL,
  email                    VARCHAR(255)          DEFAULT NULL,
  address                  VARCHAR(255)          DEFAULT NULL,
  vat_no                   VARCHAR(255)          DEFAULT NULL,  -- VAT registration number
  br_no                    VARCHAR(255)          DEFAULT NULL,  -- business registration number
  store_address            VARCHAR(500)          DEFAULT NULL,  -- where goods are collected / delivered
  office_address           VARCHAR(500)          DEFAULT NULL,  -- registered / correspondence office
  -- Warranty was removed from the supplier form. Columns kept so historic
  -- data survives; nothing writes to them any more.
  warranty_months          INT                   DEFAULT NULL,
  warranty_contact_person  VARCHAR(255)          DEFAULT NULL,
  warranty_contact_no      VARCHAR(255)          DEFAULT NULL,
  status                   VARCHAR(255)          DEFAULT 'Active',
  PRIMARY KEY (id),
  UNIQUE KEY uk_supplier_supplier_code (supplier_code),
  KEY idx_supplier_name (supplier_name),
  KEY idx_supplier_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The stores the company runs. Exactly three: Maharagama, Seeduwa, Head Office.
CREATE TABLE warehouses (
  id             BIGINT       NOT NULL AUTO_INCREMENT,
  warehouse_name VARCHAR(255) NOT NULL,
  location       VARCHAR(255)          DEFAULT NULL,
  description    VARCHAR(255)          DEFAULT NULL,
  status         VARCHAR(255)          DEFAULT 'Active',
  PRIMARY KEY (id),
  UNIQUE KEY uk_warehouses_warehouse_name (warehouse_name),
  KEY idx_warehouses_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Product / item master, incl. Phase-2 catalog links, pricing and the
-- office internal barcode (asset sticker) fields.
CREATE TABLE item (
  id                BIGINT       NOT NULL AUTO_INCREMENT,
  item_code         VARCHAR(255)          DEFAULT NULL,   -- auto ITM-0001...
  category          VARCHAR(255)          DEFAULT NULL,   -- legacy free text
  brand             VARCHAR(255)          DEFAULT NULL,   -- legacy free text
  category_id       BIGINT                DEFAULT NULL,
  brand_id          BIGINT                DEFAULT NULL,
  product_type_id   BIGINT                DEFAULT NULL,
  name              VARCHAR(255) NOT NULL,
  warranty_years    INT                   DEFAULT NULL,
  warranty_months   INT                   DEFAULT NULL,
  serial            VARCHAR(255)          DEFAULT NULL,   -- manufacturer serial
  emi               VARCHAR(255)          DEFAULT NULL,
  invoice           VARCHAR(255)          DEFAULT NULL,
  model_no          VARCHAR(255)          DEFAULT NULL,
  description       VARCHAR(1000)         DEFAULT NULL,
  product_type      VARCHAR(255)          DEFAULT NULL,   -- 'New' or 'Returned'
  quantity          INT                   DEFAULT 1,
  source_type       VARCHAR(40)           DEFAULT NULL,   -- SourceType: SUPPLIER, CUSTOMER, THIRD_PARTY
  supplier_id       BIGINT                DEFAULT NULL,
  source_name       VARCHAR(255)          DEFAULT NULL,
  invoice_locked    TINYINT(1)   NOT NULL DEFAULT 0,
  cost_price        DECIMAL(12,2)         DEFAULT NULL,
  selling_price     DECIMAL(12,2)         DEFAULT NULL,
  reorder_level     INT                   DEFAULT NULL,
  status            VARCHAR(255)          DEFAULT 'Active',
  created_at        DATETIME              DEFAULT NULL,
  office_serial_no  VARCHAR(32)           DEFAULT NULL,   -- 12 digits: YYMMDD + 6-digit sequence
  barcode_format    VARCHAR(16)           DEFAULT 'CODE128',
  sticker_size_key  VARCHAR(16)           DEFAULT NULL,   -- e.g. '30x15' or 'custom'
  sticker_width_mm  INT                   DEFAULT NULL,
  sticker_height_mm INT                   DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_item_item_code (item_code),
  UNIQUE KEY uk_item_serial (serial),
  UNIQUE KEY uk_item_office_serial_no (office_serial_no),
  KEY idx_item_category (category_id),
  KEY idx_item_brand (brand_id),
  KEY idx_item_product_type (product_type_id),
  KEY idx_item_supplier (supplier_id),
  KEY idx_item_name (name),
  KEY idx_item_model_no (model_no),
  KEY idx_item_status (status),
  KEY idx_item_created_at (created_at),
  CONSTRAINT fk_item_category     FOREIGN KEY (category_id)     REFERENCES product_categories (id) ON DELETE SET NULL,
  CONSTRAINT fk_item_brand        FOREIGN KEY (brand_id)        REFERENCES brands (id)             ON DELETE SET NULL,
  CONSTRAINT fk_item_product_type FOREIGN KEY (product_type_id) REFERENCES product_types (id)      ON DELETE SET NULL,
  CONSTRAINT fk_item_supplier     FOREIGN KEY (supplier_id)     REFERENCES supplier (id)           ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One row per physical unit: serial, IMEI, barcode and per-unit warranty.
CREATE TABLE serial_numbers (
  id                  BIGINT       NOT NULL AUTO_INCREMENT,
  serial_no           VARCHAR(255) NOT NULL,
  item_id             BIGINT       NOT NULL,
  warehouse_id        BIGINT                DEFAULT NULL,  -- NULL once the unit left stock
  imei                VARCHAR(255)          DEFAULT NULL,
  barcode             VARCHAR(255)          DEFAULT NULL,  -- 12-digit composite barcode
  sticker_printed     TINYINT(1)   NOT NULL DEFAULT 0,
  auto_generated      TINYINT(1)   NOT NULL DEFAULT 0,
  status              VARCHAR(40)           DEFAULT 'IN_STOCK', -- SerialStatus: IN_STOCK, OUT, SOLD, IN_SERVICE, RETURNED, SCRAPPED
  warranty_start_date DATE                  DEFAULT NULL,
  warranty_end_date   DATE                  DEFAULT NULL,
  reference           VARCHAR(255)          DEFAULT NULL,
  created_at          DATETIME              DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_serial_numbers_serial_no (serial_no),
  UNIQUE KEY uk_serial_numbers_barcode (barcode),
  KEY idx_serial_numbers_item (item_id),
  KEY idx_serial_numbers_warehouse (warehouse_id),
  KEY idx_serial_numbers_status (status),
  KEY idx_serial_numbers_imei (imei),
  KEY idx_serial_numbers_created_at (created_at),
  CONSTRAINT fk_serial_numbers_item      FOREIGN KEY (item_id)      REFERENCES item (id)       ON DELETE RESTRICT,
  CONSTRAINT fk_serial_numbers_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Quantity of one item in one warehouse. Only ever changed via stock_transactions.
CREATE TABLE stock (
  id           BIGINT   NOT NULL AUTO_INCREMENT,
  item_id      BIGINT   NOT NULL,
  warehouse_id BIGINT   NOT NULL,
  quantity     INT      NOT NULL DEFAULT 0,
  updated_at   DATETIME          DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_stock_item_warehouse (item_id, warehouse_id),
  KEY idx_stock_warehouse (warehouse_id),
  CONSTRAINT fk_stock_item      FOREIGN KEY (item_id)      REFERENCES item (id)       ON DELETE RESTRICT,
  CONSTRAINT fk_stock_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The stock audit trail: the only way stock levels ever change.
CREATE TABLE stock_transactions (
  id             BIGINT       NOT NULL AUTO_INCREMENT,
  txn_no         VARCHAR(255) NOT NULL,
  item_id        BIGINT       NOT NULL,
  warehouse_id   BIGINT       NOT NULL,
  txn_type       VARCHAR(40)  NOT NULL,  -- TxnType: OPENING, IN, OUT, ADJUSTMENT, TRANSFER_IN, TRANSFER_OUT
  quantity       INT          NOT NULL,  -- signed for ADJUSTMENT, positive otherwise
  balance_after  INT                   DEFAULT NULL,
  reference      VARCHAR(255)          DEFAULT NULL,
  remarks        VARCHAR(255)          DEFAULT NULL,
  performed_by   VARCHAR(255)          DEFAULT NULL,
  created_at     DATETIME              DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_stock_transactions_txn_no (txn_no),
  KEY idx_stock_transactions_item (item_id),
  KEY idx_stock_transactions_warehouse (warehouse_id),
  KEY idx_stock_transactions_txn_type (txn_type),
  KEY idx_stock_transactions_created_at (created_at),
  KEY idx_stock_transactions_item_created (item_id, created_at),
  CONSTRAINT fk_stock_txn_item      FOREIGN KEY (item_id)      REFERENCES item (id)       ON DELETE RESTRICT,
  CONSTRAINT fk_stock_txn_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Warehouse-to-warehouse transfer order; applied to stock only when COMPLETED.
CREATE TABLE stock_transfer (
  id                BIGINT       NOT NULL AUTO_INCREMENT,
  transfer_no       VARCHAR(255)          DEFAULT NULL,  -- auto TRF-00001
  item_id           BIGINT       NOT NULL,
  from_warehouse_id BIGINT       NOT NULL,
  to_warehouse_id   BIGINT       NOT NULL,
  quantity          INT          NOT NULL,
  status            VARCHAR(40)           DEFAULT 'PENDING', -- TransferStatus: PENDING, COMPLETED, CANCELLED
  requested_by      VARCHAR(255)          DEFAULT NULL,
  remarks           VARCHAR(1000)         DEFAULT NULL,
  completed_at      DATETIME              DEFAULT NULL,
  completed_by      VARCHAR(255)          DEFAULT NULL,
  created_at        DATETIME              DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_stock_transfer_transfer_no (transfer_no),
  KEY idx_stock_transfer_item (item_id),
  KEY idx_stock_transfer_from_wh (from_warehouse_id),
  KEY idx_stock_transfer_to_wh (to_warehouse_id),
  KEY idx_stock_transfer_status (status),
  KEY idx_stock_transfer_created_at (created_at),
  CONSTRAINT fk_stock_transfer_item    FOREIGN KEY (item_id)           REFERENCES item (id)       ON DELETE RESTRICT,
  CONSTRAINT fk_stock_transfer_from_wh FOREIGN KEY (from_warehouse_id) REFERENCES warehouses (id) ON DELETE RESTRICT,
  CONSTRAINT fk_stock_transfer_to_wh   FOREIGN KEY (to_warehouse_id)   REFERENCES warehouses (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Internal stock request raised by a department; the store keeper approves/issues.
CREATE TABLE stock_request (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  request_no   VARCHAR(255)          DEFAULT NULL,  -- auto REQ-00001
  requested_by VARCHAR(255)          DEFAULT NULL,
  department   VARCHAR(255)          DEFAULT NULL,
  item_id      BIGINT       NOT NULL,
  warehouse_id BIGINT                DEFAULT NULL,
  quantity     INT          NOT NULL,
  needed_date  DATE                  DEFAULT NULL,
  status       VARCHAR(40)           DEFAULT 'PENDING', -- RequestStatus: PENDING, APPROVED, ISSUED, REJECTED, CANCELLED
  remarks      VARCHAR(1000)         DEFAULT NULL,
  decided_by   VARCHAR(255)          DEFAULT NULL,
  decided_at   DATETIME              DEFAULT NULL,
  created_at   DATETIME              DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_stock_request_request_no (request_no),
  KEY idx_stock_request_item (item_id),
  KEY idx_stock_request_warehouse (warehouse_id),
  KEY idx_stock_request_status (status),
  KEY idx_stock_request_requested_by (requested_by),
  KEY idx_stock_request_created_at (created_at),
  CONSTRAINT fk_stock_request_item      FOREIGN KEY (item_id)      REFERENCES item (id)       ON DELETE RESTRICT,
  CONSTRAINT fk_stock_request_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- #####################################################################
-- ## SECTION 4 - STORE OPERATIONS (delivery advice / delivery note)  ##
-- #####################################################################

-- Printable delivery advice header - the document that travels with the goods.
CREATE TABLE delivery_advice (
  id            BIGINT       NOT NULL AUTO_INCREMENT,
  advice_no     VARCHAR(255)          DEFAULT NULL,  -- auto DA-00001
  delivery_date DATE                  DEFAULT NULL,
  customer_name VARCHAR(255)          DEFAULT NULL,
  address       VARCHAR(1000)         DEFAULT NULL,
  contact_no    VARCHAR(255)          DEFAULT NULL,
  reference     VARCHAR(255)          DEFAULT NULL,  -- order no / invoice no
  vehicle_no    VARCHAR(255)          DEFAULT NULL,
  driver_name   VARCHAR(255)          DEFAULT NULL,
  prepared_by   VARCHAR(255)          DEFAULT NULL,
  warehouse_id  BIGINT                DEFAULT NULL,
  status        VARCHAR(40)           DEFAULT 'DRAFT', -- DeliveryStatus: DRAFT, ISSUED, DELIVERED, CANCELLED
  remarks       VARCHAR(1000)         DEFAULT NULL,
  created_at    DATETIME              DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_delivery_advice_advice_no (advice_no),
  KEY idx_delivery_advice_warehouse (warehouse_id),
  KEY idx_delivery_advice_status (status),
  KEY idx_delivery_advice_delivery_date (delivery_date),
  KEY idx_delivery_advice_created_at (created_at),
  CONSTRAINT fk_delivery_advice_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Line items of a delivery advice (owned child, cascade + orphanRemoval).
CREATE TABLE delivery_advice_line (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  advice_id   BIGINT                DEFAULT NULL,
  item_code   VARCHAR(255)          DEFAULT NULL,
  description VARCHAR(255) NOT NULL,
  serial_no   VARCHAR(255)          DEFAULT NULL,
  quantity    INT                   DEFAULT 1,
  warranty    VARCHAR(255)          DEFAULT NULL,
  remarks     VARCHAR(255)          DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_delivery_advice_line_advice (advice_id),
  KEY idx_delivery_advice_line_item_code (item_code),
  KEY idx_delivery_advice_line_serial_no (serial_no),
  CONSTRAINT fk_delivery_advice_line_advice FOREIGN KEY (advice_id) REFERENCES delivery_advice (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- #####################################################################
-- ## SECTION 5 - CLIENTS                                             ##
-- ##   NOTE: the Client entity is still physically stored in the      ##
-- ##   `customer` table so the support_job FK keeps working.          ##
-- #####################################################################

-- Clients / customers (entity Client, table intentionally named `customer`).
CREATE TABLE customer (
  id               BIGINT       NOT NULL AUTO_INCREMENT,
  customer_code    VARCHAR(255)          DEFAULT NULL,  -- auto CUS-00001
  customer_name    VARCHAR(255) NOT NULL,   -- contact person / display name
  company          VARCHAR(255)          DEFAULT NULL,
  contact_no       VARCHAR(255) NOT NULL,
  email            VARCHAR(255)          DEFAULT NULL,
  mobile           VARCHAR(255)          DEFAULT NULL,
  address          VARCHAR(255)          DEFAULT NULL,
  city             VARCHAR(255)          DEFAULT NULL,
  -- DEPRECATED: the Corporate/Individual field was removed from the Customers
  -- screen. Column kept so historic rows keep their value; nothing writes it.
  client_type      VARCHAR(255)          DEFAULT NULL,
  priority         VARCHAR(40)           DEFAULT 'MEDIUM',  -- Priority: HIGH, MEDIUM, LOW
  status           VARCHAR(255)          DEFAULT 'Active',
  registered_date  DATETIME              DEFAULT NULL,
  -- Phase 2 additions (Customer Management module)
  contact_person   VARCHAR(255)          DEFAULT NULL,
  billing_address  VARCHAR(500)          DEFAULT NULL,
  delivery_address VARCHAR(500)          DEFAULT NULL,
  tax_vat_no       VARCHAR(255)          DEFAULT NULL,
  notes            VARCHAR(1000)         DEFAULT NULL,
  customer_type    VARCHAR(40)           DEFAULT 'REGULAR',  -- CustomerType: KEY, REGULAR
  assigned_officer VARCHAR(255)          DEFAULT NULL,
  last_order_date  DATE                  DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_customer_customer_code (customer_code),
  KEY idx_customer_customer_name (customer_name),
  KEY idx_customer_company (company),
  KEY idx_customer_status (status),
  KEY idx_customer_registered_date (registered_date),
  KEY idx_customer_customer_type (customer_type),
  KEY idx_customer_assigned_officer (assigned_officer),
  KEY idx_customer_last_order_date (last_order_date),
  KEY idx_customer_priority (priority)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Additional contact people for a client company.
CREATE TABLE client_contacts (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  client_id    BIGINT       NOT NULL,
  contact_name VARCHAR(255) NOT NULL,
  designation  VARCHAR(255)          DEFAULT NULL,
  mobile       VARCHAR(255)          DEFAULT NULL,
  email        VARCHAR(255)          DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_client_contacts_client (client_id),
  CONSTRAINT fk_client_contacts_client FOREIGN KEY (client_id) REFERENCES customer (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- #####################################################################
-- ## SECTION 6 - SERVICE DESK / JOBS & EMPLOYEE WORK LOGS            ##
-- #####################################################################

-- Customer support request / job. Job Portal while unassigned, then My Jobs.
CREATE TABLE support_job (
  id             BIGINT        NOT NULL AUTO_INCREMENT,
  job_no         VARCHAR(255)  NOT NULL,
  customer_id    BIGINT        NOT NULL,
  contact_person VARCHAR(255)           DEFAULT NULL,
  contact_no     VARCHAR(255)           DEFAULT NULL,      -- phone for the contact person
  priority       VARCHAR(40)            DEFAULT 'MEDIUM',  -- "Job level" — Priority: HIGH, MEDIUM, LOW
  reported_issue VARCHAR(2000) NOT NULL,
  product_type   VARCHAR(255)           DEFAULT NULL,
  product_name   VARCHAR(255)           DEFAULT NULL,
  serial         VARCHAR(255)           DEFAULT NULL,
  invoice        VARCHAR(255)           DEFAULT NULL,
  support_type   VARCHAR(40)            DEFAULT NULL,      -- SupportType: REMOTE, PHYSICAL
  status         VARCHAR(40)            DEFAULT 'PENDING', -- JobStatus: PENDING, IN_PROGRESS, COMPLETED
  emergency      TINYINT(1)    NOT NULL DEFAULT 0,         -- taken directly by an IT officer, outside the job portal
  assigned_to    BIGINT                 DEFAULT NULL,
  accepted_at    DATETIME               DEFAULT NULL,
  completed_at   DATETIME               DEFAULT NULL,
  created_at     DATETIME               DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_support_job_job_no (job_no),
  KEY idx_support_job_customer (customer_id),
  KEY idx_support_job_assigned_to (assigned_to),
  KEY idx_support_job_status (status),
  KEY idx_support_job_serial (serial),
  KEY idx_support_job_invoice (invoice),
  KEY idx_support_job_created_at (created_at),
  KEY idx_support_job_completed_at (completed_at),
  KEY idx_support_job_status_assigned (status, assigned_to),
  KEY idx_support_job_emergency (emergency),
  KEY idx_support_job_priority (priority),
  CONSTRAINT fk_support_job_customer    FOREIGN KEY (customer_id) REFERENCES customer (id) ON DELETE RESTRICT,
  CONSTRAINT fk_support_job_assigned_to FOREIGN KEY (assigned_to) REFERENCES employee (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Exactly one technical response per support job (draft until submitted).
CREATE TABLE technical_response (
  id             BIGINT       NOT NULL AUTO_INCREMENT,
  job_id         BIGINT       NOT NULL,
  problem_found  VARCHAR(255)          DEFAULT NULL,
  given_solution TEXT                  DEFAULT NULL,       -- @Column(length = 3000)
  updated_parts  VARCHAR(255)          DEFAULT NULL,
  serial_numbers VARCHAR(2000)         DEFAULT NULL,
  invoice        VARCHAR(255)          DEFAULT NULL,
  testing        VARCHAR(255)          DEFAULT NULL,
  qc_pass        TINYINT(1)            DEFAULT NULL,
  job_completed  TINYINT(1)            DEFAULT NULL,
  draft          TINYINT(1)   NOT NULL DEFAULT 1,
  updated_at     DATETIME              DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_technical_response_job (job_id),
  KEY idx_technical_response_updated_at (updated_at),
  CONSTRAINT fk_technical_response_job FOREIGN KEY (job_id) REFERENCES support_job (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Auto-created when a technical response is submitted with QC pass = No.
CREATE TABLE collection_item (
  id            BIGINT   NOT NULL AUTO_INCREMENT,
  response_id   BIGINT   NOT NULL,
  from_location VARCHAR(255)      DEFAULT NULL,
  to_location   VARCHAR(255)      DEFAULT NULL,
  remarks       VARCHAR(255)      DEFAULT NULL,
  date_time     DATETIME          DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_collection_item_response (response_id),
  KEY idx_collection_item_date_time (date_time),
  CONSTRAINT fk_collection_item_response FOREIGN KEY (response_id) REFERENCES technical_response (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Internal (staff-facing) support entries logged by an employee.
CREATE TABLE internal_support (
  id                  BIGINT       NOT NULL AUTO_INCREMENT,
  employee_id         BIGINT       NOT NULL,
  department_attended VARCHAR(255)          DEFAULT NULL,
  product_type        VARCHAR(255)          DEFAULT NULL,
  item_name           VARCHAR(255)          DEFAULT NULL,
  serial              VARCHAR(255)          DEFAULT NULL,
  issue               VARCHAR(2000)         DEFAULT NULL,
  solution            VARCHAR(2000)         DEFAULT NULL,
  testing             VARCHAR(255)          DEFAULT NULL,
  job_status          VARCHAR(40)           DEFAULT 'PENDING', -- JobStatus: PENDING, IN_PROGRESS, COMPLETED
  date_time           DATETIME              DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_internal_support_employee (employee_id),
  KEY idx_internal_support_date_time (date_time),
  KEY idx_internal_support_job_status (job_status),
  KEY idx_internal_support_serial (serial),
  CONSTRAINT fk_internal_support_employee FOREIGN KEY (employee_id) REFERENCES employee (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Software installation / testing / programming work log.
CREATE TABLE software_job (
  id                    BIGINT       NOT NULL AUTO_INCREMENT,
  employee_id           BIGINT       NOT NULL,
  software_installation VARCHAR(255)          DEFAULT NULL,
  software_testing      VARCHAR(255)          DEFAULT NULL,
  programming           VARCHAR(255)          DEFAULT NULL,
  used_languages        VARCHAR(255)          DEFAULT NULL,
  created_details       VARCHAR(2000)         DEFAULT NULL,
  remarks               VARCHAR(1000)         DEFAULT NULL,
  date_time             DATETIME              DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_software_job_employee (employee_id),
  KEY idx_software_job_date_time (date_time),
  CONSTRAINT fk_software_job_employee FOREIGN KEY (employee_id) REFERENCES employee (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Software version update log per item serial.
CREATE TABLE software_update (
  id            BIGINT       NOT NULL AUTO_INCREMENT,
  employee_id   BIGINT       NOT NULL,
  software_name VARCHAR(255)          DEFAULT NULL,
  version       VARCHAR(255)          DEFAULT NULL,
  item_serial   VARCHAR(255)          DEFAULT NULL,
  date_time     DATETIME              DEFAULT NULL,
  remarks       VARCHAR(1000)         DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_software_update_employee (employee_id),
  KEY idx_software_update_date_time (date_time),
  KEY idx_software_update_item_serial (item_serial),
  CONSTRAINT fk_software_update_employee FOREIGN KEY (employee_id) REFERENCES employee (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Hardware upgrade / part replacement log per item serial.
CREATE TABLE hardware_update (
  id            BIGINT       NOT NULL AUTO_INCREMENT,
  employee_id   BIGINT       NOT NULL,
  hardware_name VARCHAR(255)          DEFAULT NULL,
  updated_parts VARCHAR(255)          DEFAULT NULL,
  item_serial   VARCHAR(255)          DEFAULT NULL,
  date_time     DATETIME              DEFAULT NULL,
  remarks       VARCHAR(1000)         DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_hardware_update_employee (employee_id),
  KEY idx_hardware_update_date_time (date_time),
  KEY idx_hardware_update_item_serial (item_serial),
  CONSTRAINT fk_hardware_update_employee FOREIGN KEY (employee_id) REFERENCES employee (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Marketing design work log (flyer / image / sticker / other).
CREATE TABLE design_creation (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  employee_id BIGINT       NOT NULL,
  design_type VARCHAR(255)          DEFAULT NULL,
  date_time   DATETIME              DEFAULT NULL,
  remarks     VARCHAR(1000)         DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_design_creation_employee (employee_id),
  KEY idx_design_creation_date_time (date_time),
  CONSTRAINT fk_design_creation_employee FOREIGN KEY (employee_id) REFERENCES employee (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Social-media work log (content, designing, account handling).
CREATE TABLE social_media_task (
  id               BIGINT        NOT NULL AUTO_INCREMENT,
  employee_id      BIGINT        NOT NULL,
  content_creation VARCHAR(1000)          DEFAULT NULL,
  designing        VARCHAR(1000)          DEFAULT NULL,
  account_handling VARCHAR(1000)          DEFAULT NULL,
  date_time        DATETIME               DEFAULT NULL,
  remarks          VARCHAR(1000)          DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_social_media_task_employee (employee_id),
  KEY idx_social_media_task_date_time (date_time),
  CONSTRAINT fk_social_media_task_employee FOREIGN KEY (employee_id) REFERENCES employee (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- #####################################################################
-- ## SECTION 7 - CUSTOMER MANAGEMENT (printable CM forms)            ##
-- ##   These are linked to each other by the free-text `job_no`,      ##
-- ##   not by a foreign key (that is how the entities are written).   ##
-- #####################################################################

-- CM step 1: Product Acceptance Form (intake).
CREATE TABLE cm_intake (
  id               BIGINT       NOT NULL AUTO_INCREMENT,
  job_no           VARCHAR(255) NOT NULL,
  date_in          DATE                  DEFAULT NULL,
  time_in          TIME                  DEFAULT NULL,
  customer_name    VARCHAR(255) NOT NULL,
  company          VARCHAR(255)          DEFAULT NULL,
  contact_no       VARCHAR(255) NOT NULL,
  email            VARCHAR(255)          DEFAULT NULL,
  product_type     VARCHAR(255)          DEFAULT NULL,
  brand_model      VARCHAR(255)          DEFAULT NULL,
  serial           VARCHAR(255)          DEFAULT NULL,
  invoice          VARCHAR(255)          DEFAULT NULL,
  warranty         VARCHAR(255)          DEFAULT NULL,  -- In-Warranty / Out-of-Warranty / Other
  reported_issue   TEXT                  DEFAULT NULL,  -- @Column(length = 3000)
  adapter_received TINYINT(1)            DEFAULT NULL,
  seals_intact     TINYINT(1)            DEFAULT NULL,
  visible_damage   TINYINT(1)            DEFAULT NULL,
  powers_on        TINYINT(1)            DEFAULT NULL,
  acc_power        TINYINT(1)            DEFAULT NULL,
  acc_usb          TINYINT(1)            DEFAULT NULL,
  acc_network      TINYINT(1)            DEFAULT NULL,
  acc_driver       TINYINT(1)            DEFAULT NULL,
  acc_tray         TINYINT(1)            DEFAULT NULL,
  acc_other        TINYINT(1)            DEFAULT NULL,
  damage_notes     VARCHAR(255)          DEFAULT NULL,
  collected_by     VARCHAR(255)          DEFAULT NULL,
  customer_sign    VARCHAR(255)          DEFAULT NULL,
  stage            VARCHAR(40)           DEFAULT 'INTAKE', -- IntakeStage: INTAKE, DIAGNOSIS, REPAIR, READY, DELIVERED
  created_at       DATETIME              DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_cm_intake_job_no (job_no),
  KEY idx_cm_intake_stage (stage),
  KEY idx_cm_intake_serial (serial),
  KEY idx_cm_intake_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- CM step 2: Internal Technical Verification & Diagnosis + repair/QC report.
CREATE TABLE cm_diagnosis (
  id                 BIGINT        NOT NULL AUTO_INCREMENT,
  job_no             VARCHAR(255)  NOT NULL,
  date_received      DATE                   DEFAULT NULL,
  technician         VARCHAR(255)           DEFAULT NULL,
  ver_serial         TINYINT(1)             DEFAULT NULL,
  ver_invoice        TINYINT(1)             DEFAULT NULL,
  ver_warranty       TINYINT(1)             DEFAULT NULL,
  ver_model          TINYINT(1)             DEFAULT NULL,
  customer_name      VARCHAR(255)           DEFAULT NULL,
  device_model       VARCHAR(255)           DEFAULT NULL,
  serial             VARCHAR(255)           DEFAULT NULL,
  warranty_type      VARCHAR(255)           DEFAULT NULL,  -- In-Warranty / Out-of-Warranty / Other
  item_location      VARCHAR(255)           DEFAULT NULL,  -- WORKSHOP or SUPPLIER
  supplier_name      VARCHAR(255)           DEFAULT NULL,
  sourcing_status    VARCHAR(255)           DEFAULT NULL,
  supplier_po        VARCHAR(255)           DEFAULT NULL,
  supplier_warranty  VARCHAR(255)           DEFAULT NULL,  -- VALID or EXPIRED
  action_plan        VARCHAR(255)           DEFAULT NULL,
  problem_found      TEXT                   DEFAULT NULL,  -- @Column(length = 3000)
  parts_required     VARCHAR(2000)          DEFAULT NULL,
  est_cost           DECIMAL(38,2)          DEFAULT NULL,
  quote_date         DATE                   DEFAULT NULL,
  quote_via          VARCHAR(255)           DEFAULT NULL,  -- Phone / Email / In-Person
  customer_approved  TINYINT(1)             DEFAULT NULL,
  approval_date      DATE                   DEFAULT NULL,
  final_invoice      VARCHAR(255)           DEFAULT NULL,
  billing_date       DATE                   DEFAULT NULL,
  parts_cost         DECIMAL(38,2)          DEFAULT NULL,
  labor_fee          DECIMAL(38,2)          DEFAULT NULL,
  work_performed     TEXT                   DEFAULT NULL,  -- @Column(length = 3000)
  qc_diagnostics     TINYINT(1)             DEFAULT NULL,
  qc_inspection      TINYINT(1)             DEFAULT NULL,
  tech_officer       VARCHAR(255)           DEFAULT NULL,
  sign_off_date      DATE                   DEFAULT NULL,
  accounts_dept      VARCHAR(255)           DEFAULT NULL,
  acct_approval_date DATE                   DEFAULT NULL,
  created_at         DATETIME               DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_cm_diagnosis_job_no (job_no),
  KEY idx_cm_diagnosis_serial (serial),
  KEY idx_cm_diagnosis_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Parts-replaced inventory rows on a diagnosis/repair report (owned child).
CREATE TABLE cm_replaced_part (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  diagnosis_id BIGINT                DEFAULT NULL,
  part_name    VARCHAR(255)          DEFAULT NULL,
  quantity     INT                   DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_cm_replaced_part_diagnosis (diagnosis_id),
  CONSTRAINT fk_cm_replaced_part_diagnosis FOREIGN KEY (diagnosis_id) REFERENCES cm_diagnosis (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- CM: New Installation / Product Repair Job Sheet.
CREATE TABLE cm_installation (
  id               BIGINT        NOT NULL AUTO_INCREMENT,
  job_no           VARCHAR(255)  NOT NULL,
  date_in          DATE                   DEFAULT NULL,
  time_in          TIME                   DEFAULT NULL,
  company          VARCHAR(255)  NOT NULL,
  contact_person   VARCHAR(255)           DEFAULT NULL,
  contact_no       VARCHAR(255)           DEFAULT NULL,
  email            VARCHAR(255)           DEFAULT NULL,
  product_type     VARCHAR(255)           DEFAULT NULL,
  brand_model      VARCHAR(255)           DEFAULT NULL,
  serial           VARCHAR(255)           DEFAULT NULL,
  invoice          VARCHAR(255)           DEFAULT NULL,
  warranty         VARCHAR(255)           DEFAULT NULL,
  adapter_received TINYINT(1)             DEFAULT NULL,
  seals_intact     TINYINT(1)             DEFAULT NULL,
  visible_damage   TINYINT(1)             DEFAULT NULL,
  powers_on        TINYINT(1)             DEFAULT NULL,
  acc_power        TINYINT(1)             DEFAULT NULL,
  acc_usb          TINYINT(1)             DEFAULT NULL,
  acc_network      TINYINT(1)             DEFAULT NULL,
  acc_toner        TINYINT(1)             DEFAULT NULL,
  acc_driver       TINYINT(1)             DEFAULT NULL,
  acc_tray         TINYINT(1)             DEFAULT NULL,
  damage_notes     VARCHAR(255)           DEFAULT NULL,
  reported_issue   TEXT                   DEFAULT NULL,  -- @Column(length = 3000)
  troubleshooting  TEXT                   DEFAULT NULL,  -- @Column(length = 3000)
  install_details  TEXT                   DEFAULT NULL,  -- @Column(length = 3000)
  remarks          VARCHAR(2000)          DEFAULT NULL,
  cv_condition     TINYINT(1)             DEFAULT NULL,
  cv_resolved      TINYINT(1)             DEFAULT NULL,
  cv_accessories   TINYINT(1)             DEFAULT NULL,
  cv_installed     TINYINT(1)             DEFAULT NULL,
  cv_benchmark     TINYINT(1)             DEFAULT NULL,
  customer_name    VARCHAR(255)           DEFAULT NULL,
  delivered_by     VARCHAR(255)           DEFAULT NULL,
  created_at       DATETIME               DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_cm_installation_job_no (job_no),
  KEY idx_cm_installation_serial (serial),
  KEY idx_cm_installation_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- CM step 3: Product Delivery & Customer Acceptance Form.
CREATE TABLE cm_delivery (
  id             BIGINT        NOT NULL AUTO_INCREMENT,
  job_no         VARCHAR(255)  NOT NULL,
  delivery_date  DATE                   DEFAULT NULL,
  delivery_time  TIME                   DEFAULT NULL,
  sc_repair      TINYINT(1)             DEFAULT NULL,
  sc_tested      TINYINT(1)             DEFAULT NULL,
  sc_delivered   TINYINT(1)             DEFAULT NULL,
  cv_condition   TINYINT(1)             DEFAULT NULL,
  cv_resolved    TINYINT(1)             DEFAULT NULL,
  cv_accessories TINYINT(1)             DEFAULT NULL,
  cv_benchmark   TINYINT(1)             DEFAULT NULL,
  remarks        VARCHAR(2000)          DEFAULT NULL,
  customer_name  VARCHAR(255)           DEFAULT NULL,
  delivered_by   VARCHAR(255)           DEFAULT NULL,
  customer_sign  VARCHAR(255)           DEFAULT NULL,
  employee_sign  VARCHAR(255)           DEFAULT NULL,
  created_at     DATETIME               DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_cm_delivery_job_no (job_no),
  KEY idx_cm_delivery_delivery_date (delivery_date),
  KEY idx_cm_delivery_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- #####################################################################
-- ## SECTION 8 - COMMERCIAL                                          ##
-- ##   quotations -> tenders -> bid bonds -> POs -> commissions       ##
-- #####################################################################

-- Unified quotation register for all three sales channels; `channel` discriminates.
CREATE TABLE quotation (
  id                   BIGINT        NOT NULL AUTO_INCREMENT,
  quotation_no         VARCHAR(255)           DEFAULT NULL,  -- auto QUO-00001 (internal register number)
  our_reference        VARCHAR(255)           DEFAULT NULL,  -- printed letter ref MTH/YY/MM/DD-NN
  entity_code          VARCHAR(255)           DEFAULT 'MTH', -- letterhead entity: MT or MTH
  channel              VARCHAR(40)   NOT NULL,               -- QuoteChannel: PROMISE, KEY_CUSTOMER, EMAIL_POST
  enter_date           DATE                   DEFAULT NULL,
  received_date        DATE                   DEFAULT NULL,
  received_mode        VARCHAR(255)           DEFAULT NULL,
  entered_by           VARCHAR(255)           DEFAULT NULL,
  contact_no           VARCHAR(255)           DEFAULT NULL,
  closing_date         DATE                   DEFAULT NULL,
  closing_time         VARCHAR(255)           DEFAULT NULL,
  sending_method       VARCHAR(255)           DEFAULT NULL,
  quotation_status     VARCHAR(255)           DEFAULT 'DRAFT', -- DRAFT / SENT / PENDING / WON / LOST / CANCELLED
  job_complete         TINYINT(1)    NOT NULL DEFAULT 0,
  `type`               VARCHAR(255)           DEFAULT NULL,  -- Promise: Type
  `action`             VARCHAR(255)           DEFAULT NULL,  -- Promise: Action
  version              VARCHAR(255)           DEFAULT NULL,
  entity               VARCHAR(255)           DEFAULT NULL,
  title                VARCHAR(255)           DEFAULT NULL,
  reference_no         VARCHAR(255)           DEFAULT NULL,
  column1              VARCHAR(255)           DEFAULT NULL,
  column2              VARCHAR(255)           DEFAULT NULL,
  location             VARCHAR(255)           DEFAULT NULL,
  customer_reference   VARCHAR(255)           DEFAULT NULL,
  customer_id          BIGINT                 DEFAULT NULL,
  customer_name        VARCHAR(255)           DEFAULT NULL,  -- free-text fallback
  customer_address     VARCHAR(500)           DEFAULT NULL,  -- multi-line block above the salutation
  sales_person         VARCHAR(255)           DEFAULT NULL,
  contact_person       VARCHAR(255)           DEFAULT NULL,
  letter_date          DATE                   DEFAULT NULL,  -- printed as "31st July 2026"
  subject              VARCHAR(255)           DEFAULT NULL,  -- printed as "Quotation for <subject>"
  delivery             VARCHAR(255)           DEFAULT NULL,
  validity             VARCHAR(255)           DEFAULT NULL,
  payment_terms        VARCHAR(255)           DEFAULT '30 days credit',
  warranty_to_customer VARCHAR(255)           DEFAULT NULL,
  vat_percent          DECIMAL(5,2)           DEFAULT 18.00,
  vat_no               VARCHAR(255)           DEFAULT '103047234 - 7000',
  currency_note        VARCHAR(500)           DEFAULT '**Prices are subjected to foreign currency (USD) appreciation more than 10%**',
  signatory_name       VARCHAR(255)           DEFAULT 'Chaminda Niroshana',
  signatory_title      VARCHAR(255)           DEFAULT 'Director',
  signatory_contact    VARCHAR(255)           DEFAULT '0777 188 378',
  sub_total            DECIMAL(14,2)          DEFAULT 0.00,
  total_cost           DECIMAL(14,2)          DEFAULT 0.00,
  total_quoted         DECIMAL(14,2)          DEFAULT 0.00,
  total_vat            DECIMAL(14,2)          DEFAULT 0.00,
  grand_total          DECIMAL(14,2)          DEFAULT 0.00,
  profit_margin        DECIMAL(14,2)          DEFAULT 0.00,
  completed_date       DATE                   DEFAULT NULL,
  completed_by         VARCHAR(255)           DEFAULT NULL,
  remark               VARCHAR(1000)          DEFAULT NULL,
  order_confirmation   TINYINT(1)    NOT NULL DEFAULT 0,
  commission           TINYINT(1)    NOT NULL DEFAULT 0,
  complementary        VARCHAR(255)           DEFAULT NULL,
  created_at           DATETIME               DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_quotation_quotation_no (quotation_no),
  UNIQUE KEY uk_quotation_our_reference (our_reference),
  KEY idx_quotation_customer (customer_id),
  KEY idx_quotation_channel (channel),
  KEY idx_quotation_created_at (created_at),
  KEY idx_quotation_channel_created (channel, created_at),
  KEY idx_quotation_status (quotation_status),
  KEY idx_quotation_closing_date (closing_date),
  KEY idx_quotation_reference_no (reference_no),
  KEY idx_quotation_letter_date (letter_date),
  CONSTRAINT fk_quotation_customer FOREIGN KEY (customer_id) REFERENCES customer (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Quotation line with sourcing columns; totals/margin stored so lists stay cheap.
CREATE TABLE quotation_line (
  id           BIGINT        NOT NULL AUTO_INCREMENT,
  quotation_id BIGINT                 DEFAULT NULL,
  item         VARCHAR(255)           DEFAULT NULL,
  description  VARCHAR(1000)          DEFAULT NULL,  -- printed body: "Item: … / Brand: … / Model: …"
  page_yield   VARCHAR(255)           DEFAULT NULL,  -- e.g. "Page yield : 1,600 pages"
  image_base64 LONGTEXT               DEFAULT NULL,  -- @Lob product photo (data URL / raw base64)
  qty          INT                    DEFAULT 1,
  vendor       VARCHAR(255)           DEFAULT NULL,
  brand        VARCHAR(255)           DEFAULT NULL,
  model        VARCHAR(255)           DEFAULT NULL,
  warranty     VARCHAR(255)           DEFAULT NULL,
  cost_price   DECIMAL(12,2)          DEFAULT 0.00,
  quoted_price DECIMAL(12,2)          DEFAULT 0.00,
  vat_percent  DECIMAL(5,2)           DEFAULT 0.00,
  total_price  DECIMAL(14,2)          DEFAULT 0.00,
  line_margin  DECIMAL(14,2)          DEFAULT 0.00,
  PRIMARY KEY (id),
  KEY idx_quotation_line_quotation (quotation_id),
  CONSTRAINT fk_quotation_line_quotation FOREIGN KEY (quotation_id) REFERENCES quotation (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tender register (advertise -> closing -> outcome), with bid-bond linkage data.
CREATE TABLE tender (
  id                            BIGINT        NOT NULL AUTO_INCREMENT,
  tender_no                     VARCHAR(255)           DEFAULT NULL,  -- auto TND-00001
  advertise_date                DATE                   DEFAULT NULL,
  closing_date                  DATE                   DEFAULT NULL,
  closing_time                  VARCHAR(255)           DEFAULT NULL,
  customer                      VARCHAR(255)           DEFAULT NULL,
  sales_person                  VARCHAR(255)           DEFAULT NULL,
  city_location                 VARCHAR(255)           DEFAULT NULL,
  reference_no                  VARCHAR(255)           DEFAULT NULL,
  item_description              VARCHAR(2000)          DEFAULT NULL,
  qty                           INT                    DEFAULT NULL,
  tender_doc_amount             DECIMAL(14,2)          DEFAULT NULL,
  bid_bond_value                DECIMAL(14,2)          DEFAULT NULL,
  sample                        VARCHAR(255)           DEFAULT NULL,
  sample_cost                   DECIMAL(14,2)          DEFAULT NULL,
  pca3                          VARCHAR(255)           DEFAULT NULL,
  authorization                 VARCHAR(255)           DEFAULT NULL,
  validity_up_to                DATE                   DEFAULT NULL,
  pre_bid_meeting               VARCHAR(255)           DEFAULT NULL,
  pre_bid_meeting_participation TINYINT(1)    NOT NULL DEFAULT 0,
  due                           DATE                   DEFAULT NULL,
  outcome                       VARCHAR(40)            DEFAULT 'OPEN', -- TenderOutcome: OPEN, SUBMITTED, WON, LOST, CANCELLED
  deposited_by                  VARCHAR(255)           DEFAULT NULL,
  total_value_without_vat       DECIMAL(14,2)          DEFAULT NULL,
  total_value_with_vat          DECIMAL(14,2)          DEFAULT NULL,
  if_no_reason                  VARCHAR(1000)          DEFAULT NULL,
  bid_bond_letter_sent          TINYINT(1)    NOT NULL DEFAULT 0,
  commission                    TINYINT(1)    NOT NULL DEFAULT 0,
  complementary                 VARCHAR(255)           DEFAULT NULL,
  created_by                    VARCHAR(255)           DEFAULT NULL,
  created_at                    DATETIME               DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_tender_tender_no (tender_no),
  KEY idx_tender_outcome (outcome),
  KEY idx_tender_created_at (created_at),
  KEY idx_tender_closing_date (closing_date),
  KEY idx_tender_reference_no (reference_no),
  KEY idx_tender_customer (customer)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Competitor bids recorded at tender opening (owned child of tender).
CREATE TABLE tender_reading (
  id               BIGINT        NOT NULL AUTO_INCREMENT,
  tender_id        BIGINT                 DEFAULT NULL,
  tender_reference VARCHAR(255)           DEFAULT NULL,
  purchaser        VARCHAR(255)           DEFAULT NULL,
  closing_date     DATE                   DEFAULT NULL,
  item_name        VARCHAR(255)           DEFAULT NULL,
  company_name     VARCHAR(255)  NOT NULL,
  qty              INT                    DEFAULT NULL,
  make             VARCHAR(255)           DEFAULT NULL,
  model            VARCHAR(255)           DEFAULT NULL,
  unit_price       DECIMAL(14,2)          DEFAULT NULL,
  vat              DECIMAL(14,2)          DEFAULT NULL,
  usd_rate         DECIMAL(10,4)          DEFAULT NULL,
  sample           VARCHAR(255)           DEFAULT NULL,
  bid_bond         DECIMAL(14,2)          DEFAULT NULL,
  sales_person     VARCHAR(255)           DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_tender_reading_tender (tender_id),
  KEY idx_tender_reading_company (company_name),
  CONSTRAINT fk_tender_reading_tender FOREIGN KEY (tender_id) REFERENCES tender (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bid bonds issued for tenders. "Age" is derived (today - bond_date), not stored.
CREATE TABLE bid_bond (
  id             BIGINT        NOT NULL AUTO_INCREMENT,
  bond_no        VARCHAR(255)           DEFAULT NULL,  -- auto BND-00001
  bond_date      DATE                   DEFAULT NULL,
  beneficiary    VARCHAR(255)           DEFAULT NULL,
  item           VARCHAR(255)           DEFAULT NULL,
  bond_reference VARCHAR(255)           DEFAULT NULL,
  company        VARCHAR(255)           DEFAULT NULL,  -- issuing bank / company
  bond_type      VARCHAR(255)           DEFAULT NULL,
  amount         DECIMAL(14,2)          DEFAULT NULL,
  bond_charges   DECIMAL(14,2)          DEFAULT NULL,
  expiry_date    DATE                   DEFAULT NULL,
  status         VARCHAR(40)            DEFAULT 'ACTIVE', -- BondStatus: ACTIVE, RELEASED, EXPIRED, CLAIMED, RETURNED
  bond_account   VARCHAR(255)           DEFAULT NULL,
  created_by     VARCHAR(255)           DEFAULT NULL,
  created_at     DATETIME               DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_bid_bond_bond_no (bond_no),
  KEY idx_bid_bond_status (status),
  KEY idx_bid_bond_created_at (created_at),
  KEY idx_bid_bond_expiry_date (expiry_date),
  KEY idx_bid_bond_bond_reference (bond_reference)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Purchase Order Summary: orders RECEIVED from customers, tracked to fulfilment.
CREATE TABLE purchase_order_summary (
  id                     BIGINT        NOT NULL AUTO_INCREMENT,
  entity                 VARCHAR(255)           DEFAULT NULL,
  order_received_date    DATE                   DEFAULT NULL,
  order_no               VARCHAR(255)           DEFAULT NULL,  -- customer's order no
  customer_id            BIGINT                 DEFAULT NULL,
  customer_name          VARCHAR(255)           DEFAULT NULL,  -- fallback
  item_code              VARCHAR(255)           DEFAULT NULL,
  item_description       VARCHAR(2000)          DEFAULT NULL,
  qty                    INT                    DEFAULT NULL,
  unit_price             DECIMAL(12,2)          DEFAULT NULL,
  vat_percent            DECIMAL(5,2)           DEFAULT NULL,
  total_price            DECIMAL(14,2)          DEFAULT NULL,
  delivery_date          DATE                   DEFAULT NULL,  -- promised
  warranty               VARCHAR(255)           DEFAULT NULL,
  payment_term           VARCHAR(255)           DEFAULT NULL,
  payment_mode           VARCHAR(255)           DEFAULT NULL,
  due                    DATE                   DEFAULT NULL,
  status                 VARCHAR(40)            DEFAULT 'PENDING', -- PoStatus: PENDING, PARTIAL, DELIVERED, INVOICED, CANCELLED
  stock_availability     VARCHAR(255)           DEFAULT NULL,
  partially_delivered_qty INT                   DEFAULT 0,
  actual_delivery_date   DATE                   DEFAULT NULL,
  delivery_advice_no     VARCHAR(255)           DEFAULT NULL,
  invoice_no             VARCHAR(255)           DEFAULT NULL,
  delivered_by           VARCHAR(255)           DEFAULT NULL,
  created_by             VARCHAR(255)           DEFAULT NULL,
  created_at             DATETIME               DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_po_summary_customer (customer_id),
  KEY idx_po_summary_status (status),
  KEY idx_po_summary_created_at (created_at),
  KEY idx_po_summary_order_no (order_no),
  KEY idx_po_summary_item_code (item_code),
  KEY idx_po_summary_delivery_date (delivery_date),
  CONSTRAINT fk_po_summary_customer FOREIGN KEY (customer_id) REFERENCES customer (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sales commission register. payment_date NULL = still pending.
CREATE TABLE commission (
  id                  BIGINT        NOT NULL AUTO_INCREMENT,
  commission_no       VARCHAR(255)           DEFAULT NULL,  -- auto CMS-00001
  `date`              DATE                   DEFAULT NULL,
  po_number           VARCHAR(255)           DEFAULT NULL,
  sales_person        VARCHAR(255)           DEFAULT NULL,
  beneficiary_date    DATE                   DEFAULT NULL,
  invoice_no          VARCHAR(255)           DEFAULT NULL,
  item                VARCHAR(255)           DEFAULT NULL,
  qty                 INT                    DEFAULT NULL,
  quoted_price        DECIMAL(14,2)          DEFAULT NULL,
  revised_price       DECIMAL(14,2)          DEFAULT NULL,
  commission_per_unit DECIMAL(14,2)          DEFAULT NULL,
  commission          DECIMAL(14,2)          DEFAULT NULL,
  paid_method         VARCHAR(255)           DEFAULT NULL,
  payment_date        DATE                   DEFAULT NULL,  -- NULL = pending
  reference           VARCHAR(255)           DEFAULT NULL,
  created_by          VARCHAR(255)           DEFAULT NULL,
  created_at          DATETIME               DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_commission_commission_no (commission_no),
  KEY idx_commission_created_at (created_at),
  KEY idx_commission_sales_person (sales_person),
  KEY idx_commission_payment_date (payment_date),
  KEY idx_commission_po_number (po_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- #####################################################################
-- ## SECTION 9 - LEAVE MANAGEMENT                                    ##
-- #####################################################################

-- One leave application. Only ADMIN / SYSTEM_ADMIN may approve or reject.
-- getDays() is @Transient (0.5 for a half day, else inclusive span).
CREATE TABLE leave_request (
  id                   BIGINT        NOT NULL AUTO_INCREMENT,
  employee_id          BIGINT        NOT NULL,
  -- LeaveType: CASUAL, MEDICAL, MATERNITY, PARENTS, SHORT, ANNUAL, NO_PAY
  -- Yearly entitlements applied by LeaveService: casual 7, medical 7,
  -- maternity 84, parents 3. SHORT/ANNUAL/NO_PAY are uncapped; short leave and
  -- half days are deducted in fractions of a day.
  leave_type           VARCHAR(40)   NOT NULL,
  from_date            DATE          NOT NULL,
  to_date              DATE          NOT NULL,
  half_day             TINYINT(1)    NOT NULL DEFAULT 0,
  reason               VARCHAR(1000) NOT NULL,
  contact_during_leave VARCHAR(255)           DEFAULT NULL,
  status               VARCHAR(40)            DEFAULT 'PENDING', -- LeaveStatus: PENDING, APPROVED, REJECTED, CANCELLED
  decided_by           BIGINT                 DEFAULT NULL,
  decided_by_name      VARCHAR(255)           DEFAULT NULL,
  decided_at           DATETIME               DEFAULT NULL,
  decision_remarks     VARCHAR(1000)          DEFAULT NULL,
  created_at           DATETIME               DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_leave_request_employee (employee_id),
  KEY idx_leave_request_decided_by (decided_by),
  KEY idx_leave_request_status (status),
  KEY idx_leave_request_created_at (created_at),
  KEY idx_leave_request_from_to (from_date, to_date),
  KEY idx_leave_request_status_dates (status, from_date, to_date),
  KEY idx_leave_request_emp_status (employee_id, status),
  KEY idx_leave_request_decided_at (decided_at),
  CONSTRAINT fk_leave_request_employee   FOREIGN KEY (employee_id) REFERENCES employee (id) ON DELETE RESTRICT,
  CONSTRAINT fk_leave_request_decided_by FOREIGN KEY (decided_by)  REFERENCES employee (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- #####################################################################
-- ## SECTION 10 - LOGISTICS                                          ##
-- #####################################################################

-- Delivery / collection job for the Logistics department, incl. delay tick boxes.
CREATE TABLE delivery_job (
  id                        BIGINT        NOT NULL AUTO_INCREMENT,
  job_no                    VARCHAR(255)           DEFAULT NULL,  -- auto DLV-00001
  customer_name             VARCHAR(255)  NOT NULL,
  customer_id               BIGINT                 DEFAULT NULL,  -- set when picked from the customer database
  address                   VARCHAR(500)           DEFAULT NULL,
  product_details           VARCHAR(2000)          DEFAULT NULL,
  quantity                  INT                    DEFAULT 1,
  invoice                   VARCHAR(255)           DEFAULT NULL,
  delivery_officer_id       BIGINT                 DEFAULT NULL,  -- NULL while unassigned
  delivery_mode             VARCHAR(40)            DEFAULT 'VEHICLE', -- DeliveryMode: VEHICLE, PICK_ME
  issue_date                DATETIME               DEFAULT NULL,
  expected_delivery_date    DATE                   DEFAULT NULL,  -- date promised to the customer
  priority                  VARCHAR(40)            DEFAULT 'MEDIUM', -- Priority: HIGH, MEDIUM, LOW
  officer_locked            TINYINT(1)    NOT NULL DEFAULT 0,     -- locks the assigned delivery officer
  handover_date             DATETIME               DEFAULT NULL,
  completed_at              DATETIME               DEFAULT NULL,
  status                    VARCHAR(40)            DEFAULT 'PENDING', -- DeliveryJobStatus: PENDING, IN_PROGRESS, COMPLETED, REJECTED
  source                    VARCHAR(40)            DEFAULT 'ADMIN',   -- DeliveryJobSource: ADMIN, SYSTEM_ADMIN, IT_DEPARTMENT, EMERGENCY
  requested_by_name         VARCHAR(255)           DEFAULT NULL,
  draft                     TINYINT(1)    NOT NULL DEFAULT 0,
  delay_traffic             TINYINT(1)    NOT NULL DEFAULT 0,
  delay_vehicle_issue       TINYINT(1)    NOT NULL DEFAULT 0,
  delay_stores_busy         TINYINT(1)    NOT NULL DEFAULT 0,
  delay_customer_staff_off  TINYINT(1)    NOT NULL DEFAULT 0,
  delay_security_check      TINYINT(1)    NOT NULL DEFAULT 0,
  delay_supplier_unavailable TINYINT(1)   NOT NULL DEFAULT 0,
  delay_other               TINYINT(1)    NOT NULL DEFAULT 0,
  delay_reason              VARCHAR(1000)          DEFAULT NULL,
  reject_reason             VARCHAR(1000)          DEFAULT NULL,
  created_at                DATETIME               DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_delivery_job_job_no (job_no),
  KEY idx_delivery_job_officer (delivery_officer_id),
  KEY idx_delivery_job_status (status),
  KEY idx_delivery_job_source (source),
  KEY idx_delivery_job_created_at (created_at),
  KEY idx_delivery_job_status_created (status, created_at),
  KEY idx_delivery_job_officer_created (delivery_officer_id, created_at),
  KEY idx_delivery_job_invoice (invoice),
  KEY idx_delivery_job_customer (customer_id),
  KEY idx_delivery_job_priority (priority),
  KEY idx_delivery_job_expected (expected_delivery_date),
  CONSTRAINT fk_delivery_job_officer   FOREIGN KEY (delivery_officer_id) REFERENCES employee (id) ON DELETE SET NULL,
  CONSTRAINT fk_delivery_job_customer  FOREIGN KEY (customer_id)         REFERENCES customer (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One day's odometer reading per delivery officer. total_km is @Transient.
CREATE TABLE daily_mileage (
  id          BIGINT        NOT NULL AUTO_INCREMENT,
  employee_id BIGINT        NOT NULL,
  `day`       DATE          NOT NULL,
  start_km    INT                    DEFAULT NULL,
  end_km      INT                    DEFAULT NULL,
  vehicle_no  VARCHAR(255)           DEFAULT NULL,
  remarks     VARCHAR(1000)          DEFAULT NULL,
  created_at  DATETIME               DEFAULT NULL,
  PRIMARY KEY (id),
  -- One row per officer per day: LogisticsService.saveMileage() upserts on this
  -- pair, and findByEmployeeIdAndDay returns an Optional, so a duplicate would
  -- break it at runtime.
  UNIQUE KEY uk_daily_mileage_employee_day (employee_id, `day`),
  KEY idx_daily_mileage_employee (employee_id),
  KEY idx_daily_mileage_day (`day`),
  KEY idx_daily_mileage_created_at (created_at),
  CONSTRAINT fk_daily_mileage_employee FOREIGN KEY (employee_id) REFERENCES employee (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- #####################################################################
-- ## SECTION 11 - MISC                                               ##
-- #####################################################################

-- Personal todo list shown on the employee dashboard.
CREATE TABLE todo_item (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  employee_id BIGINT       NOT NULL,
  `text`      VARCHAR(255) NOT NULL,
  done        TINYINT(1)   NOT NULL DEFAULT 0,
  created_at  DATETIME              DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_todo_item_employee (employee_id),
  KEY idx_todo_item_created_at (created_at),
  KEY idx_todo_item_employee_created (employee_id, created_at),
  CONSTRAINT fk_todo_item_employee FOREIGN KEY (employee_id) REFERENCES employee (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- #####################################################################
-- ## SECTION 12 - CUSTOMER MANAGEMENT MODULE                         ##
-- ##   customer_order -> customer_order_line                          ##
-- ##                  -> customer_invoice / product_return            ##
-- ##   plus customer_communication (the activity timeline).           ##
-- ##   All of these hang off `customer` (entity Client) and are        ##
-- ##   created after it, and after `employee`.                        ##
-- #####################################################################

-- An order placed by a customer. Deliberately carries no money - pricing
-- stays with the quotation register; the ordered products live on the lines.
CREATE TABLE customer_order (
  id              BIGINT        NOT NULL AUTO_INCREMENT,
  order_no        VARCHAR(255)           DEFAULT NULL,      -- auto ORD-00001
  customer_id     BIGINT        NOT NULL,
  order_date      DATE                   DEFAULT NULL,
  status          VARCHAR(40)            DEFAULT 'NEW',     -- OrderStatus: NEW, CONFIRMED, PROCESSING, DELIVERED, CANCELLED
  delivery_status VARCHAR(40)            DEFAULT 'PENDING', -- OrderDeliveryStatus: PENDING, DISPATCHED, DELIVERED, RETURNED
  assigned_to     BIGINT                 DEFAULT NULL,      -- employee handling the order
  notes           VARCHAR(1000)          DEFAULT NULL,
  quotation_no    VARCHAR(255)           DEFAULT NULL,      -- procurement quotation this order came from
  expected_delivery_date DATE            DEFAULT NULL,      -- date promised to the customer
  warranty        VARCHAR(255)           DEFAULT NULL,      -- warranty given on the order
  assigned_job    VARCHAR(40)            DEFAULT NULL,      -- AssignedJob: IT, LOGISTICS, PROCUREMENT
  created_at      DATETIME               DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_customer_order_order_no (order_no),
  KEY idx_customer_order_customer (customer_id),
  KEY idx_customer_order_quotation_no (quotation_no),
  KEY idx_customer_order_expected_delivery (expected_delivery_date),
  KEY idx_customer_order_assigned_job (assigned_job),
  KEY idx_customer_order_assigned_to (assigned_to),
  KEY idx_customer_order_status (status),
  KEY idx_customer_order_delivery_status (delivery_status),
  KEY idx_customer_order_order_date (order_date),
  KEY idx_customer_order_created_at (created_at),
  KEY idx_customer_order_customer_date (customer_id, order_date),
  CONSTRAINT fk_customer_order_customer    FOREIGN KEY (customer_id) REFERENCES customer (id) ON DELETE RESTRICT,
  CONSTRAINT fk_customer_order_assigned_to FOREIGN KEY (assigned_to) REFERENCES employee (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One product on a customer order. Unidirectional @OneToMany, so the FK
-- column lives here; orphanRemoval = true, hence ON DELETE CASCADE.
CREATE TABLE customer_order_line (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  order_id     BIGINT                DEFAULT NULL,
  product_name VARCHAR(255)          DEFAULT NULL,
  quantity     INT                   DEFAULT 1,
  remarks      VARCHAR(255)          DEFAULT NULL,
  warranty     VARCHAR(255)          DEFAULT NULL,     -- warranty on this line
  PRIMARY KEY (id),
  KEY idx_customer_order_line_order (order_id),
  CONSTRAINT fk_customer_order_line_order FOREIGN KEY (order_id) REFERENCES customer_order (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Invoice REFERENCE information only - numbers, dates and the document link.
-- No amounts, totals, tax or balances live here by design.
CREATE TABLE customer_invoice (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  invoice_no   VARCHAR(255)          DEFAULT NULL,     -- auto INV-00001
  invoice_date DATE                  DEFAULT NULL,
  customer_id  BIGINT       NOT NULL,
  order_id     BIGINT                DEFAULT NULL,     -- optional link to the order
  status       VARCHAR(40)           DEFAULT 'DRAFT',  -- InvoiceStatus: DRAFT, ISSUED, SENT, CANCELLED
  document_url VARCHAR(255)          DEFAULT NULL,     -- stored PDF, for View / Download
  PRIMARY KEY (id),
  UNIQUE KEY uk_customer_invoice_invoice_no (invoice_no),
  KEY idx_customer_invoice_customer (customer_id),
  KEY idx_customer_invoice_order (order_id),
  KEY idx_customer_invoice_invoice_date (invoice_date),
  KEY idx_customer_invoice_status (status),
  KEY idx_customer_invoice_customer_date (customer_id, invoice_date),
  CONSTRAINT fk_customer_invoice_customer FOREIGN KEY (customer_id) REFERENCES customer (id)       ON DELETE RESTRICT,
  CONSTRAINT fk_customer_invoice_order    FOREIGN KEY (order_id)    REFERENCES customer_order (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A product sent back by a customer. related_job_no ties the return to the
-- repair job the IT portal raised for it (free text, not a foreign key).
CREATE TABLE product_return (
  id                 BIGINT        NOT NULL AUTO_INCREMENT,
  return_no          VARCHAR(255)           DEFAULT NULL,          -- auto RET-00001
  -- NULLABLE: IT and Logistics often log a return before anyone knows which
  -- customer account it belongs to. customer_text carries the name in that case.
  customer_id        BIGINT                 DEFAULT NULL,
  customer_text      VARCHAR(255)           DEFAULT NULL,
  order_id           BIGINT                 DEFAULT NULL,          -- optional link to the order
  product_name       VARCHAR(255)           DEFAULT NULL,
  serial             VARCHAR(255)           DEFAULT NULL,
  brand              VARCHAR(255)           DEFAULT NULL,
  model              VARCHAR(255)           DEFAULT NULL,
  item_code          VARCHAR(255)           DEFAULT NULL,
  -- 1 for every row created from a serial list: one serial = one tracked unit.
  quantity           INT                    DEFAULT 1,
  return_reason      VARCHAR(1000) NOT NULL,
  return_date        DATE                   DEFAULT NULL,
  product_condition  VARCHAR(40)            DEFAULT 'USED',        -- ProductCondition: NEW, USED, DAMAGED, FAULTY
  status             VARCHAR(40)            DEFAULT 'RECEIVED',    -- ReturnStatus: RECEIVED, INSPECTING, APPROVED, REJECTED, COMPLETED
  replacement_status VARCHAR(40)            DEFAULT 'NOT_REQUIRED',-- ReplacementStatus: NOT_REQUIRED, PENDING, ISSUED
  related_job_no     VARCHAR(255)           DEFAULT NULL,
  -- ---- repair workflow: REPAIR_PENDING -> IN_PROGRESS -> COMPLETED ----
  repair_stage       VARCHAR(40)            DEFAULT 'REPAIR_PENDING', -- RepairStage
  source             VARCHAR(40)            DEFAULT 'IT',             -- ReturnSource: IT, IT_ADMIN, LOGISTICS, CUSTOMER
  assigned_to        BIGINT                 DEFAULT NULL,             -- IT technician (IT Admin assigns)
  diagnosis          VARCHAR(2000)          DEFAULT NULL,
  repair_notes       VARCHAR(2000)          DEFAULT NULL,
  parts_used         VARCHAR(1000)          DEFAULT NULL,
  draft              TINYINT(1)    NOT NULL DEFAULT 0,               -- findings still a work-in-progress draft
  repair_started_at  DATETIME               DEFAULT NULL,
  repair_completed_at DATETIME              DEFAULT NULL,
  completed_by_name  VARCHAR(255)           DEFAULT NULL,
  batch_no           VARCHAR(255)           DEFAULT NULL,            -- groups rows created from one serial list
  created_at         DATETIME               DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_product_return_return_no (return_no),
  KEY idx_product_return_customer (customer_id),
  KEY idx_product_return_order (order_id),
  KEY idx_product_return_return_date (return_date),
  KEY idx_product_return_created_at (created_at),
  KEY idx_product_return_status (status),
  KEY idx_product_return_related_job_no (related_job_no),
  KEY idx_product_return_customer_date (customer_id, return_date),
  KEY idx_product_return_repair_stage (repair_stage),
  KEY idx_product_return_source (source),
  KEY idx_product_return_assigned_to (assigned_to),
  KEY idx_product_return_serial (serial),
  KEY idx_product_return_batch_no (batch_no),
  CONSTRAINT fk_product_return_customer FOREIGN KEY (customer_id) REFERENCES customer (id)       ON DELETE SET NULL,
  CONSTRAINT fk_product_return_assigned FOREIGN KEY (assigned_to) REFERENCES employee (id)       ON DELETE SET NULL,
  CONSTRAINT fk_product_return_order    FOREIGN KEY (order_id)    REFERENCES customer_order (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One entry in a customer's communication history; together these build the
-- activity timeline on the customer profile.
CREATE TABLE customer_communication (
  id              BIGINT        NOT NULL AUTO_INCREMENT,
  customer_id     BIGINT        NOT NULL,
  `type`          VARCHAR(40)            DEFAULT 'NOTE',  -- CommunicationType: EMAIL, PHONE_CALL, FOLLOW_UP, COMPLAINT, NOTE, REMINDER
  subject         VARCHAR(255)           DEFAULT NULL,
  details         VARCHAR(2000)          DEFAULT NULL,
  communicated_on DATETIME               DEFAULT NULL,    -- when the contact actually happened
  handled_by      VARCHAR(255)           DEFAULT NULL,
  follow_up_date  DATE                   DEFAULT NULL,    -- set on follow-ups & reminders
  created_at      DATETIME               DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_customer_communication_customer (customer_id),
  KEY idx_customer_communication_communicated_on (communicated_on),
  KEY idx_customer_communication_customer_on (customer_id, communicated_on),
  KEY idx_customer_communication_type (`type`),
  KEY idx_customer_communication_follow_up (follow_up_date),
  CONSTRAINT fk_customer_communication_customer FOREIGN KEY (customer_id) REFERENCES customer (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- #####################################################################
-- ## SECTION 13 - AUDIT TRAIL                                        ##
-- #####################################################################

-- Who did what, and when: LOGIN / LOGIN_FAILED / LOGOUT rows from AuthService
-- plus one row per state-changing request from AuditFilter. Role, department
-- and full name are copied in (not foreign keys) so history stays true even
-- after the user is moved or deleted.
CREATE TABLE audit_log (
  id          BIGINT        NOT NULL AUTO_INCREMENT,
  username    VARCHAR(255)  NOT NULL,               -- "anonymous" when nobody was logged in
  role_name   VARCHAR(255)           DEFAULT NULL,
  department  VARCHAR(255)           DEFAULT NULL,
  full_name   VARCHAR(255)           DEFAULT NULL,
  action      VARCHAR(255)  NOT NULL,               -- LOGIN | LOGIN_FAILED | CREATE | UPDATE | DELETE
  module      VARCHAR(255)           DEFAULT NULL,  -- derived from the URL: "Leaves", "Stock", "Jobs"...
  http_method VARCHAR(255)           DEFAULT NULL,
  path        VARCHAR(500)           DEFAULT NULL,
  status_code INT                    DEFAULT NULL,
  details     VARCHAR(1000)          DEFAULT NULL,
  ip_address  VARCHAR(255)           DEFAULT NULL,
  `at`        DATETIME      NOT NULL,
  PRIMARY KEY (id),
  KEY idx_audit_log_at (`at`),
  KEY idx_audit_log_username (username),
  KEY idx_audit_log_username_at (username, `at`),
  KEY idx_audit_log_action (action),
  KEY idx_audit_log_action_at (action, `at`),
  KEY idx_audit_log_department (department)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- #####################################################################
-- #####################################################################
-- ##                                                                 ##
-- ##                        S E E D   D A T A                        ##
-- ##                                                                 ##
-- ##  Mirrors com.micron.backend.config.DataSeeder exactly, so a      ##
-- ##  fresh import gives you the same database a fresh app boot does. ##
-- ##  Every statement is INSERT IGNORE (or hangs off a unique key),   ##
-- ##  so re-running this section is harmless.                         ##
-- ##                                                                 ##
-- #####################################################################
-- #####################################################################


-- ---------------------------------------------------------------------
-- SEED 1 - Roles (the 9 built-ins from entity/RoleName.java)
--
-- IT_ADMIN is newer than the other eight, so it is appended as id 9 rather
-- than renumbering the roles the demo logins below already point at.
-- ---------------------------------------------------------------------
INSERT IGNORE INTO roles (id, role_name, description, status) VALUES
  (1, 'SYSTEM_ADMIN',        'Full system access incl. sysadmin console', 'Active'),
  (2, 'ADMIN',               'Full admin-portal access',                  'Active'),
  (3, 'IT_OFFICER',          'Service desk, repairs & CM',                'Active'),
  (4, 'SALES_OFFICER',       'Quotations, orders & invoicing',            'Active'),
  (5, 'ACCOUNTS_OFFICER',    'Stock visibility, CSV exports, invoices & payments', 'Active'),
  (6, 'PROCUREMENT_OFFICER', 'Purchase orders & goods receiving',         'Active'),
  (7, 'LOGISTICS_OFFICER',   'Deliveries, collections & daily mileage',   'Active'),
  (8, 'STORE_OFFICER',       'Stores, stock & serials',                   'Active'),
  (9, 'IT_ADMIN',            'Runs the IT department: jobs, assignments & user activity', 'Active');


-- ---------------------------------------------------------------------
-- SEED 2 - Departments (the 6 the seeder creates)
-- ---------------------------------------------------------------------
INSERT IGNORE INTO departments (id, department_name, description) VALUES
  (1, 'IT',             'Information technology, service & repairs'),
  (2, 'Administration', 'Company administration'),
  (3, 'Logistics',      'Delivery, collection & stores'),
  (4, 'Procurement',    'Purchasing & supplier relations'),
  (5, 'Sales',          'Sales & client relations'),
  (6, 'Accounts',       'Accounts & finance');


-- ---------------------------------------------------------------------
-- SEED 3 - Warehouses: EXACTLY the three stores the company runs.
--
-- See entity/WarehouseName.java. There is deliberately NO "Main Store"
-- row: the legacy Main Store was folded into "Head Office" (Head Office
-- is the default the system posts to when no store was chosen).
-- ---------------------------------------------------------------------
INSERT IGNORE INTO warehouses (id, warehouse_name, location, description, status) VALUES
  (1, 'Maharagama',  'Maharagama',  'Maharagama branch stores', 'Active'),
  (2, 'Seeduwa',     'Seeduwa',     'Seeduwa branch stores',    'Active'),
  (3, 'Head Office', 'Head Office', 'Head office stores',       'Active');


-- ---------------------------------------------------------------------
-- SEED 4 - Employee records for the demo logins.
--
-- Every demo account needs one: "My Profile" and "My Leaves" both resolve
-- the logged-in EMPLOYEE, so an account without one cannot open its own
-- profile or apply for leave.
-- ---------------------------------------------------------------------
INSERT IGNORE INTO employee (id, first_name, last_name, designation, department_id, joined_date, status) VALUES
  (1, 'System',      'Administrator', 'System Administrator', 2, CURDATE(), 'Active'),  -- Administration
  (2, 'Store',       'Keeper',        'Store Keeper',         3, CURDATE(), 'Active'),  -- Logistics
  (3, 'Logistic',    'Officer',       'Delivery Officer',     3, CURDATE(), 'Active'),  -- Logistics
  (4, 'Procurement', 'Officer',       'Procurement Officer',  4, CURDATE(), 'Active'),  -- Procurement
  (5, 'Test',        'Abc',           'IT Officer',           1, CURDATE(), 'Active'),  -- IT
  (6, 'IT',          'Manager',       'IT Admin',             1, CURDATE(), 'Active'),  -- IT
  (7, 'Accounts',    'Officer',       'Accounts Officer',     6, CURDATE(), 'Active');  -- Accounts


-- ---------------------------------------------------------------------
-- SEED 5 - Demo login accounts.
--
-- Passwords are real BCrypt ($2a$, cost 10) hashes of the plaintexts in
-- DataSeeder.java, each verified with bcrypt.checkpw before being written
-- here. Spring Security's BCryptPasswordEncoder accepts them as-is.
--
--   username    password    role                  employee
--   ----------  ----------  --------------------  ---------------------
--   admin       admin123    SYSTEM_ADMIN          System Administrator
--   Store01     store123    STORE_OFFICER         Store Keeper
--   Logi01      logi123     LOGISTICS_OFFICER     Logistic Officer
--   Proc01      proc123     PROCUREMENT_OFFICER   Procurement Officer
--   Test01      test123     IT_OFFICER            Test Abc
--   ITAdmin01   itadmin123  IT_ADMIN              IT Manager
--   Acc01       acc123      ACCOUNTS_OFFICER      Accounts Officer
--
-- CHANGE THESE PASSWORDS BEFORE GOING LIVE. Note that while
-- app.seed.reset-default-passwords=true the backend re-hashes these seven
-- passwords back to the defaults on every startup - set it to false in
-- production.
-- ---------------------------------------------------------------------
INSERT IGNORE INTO app_user (id, username, password, role_id, employee_id) VALUES
  (1, 'admin',     '$2a$10$Rc/yfr7vTeB.wy4O333RPecr92OLggjOiJKuanWG4tDb4YtTZ9btq', 1, 1),  -- admin123
  (2, 'Store01',   '$2a$10$QmCOkQDN/F8Hya6oQ55EDu9FJw36oNBVmjz.XEJXPXZMNqwBzhYFG', 8, 2),  -- store123
  (3, 'Logi01',    '$2a$10$rrkHNhzYc4.uKC7AZifyU.LajnAuGMu819Xc/.Z9L9C3US.b3h5JO', 7, 3),  -- logi123
  (4, 'Proc01',    '$2a$10$vqL/Wa9U/spe0KHt9jP9LeLF6QX6diS2E2P19BtqrcEkmjJyQRoQy', 6, 4),  -- proc123
  (5, 'Test01',    '$2a$10$dSUC/GuqdaTWTcIvUdvtK.o/3a/tU.5hw09nwJB/kAibOc2teihSK', 3, 5),  -- test123
  (6, 'ITAdmin01', '$2a$10$rn6vvEaM6wrewP9CNY/lp.nmLNvYqSX.iKmJYjTFCx/dS0l5Mu2xy', 9, 6),  -- itadmin123
  (7, 'Acc01',     '$2a$10$jWPF5AfrhReURLKG7QfG8.xya9Qo3Rop99ecvEMMaz.o3SQaec08u', 5, 7);  -- acc123


-- ---------------------------------------------------------------------
-- SEED 6 - Sample clients + support jobs (DataSeeder.seedSampleData).
--
-- The seeder creates these only while support_job is empty, so seeding
-- them here means the app leaves them alone on boot.
-- ---------------------------------------------------------------------
INSERT IGNORE INTO customer (id, customer_name, company, contact_no, email, city, client_type, status, registered_date) VALUES
  (1, 'Nimal Silva',      'ABC Traders',  '0779876543', 'nimal@abctraders.lk',    'Colombo', 'Corporate', 'Active', NOW()),
  (2, 'Sanduni Fernando', 'Lanka Foods',  '0765554443', 'sanduni@lankafoods.lk',  'Gampaha', 'Corporate', 'Active', NOW());

INSERT IGNORE INTO support_job
  (id, job_no, customer_id, contact_person, reported_issue, product_type, product_name, serial, invoice, support_type, status, created_at)
VALUES
  (1, 'JOB-0001', 1, 'Nimal Silva',      'Laptop not booting after Windows update', 'Laptop',  'Dell Latitude 5540', 'SN-00123', 'INV-2091', 'PHYSICAL', 'PENDING', NOW()),
  (2, 'JOB-0002', 2, 'Sanduni Fernando', 'POS printer offline',                     'Printer', 'Epson TM-T82',       'SN-00287', 'INV-2102', 'REMOTE',   'PENDING', NOW());


-- ---------------------------------------------------------------------
-- SEED 7 - The 3 demo delivery jobs (DataSeeder.seedLogisticsDemo).
--
-- All three belong to the "Logistic Officer" employee (id 3 = Logi01) so
-- the Logistics dashboard, the My Jobs tabs and the pending-job ageing
-- colours all have something to show. Timestamps are relative to import
-- time, matching the seeder's now.minusHours(...) offsets.
-- ---------------------------------------------------------------------
INSERT IGNORE INTO delivery_job
  (id, job_no, customer_name, address, product_details, quantity, invoice,
   delivery_officer_id, delivery_mode, issue_date, handover_date, completed_at,
   status, source, requested_by_name, created_at)
VALUES
  (1, 'DLV-00001', 'Ceylon Traders (Pvt) Ltd', '142 Galle Road, Colombo 03',
      'Dell OptiPlex 7010 desktop x 2, keyboard + mouse', 2, 'INV-2451',
      3, 'VEHICLE', DATE_SUB(NOW(), INTERVAL 6 HOUR), NULL, NULL,
      'PENDING', 'ADMIN', 'System Administrator', DATE_SUB(NOW(), INTERVAL 6 HOUR)),

  (2, 'DLV-00002', 'Lanka Hospitals', '578 Elvitigala Mawatha, Colombo 05',
      'HP LaserJet Pro - out for warranty replacement', 1, 'INV-2460',
      3, 'PICK_ME', DATE_SUB(NOW(), INTERVAL 40 MINUTE), NULL, NULL,
      'PENDING', 'IT_DEPARTMENT', 'Test Abc', DATE_SUB(NOW(), INTERVAL 40 MINUTE)),

  (3, 'DLV-00003', 'Nawaloka Motors', 'Kandy Road, Kadawatha',
      'Network switch 24-port x 1', 1, 'INV-2438',
      3, 'VEHICLE', DATE_SUB(NOW(), INTERVAL 2 DAY),
      DATE_ADD(DATE_SUB(NOW(), INTERVAL 2 DAY), INTERVAL 3 HOUR),
      DATE_ADD(DATE_SUB(NOW(), INTERVAL 2 DAY), INTERVAL 3 HOUR),
      'COMPLETED', 'ADMIN', 'System Administrator', DATE_SUB(NOW(), INTERVAL 2 DAY));


-- ---------------------------------------------------------------------
-- Keep AUTO_INCREMENT counters past the explicitly-seeded ids, so the
-- app's first generated row does not collide with the seed rows.
-- ---------------------------------------------------------------------
ALTER TABLE roles        AUTO_INCREMENT = 10;
ALTER TABLE departments  AUTO_INCREMENT = 7;
ALTER TABLE warehouses   AUTO_INCREMENT = 4;
ALTER TABLE employee     AUTO_INCREMENT = 8;
ALTER TABLE app_user     AUTO_INCREMENT = 8;
ALTER TABLE customer     AUTO_INCREMENT = 3;
ALTER TABLE support_job  AUTO_INCREMENT = 3;
ALTER TABLE delivery_job AUTO_INCREMENT = 4;


SET FOREIGN_KEY_CHECKS = 1;


-- #####################################################################
-- ## VERIFICATION (uncomment / paste into phpMyAdmin's SQL tab)       ##
-- #####################################################################
-- SHOW TABLES;                                    -- expect 50 rows
-- SELECT COUNT(*) FROM roles;                     -- 9
-- SELECT COUNT(*) FROM departments;               -- 6
-- SELECT COUNT(*) FROM warehouses;                -- 3
-- SELECT COUNT(*) FROM employee;                  -- 6
-- SELECT COUNT(*) FROM app_user;                  -- 7
-- SELECT COUNT(*) FROM delivery_job;              -- 3
-- SELECT COUNT(*) FROM customer;                  -- 2
-- SELECT COUNT(*) FROM support_job;               -- 2
-- SELECT warehouse_name, status FROM warehouses ORDER BY id;
-- SELECT u.username, r.role_name, CONCAT(e.first_name,' ',e.last_name) AS employee
--   FROM app_user u LEFT JOIN roles r ON r.id = u.role_id
--                   LEFT JOIN employee e ON e.id = u.employee_id
--  ORDER BY u.id;
-- SELECT COUNT(*) AS foreign_keys FROM information_schema.KEY_COLUMN_USAGE
--  WHERE TABLE_SCHEMA = 'micron_erp' AND REFERENCED_TABLE_NAME IS NOT NULL;
-- =====================================================================
-- End of micron-erp-full-schema.sql
-- =====================================================================
