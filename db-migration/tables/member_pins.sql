CREATE TABLE member_pins (
    id BIGSERIAL PRIMARY KEY,
    member_id BIGINT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    pin_hash VARCHAR(255) NOT NULL,
    pin_set BOOLEAN DEFAULT FALSE,
    pin_attempts INT DEFAULT 0,
    pin_locked_until TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    last_used_at TIMESTAMP
);


-- Indexes for pins
CREATE UNIQUE INDEX uq_member_pins_member ON member_pins(member_id);
CREATE INDEX idx_member_pins_locked ON member_pins(pin_locked_until);
