ALTER TABLE anthropod_students.placement_notifications
 ADD COLUMN delivery_attempts integer NOT NULL DEFAULT 0,
 ADD COLUMN retry_at timestamptz NOT NULL DEFAULT now(),
 ADD COLUMN delivery_claim uuid;
CREATE INDEX pending_delivery ON anthropod_students.placement_notifications(retry_at,created_at) WHERE status='queued';
CREATE TABLE anthropod_students.document_cleanup (
  object_key text PRIMARY KEY, queued_at timestamptz NOT NULL DEFAULT now()
);
CREATE FUNCTION anthropod_students.on_document_removed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO anthropod_students.document_cleanup(object_key)
 VALUES ('storage/' || TG_ARGV[0] || '/' || OLD.stored_name) ON CONFLICT DO NOTHING;
 RETURN OLD;
END;
$$;
CREATE TRIGGER unlink_resume AFTER DELETE ON anthropod_students.resumes
 FOR EACH ROW EXECUTE FUNCTION anthropod_students.on_document_removed('resumes');
CREATE TRIGGER unlink_answer AFTER DELETE ON anthropod_students.placement_answer_files
 FOR EACH ROW EXECUTE FUNCTION anthropod_students.on_document_removed('job-attachments');
CREATE TRIGGER unlink_attachment AFTER DELETE ON anthropod_students.placement_job_attachments
 FOR EACH ROW EXECUTE FUNCTION anthropod_students.on_document_removed('job-attachments');
ALTER TABLE anthropod_students.placement_answer_files ALTER COLUMN student_id TYPE bigint;
ALTER TABLE anthropod_students.placement_answer_files ADD FOREIGN KEY (student_id) REFERENCES anthropod_students.students(id) ON DELETE CASCADE;
ALTER TABLE anthropod_students.placement_answer_files ADD FOREIGN KEY (job_id) REFERENCES anthropod_students.jobs(id) ON DELETE CASCADE;
CREATE INDEX round_counts ON anthropod_students.application_rounds(round_id,application_id);
CREATE INDEX active_sessions ON anthropod_students.attendance_sessions(round_id) WHERE status='open';
CREATE INDEX applications_by_student ON anthropod_students.applications(student_id,job_id);
