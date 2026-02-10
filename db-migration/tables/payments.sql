CREATE TABLE payments (
    id          SERIAL PRIMARY KEY,
    payment_type VARCHAR(50) NOT NULL DEFAULT 'REGISTRATION', 
    registration VARCHAR,
    registration_id INTEGER NOT NULL,     
    member VARCHAR,             
    phone VARCHAR(15) NOT NULL,
    amount NUMERIC NOT NULL, 
    checkout_request_id VARCHAR(50),
    mpesa_reference VARCHAR(50),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    failure_desc TEXT,
    source TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    synced_to_erp BOOLEAN DEFAULT FALSE,
    last_synced_at TIMESTAMP DEFAULT NOW()
);

-- EDITS
ALTER TABLE payments ADD COLUMN member_code VARCHAR(50);
ALTER TABLE payments RENAME COLUMN member TO member_id;
ALTER TABLE payments ALTER COLUMN registration_id DROP NOT NULL;
CREATE INDEX idx_payments_member_id ON payments(member_id);


-- Indexes for payments
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_phone ON payments(phone);
CREATE INDEX idx_payments_registration ON payments(registration);
CREATE INDEX idx_payments_synced_to_erp ON payments(synced_to_erp);
CREATE INDEX idx_payments_status_checkout ON payments(status, checkout_request_id);

-- payments.member → members.member_code
ALTER TABLE payments ADD CONSTRAINT payments_member_fkey FOREIGN KEY (member)
REFERENCES members(member_code);

-- payments.registration → registrations.phone
ALTER TABLE payments ADD CONSTRAINT payments_registration_fkey FOREIGN KEY (registration)
REFERENCES registrations(phone);

-- Change registration_id from Varchar to int IF NOT EXISTING

ALTER TABLE payments
ADD COLUMN registration_id INTEGER;

-- Set ID where Phones Match
UPDATE payments p
SET registration_id = r.id
FROM registrations r
WHERE p.phone = r.phone;

-- Set Registrion ID to not null
ALTER TABLE payments
ALTER COLUMN registration_id SET NOT NULL;

-- Restrict payment's registration_id to reflect registration(id)
ALTER TABLE payments
ADD CONSTRAINT fk_payments_registration
FOREIGN KEY (registration_id)
REFERENCES registrations(id)
ON DELETE RESTRICT;

-- UNIQUE CHECKOUT REQUEST ID
ALTER TABLE payments
ADD CONSTRAINT uniq_checkout_request
UNIQUE (checkout_request_id);

ALTER TABLE payments
ADD CONSTRAINT uniq_mpesa_reference
UNIQUE (mpesa_reference);


DROP TRIGGER trg_sync_registration_payment ON payments;
DROP FUNCTION sync_registration_payment_status();




