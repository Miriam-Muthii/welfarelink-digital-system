CREATE OR REPLACE FUNCTION lock_pin_after_attempts()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.pin_attempts >= 3 THEN
        NEW.pin_locked_until = NOW() + INTERVAL '15 minutes';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

ALTER TABLE member_coverage
ADD CONSTRAINT chk_coverage_balance
CHECK (coverage_balance = coverage_limit - coverage_used);
