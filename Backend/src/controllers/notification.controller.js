import { query } from "../db.js";
import { ROLES } from "../utils/validators.js";

function formatNotificationRow(row) {
  return {
    id: Number(row.notification_id),
    userId: Number(row.user_id),
    type: row.type,
    content: row.content,
    referenceType: row.reference_type || null,
    referenceId: row.reference_id != null ? Number(row.reference_id) : null,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  };
}

/* ------------------------------------------------------------------ */
/* GET /api/notifications                                             */
/* Returns unread notification count, unread message count, and list  */
/* ------------------------------------------------------------------ */
export async function getMyNotifications(req, res) {
  const userId = Number(req.user.sub);
  const role = req.user.role;

  const msgCountSql =
    role === ROLES.STUDENT
      ? `SELECT COUNT(*)::int AS cnt
         FROM message m
         JOIN conversation c ON c.conversation_id = m.conversation_id
         JOIN student_profile sp ON sp.student_id = c.student_id
         WHERE sp.user_id = $1 AND m.sender_id <> $1 AND m.is_read = false`
      : role === ROLES.OWNER
      ? `SELECT COUNT(*)::int AS cnt
         FROM message m
         JOIN conversation c ON c.conversation_id = m.conversation_id
         JOIN owner_profile op ON op.owner_id = c.owner_id
         WHERE op.user_id = $1 AND m.sender_id <> $1 AND m.is_read = false`
      : `SELECT 0::int AS cnt`;

  const [listRes, unreadRes, msgUnreadRes] = await Promise.all([
    query(
      `SELECT notification_id, user_id, type, content, reference_type, reference_id, is_read, created_at
       FROM notification
       WHERE user_id = $1
       ORDER BY is_read ASC, created_at DESC, notification_id DESC
       LIMIT 30`,
      [userId]
    ),
    query(
      `SELECT COUNT(*)::int AS cnt
       FROM notification
       WHERE user_id = $1 AND is_read = false`,
      [userId]
    ),
    query(msgCountSql, role === ROLES.STUDENT || role === ROLES.OWNER ? [userId] : []),
  ]);

  return res.json({
    unreadCount: Number(unreadRes.rows[0]?.cnt || 0),
    unreadMessages: Number(msgUnreadRes.rows[0]?.cnt || 0),
    notifications: listRes.rows.map(formatNotificationRow),
  });
}

/* ------------------------------------------------------------------ */
/* PATCH /api/notifications/read-all                                  */
/* ------------------------------------------------------------------ */
export async function markAllNotificationsRead(req, res) {
  const userId = Number(req.user.sub);
  await query(
    `UPDATE notification
     SET is_read = true
     WHERE user_id = $1 AND is_read = false`,
    [userId]
  );
  return res.json({ message: "All notifications marked as read." });
}

/* ------------------------------------------------------------------ */
/* PATCH /api/notifications/:id/read                                  */
/* ------------------------------------------------------------------ */
export async function markNotificationRead(req, res) {
  const userId = Number(req.user.sub);
  const notificationId = Number(req.params.id);
  if (!Number.isInteger(notificationId) || notificationId <= 0) {
    return res.status(400).json({ message: "Invalid notification ID." });
  }

  const { rows } = await query(
    `UPDATE notification
     SET is_read = true
     WHERE notification_id = $1 AND user_id = $2
     RETURNING notification_id, user_id, type, content, reference_type, reference_id, is_read, created_at`,
    [notificationId, userId]
  );

  if (rows.length === 0) {
    return res.status(404).json({ message: "Notification not found." });
  }

  return res.json({ notification: formatNotificationRow(rows[0]) });
}
