ALTER TABLE stamp
    ADD COLUMN catalogue_value DECIMAL(12,2) NULL AFTER face_text,
    ADD COLUMN catalogue_value_source VARCHAR(100) NULL AFTER catalogue_value,
    ADD COLUMN catalogue_value_year SMALLINT UNSIGNED NULL AFTER catalogue_value_source,
    ADD COLUMN collector_value DECIMAL(12,2) NULL AFTER catalogue_value_year,
    ADD COLUMN collector_value_source VARCHAR(100) NULL AFTER collector_value,
    ADD COLUMN collector_value_year SMALLINT UNSIGNED NULL AFTER collector_value_source;
