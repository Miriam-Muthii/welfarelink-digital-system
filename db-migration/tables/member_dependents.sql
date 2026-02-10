CREATE TABLE member_dependents (
    id BIGSERIAL PRIMARY KEY,
    dependent_code VARCHAR(50) NOT NULL UNIQUE,
    member_id BIGINT REFERENCES members(id) ON DELETE CASCADE,
    member_code VARCHAR(50) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    relationship VARCHAR(50) NOT NULL,
    dob DATE,
    national_id VARCHAR(20),
    gender VARCHAR(10),
    is_active BOOLEAN DEFAULT TRUE,
    updated_via VARCHAR CHECK (updated_via IN ('USSD','ERP','ADMIN')) DEFAULT 'USSD',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP
);


CREATE INDEX idx_dependents_member_active
ON member_dependents (member_id, is_active);

-- Optional admin/reporting
CREATE INDEX idx_dependents_full_name
ON member_dependents (full_name);

CREATE INDEX idx_dependents_relationship
ON member_dependents (relationship);
