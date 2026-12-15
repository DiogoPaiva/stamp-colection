ALTER TABLE issue
    ADD COLUMN title_pt VARCHAR(240) NULL AFTER title;

ALTER TABLE stamp
    ADD COLUMN catalogue_name_pt VARCHAR(200) NULL AFTER catalogue_name;
