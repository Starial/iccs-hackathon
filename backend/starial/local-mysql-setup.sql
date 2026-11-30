-- ─────────────────────────────────────────────────────────────────────────────
-- Local MySQL setup for Starial admin backend (development only)
-- Run once:  /usr/local/mysql/bin/mysql -u root -p < local-mysql-setup.sql
-- ─────────────────────────────────────────────────────────────────────────────

CREATE DATABASE IF NOT EXISTS starial_local
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'starial_local'@'localhost' IDENTIFIED BY 'starial_local_pass';
GRANT ALL PRIVILEGES ON starial_local.* TO 'starial_local'@'localhost';
FLUSH PRIVILEGES;

USE starial_local;

-- The 8 JPA tables (categories, orders, order_items, payment_requests,
-- products, product_data, product_variants, venders) are created by the
-- backend automatically on first start. These two are used by raw SQL only,
-- so they are created here.

CREATE TABLE IF NOT EXISTS users (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  username       VARCHAR(255) NULL,
  password       VARCHAR(255) NULL,
  email          VARCHAR(255) NULL,
  mobile         VARCHAR(32)  NULL,
  company        VARCHAR(255) NULL,
  address        TEXT         NULL,
  country_code   INT          NULL,
  bonus_type     VARCHAR(64)  NULL,
  cash_received  DECIMAL(15,2) DEFAULT 0.00,
  active         TINYINT      DEFAULT 1,
  status         TINYINT      DEFAULT 0,
  created_on     BIGINT       NULL,
  created_at     DATETIME     NULL,
  web_fcm        TEXT         NULL,
  fcm_id         TEXT         NULL,
  refresh_token  VARCHAR(64)  NULL,
  type           VARCHAR(32)  NULL,
  INDEX idx_users_email (email)
);

CREATE TABLE IF NOT EXISTS seller_data (
  id                      INT AUTO_INCREMENT PRIMARY KEY,
  user_id                 INT          NOT NULL,
  slug                    VARCHAR(255) NULL,
  category_ids            TEXT         NULL,
  serviceable_zipcodes    TEXT         NULL,
  serviceable_cities      TEXT         NULL,
  store_name              VARCHAR(255) NULL,
  store_description       TEXT         NULL,
  logo                    TEXT         NULL,
  store_url               TEXT         NULL,
  no_of_ratings           INT          DEFAULT 0,
  rating                  DECIMAL(4,2) DEFAULT 0.00,
  bank_name               VARCHAR(255) NULL,
  bank_code               VARCHAR(255) NULL,
  account_name            VARCHAR(255) NULL,
  account_number          VARCHAR(255) NULL,
  national_identity_card  TEXT         NULL,
  address_proof           TEXT         NULL,
  authorized_signature    TEXT         NULL,
  pan_number              VARCHAR(64)  NULL,
  tax_name                VARCHAR(255) NULL,
  tax_number              VARCHAR(255) NULL,
  permissions             TEXT         NULL,
  commission              DECIMAL(10,2) DEFAULT 0.00,
  status                  TINYINT      DEFAULT 1,
  seo_page_title          TEXT         NULL,
  seo_meta_keywords       TEXT         NULL,
  seo_meta_description    TEXT         NULL,
  seo_og_image            TEXT         NULL,
  date_added              DATETIME     NULL,
  INDEX idx_seller_user (user_id)
);
