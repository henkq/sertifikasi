-- =====================================================================
-- Sertika — Monitoring Sertifikasi Keahlian & SK Organ Pengelola Unit
-- Skema Database MySQL 5.7+ / 8.0+ / MariaDB 10.3+
-- Charset: utf8mb4 / utf8mb4_unicode_ci
-- =====================================================================

SET NAMES utf8mb4;
SET time_zone = '+07:00';
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `sertika_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE `sertika_db`;

-- ---------------------------------------------------------------------
-- 1. Pengguna Aplikasi (Admin / Pengelola Sertifikasi)
-- Catatan: Tabel dikosongkan; admin pertama dibuat lewat halaman
-- /auth/setup saat aplikasi pertama kali diakses (password di-hash bcrypt).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(190) NOT NULL,
  `full_name` VARCHAR(150) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('admin','viewer') NOT NULL DEFAULT 'admin',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2. Unit Kerja
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `units` (
  `id` VARCHAR(80) NOT NULL,
  `code` VARCHAR(20) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `head_name` VARCHAR(150) NOT NULL DEFAULT '—',
  `location` VARCHAR(255) NOT NULL DEFAULT '—',
  `unit_group` VARCHAR(80) NOT NULL DEFAULT 'Lainnya',
  `unit_function` VARCHAR(150) DEFAULT NULL,
  `unit_description` VARCHAR(255) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_units_code` (`code`),
  KEY `idx_units_group` (`unit_group`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3. Master Skema Sertifikasi
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `certification_schemes` (
  `id` VARCHAR(80) NOT NULL,
  `code` VARCHAR(30) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `category` VARCHAR(80) NOT NULL DEFAULT 'Manajemen Risiko',
  `default_issuer` VARCHAR(150) NOT NULL,
  `validity_months` SMALLINT UNSIGNED NOT NULL DEFAULT 36,
  `regulatory_basis` VARCHAR(255) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_schemes_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4. Data Karyawan (Deduplicated dari Dakar Nov26)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `employees` (
  `id` VARCHAR(80) NOT NULL,
  `nip` VARCHAR(40) NOT NULL,
  `name` VARCHAR(180) NOT NULL,
  `position` VARCHAR(200) NOT NULL DEFAULT '—',
  `grade` VARCHAR(30) NOT NULL DEFAULT '—',
  `level` VARCHAR(50) DEFAULT NULL,
  `job_title` VARCHAR(180) DEFAULT NULL,
  `job_function` VARCHAR(100) DEFAULT NULL,
  `job_group` VARCHAR(100) DEFAULT NULL,
  `section` VARCHAR(180) DEFAULT NULL,
  `department` VARCHAR(180) DEFAULT NULL,
  `unit_id` VARCHAR(80) NOT NULL,
  `unit_group` VARCHAR(80) DEFAULT NULL,
  `unit_function` VARCHAR(150) DEFAULT NULL,
  `unit_description` VARCHAR(255) DEFAULT NULL,
  `birth_date` VARCHAR(40) DEFAULT NULL,
  `hire_date` VARCHAR(40) DEFAULT NULL,
  `gender` VARCHAR(30) DEFAULT NULL,
  `generation` VARCHAR(60) DEFAULT NULL,
  `religion` VARCHAR(50) DEFAULT NULL,
  `education` VARCHAR(100) DEFAULT NULL,
  `recruitment_program` VARCHAR(120) DEFAULT NULL,
  `email` VARCHAR(190) NOT NULL DEFAULT '',
  `phone` VARCHAR(50) NOT NULL DEFAULT '',
  `employment_status` VARCHAR(60) NOT NULL DEFAULT 'PKWTT',
  `avatar_path` VARCHAR(255) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_employees_nip` (`nip`),
  KEY `idx_employees_unit` (`unit_id`),
  KEY `idx_employees_grade` (`grade`),
  KEY `idx_employees_status` (`employment_status`),
  KEY `idx_employees_name` (`name`),
  CONSTRAINT `fk_employees_unit`
    FOREIGN KEY (`unit_id`) REFERENCES `units` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 5. Jabatan Rangkap Karyawan (14 baris status "Rangkap" dari Dakar Nov26)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `employee_concurrent_positions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_id` VARCHAR(80) NOT NULL,
  `position` VARCHAR(200) NOT NULL,
  `unit_name` VARCHAR(200) NOT NULL,
  `department` VARCHAR(180) NOT NULL DEFAULT '—',
  `section` VARCHAR(180) DEFAULT NULL,
  `grade` VARCHAR(30) NOT NULL DEFAULT '—',
  `level` VARCHAR(50) NOT NULL DEFAULT '—',
  PRIMARY KEY (`id`),
  KEY `idx_concurrent_emp` (`employee_id`),
  CONSTRAINT `fk_concurrent_emp`
    FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 6. Lampiran Dokumen (Sertifikat & SK Organ)
-- File fisik disimpan di luar webroot / terproteksi .htaccess pada /uploads/
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `attachments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `stored_name` VARCHAR(180) NOT NULL,
  `original_name` VARCHAR(255) NOT NULL,
  `mime_type` VARCHAR(100) NOT NULL,
  `size_bytes` INT UNSIGNED NOT NULL,
  `uploaded_at` DATE NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_attachments_stored` (`stored_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 7. Data Sertifikasi Karyawan
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `certifications` (
  `id` VARCHAR(120) NOT NULL,
  `employee_id` VARCHAR(80) NOT NULL,
  `scheme_id` VARCHAR(80) NOT NULL,
  `certificate_number` VARCHAR(120) NOT NULL DEFAULT '—',
  `issuer` VARCHAR(180) NOT NULL,
  `issue_date` DATE NOT NULL,
  `expiry_date` DATE NOT NULL,
  `level` VARCHAR(80) DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `attachment_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_cert_employee` (`employee_id`),
  KEY `idx_cert_scheme` (`scheme_id`),
  KEY `idx_cert_expiry` (`expiry_date`),
  CONSTRAINT `fk_cert_employee`
    FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT `fk_cert_scheme`
    FOREIGN KEY (`scheme_id`) REFERENCES `certification_schemes` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_cert_attachment`
    FOREIGN KEY (`attachment_id`) REFERENCES `attachments` (`id`)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 8. Riwayat Perpanjangan Sertifikat
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `certification_renewals` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `certification_id` VARCHAR(120) NOT NULL,
  `renewed_at` DATE NOT NULL,
  `previous_expiry` DATE NOT NULL,
  `new_expiry` DATE NOT NULL,
  `certificate_number` VARCHAR(120) NOT NULL,
  `note` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_renewal_cert` (`certification_id`),
  CONSTRAINT `fk_renewal_cert`
    FOREIGN KEY (`certification_id`) REFERENCES `certifications` (`id`)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 9. Master Organ Templates & Struktur Jabatan (dari Master organ.csv)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `master_organ_templates` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(180) NOT NULL,
  `sort_order` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_organ_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `master_organ_roles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `template_id` INT UNSIGNED NOT NULL,
  `role_title` VARCHAR(180) NOT NULL,
  `note` VARCHAR(255) NOT NULL DEFAULT '',
  `allow_multiple` TINYINT(1) NOT NULL DEFAULT 0,
  `is_unit_head` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_template_role` (`template_id`, `role_title`),
  CONSTRAINT `fk_role_template`
    FOREIGN KEY (`template_id`) REFERENCES `master_organ_templates` (`id`)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 10. SK Organ Pengelola Unit & Anggota Susunan Organ
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `sk_decrees` (
  `id` VARCHAR(80) NOT NULL,
  `sk_number` VARCHAR(120) NOT NULL,
  `organ_name` VARCHAR(200) NOT NULL,
  `organ_type` VARCHAR(180) DEFAULT NULL,
  `unit_id` VARCHAR(80) NOT NULL,
  `issued_by` VARCHAR(180) NOT NULL,
  `issue_date` DATE NOT NULL,
  `expiry_date` DATE NOT NULL,
  `legal_basis` VARCHAR(255) NOT NULL DEFAULT '',
  `description` TEXT DEFAULT NULL,
  `attachment_id` INT UNSIGNED DEFAULT NULL,
  `last_updated` DATE NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sk_number` (`sk_number`),
  KEY `idx_sk_unit` (`unit_id`),
  KEY `idx_sk_expiry` (`expiry_date`),
  CONSTRAINT `fk_sk_unit`
    FOREIGN KEY (`unit_id`) REFERENCES `units` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_sk_attachment`
    FOREIGN KEY (`attachment_id`) REFERENCES `attachments` (`id`)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sk_members` (
  `id` VARCHAR(80) NOT NULL,
  `sk_id` VARCHAR(80) NOT NULL,
  `role_title` VARCHAR(180) NOT NULL,
  `employee_id` VARCHAR(80) NOT NULL,
  `required_scheme_id` VARCHAR(80) DEFAULT NULL,
  `appointed_note` VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sk_member_role` (`sk_id`, `role_title`, `employee_id`),
  KEY `idx_sk_members_emp` (`employee_id`),
  KEY `idx_sk_members_scheme` (`required_scheme_id`),
  CONSTRAINT `fk_sk_member_decree`
    FOREIGN KEY (`sk_id`) REFERENCES `sk_decrees` (`id`)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT `fk_sk_member_emp`
    FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_sk_member_scheme`
    FOREIGN KEY (`required_scheme_id`) REFERENCES `certification_schemes` (`id`)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
