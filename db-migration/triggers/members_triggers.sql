CREATE OR REPLACE FUNCTION notify_members_update()
RETURNS trigger AS $$
BEGIN
  PERFORM pg_notify('members_changes', row_to_json(NEW)::text);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER members_update_trigger
AFTER INSERT OR UPDATE ON members
FOR EACH ROW
EXECUTE FUNCTION notify_members_update();

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_members_updated
BEFORE UPDATE ON members
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
