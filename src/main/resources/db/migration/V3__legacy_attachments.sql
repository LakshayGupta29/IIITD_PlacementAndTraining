INSERT INTO anthropod_students.placement_job_attachments(id,job_id,file_name,stored_name,size_bytes,created_at)
SELECT gen_random_uuid()::text,j.id,j.attachment_name,j.attachment_stored,coalesce(j.attachment_size,0),now()
FROM anthropod_students.jobs j WHERE j.attachment_stored IS NOT NULL AND j.attachment_name IS NOT NULL
AND NOT EXISTS (SELECT FROM anthropod_students.placement_job_attachments a WHERE a.job_id=j.id AND a.stored_name=j.attachment_stored);
UPDATE anthropod_students.jobs SET attachment_name=NULL,attachment_size=NULL,attachment_stored=NULL
WHERE attachment_stored IS NOT NULL AND attachment_name IS NOT NULL;
