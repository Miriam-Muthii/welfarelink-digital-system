-- Remove previous triggers

DROP TRIGGER IF EXISTS registration_update_trigger ON registrations;

DROP FUNCTION IF EXISTS notify_registration_update();

DROP TRIGGER IF EXISTS trigger_copy_to_members ON registrations;

DROP FUNCTION IF EXISTS copy_to_members_on_paid();

