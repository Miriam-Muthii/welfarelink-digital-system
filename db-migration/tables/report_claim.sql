CREATE TABLE report_claims (
    id BIGSERIAL PRIMARY KEY,
    member_id BIGINT REFERENCES members(id),
    claim_amount NUMERIC(12,2) NOT NULL,
    claim_type VARCHAR CHECK (claim_type IN ('AFYA_YETU','LAST_EXPENSE')),
    service_provider VARCHAR,
    name_of_deceased VARCHAR,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_report_claims_member ON report_claims(member_id);
