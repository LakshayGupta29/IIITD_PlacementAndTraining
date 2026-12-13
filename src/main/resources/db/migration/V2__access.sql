CREATE TABLE anthropod_auth.access_events (
 id bigint generated always as identity primary key,
 request_id uuid NOT NULL, occurred_at timestamptz DEFAULT now() NOT NULL,
 actor_id bigint, role text, method text NOT NULL, resource text NOT NULL,
 status integer NOT NULL, event text NOT NULL, manifest jsonb
);
CREATE INDEX access_actor_idx ON anthropod_auth.access_events(actor_id,occurred_at);
CREATE INDEX access_req_idx ON anthropod_auth.access_events(request_id);
ALTER TABLE anthropod_auth.users ADD COLUMN token_version integer NOT NULL DEFAULT 0;
CREATE INDEX mail_poll_idx ON anthropod_students.placement_notifications(created_at) WHERE status='queued';
CREATE INDEX closing_idx ON anthropod_students.job_rounds(attendance_close_at) WHERE status='active' AND attendance_closed_at IS NULL;
