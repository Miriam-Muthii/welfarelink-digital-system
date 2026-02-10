CREATE TABLE member_next_of_kin (
    id BIGSERIAL PRIMARY KEY,
    kin_code VARCHAR(50) NOT NULL UNIQUE,
    member_id BIGINT REFERENCES members(id) ON DELETE CASCADE,
    member_code VARCHAR(50) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(15) NOT NULL,
    national_id VARCHAR(20) NOT NULL,
    updated_via VARCHAR CHECK (updated_via IN ('USSD','ERP','ADMIN')) DEFAULT 'USSD',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP
);

CREATE INDEX idx_next_kin_member ON member_next_of_kin(member_id);
CREATE INDEX idx_mnok_member_code ON member_next_of_kin(member_code);
CREATE INDEX idx_nok_updated_via ON member_next_of_kin(updated_via);

