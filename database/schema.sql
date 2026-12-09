-- ============================================================
-- PROJECT: WireTransfer
--
-- ORIGINAL AUTHOR: Vincent Agber
-- GITHUB: https://github.com/vincentagber
-- REPOSITORY: https://github.com/vincentagber/wiretransfer
--
-- COPYRIGHT: © 2026 Vincent Agber
-- ALL RIGHTS RESERVED.
--
-- This software is the intellectual property of Vincent Agber.
--
-- Unauthorized reproduction, redistribution, or modification
-- of this software is prohibited except as expressly permitted
-- by the applicable licence or written authorization.
--
-- For licensing and modification permissions, contact:
-- vincentagber74@gmail.com
--
-- ============================================================
--
-- MySQL schema for WireTransfer (cPanel / MySQL 8.0+)
-- Run this in your cPanel MySQL database or phpMyAdmin

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS subscriptions (
  user_id VARCHAR(64) PRIMARY KEY,
  bachs_customer_id VARCHAR(255),
  bachs_subscription_id VARCHAR(255) NOT NULL UNIQUE,
  bachs_product_id VARCHAR(255) NOT NULL,
  status VARCHAR(50) NOT NULL,
  current_period_end TIMESTAMP NULL,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
  event_created_at TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS billing_webhook_events (
  event_id VARCHAR(255) PRIMARY KEY,
  event_type VARCHAR(100) NOT NULL,
  event_created_at TIMESTAMP NOT NULL,
  processed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transfers (
  id VARCHAR(64) PRIMARY KEY,
  owner_id VARCHAR(64) NULL,
  upload_token_hash VARCHAR(255),
  status ENUM('uploading', 'complete', 'expired') NOT NULL DEFAULT 'uploading',
  expires_in VARCHAR(20) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  total_size BIGINT NOT NULL CHECK (total_size >= 0),
  file_count INT NOT NULL CHECK (file_count > 0),
  password_hash VARCHAR(255),
  download_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (owner_id IS NOT NULL OR upload_token_hash IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS transfer_files (
  id VARCHAR(64) PRIMARY KEY,
  transfer_id VARCHAR(64) NOT NULL,
  object_key VARCHAR(512) NOT NULL UNIQUE,
  multipart_upload_id VARCHAR(255),
  name VARCHAR(255) NOT NULL,
  size BIGINT NOT NULL CHECK (size >= 0),
  content_type VARCHAR(255) NOT NULL,
  status ENUM('uploading', 'complete') NOT NULL DEFAULT 'uploading',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (transfer_id) REFERENCES transfers(id) ON DELETE CASCADE
);

CREATE INDEX transfers_expiry_idx ON transfers (expires_at);
CREATE INDEX transfers_owner_idx ON transfers (owner_id);
CREATE INDEX transfer_files_transfer_idx ON transfer_files (transfer_id);
CREATE INDEX sessions_user_idx ON sessions (user_id);
CREATE INDEX sessions_expires_idx ON sessions (expires_at);
