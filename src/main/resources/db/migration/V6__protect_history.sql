-- Normal application writes may only append to the access history.
CREATE FUNCTION anthropod_auth.immutable_access() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'Access history is append only';
END;
$$;
CREATE TRIGGER access_append_only BEFORE UPDATE OR DELETE ON anthropod_auth.access_events
FOR EACH STATEMENT EXECUTE FUNCTION anthropod_auth.immutable_access();
CREATE INDEX access_by_path ON anthropod_auth.access_events(resource,occurred_at);
