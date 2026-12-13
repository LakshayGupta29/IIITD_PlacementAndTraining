package in.iiitd.anthropod;

import java.io.IOException;
import java.nio.file.Files;
import java.util.*;
import org.slf4j.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.javamail.*;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

@Service
class BackgroundWork {
  private static final Logger log = LoggerFactory.getLogger(BackgroundWork.class);
  private final JdbcTemplate db;
  private final TransactionTemplate tx;
  private final Rules rules;
  private final JavaMailSender mail;
  private final String from;
  private final int months;

  BackgroundWork(
      JdbcTemplate db,
      TransactionTemplate tx,
      Rules rules,
      JavaMailSender mail,
      @Value("${MAIL_FROM:}") String from,
      @Value("${RETENTION_MONTHS:12}") int months) {
    this.db = db;
    this.tx = tx;
    this.rules = rules;
    this.mail = mail;
    this.from = from;
    this.months = months;
    if (months < 1) throw new IllegalArgumentException("Retention must be positive");
  }

  // Claim exactly one row per statement. No connection is held while contacting the mail server.
  // SMTP is at-least-once: a crash after delivery but before acknowledgement may cause a repeat.
  @Scheduled(fixedDelayString = "${MAIL_POLL_MS:60000}", initialDelay = 15000)
  void dispatch() {
    if (!rules.mailEnabled || from.isBlank()) return;
    for (int n = 0; n < 100; n++) {
      var claim = UUID.randomUUID();
      var rows =
          db.queryForList(
              """
with candidate as (
  select n.id,s.email from placement_notifications n join students s on s.id=n.student_id
  where n.status='queued' and n.channel='email' and n.retry_at<=now() and s.purged_at is null
  order by n.created_at,n.id limit 1 for update of n skip locked
) update placement_notifications p set retry_at=now()+interval '5 minutes',
      delivery_attempts=delivery_attempts+1,delivery_claim=?
  from candidate where p.id=candidate.id
  returning p.id,candidate.email,p.subject,p.body,p.delivery_attempts
""",
              claim);
      if (rows.isEmpty()) return;
      var row = rows.getFirst();
      try {
        var msg = mail.createMimeMessage();
        var helper = new MimeMessageHelper(msg, "UTF-8");
        helper.setFrom(from);
        helper.setTo((String) row.get("email"));
        helper.setSubject((String) row.get("subject"));
        helper.setText((String) row.get("body"));
        mail.send(msg);
      } catch (Exception mailFailure) {
        db.update(
            """
            update placement_notifications set error='SMTP delivery failed',delivery_claim=null,
               status=case when delivery_attempts>=5 then 'failed' else 'queued' end,
               retry_at=now()+interval '1 minute'*power(2,least(delivery_attempts,5))
            where id=? and delivery_claim=?
            """,
            row.get("id"),
            claim);
        continue;
      }
      db.update(
          "update placement_notifications set"
              + " status='sent',sent_at=now(),delivery_claim=null,error=null where id=? and"
              + " delivery_claim=?",
          row.get("id"),
          claim);
    }
  }

  // The owner must explicitly enable a UTC schedule. The default '-' disables anonymization.
  @Scheduled(cron = "${RETENTION_CRON:-}", zone = "UTC")
  void purge() {
    for (int n = 0; n < 500; n++) {
      Boolean found =
          tx.execute(
              status -> {
                var rows =
                    db.queryForList(
                        """
select id,email from students where status='inactive' and purged_at is null
and inactive_since < now()-make_interval(months=>?) order by id limit 1 for update skip locked
""",
                        months);
                if (rows.isEmpty()) return false;
                var row = rows.getFirst();
                Object id = row.get("id");
                db.update("delete from placement_notifications where student_id=?", id);
                db.update(
                    "update applications set resume_id=null,answers=null,withdraw_comment=null"
                        + " where student_id=?",
                    id);
                db.update("delete from resumes where student_id=?", id);
                db.update("delete from placement_answer_files where student_id=?", id);
                db.update(
                    "delete from users where lower(email)=lower(?) and role in"
                        + " ('student','scp','placecom')",
                    row.get("email"));
                db.update(
                    "update students set name='Removed"
                        + " student',email=?,roll_number=?,ban_reason=null,purged_at=now() where"
                        + " id=?",
                    "removed-" + id + "@removed.invalid",
                    "removed-" + id,
                    id);
                db.update(
                    "insert into placement_audit_log(id,action,entity,entity_id,created_at)"
                        + " values(gen_random_uuid()::text,'student.purge','student',?,now())",
                    id.toString());
                return true;
              });
      if (!Boolean.TRUE.equals(found)) break;
    }
  }

  @Scheduled(fixedDelay = 60000, initialDelay = 30000)
  void cleanup() {
    for (String key :
        db.queryForList(
            "select object_key from document_cleanup order by queued_at limit 500", String.class)) {
      try {
        Files.deleteIfExists(JvmPorts.path(rules.root, key));
        db.update("delete from document_cleanup where object_key=?", key);
      } catch (IOException | IllegalArgumentException e) {
        log.warn("Document cleanup pending, inspect the cleanup queue");
      }
    }
  }
}
