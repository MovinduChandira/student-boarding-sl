import { query, withTransaction } from "../db.js";
import { ROLES } from "../utils/validators.js";
import { createNotification } from "../utils/notifications.js";
import { ensureMessageSchema } from "../utils/messageSchema.js";

const MAX_MESSAGE_LENGTH = 2000;

function formatPrice(rent) {
  const num = Number(rent || 0);
  if (!Number.isFinite(num) || num <= 0) return "";
  return `Rs. ${num.toLocaleString()}/ month`;
}

async function resolveStudentProfile(client, userId) {
  const existing = await client.query(
    `SELECT student_id FROM student_profile WHERE user_id = $1 LIMIT 1`,
    [userId]
  );
  if (existing.rowCount > 0) return existing.rows[0].student_id;

  const inserted = await client.query(
    `INSERT INTO student_profile (user_id) VALUES ($1) RETURNING student_id`,
    [userId]
  );
  return inserted.rows[0].student_id;
}

function formatMessageRow(row, currentUserId, currentUserRole) {
  const senderId = Number(row.sender_id);
  const isMe = senderId === Number(currentUserId);
  return {
    id: Number(row.message_id),
    conversationId: Number(row.conversation_id),
    senderId,
    from: isMe ? "me" : currentUserRole === ROLES.STUDENT ? "owner" : "them",
    text: row.body,
    sentAt: row.sent_at,
    isRead: Boolean(row.is_read),
  };
}

async function loadThreadsForUser(executor, userId, role, conversationIdFilter = null) {
  const isStudent = role === ROLES.STUDENT;
  const whereParts = [isStudent ? "sp.user_id = $1" : "op.user_id = $1"];
  const values = [Number(userId)];

  if (conversationIdFilter != null) {
    values.push(Number(conversationIdFilter));
    whereParts.push(`c.conversation_id = $${values.length}`);
  }

  const { rows: convRows } = await executor.query(
    `SELECT
       c.conversation_id,
       c.student_id,
       c.owner_id,
       c.listing_id,
       c.created_at,
       c.last_message_at,
       l.title AS listing_title,
       l.address AS listing_place,
       l.room_type AS listing_type,
       l.monthly_rent AS listing_rent,
       COALESCE(
         (SELECT image_url FROM listing_image li WHERE li.listing_id = l.listing_id ORDER BY is_cover DESC, image_id ASC LIMIT 1),
         '/images/single-room.jpg'
       ) AS listing_image,
       ou.user_id AS owner_user_id,
       ou.full_name AS owner_name,
       ou.phone AS owner_phone,
       ou.email AS owner_email,
       op.business_address AS owner_location,
       (lower(coalesce(av.status, 'pending')) IN ('approved', 'verified')) AS owner_verified,
       (SELECT ROUND(AVG(rv.rating), 1)::float FROM review rv WHERE rv.reviewee_id = ou.user_id AND rv.direction = 'student_to_owner' AND rv.status = 'published') AS owner_avg_rating,
       (SELECT COUNT(*)::int FROM review rv WHERE rv.reviewee_id = ou.user_id AND rv.direction = 'student_to_owner' AND rv.status = 'published') AS owner_review_count,
       su.user_id AS student_user_id,
       su.full_name AS student_name,
       su.phone AS student_phone,
       su.email AS student_email,
       COALESCE(u_uni.name, 'USJ Student') AS student_university,
       (SELECT ROUND(AVG(rv.rating), 1)::float FROM review rv WHERE rv.reviewee_id = su.user_id AND rv.direction = 'owner_to_student' AND rv.status = 'published') AS student_avg_rating,
       (SELECT COUNT(*)::int FROM review rv WHERE rv.reviewee_id = su.user_id AND rv.direction = 'owner_to_student' AND rv.status = 'published') AS student_review_count
     FROM conversation c
     JOIN student_profile sp ON sp.student_id = c.student_id
     JOIN user_account su ON su.user_id = sp.user_id
     LEFT JOIN university u_uni ON u_uni.university_id = sp.university_id
     JOIN owner_profile op ON op.owner_id = c.owner_id
     JOIN user_account ou ON ou.user_id = op.user_id
     LEFT JOIN listing l ON l.listing_id = c.listing_id
     LEFT JOIN LATERAL (
       SELECT status
       FROM account_verification
       WHERE user_id = op.user_id
       ORDER BY verification_id DESC
       LIMIT 1
     ) av ON true
     WHERE ${whereParts.join(" AND ")}
     ORDER BY COALESCE(c.last_message_at, c.created_at) DESC, c.conversation_id DESC`,
    values
  );

  if (convRows.length === 0) return [];

  const convIds = convRows.map((r) => Number(r.conversation_id));
  const { rows: msgRows } = await executor.query(
    `SELECT message_id, conversation_id, sender_id, body, sent_at, is_read
     FROM message
     WHERE conversation_id = ANY($1::int[])
     ORDER BY sent_at ASC, message_id ASC`,
    [convIds]
  );

  const msgsByConv = new Map();
  for (const m of msgRows) {
    const cid = Number(m.conversation_id);
    if (!msgsByConv.has(cid)) msgsByConv.set(cid, []);
    msgsByConv.get(cid).push(formatMessageRow(m, userId, role));
  }

  return convRows.map((c) => {
    const cid = Number(c.conversation_id);
    const messages = msgsByConv.get(cid) || [];
    const unreadCount = messages.filter((m) => m.from !== "me" && !m.isRead).length;
    const listingTitle = c.listing_title || "Boarding Inquiry";
    const price = formatPrice(c.listing_rent);

    return {
      id: cid,
      listingId: c.listing_id != null ? Number(c.listing_id) : null,
      listingTitle,
      listingPlace: c.listing_place || "",
      listingType: c.listing_type || "",
      listingImage: c.listing_image || "/images/single-room.jpg",
      property: listingTitle,
      price,
      ownerId: Number(c.owner_id),
      ownerUserId: Number(c.owner_user_id),
      owner: c.owner_name || "Boarding Owner",
      ownerPhone: c.owner_phone || "",
      ownerEmail: c.owner_email || "",
      ownerLocation: c.owner_location || "",
      ownerVerified: Boolean(c.owner_verified),
      ownerAvgRating: c.owner_avg_rating != null ? Number(c.owner_avg_rating) : null,
      ownerReviewCount: Number(c.owner_review_count || 0),
      studentId: Number(c.student_id),
      studentUserId: Number(c.student_user_id),
      name: c.student_name || "Student",
      studentName: c.student_name || "Student",
      studentPhone: c.student_phone || "",
      studentEmail: c.student_email || "",
      university: c.student_university || "USJ Student",
      studentAvgRating: c.student_avg_rating != null ? Number(c.student_avg_rating) : null,
      studentReviewCount: Number(c.student_review_count || 0),
      lastMessageAt: c.last_message_at || c.created_at,
      unreadCount,
      unread: unreadCount > 0,
      messages,
    };
  });
}

/* ------------------------------------------------------------------ */
/* GET /api/messages/threads                                          */
/* ------------------------------------------------------------------ */
export async function getMyThreads(req, res) {
  await ensureMessageSchema({ query });
  const threads = await loadThreadsForUser({ query }, req.user.sub, req.user.role);
  return res.json(threads);
}

/* ------------------------------------------------------------------ */
/* POST /api/messages/threads/start                                   */
/* Student opens or creates a direct conversation with listing owner  */
/* ------------------------------------------------------------------ */
export async function startListingThread(req, res) {
  if (req.user.role !== ROLES.STUDENT) {
    return res.status(403).json({ message: "Only student accounts can initiate listing inquiries." });
  }

  const listingId = Number(req.body?.listingId);
  const initialMessage = String(req.body?.initialMessage || "").trim();

  if (!Number.isInteger(listingId) || listingId <= 0) {
    return res.status(400).json({ message: "Valid listingId is required." });
  }
  if (initialMessage.length > MAX_MESSAGE_LENGTH) {
    return res.status(400).json({ message: `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.` });
  }

  await ensureMessageSchema({ query });

  const outcome = await withTransaction(async (client) => {
    const listingRes = await client.query(
      `SELECT l.listing_id, l.title, l.owner_id, op.user_id AS owner_user_id
       FROM listing l
       JOIN owner_profile op ON op.owner_id = l.owner_id
       WHERE l.listing_id = $1 AND l.status <> 'deleted'`,
      [listingId]
    );
    if (listingRes.rowCount === 0) return { notFound: true };

    const listing = listingRes.rows[0];
    if (Number(listing.owner_user_id) === Number(req.user.sub)) {
      return { selfMessage: true };
    }

    const studentId = await resolveStudentProfile(client, req.user.sub);
    await client.query(
      `INSERT INTO conversation (student_id, owner_id, listing_id, created_at, last_message_at)
       VALUES ($1, $2, $3, now(), now())
       ON CONFLICT (student_id, owner_id, listing_id) DO NOTHING`,
      [studentId, listing.owner_id, listing.listing_id]
    );

    const existing = await client.query(
      `SELECT conversation_id
       FROM conversation
       WHERE student_id = $1 AND owner_id = $2 AND listing_id = $3
       ORDER BY conversation_id ASC
       LIMIT 1`,
      [studentId, listing.owner_id, listing.listing_id]
    );
    const conversationId = Number(existing.rows[0].conversation_id);

    if (initialMessage) {
      await client.query(
        `INSERT INTO message (conversation_id, sender_id, body, sent_at, is_read)
         VALUES ($1, $2, $3, now(), false)`,
        [conversationId, req.user.sub, initialMessage]
      );
      await client.query(
        `UPDATE conversation SET last_message_at = now() WHERE conversation_id = $1`,
        [conversationId]
      );

      const senderRes = await client.query(
        `SELECT full_name FROM user_account WHERE user_id = $1`,
        [req.user.sub]
      );
      const senderName = senderRes.rows[0]?.full_name || "A student";
      await createNotification(client, {
        userId: listing.owner_user_id,
        type: "inquiry",
        content: `New inquiry from ${senderName} regarding "${listing.title}".`,
        referenceType: "conversation",
        referenceId: conversationId,
      });
    }

    const [thread] = await loadThreadsForUser(client, req.user.sub, ROLES.STUDENT, conversationId);
    return { thread };
  });

  if (outcome.notFound) {
    return res.status(404).json({ message: "Listing not found." });
  }
  if (outcome.selfMessage) {
    return res.status(400).json({ message: "You cannot message yourself on your own listing." });
  }

  return res.status(200).json({ thread: outcome.thread });
}

/* ------------------------------------------------------------------ */
/* POST /api/messages/threads/:conversationId/messages                */
/* Sends a message or owner reply in an existing conversation         */
/* ------------------------------------------------------------------ */
export async function sendThreadMessage(req, res) {
  const conversationId = Number(req.params.conversationId);
  const body = String(req.body?.body ?? req.body?.text ?? "").trim();

  if (!Number.isInteger(conversationId) || conversationId <= 0) {
    return res.status(400).json({ message: "Invalid conversation ID." });
  }
  if (!body) {
    return res.status(400).json({ message: "Message text cannot be empty." });
  }
  if (body.length > MAX_MESSAGE_LENGTH) {
    return res.status(400).json({ message: `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.` });
  }

  const outcome = await withTransaction(async (client) => {
    const convRes = await client.query(
      `SELECT
         c.conversation_id,
         l.title AS listing_title,
         sp.user_id AS student_user_id,
         su.full_name AS student_name,
         op.user_id AS owner_user_id,
         ou.full_name AS owner_name,
         (SELECT COUNT(*)::int FROM message m WHERE m.conversation_id = c.conversation_id) AS existing_count
       FROM conversation c
       JOIN student_profile sp ON sp.student_id = c.student_id
       JOIN user_account su ON su.user_id = sp.user_id
       JOIN owner_profile op ON op.owner_id = c.owner_id
       JOIN user_account ou ON ou.user_id = op.user_id
       LEFT JOIN listing l ON l.listing_id = c.listing_id
       WHERE c.conversation_id = $1`,
      [conversationId]
    );

    if (convRes.rowCount === 0) return { notFound: true };
    const conv = convRes.rows[0];
    const userId = Number(req.user.sub);
    const isStudent = userId === Number(conv.student_user_id);
    const isOwner = userId === Number(conv.owner_user_id);

    if (!isStudent && !isOwner) return { forbidden: true };

    // Mark counterpart's unread messages & conversation alerts as read
    await client.query(
      `UPDATE message SET is_read = true WHERE conversation_id = $1 AND sender_id <> $2 AND is_read = false`,
      [conversationId, userId]
    );
    await client.query(
      `UPDATE notification SET is_read = true
       WHERE user_id = $1 AND reference_type = 'conversation' AND reference_id = $2 AND is_read = false`,
      [userId, conversationId]
    );

    const insRes = await client.query(
      `INSERT INTO message (conversation_id, sender_id, body, sent_at, is_read)
       VALUES ($1, $2, $3, now(), false)
       RETURNING message_id, conversation_id, sender_id, body, sent_at, is_read`,
      [conversationId, userId, body]
    );

    await client.query(
      `UPDATE conversation SET last_message_at = now() WHERE conversation_id = $1`,
      [conversationId]
    );

    const recipientUserId = isStudent ? Number(conv.owner_user_id) : Number(conv.student_user_id);
    const listingTitle = conv.listing_title || "your boarding listing";
    const isFirstStudentMessage = isStudent && Number(conv.existing_count || 0) === 0;

    await createNotification(client, {
      userId: recipientUserId,
      type: isFirstStudentMessage ? "inquiry" : "message",
      content: isStudent
        ? isFirstStudentMessage
          ? `New inquiry from ${conv.student_name} for "${listingTitle}".`
          : `New message from ${conv.student_name} about "${listingTitle}".`
        : `${conv.owner_name} replied to your message on "${listingTitle}".`,
      referenceType: "conversation",
      referenceId: conversationId,
    });

    const [thread] = await loadThreadsForUser(client, userId, req.user.role, conversationId);
    return {
      message: formatMessageRow(insRes.rows[0], userId, req.user.role),
      thread,
    };
  });

  if (outcome.notFound) {
    return res.status(404).json({ message: "Conversation not found." });
  }
  if (outcome.forbidden) {
    return res.status(403).json({ message: "You do not have access to this conversation." });
  }

  return res.status(201).json(outcome);
}

/* ------------------------------------------------------------------ */
/* PATCH /api/messages/threads/:conversationId/read                   */
/* Marks messages & alerts in a thread as read for the current user   */
/* ------------------------------------------------------------------ */
export async function markThreadRead(req, res) {
  const conversationId = Number(req.params.conversationId);
  if (!Number.isInteger(conversationId) || conversationId <= 0) {
    return res.status(400).json({ message: "Invalid conversation ID." });
  }

  const userId = Number(req.user.sub);
  const access = await query(
    `SELECT c.conversation_id
     FROM conversation c
     JOIN student_profile sp ON sp.student_id = c.student_id
     JOIN owner_profile op ON op.owner_id = c.owner_id
     WHERE c.conversation_id = $1 AND (sp.user_id = $2 OR op.user_id = $2)`,
    [conversationId, userId]
  );

  if (access.rowCount === 0) {
    return res.status(404).json({ message: "Conversation not found." });
  }

  await query(
    `UPDATE message SET is_read = true WHERE conversation_id = $1 AND sender_id <> $2 AND is_read = false`,
    [conversationId, userId]
  );
  await query(
    `UPDATE notification SET is_read = true
     WHERE user_id = $1 AND reference_type = 'conversation' AND reference_id = $2 AND is_read = false`,
    [userId, conversationId]
  );

  return res.json({ ok: true });
}
