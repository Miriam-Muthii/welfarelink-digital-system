CREATE TABLE members (
    id BIGSERIAL PRIMARY KEY,
    member_code VARCHAR(50) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(15) NOT NULL UNIQUE,
    national_id VARCHAR(20) NOT NULL UNIQUE,
    dob DATE,
    gender VARCHAR(10) CHECK (gender IN ('MALE','FEMALE','OTHER')),
    status VARCHAR(20) CHECK (status IN ('ACTIVE','INACTIVE','SUSPENDED')) DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP
);


-- Indexes
CREATE INDEX idx_members_status ON members(status);
CREATE INDEX idx_members_created_at ON members(created_at);
CREATE INDEX idx_members_code ON members(member_code);

