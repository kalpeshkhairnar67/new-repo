CREATE TABLE razorpay_webhook_events (

    id BIGINT NOT NULL AUTO_INCREMENT,

    event_key VARCHAR(128) NOT NULL,

    razorpay_event_id VARCHAR(100) NULL,

    event_type VARCHAR(100) NOT NULL,

    payload_sha256 CHAR(64) NOT NULL,

    processing_status VARCHAR(20) NOT NULL DEFAULT 'RECEIVED',

    failure_reason VARCHAR(500),

    received_at DATETIME(6) NOT NULL,

    processed_at DATETIME(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_razorpay_webhook_event_key
        UNIQUE (event_key),

    CONSTRAINT uk_razorpay_webhook_provider_id
        UNIQUE (razorpay_event_id),

    INDEX idx_razorpay_webhook_status
        (processing_status),

    INDEX idx_razorpay_webhook_event_type
        (event_type),

    CONSTRAINT chk_razorpay_webhook_status
        CHECK (
            processing_status IN (
                'RECEIVED',
                'PROCESSED',
                'FAILED'
            )
        )

) ENGINE=InnoDB;