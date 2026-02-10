CREATE TABLE registrations (
    id                  SERIAL PRIMARY KEY,
    full_name          VARCHAR(255) NOT NULL,
    national_id        VARCHAR(20) NOT NULL,
    phone              VARCHAR NOT NULL,
    package            VARCHAR(255) NOT NULL,
    category           VARCHAR(255) NOT NULL,
    payment_frequency  VARCHAR(50) NOT NULL,
    agent_code         VARCHAR(50),
    payment_status     VARCHAR(20) NOT NULL DEFAULT 'UNPAID',
    registration_date  TIMESTAMP DEFAULT NOW(),
    member_code        VARCHAR,
    synced_to_erp      BOOLEAN DEFAULT FALSE,
    last_synced_at     TIMESTAMP DEFAULT NOW(),
    updated_at         TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_registrations_phone ON registrations(phone);
CREATE INDEX idx_registrations_status ON registrations(payment_status);
CREATE INDEX idx_registrations_synced_to_erp ON registrations(synced_to_erp);

-- Unique Constraints
ALTER TABLE registrations ADD CONSTRAINT unique_national_id UNIQUE(national_id);
ALTER TABLE registrations ADD CONSTRAINT unique_phone UNIQUE(phone);
ALTER TABLE registrations ADD CONSTRAINT unique_phone_national_id UNIQUE(phone, national_id);


-- Foreign Key member code
ALTER TABLE registrations
ADD CONSTRAINT registrations_member_code_fkey
FOREIGN KEY (member_code) REFERENCES members(member_code);
