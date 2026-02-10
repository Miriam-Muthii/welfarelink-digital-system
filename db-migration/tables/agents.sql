CREATE TABLE agents (
    id SERIAL PRIMARY KEY,
    agent_code VARCHAR(30) UNIQUE NOT NULL,
    agent_name VARCHAR(255) NOT NULL,
    national_id VARCHAR(20) UNIQUE NOT NULL,
    phone VARCHAR(15) NOT NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Constraints
ALTER TABLE agents
ADD CONSTRAINT agents_agent_code_unique UNIQUE (agent_code);

ALTER TABLE agents
ADD CONSTRAINT agents_phone_unique UNIQUE (phone);

ALTER TABLE agents
ADD CONSTRAINT agents_national_id_unique UNIQUE (national_id);

ALTER TABLE agents
ADD CONSTRAINT agents_status_check
CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED'));

-- Indexes
CREATE INDEX agents_agent_code_idx
ON agents (agent_code);

CREATE INDEX agents_active_code_idx
ON agents (agent_code)
WHERE status = 'ACTIVE';
