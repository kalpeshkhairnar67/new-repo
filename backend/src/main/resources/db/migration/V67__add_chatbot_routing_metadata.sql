ALTER TABLE chatbot_interactions
    ADD COLUMN action VARCHAR(50) NULL AFTER detected_intent,
    ADD COLUMN confidence DECIMAL(5,4) NULL AFTER action;
