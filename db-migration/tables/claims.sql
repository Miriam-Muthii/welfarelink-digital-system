CREATE TABLE claims (
    id BIGSERIAL PRIMARY KEY,
    claim_code VARCHAR UNIQUE NOT NULL,
    member_id BIGINT REFERENCES members(id),
    claim_type VARCHAR CHECK (claim_type IN ('AFYA_YETU','LAST_EXPENSE')),
    claim_amount NUMERIC(12,2) NOT NULL,
    service_provider VARCHAR NOT NULL,
    provider_contact VARCHAR NOT NULL,
    status VARCHAR CHECK (
        status IN ('SAVED','SUBMITTED','APPROVED','SETTLED','REJECTED')
    ) DEFAULT 'SAVED',
    submitted_at TIMESTAMP,
    settled_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_claims_member ON claims(member_id);
CREATE INDEX idx_claims_status ON claims(status);
CREATE INDEX idx_claims_submitted ON claims(submitted_at);
