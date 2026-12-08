CREATE TABLE shade_presets (
    id BIGINT NOT NULL AUTO_INCREMENT,
    category_tag VARCHAR(30) NOT NULL,
    shade_name VARCHAR(100) NOT NULL,
    hex_code VARCHAR(7) NOT NULL,
    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    PRIMARY KEY (id),
    CONSTRAINT uk_shade_name_cat UNIQUE (category_tag, shade_name),
    INDEX idx_shade_presets_tag_active (category_tag, is_active, display_order)
) ENGINE=InnoDB;
