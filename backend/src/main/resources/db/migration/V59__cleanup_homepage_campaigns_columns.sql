ALTER TABLE homepage_campaigns
    DROP COLUMN subtitle,
    DROP COLUMN badge_text,
    DROP COLUMN start_at,
    DROP COLUMN end_at;

ALTER TABLE homepage_campaign_cards
    DROP COLUMN link_type,
    DROP COLUMN link_value;
