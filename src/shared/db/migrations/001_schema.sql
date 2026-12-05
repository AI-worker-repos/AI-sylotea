-- ═══════════════════════════════════════════════════════════════════════════
-- SyloTea — Fresh-install schema  (run FIRST on an empty database)
-- ═══════════════════════════════════════════════════════════════════════════
--
-- Creates the FINAL table shapes in one pass. No ALTER upgrade scripts.
-- phpMyAdmin: select your empty DB → SQL tab → paste this file → Go
-- Then run 002_catalog_seed.sql (required) and optionally 003_demo_orders.sql.
--
-- Tables (dependency order):
--   1. categories
--   2. stores
--   3. admin_users              → FK stores(id)
--   4. customers                (guest/registered buyers; phone unique)
--   5. products                 → FK categories(slug), stores(id)
--   6. product_variants         → FK products(id) CASCADE
--   7. catalog_change_requests  → FK admin_users(id)
--   8. commission_rate_versions → FK stores(id), admin_users(id)
--   9. store_delivery_rates     → FK stores(id)
--  10. orders                   → FK customers(id)
--  11. order_shipments          → FK orders, stores, admin_users
--  12. order_lines              → FK orders, order_shipments
--  13. return_requests          → FK orders, shipments, customers, admin_users
--  14. role_permissions
--  15. audit_log                (append-only; triggers reject UPDATE/DELETE)
-- ═══════════════════════════════════════════════════════════════════════════

SET NAMES utf8mb4;

-- Circular store ↔ user keys. Safe on a scratch database only.
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `audit_log`;
DROP TABLE IF EXISTS `role_permissions`;
DROP TABLE IF EXISTS `return_requests`;
DROP TABLE IF EXISTS `order_lines`;
DROP TABLE IF EXISTS `order_shipments`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `store_delivery_rates`;
DROP TABLE IF EXISTS `commission_rate_versions`;
DROP TABLE IF EXISTS `catalog_change_requests`;
DROP TABLE IF EXISTS `product_variants`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `customers`;
DROP TABLE IF EXISTS `admin_users`;
DROP TABLE IF EXISTS `stores`;
DROP TABLE IF EXISTS `categories`;
SET FOREIGN_KEY_CHECKS = 1;


-- ── 1. categories ────────────────────────────────────────────────────────────

CREATE TABLE `categories` (
  `id`          int          NOT NULL AUTO_INCREMENT,
  `slug`        varchar(100) NOT NULL,
  `label`       varchar(100) NOT NULL,
  `emoji`       varchar(10)  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `description` text,
  `image_url`   varchar(500) NOT NULL DEFAULT '',
  `image_path`  varchar(500) DEFAULT NULL
                COMMENT 'path returned by img.sylotea.com/upload.php — NULL for legacy',
  `sort_order`  int          NOT NULL DEFAULT 0,
  `is_active`   boolean      NOT NULL DEFAULT true,
  `created_at`  datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `categories_id`          PRIMARY KEY (`id`),
  CONSTRAINT `categories_slug_unique` UNIQUE (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_categories_active` ON `categories` (`is_active`);
CREATE INDEX `idx_categories_sort`   ON `categories` (`sort_order`);



-- ── 2. stores ────────────────────────────────────────────────────────────────
-- Internal only. The storefront never selects this table.

CREATE TABLE `stores` (
  `id`              int          NOT NULL AUTO_INCREMENT,
  `name`            varchar(100) NOT NULL,
  `store_type`      enum('online','offline','both') NOT NULL,
  `manager_user_id` int          DEFAULT NULL,
  `created_at`      datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `stores_id` PRIMARY KEY (`id`),
  CONSTRAINT `uq_stores_manager` UNIQUE (`manager_user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ── 4. products ──────────────────────────────────────────────────────────────

CREATE TABLE `products` (
  `id`            int          NOT NULL AUTO_INCREMENT,
  `slug`          varchar(200) NOT NULL,
  `name`          varchar(200) NOT NULL,
  `description`   text,
  `category_slug` varchar(100) NOT NULL,
  `image_url`     varchar(500) NOT NULL,
  `image_path`    varchar(500) DEFAULT NULL,
  `is_active`      boolean      NOT NULL DEFAULT true
                COMMENT 'Compat mirror of publish_state=live; writers must keep in sync',
  `is_featured`    boolean      NOT NULL DEFAULT false,
  `sort_order`     int          NOT NULL DEFAULT 0,
  `owner_store_id` int          NOT NULL,
  `publish_state`  enum('draft','pending_publish','rejected_publish','live','edit_pending','suspended')
                                NOT NULL DEFAULT 'draft',
  `last_approved_snapshot` json DEFAULT NULL
                COMMENT 'Last admin-approved product+variants payload for withdraw restore',
  `rejection_reason` text DEFAULT NULL,
  `created_at`     datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `products_id`          PRIMARY KEY (`id`),
  CONSTRAINT `products_slug_unique` UNIQUE (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_products_category` ON `products` (`category_slug`);
CREATE INDEX `idx_products_active`   ON `products` (`is_active`);
CREATE INDEX `idx_products_featured` ON `products` (`is_featured`);
CREATE INDEX `idx_products_publish_state` ON `products` (`publish_state`);

ALTER TABLE `products`
  ADD CONSTRAINT `products_category_slug_fk`
  FOREIGN KEY (`category_slug`) REFERENCES `categories` (`slug`)
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `products`
  ADD CONSTRAINT `products_owner_store_fk`
  FOREIGN KEY (`owner_store_id`) REFERENCES `stores` (`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX `idx_products_owner_store` ON `products` (`owner_store_id`);


-- ── 5. product_variants ──────────────────────────────────────────────────────
--
--  is_available : false = out of stock regardless of stock_qty
--  stock_qty    : NULL = uncounted / always in stock
--                 0    = counted out of stock
--                 >0   = units remaining (deducted on sale)

CREATE TABLE `product_variants` (
  `id`           int         NOT NULL AUTO_INCREMENT,
  `product_id`   int         NOT NULL,
  `label`        varchar(50) NOT NULL,
  `price`        int         NOT NULL COMMENT 'BDT integer taka',
  `sort_order`   int         NOT NULL DEFAULT 0,
  `is_available` boolean     NOT NULL DEFAULT true,
  `stock_qty`    int         DEFAULT NULL,
  CONSTRAINT `product_variants_id`      PRIMARY KEY (`id`),
  CONSTRAINT `uq_variant_product_label` UNIQUE (`product_id`, `label`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_variants_product_id` ON `product_variants` (`product_id`);

ALTER TABLE `product_variants`
  ADD CONSTRAINT `product_variants_product_id_products_id_fk`
  FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
  ON DELETE CASCADE ON UPDATE NO ACTION;


-- ── 4. admin_users ───────────────────────────────────────────────────────────

CREATE TABLE `admin_users` (
  `id`            int          NOT NULL AUTO_INCREMENT,
  `name`          varchar(100) NOT NULL,
  `username`      varchar(50)  NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role`          enum('admin','manager','staff') NOT NULL DEFAULT 'staff',
  `store_id`      int          DEFAULT NULL,
  `is_active`     boolean      NOT NULL DEFAULT true,
  `can_manage_online_orders` boolean NOT NULL DEFAULT false
                  COMMENT 'Staff per-user grant for online shipment visibility',
  `created_by`    int          DEFAULT NULL,
  `created_at`    datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `admin_users_id` PRIMARY KEY (`id`),
  CONSTRAINT `uq_admin_users_username` UNIQUE (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_admin_users_role`   ON `admin_users` (`role`);
CREATE INDEX `idx_admin_users_active` ON `admin_users` (`is_active`);
CREATE INDEX `idx_admin_users_store`  ON `admin_users` (`store_id`);

ALTER TABLE `admin_users`
  ADD CONSTRAINT `admin_users_store_fk`
  FOREIGN KEY (`store_id`) REFERENCES `stores` (`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- Role↔store_id invariant (admin ⇒ store_id NULL; manager/staff ⇒ store_id NOT NULL)
-- is enforced in application code (`createAdminUser` / create-manager / create-staff).
-- Do NOT add a CHECK on `store_id` here: MariaDB (cPanel) rejects CHECK expressions
-- that reference a column also used in a FOREIGN KEY (#1901).

ALTER TABLE `stores`
  ADD CONSTRAINT `stores_manager_user_fk`
  FOREIGN KEY (`manager_user_id`) REFERENCES `admin_users` (`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;


-- ── 5. catalog_change_requests ───────────────────────────────────────────────
-- Product publish/edit, category requests, staff suggestions, staff stock.

CREATE TABLE `catalog_change_requests` (
  `id`           int  NOT NULL AUTO_INCREMENT,
  `entity`       enum('product','category','stock') NOT NULL,
  `action`       enum('create','update','delete') NOT NULL,
  `kind`         enum(
                   'legacy',
                   'category_create',
                   'category_update',
                   'product_publish',
                   'product_edit',
                   'staff_product_suggestion',
                   'staff_stock_update'
                 ) NOT NULL DEFAULT 'legacy',
  `target_id`    int  DEFAULT NULL COMMENT 'NULL for create',
  `payload`      text NOT NULL,
  `approved_payload` text DEFAULT NULL
                 COMMENT 'Admin approve-with-edits payload; applied instead of payload',
  `parent_request_id` int DEFAULT NULL
                 COMMENT 'Staff suggestion that promoted this manager edit',
  `status`       enum('pending','approved','rejected','withdrawn') NOT NULL DEFAULT 'pending',
  `requested_by` int  NOT NULL,
  `reviewed_by`  int  DEFAULT NULL,
  `review_note`  text,
  `created_at`   datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `reviewed_at`  datetime DEFAULT NULL,
  CONSTRAINT `catalog_change_requests_id` PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_ccr_status`        ON `catalog_change_requests` (`status`);
CREATE INDEX `idx_ccr_entity_status` ON `catalog_change_requests` (`entity`, `status`);
CREATE INDEX `idx_ccr_kind_status`   ON `catalog_change_requests` (`kind`, `status`);
CREATE INDEX `idx_ccr_requested_by`  ON `catalog_change_requests` (`requested_by`);
CREATE INDEX `idx_ccr_target`        ON `catalog_change_requests` (`entity`, `target_id`, `status`);

ALTER TABLE `catalog_change_requests`
  ADD CONSTRAINT `fk_ccr_requested_by`
  FOREIGN KEY (`requested_by`) REFERENCES `admin_users` (`id`)
  ON DELETE RESTRICT ON UPDATE NO ACTION;


-- ── 5b. commission_rate_versions ─────────────────────────────────────────────
-- Append-only agreement versions per store channel. Never delete history rows.
-- Accept flips prior accepted → superseded in the same transaction.

CREATE TABLE `commission_rate_versions` (
  `id`             int          NOT NULL AUTO_INCREMENT,
  `store_id`       int          NOT NULL,
  `channel`        enum('online','offline') NOT NULL,
  `rate_bps`       int          NOT NULL
                   COMMENT 'Basis points; 1500 = 15.00%',
  `offered_by`     int          NOT NULL,
  `offered_at`     datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `responded_at`   datetime     DEFAULT NULL,
  `effective_from` datetime     DEFAULT NULL,
  `status`         enum('offered','accepted','rejected','superseded') NOT NULL DEFAULT 'offered',
  `note`           text,
  CONSTRAINT `commission_rate_versions_id` PRIMARY KEY (`id`),
  CONSTRAINT `chk_commission_rate_bps` CHECK (`rate_bps` >= 0 AND `rate_bps` <= 10000)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_crv_store_channel_status`
  ON `commission_rate_versions` (`store_id`, `channel`, `status`);
CREATE INDEX `idx_crv_status` ON `commission_rate_versions` (`status`);

ALTER TABLE `commission_rate_versions`
  ADD CONSTRAINT `fk_crv_store`
  FOREIGN KEY (`store_id`) REFERENCES `stores` (`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `commission_rate_versions`
  ADD CONSTRAINT `fk_crv_offered_by`
  FOREIGN KEY (`offered_by`) REFERENCES `admin_users` (`id`)
  ON DELETE RESTRICT ON UPDATE NO ACTION;


-- ── 5c. store_delivery_rates ─────────────────────────────────────────────────
-- Per-manager zone charges. free_delivery_threshold_bdt=0 means no free delivery.

CREATE TABLE `store_delivery_rates` (
  `id`                           int NOT NULL AUTO_INCREMENT,
  `store_id`                     int NOT NULL,
  `zone`                         enum('sylhet-city','sylhet-division','dhaka','chittagong','standard')
                                              NOT NULL,
  `charge_bdt`                   int NOT NULL DEFAULT 0,
  `free_delivery_threshold_bdt`  int NOT NULL DEFAULT 0
                                 COMMENT '0 = no free delivery; applies to this store merchandise only',
  CONSTRAINT `store_delivery_rates_id` PRIMARY KEY (`id`),
  CONSTRAINT `uq_store_zone` UNIQUE (`store_id`, `zone`),
  CONSTRAINT `chk_delivery_charge` CHECK (`charge_bdt` >= 0),
  CONSTRAINT `chk_free_threshold` CHECK (`free_delivery_threshold_bdt` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `store_delivery_rates`
  ADD CONSTRAINT `fk_sdr_store`
  FOREIGN KEY (`store_id`) REFERENCES `stores` (`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;


-- ── customers (guest / registered buyers) ────────────────────────────────────
-- Guest key = normalised BD phone (01XXXXXXXXX). Email is contact only.

CREATE TABLE `customers` (
  `id`                 int          NOT NULL AUTO_INCREMENT,
  `phone`              varchar(20)  NOT NULL COMMENT 'Normalised 01XXXXXXXXX',
  `email`              varchar(200) DEFAULT NULL,
  `name`               varchar(100) NOT NULL,
  `password_hash`      varchar(255) DEFAULT NULL COMMENT 'NULL while guest',
  `is_guest`           boolean      NOT NULL DEFAULT true,
  `phone_verified_at`  datetime     DEFAULT NULL COMMENT 'Reserved; OTP not in Run 4',
  `created_at`         datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`         datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `customers_id` PRIMARY KEY (`id`),
  CONSTRAINT `uq_customers_phone` UNIQUE (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_customers_email` ON `customers` (`email`);


-- ── 6. orders ────────────────────────────────────────────────────────────────
--
--  sale_channel     — online (website COD) | offline (in-store)
--  payment_status   — unpaid until an admin marks the order paid
--  invoice_id       — private file id on img.sylotea.com for COD invoice PDF
--  recorded_by      — admin who recorded an offline sale (NULL for online)
--  status_updated_by — admin who last changed status
--  customer_id      — FK guests/registered (phone identity)

CREATE TABLE `orders` (
  `id`                 int          NOT NULL AUTO_INCREMENT,
  `order_ref`          varchar(20)  NOT NULL,
  `customer_id`        int          DEFAULT NULL,
  `customer_name`      varchar(100) NOT NULL,
  `customer_phone`     varchar(20)  NOT NULL,
  `customer_email`     varchar(200) NOT NULL,
  `division`           varchar(100) NOT NULL,
  `district`           varchar(100) NOT NULL,
  `upazila`            varchar(100) NOT NULL,
  `customer_address`   text         NOT NULL,
  `order_note`         text,
  `subtotal`           int          NOT NULL,
  `delivery_charge`    int          NOT NULL,
  `total`              int          NOT NULL,
  `status`             enum('pending','confirmed','processing','shipped','delivered','cancelled')
                                    NOT NULL DEFAULT 'pending',
  `receipt_id`         varchar(200) DEFAULT NULL,
  `invoice_id`         varchar(200) DEFAULT NULL
                       COMMENT 'Private COD invoice PDF id on img.sylotea.com',
  `payment_status`     enum('unpaid','paid') NOT NULL DEFAULT 'unpaid',
  `paid_at`            datetime     DEFAULT NULL,
  `payment_note`       varchar(200) DEFAULT NULL,
  `admin_note`         text,
  `sale_channel`       enum('online','offline') NOT NULL DEFAULT 'online',
  `recorded_by`        int          DEFAULT NULL,
  `status_updated_by`  int          DEFAULT NULL,
  `created_at`         datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`         datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `orders_id`               PRIMARY KEY (`id`),
  CONSTRAINT `orders_order_ref_unique` UNIQUE (`order_ref`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_orders_status`         ON `orders` (`status`);
CREATE INDEX `idx_orders_created_at`     ON `orders` (`created_at`);
CREATE INDEX `idx_orders_customer_phone` ON `orders` (`customer_phone`);
CREATE INDEX `idx_orders_payment_status` ON `orders` (`payment_status`);
CREATE INDEX `idx_orders_sale_channel`   ON `orders` (`sale_channel`);
CREATE INDEX `idx_orders_customer_id`    ON `orders` (`customer_id`);

ALTER TABLE `orders`
  ADD CONSTRAINT `fk_orders_customer`
  FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
  ON DELETE SET NULL ON UPDATE CASCADE;


-- ── 7. order_shipments (sub-orders per store) ────────────────────────────────
-- Internal store_id never exposed on customer surfaces. Customer sees shipment_index.

CREATE TABLE `order_shipments` (
  `id`                           int NOT NULL AUTO_INCREMENT,
  `order_id`                     int NOT NULL,
  `store_id`                     int NOT NULL,
  `shipment_index`               int NOT NULL COMMENT '1-based; customer "Shipment N of M"',
  `status`                       enum('pending','confirmed','processing','shipped','delivered','cancelled')
                                              NOT NULL DEFAULT 'pending',
  `subtotal`                     int NOT NULL COMMENT 'Merchandise only',
  `delivery_charge`              int NOT NULL DEFAULT 0,
  `commission_rate_bps_snapshot` int NOT NULL DEFAULT 0,
  `commission_base`              int NOT NULL DEFAULT 0,
  `platform_share`               int NOT NULL DEFAULT 0,
  `manager_net`                  int NOT NULL DEFAULT 0,
  `sale_channel`                 enum('online','offline') NOT NULL DEFAULT 'online',
  `attempted_by`                 int DEFAULT NULL COMMENT 'Offline attempter (staff/manager)',
  `status_updated_by`            int DEFAULT NULL,
  `commission_settled_at`        datetime DEFAULT NULL COMMENT 'NULL = unsettled platform debt',
  `commission_settled_by`        int DEFAULT NULL,
  `settlement_note`              varchar(500) DEFAULT NULL,
  `created_at`                   datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`                   datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `order_shipments_id` PRIMARY KEY (`id`),
  CONSTRAINT `uq_order_shipment_index` UNIQUE (`order_id`, `shipment_index`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_shipments_order` ON `order_shipments` (`order_id`);
CREATE INDEX `idx_shipments_store_status` ON `order_shipments` (`store_id`, `status`);
CREATE INDEX `idx_shipments_settlement` ON `order_shipments` (`status`, `commission_settled_at`);

ALTER TABLE `order_shipments`
  ADD CONSTRAINT `fk_shipments_order`
  FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
  ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `order_shipments`
  ADD CONSTRAINT `fk_shipments_store`
  FOREIGN KEY (`store_id`) REFERENCES `stores` (`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `order_shipments`
  ADD CONSTRAINT `fk_shipments_attempted_by`
  FOREIGN KEY (`attempted_by`) REFERENCES `admin_users` (`id`)
  ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE `order_shipments`
  ADD CONSTRAINT `fk_shipments_settled_by`
  FOREIGN KEY (`commission_settled_by`) REFERENCES `admin_users` (`id`)
  ON DELETE RESTRICT ON UPDATE NO ACTION;


-- ── 8. order_lines ───────────────────────────────────────────────────────────
-- product_id / product_name / unit_price are snapshots at order time.

CREATE TABLE `order_lines` (
  `id`            int          NOT NULL AUTO_INCREMENT,
  `order_id`      int          NOT NULL,
  `shipment_id`   int          NOT NULL,
  `product_id`    int          NOT NULL,
  `product_name`  varchar(200) NOT NULL,
  `variant_label` varchar(50)  NOT NULL,
  `unit_price`    int          NOT NULL,
  `qty`           int          NOT NULL,
  CONSTRAINT `order_lines_id` PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_order_lines_shipment` ON `order_lines` (`shipment_id`);

ALTER TABLE `order_lines`
  ADD CONSTRAINT `order_lines_order_id_orders_id_fk`
  FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
  ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `order_lines`
  ADD CONSTRAINT `fk_order_lines_shipment`
  FOREIGN KEY (`shipment_id`) REFERENCES `order_shipments` (`id`)
  ON DELETE CASCADE ON UPDATE NO ACTION;


-- ── return_requests (per delivered shipment) ─────────────────────────────────
-- Store ownership comes from shipment.store_id (never on customer APIs).
-- Commission snapshot on shipment stays immutable; reversals live here.

CREATE TABLE `return_requests` (
  `id`                      int NOT NULL AUTO_INCREMENT,
  `order_id`                int NOT NULL,
  `shipment_id`             int NOT NULL,
  `customer_id`             int NOT NULL,
  `status`                  enum('requested','manager_approved','manager_rejected','refunded','disputed','admin_resolved')
                                         NOT NULL DEFAULT 'requested',
  `reason`                  varchar(40)  NOT NULL,
  `customer_note`           text,
  `requested_amount_bdt`    int NOT NULL COMMENT 'Merchandise only; delivery excluded',
  `approved_amount_bdt`     int DEFAULT NULL,
  `platform_share_reversed` int NOT NULL DEFAULT 0,
  `manager_net_reversed`    int NOT NULL DEFAULT 0,
  `refunded_at`             datetime DEFAULT NULL,
  `decided_by`              int DEFAULT NULL,
  `decided_at`              datetime DEFAULT NULL,
  `decision_note`           text,
  `dispute_opened_by`       enum('customer','manager','admin') DEFAULT NULL,
  `dispute_note`            text,
  `admin_resolution_note`   text,
  `created_at`              datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`              datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `return_requests_id` PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_returns_shipment` ON `return_requests` (`shipment_id`);
CREATE INDEX `idx_returns_customer_status` ON `return_requests` (`customer_id`, `status`);
CREATE INDEX `idx_returns_status` ON `return_requests` (`status`);
CREATE INDEX `idx_returns_order` ON `return_requests` (`order_id`);

ALTER TABLE `return_requests`
  ADD CONSTRAINT `fk_returns_order`
  FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
  ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `return_requests`
  ADD CONSTRAINT `fk_returns_shipment`
  FOREIGN KEY (`shipment_id`) REFERENCES `order_shipments` (`id`)
  ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `return_requests`
  ADD CONSTRAINT `fk_returns_customer`
  FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `return_requests`
  ADD CONSTRAINT `fk_returns_decided_by`
  FOREIGN KEY (`decided_by`) REFERENCES `admin_users` (`id`)
  ON DELETE RESTRICT ON UPDATE NO ACTION;


-- ── 9. role_permissions ──────────────────────────────────────────────────────
-- Seeded in 002. The app checks the same keys in src/modules/admin/permissions.ts.

CREATE TABLE `role_permissions` (
  `id`         int         NOT NULL AUTO_INCREMENT,
  `role`       enum('admin','manager','staff') NOT NULL,
  `permission` varchar(64) NOT NULL,
  CONSTRAINT `role_permissions_id` PRIMARY KEY (`id`),
  CONSTRAINT `uq_role_permission` UNIQUE (`role`, `permission`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ── 10. audit_log ────────────────────────────────────────────────────────────
-- Append-only. Triggers reject UPDATE and DELETE. The app is the only writer.

CREATE TABLE `audit_log` (
  `id`             int          NOT NULL AUTO_INCREMENT,
  `created_at`     datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `actor_id`       int          DEFAULT NULL,
  `actor_role`     varchar(32)  NOT NULL,
  `actor_username` varchar(50)  NOT NULL,
  `action`         varchar(64)  NOT NULL,
  `entity_type`    varchar(64)  NOT NULL,
  `entity_id`      varchar(64)  DEFAULT NULL,
  `old_values`     json         DEFAULT NULL,
  `new_values`     json         DEFAULT NULL,
  `ip_address`     varchar(64)  DEFAULT NULL,
  `user_agent`     varchar(255) DEFAULT NULL,
  `status`         enum('success','failed','denied') NOT NULL,
  CONSTRAINT `audit_log_id` PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_audit_created` ON `audit_log` (`created_at`);
CREATE INDEX `idx_audit_entity`  ON `audit_log` (`entity_type`, `entity_id`);
CREATE INDEX `idx_audit_actor`   ON `audit_log` (`actor_id`);

CREATE TRIGGER `audit_log_no_update`
BEFORE UPDATE ON `audit_log`
FOR EACH ROW
SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_log is append-only';

CREATE TRIGGER `audit_log_no_delete`
BEFORE DELETE ON `audit_log`
FOR EACH ROW
SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_log is append-only';

