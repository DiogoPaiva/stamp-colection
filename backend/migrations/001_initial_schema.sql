-- Esquema inicial. Requer MariaDB 10.2+ (JSON) e InnoDB.
-- O ambiente de desenvolvimento recomendado usa uma versão LTS suportada.

CREATE TABLE territory (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    code VARCHAR(64) NOT NULL,
    canonical_name VARCHAR(200) NOT NULL,
    notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_territory_code (code),
    KEY idx_territory_name (canonical_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE postal_administration (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(200) NOT NULL,
    start_year SMALLINT UNSIGNED NULL,
    end_year SMALLINT UNSIGNED NULL,
    notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_postal_administration_code (code),
    CONSTRAINT chk_postal_administration_years
        CHECK (end_year IS NULL OR start_year IS NULL OR end_year >= start_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE administration_territory (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    postal_administration_id BIGINT UNSIGNED NOT NULL,
    territory_id BIGINT UNSIGNED NOT NULL,
    start_year SMALLINT UNSIGNED NULL,
    end_year SMALLINT UNSIGNED NULL,
    relationship_notes TEXT NULL,
    PRIMARY KEY (id),
    KEY idx_admin_territory_territory (territory_id),
    CONSTRAINT chk_admin_territory_years
        CHECK (end_year IS NULL OR start_year IS NULL OR end_year >= start_year),
    CONSTRAINT fk_admin_territory_administration
        FOREIGN KEY (postal_administration_id) REFERENCES postal_administration (id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_admin_territory_territory
        FOREIGN KEY (territory_id) REFERENCES territory (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE issue (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    postal_administration_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(240) NOT NULL,
    title_pt VARCHAR(240) NULL,
    issue_year SMALLINT UNSIGNED NULL,
    issue_date DATE NULL,
    purpose VARCHAR(240) NULL,
    historical_notes TEXT NULL,
    design_notes TEXT NULL,
    record_status ENUM('draft', 'reviewed', 'published') NOT NULL DEFAULT 'draft',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_issue_year (issue_year),
    KEY idx_issue_administration_year (postal_administration_id, issue_year),
    FULLTEXT KEY ft_issue_title_notes (title, historical_notes, design_notes),
    CONSTRAINT fk_issue_administration
        FOREIGN KEY (postal_administration_id) REFERENCES postal_administration (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Liga explícita para filtrar uma emissão por território sem inferir a
-- localização apenas a partir da administração postal.
CREATE TABLE issue_territory (
    issue_id BIGINT UNSIGNED NOT NULL,
    territory_id BIGINT UNSIGNED NOT NULL,
    relationship_notes TEXT NULL,
    PRIMARY KEY (issue_id, territory_id),
    KEY idx_issue_territory_territory (territory_id),
    CONSTRAINT fk_issue_territory_issue
        FOREIGN KEY (issue_id) REFERENCES issue (id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_issue_territory_territory
        FOREIGN KEY (territory_id) REFERENCES territory (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE stamp (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    issue_id BIGINT UNSIGNED NOT NULL,
    sequence_no SMALLINT UNSIGNED NOT NULL,
    catalogue_name VARCHAR(200) NULL,
    catalogue_name_pt VARCHAR(200) NULL,
    denomination DECIMAL(12,4) NULL,
    currency_code CHAR(3) NULL,
    face_text VARCHAR(100) NULL,
    catalogue_value DECIMAL(12,2) NULL,
    catalogue_value_source VARCHAR(100) NULL,
    catalogue_value_year SMALLINT UNSIGNED NULL,
    collector_value DECIMAL(12,2) NULL,
    collector_value_source VARCHAR(100) NULL,
    collector_value_year SMALLINT UNSIGNED NULL,
    surcharge DECIMAL(12,4) NULL,
    colour_description VARCHAR(200) NULL,
    printing_process VARCHAR(160) NULL,
    perforation VARCHAR(100) NULL,
    width_mm DECIMAL(7,2) NULL,
    height_mm DECIMAL(7,2) NULL,
    designer VARCHAR(200) NULL,
    engraver VARCHAR(200) NULL,
    printer VARCHAR(200) NULL,
    quantity_issued BIGINT UNSIGNED NULL,
    technical_notes TEXT NULL,
    record_status ENUM('draft', 'reviewed', 'published') NOT NULL DEFAULT 'draft',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_stamp_issue_sequence (issue_id, sequence_no),
    KEY idx_stamp_denomination_currency (denomination, currency_code),
    FULLTEXT KEY ft_stamp_description (catalogue_name, colour_description, technical_notes),
    CONSTRAINT fk_stamp_issue
        FOREIGN KEY (issue_id) REFERENCES issue (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE catalog_reference (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(200) NOT NULL,
    publisher VARCHAR(200) NULL,
    edition VARCHAR(100) NULL,
    publication_year SMALLINT UNSIGNED NULL,
    isbn VARCHAR(32) NULL,
    url VARCHAR(1000) NULL,
    notes TEXT NULL,
    PRIMARY KEY (id),
    KEY idx_catalog_reference_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE stamp_catalog_reference (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    stamp_id BIGINT UNSIGNED NOT NULL,
    catalog_reference_id BIGINT UNSIGNED NOT NULL,
    catalogue_number VARCHAR(100) NOT NULL,
    page_reference VARCHAR(100) NULL,
    notes TEXT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_stamp_reference_number (stamp_id, catalog_reference_id, catalogue_number),
    KEY idx_stamp_reference_catalogue_number (catalog_reference_id, catalogue_number),
    CONSTRAINT fk_stamp_catalog_reference_stamp
        FOREIGN KEY (stamp_id) REFERENCES stamp (id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_stamp_catalog_reference_catalogue
        FOREIGN KEY (catalog_reference_id) REFERENCES catalog_reference (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE data_source (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    source_type ENUM('institution', 'catalogue', 'publication', 'website', 'personal') NOT NULL,
    title VARCHAR(300) NOT NULL,
    organisation VARCHAR(200) NULL,
    url VARCHAR(1000) NULL,
    publication_date DATE NULL,
    accessed_at DATETIME NULL,
    licence_name VARCHAR(200) NULL,
    licence_url VARCHAR(1000) NULL,
    usage_notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_source_title (title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE issue_source (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    issue_id BIGINT UNSIGNED NOT NULL,
    source_id BIGINT UNSIGNED NOT NULL,
    fields_supported VARCHAR(500) NULL,
    source_locator VARCHAR(500) NULL,
    observed_value TEXT NULL,
    verification_status ENUM('unreviewed', 'verified', 'disputed') NOT NULL DEFAULT 'unreviewed',
    verified_at DATETIME NULL,
    PRIMARY KEY (id),
    KEY idx_issue_source_pair (issue_id, source_id),
    CONSTRAINT fk_issue_source_issue
        FOREIGN KEY (issue_id) REFERENCES issue (id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_issue_source_source
        FOREIGN KEY (source_id) REFERENCES data_source (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE stamp_source (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    stamp_id BIGINT UNSIGNED NOT NULL,
    source_id BIGINT UNSIGNED NOT NULL,
    fields_supported VARCHAR(500) NULL,
    source_locator VARCHAR(500) NULL,
    observed_value TEXT NULL,
    verification_status ENUM('unreviewed', 'verified', 'disputed') NOT NULL DEFAULT 'unreviewed',
    verified_at DATETIME NULL,
    PRIMARY KEY (id),
    KEY idx_stamp_source_pair (stamp_id, source_id),
    CONSTRAINT fk_stamp_source_stamp
        FOREIGN KEY (stamp_id) REFERENCES stamp (id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_stamp_source_source
        FOREIGN KEY (source_id) REFERENCES data_source (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE image (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    stamp_id BIGINT UNSIGNED NOT NULL,
    source_id BIGINT UNSIGNED NULL,
    storage_path VARCHAR(500) NOT NULL,
    image_role ENUM('thumbnail', 'full') NOT NULL,
    alt_text VARCHAR(300) NULL,
    sha256 CHAR(64) NULL,
    rights_status ENUM('unknown', 'permission_granted', 'licensed', 'public_domain', 'restricted')
        NOT NULL DEFAULT 'unknown',
    attribution TEXT NULL,
    rights_notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_image_storage_path (storage_path),
    KEY idx_image_stamp_role (stamp_id, image_role),
    CONSTRAINT fk_image_stamp
        FOREIGN KEY (stamp_id) REFERENCES stamp (id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_image_source
        FOREIGN KEY (source_id) REFERENCES data_source (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE collection_entry (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    stamp_id BIGINT UNSIGNED NOT NULL,
    entry_status ENUM('owned', 'wanted') NOT NULL,
    quantity SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    item_condition VARCHAR(100) NULL,
    acquired_on DATE NULL,
    notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_collection_stamp_status (stamp_id, entry_status),
    CONSTRAINT chk_collection_quantity CHECK (quantity >= 1),
    CONSTRAINT fk_collection_stamp
        FOREIGN KEY (stamp_id) REFERENCES stamp (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE import_batch (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    source_id BIGINT UNSIGNED NOT NULL,
    started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    finished_at DATETIME NULL,
    batch_status ENUM('pending', 'reviewed', 'applied', 'rejected', 'failed') NOT NULL DEFAULT 'pending',
    summary TEXT NULL,
    PRIMARY KEY (id),
    KEY idx_import_batch_status_started (batch_status, started_at),
    CONSTRAINT fk_import_batch_source
        FOREIGN KEY (source_id) REFERENCES data_source (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE import_record (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    import_batch_id BIGINT UNSIGNED NOT NULL,
    external_identifier VARCHAR(300) NULL,
    raw_payload LONGTEXT NOT NULL,
    target_issue_id BIGINT UNSIGNED NULL,
    target_stamp_id BIGINT UNSIGNED NULL,
    validation_status ENUM('pending', 'valid', 'invalid', 'applied', 'rejected') NOT NULL DEFAULT 'pending',
    validation_messages TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_import_record_batch_status (import_batch_id, validation_status),
    CONSTRAINT fk_import_record_batch
        FOREIGN KEY (import_batch_id) REFERENCES import_batch (id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_import_record_issue
        FOREIGN KEY (target_issue_id) REFERENCES issue (id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_import_record_stamp
        FOREIGN KEY (target_stamp_id) REFERENCES stamp (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
