ALTER TABLE anthropod_auth.users ADD COLUMN activation_session uuid;
CREATE UNIQUE INDEX one_accepted_offer ON anthropod_students.offers(student_id) WHERE status='accepted';
