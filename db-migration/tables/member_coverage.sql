CREATE TABLE member_coverage (
    id BIGSERIAL PRIMARY KEY,
    coverage_code VARCHAR(50) NOT NULL UNIQUE,
    member_id BIGINT REFERENCES members(id) ON DELETE CASCADE,
    member_code VARCHAR(50) NOT NULL,


    package_name VARCHAR NOT NULL,
    package_category VARCHAR NOT NULL,
    contribution_frequency VARCHAR NOT NULL,
    expected_contribution NUMERIC(12,2) NOT NULL,

    coverage_limit NUMERIC(12,2) NOT NULL,
    coverage_used NUMERIC(12,2) DEFAULT 0,
    coverage_balance NUMERIC(12,2) NOT NULL,

    period_month DATE NOT NULL,
    total_contribution_this_period NUMERIC(12,2) DEFAULT 0,

    last_contribution_date TIMESTAMP,
    grace_period_days INT NOT NULL,

    status VARCHAR CHECK (status IN ('ACTIVE','INACTIVE','SUSPENDED','EXHAUSTED')) DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_via VARCHAR CHECK (updated_via IN ('USSD','ERP','ADMIN')) DEFAULT 'ERP',
    updated_at TIMESTAMP
);

CREATE INDEX idx_coverage_member ON member_coverage(member_id);
CREATE INDEX idx_coverage_status ON member_coverage(status);
CREATE INDEX idx_coverage_period ON member_coverage(period_month);
CREATE INDEX idx_coverage_code ON member_coverage(coverage_code);


