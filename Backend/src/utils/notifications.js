/**
 * Inserts an in-app notification row for a user.
 * @param {{ query: Function }} executor - pg Pool or transaction client
 */
export async function createNotification(
  executor,
  { userId, type = "status_update", content, referenceType = null, referenceId = null }
) {
  if (!userId || !content) return null;
  const { rows } = await executor.query(
    `INSERT INTO notification (user_id, type, content, reference_type, reference_id, is_read, created_at)
     VALUES ($1, $2, $3, $4, $5, false, now())
     RETURNING notification_id, user_id, type, content, reference_type, reference_id, is_read, created_at`,
    [Number(userId), String(type), String(content), referenceType, referenceId != null ? Number(referenceId) : null]
  );
  return rows[0] || null;
}
