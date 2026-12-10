-- Dados filatélicos adicionais e referências idempotentes para importações.
ALTER TABLE stamp
    ADD COLUMN currency_text VARCHAR(100) NULL AFTER currency_code;

ALTER TABLE issue_source
    ADD UNIQUE KEY uq_issue_source_locator (source_id, source_locator);

ALTER TABLE stamp_source
    ADD UNIQUE KEY uq_stamp_source_locator (source_id, source_locator);

CREATE TABLE stamp_catalogue_valuation (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    stamp_id BIGINT UNSIGNED NOT NULL,
    catalog_reference_id BIGINT UNSIGNED NOT NULL,
    condition_code VARCHAR(32) NOT NULL,
    value_amount DECIMAL(12,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'EUR',
    valuation_date DATE NULL,
    source_id BIGINT UNSIGNED NULL,
    source_locator VARCHAR(500) NULL,
    notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_stamp_valuation_stamp_condition (stamp_id, condition_code),
    CONSTRAINT fk_stamp_valuation_stamp FOREIGN KEY (stamp_id) REFERENCES stamp (id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_stamp_valuation_catalog FOREIGN KEY (catalog_reference_id) REFERENCES catalog_reference (id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_stamp_valuation_source FOREIGN KEY (source_id) REFERENCES data_source (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
