CREATE TABLE homepage_campaign_card_products (
 id BIGINT NOT NULL AUTO_INCREMENT,
 campaign_card_id BIGINT NOT NULL,
 product_id BIGINT NOT NULL,
 display_order INT NOT NULL DEFAULT 0,
 PRIMARY KEY(id),
 UNIQUE KEY uk_campaign_card_product(campaign_card_id,product_id),
 CONSTRAINT fk_card_products_card FOREIGN KEY(campaign_card_id) REFERENCES homepage_campaign_cards(id) ON DELETE CASCADE,
 CONSTRAINT fk_card_products_product FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
