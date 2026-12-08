CREATE TABLE homepage_section_configs (
    section_type ENUM('FEATURED','DEALS','FESTIVE_DEALS','NEW_ARRIVALS','BESTSELLERS','TRENDING') NOT NULL,
    display_title VARCHAR(150),
    display_subtitle VARCHAR(255),
    start_at DATETIME NULL,
    end_at DATETIME NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (section_type)
) ENGINE=InnoDB;
