import { uid, nowSql } from "./util.js";

// actor is req.user ({ id, email }) or null for system actions.
export async function audit(t, actor, action, entity, entityId, detail) {
  await t.run(
    `INSERT INTO placement_audit_log (id, actor_id, actor_email, action, entity, entity_id, detail, created_at)
     VALUES (?,?,?,?,?,?,?,?)`,
    [
      uid(),
      actor?.id ?? null,
      actor?.email ?? null,
      action,
      entity ?? null,
      entityId == null ? null : String(entityId),
      detail ? JSON.stringify(detail) : null,
      nowSql(),
    ]
  );
}
