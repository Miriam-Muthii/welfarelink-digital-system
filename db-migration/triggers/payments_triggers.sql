-- Payments status protection (only worker/middleware)
CREATE OR REPLACE FUNCTION protect_payments_status()
RETURNS TRIGGER AS $$
BEGIN
    IF current_user <> 'worker_app' THEN
        RAISE EXCEPTION 'Only worker_app can update payments.status';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_payments_status
BEFORE UPDATE OF status ON payments
FOR EACH ROW
EXECUTE FUNCTION protect_payments_status();

-- NOTIFY of any changes in PAYMENTS
CREATE OR REPLACE FUNCTION notify_payments_update()
RETURNS trigger AS $$
BEGIN
  PERFORM pg_notify('payment_changes', row_to_json(NEW)::text);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER payments_update_trigger
AFTER INSERT OR UPDATE ON payments
FOR EACH ROW
EXECUTE FUNCTION notify_payments_update();


-- Sync payment and it registration
CREATE OR REPLACE FUNCTION sync_registration_payment_status()
RETURNS TRIGGER AS $$
BEGIN
  -- Only act on REGISTRATION payments
  IF NEW.payment_type <> 'REGISTRATION' THEN
    RETURN NEW;
  END IF;

  -- Only act when status becomes PAID or FAILED
  IF NEW.status NOT IN ('PAID', 'FAILED') THEN
    RETURN NEW;
  END IF;

  -- Only act when status actually changed
  IF NEW.status = OLD.status THEN
    RETURN NEW;
  END IF;

  -- Update matching registration
  UPDATE registrations
  SET payment_status = NEW.status,
      updated_at = NOW()
  WHERE phone = NEW.phone;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Attach the registration
CREATE TRIGGER trg_sync_registration_payment
AFTER UPDATE OF status
ON payments
FOR EACH ROW
EXECUTE FUNCTION sync_registration_payment_status();
