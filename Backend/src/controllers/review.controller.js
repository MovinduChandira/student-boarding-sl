import { query, withTransaction } from "../db.js";
import { ROLES } from "../utils/validators.js";
import { createNotification } from "../utils/notifications.js";

const VALID_DIRECTIONS = ["student_to_owner", "owner_to_student"];

function formatDateStr(val) {
  if (!val) return null;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toISOString().slice(0, 10);
}

async function resolveStudentId(client, userId) {
  const existing = await client.query(
    `SELECT student_id FROM student_profile WHERE user_id = $1 LIMIT 1`,
    [userId]
  );
  if (existing.rowCount > 0) return existing.rows[0].student_id;
  const ins = await client.query(
    `INSERT INTO student_profile (user_id) VALUES ($1) RETURNING student_id`,
    [userId]
  );
  return ins.rows[0].student_id;
}

function formatReviewRow(row) {
  return {
    id: Number(row.review_id),
    stayId: Number(row.stay_id),
    reviewerId: Number(row.reviewer_id),
    reviewerName: row.reviewer_name || "User",
    revieweeId: Number(row.reviewee_id),
    revieweeName: row.reviewee_name || "User",
    direction: row.direction,
    rating: Number(row.rating),
    comment: row.comment || "",
    status: row.status || "published",
    listingId: row.listing_id != null ? Number(row.listing_id) : null,
    listingTitle: row.listing_title || "Boarding Stay",
    listingStatus: row.listing_status || "deleted",
    roomType: row.room_type || "",
    stayStartDate: formatDateStr(row.stay_start_date),
    stayEndDate: formatDateStr(row.stay_end_date),
    createdAt: row.created_at,
  };
}

/* ------------------------------------------------------------------ */
/* GET /api/reviews/stays                                             */
/* Lists stays (with both-direction reviews) for student or owner     */
/* ------------------------------------------------------------------ */
export async function getMyStays(req, res) {
  const userId = Number(req.user.sub);
  const role = req.user.role;
  const isStudent = role === ROLES.STUDENT;

  const { rows: stayRows } = await query(
    `SELECT
       sr.stay_id,
       sr.listing_id,
       sr.student_id,
       sr.start_date,
       sr.end_date,
       sr.status AS stay_status,
       sr.owner_confirmed,
       l.title AS listing_title,
       l.room_type,
       l.address AS listing_place,
       l.monthly_rent,
       l.status AS listing_status,
       su.user_id AS student_user_id,
       su.full_name AS student_name,
       su.email AS student_email,
       su.phone AS student_phone,
       COALESCE(u_uni.name, 'USJ Student') AS student_university,
       ou.user_id AS owner_user_id,
       ou.full_name AS owner_name,
       ou.email AS owner_email,
       ou.phone AS owner_phone
     FROM stay_record sr
     JOIN student_profile sp ON sp.student_id = sr.student_id
     JOIN user_account su ON su.user_id = sp.user_id
     LEFT JOIN university u_uni ON u_uni.university_id = sp.university_id
     JOIN listing l ON l.listing_id = sr.listing_id
     JOIN owner_profile op ON op.owner_id = l.owner_id
     JOIN user_account ou ON ou.user_id = op.user_id
     WHERE ${isStudent ? "sp.user_id = $1" : "op.user_id = $1"}
     ORDER BY
       CASE WHEN sr.status = 'completed' THEN 0 WHEN sr.status = 'active' THEN 1 ELSE 2 END,
       COALESCE(sr.end_date, sr.start_date) DESC,
       sr.stay_id DESC`,
    [userId]
  );

  const stayIds = stayRows.map((s) => Number(s.stay_id));
  const reviewsByStay = new Map();

  if (stayIds.length > 0) {
    const { rows: revRows } = await query(
      `SELECT
         r.review_id, r.stay_id, r.reviewer_id, r.reviewee_id, r.direction,
         r.rating, r.comment, r.status, r.created_at,
         ru.full_name AS reviewer_name,
         eu.full_name AS reviewee_name,
         l.listing_id, l.title AS listing_title, l.status AS listing_status, l.room_type,
         sr.start_date AS stay_start_date, sr.end_date AS stay_end_date
       FROM review r
       JOIN user_account ru ON ru.user_id = r.reviewer_id
       JOIN user_account eu ON eu.user_id = r.reviewee_id
       JOIN stay_record sr ON sr.stay_id = r.stay_id
       LEFT JOIN listing l ON l.listing_id = sr.listing_id
       WHERE r.stay_id = ANY($1::int[])`,
      [stayIds]
    );
    for (const r of revRows) {
      const sid = Number(r.stay_id);
      if (!reviewsByStay.has(sid)) reviewsByStay.set(sid, {});
      reviewsByStay.get(sid)[r.direction] = formatReviewRow(r);
    }
  }

  // Also load received reviews summary for current user
  const expectedDirection = isStudent ? "owner_to_student" : "student_to_owner";
  const { rows: receivedRows } = await query(
    `SELECT
       r.review_id, r.stay_id, r.reviewer_id, r.reviewee_id, r.direction,
       r.rating, r.comment, r.status, r.created_at,
       ru.full_name AS reviewer_name,
       eu.full_name AS reviewee_name,
       l.listing_id, l.title AS listing_title, l.status AS listing_status, l.room_type,
       sr.start_date AS stay_start_date, sr.end_date AS stay_end_date
     FROM review r
     JOIN user_account ru ON ru.user_id = r.reviewer_id
     JOIN user_account eu ON eu.user_id = r.reviewee_id
     JOIN stay_record sr ON sr.stay_id = r.stay_id
     LEFT JOIN listing l ON l.listing_id = sr.listing_id
     WHERE r.reviewee_id = $1 AND r.direction = $2 AND r.status = 'published'
     ORDER BY r.created_at DESC, r.review_id DESC`,
    [userId, expectedDirection]
  );

  // Conversations eligible to create a stay from (for convenience)
  const { rows: eligibleConvRows } = await query(
    `SELECT DISTINCT ON (c.listing_id, c.student_id)
       c.conversation_id,
       c.listing_id,
       l.title AS listing_title,
       l.room_type,
       su.user_id AS student_user_id,
       su.full_name AS student_name,
       ou.user_id AS owner_user_id,
       ou.full_name AS owner_name
     FROM conversation c
     JOIN student_profile sp ON sp.student_id = c.student_id
     JOIN user_account su ON su.user_id = sp.user_id
     JOIN owner_profile op ON op.owner_id = c.owner_id
     JOIN user_account ou ON ou.user_id = op.user_id
     JOIN listing l ON l.listing_id = c.listing_id
     WHERE ${isStudent ? "sp.user_id = $1" : "op.user_id = $1"}
       AND l.status <> 'deleted'
       AND NOT EXISTS (
         SELECT 1 FROM stay_record sr
         WHERE sr.listing_id = c.listing_id AND sr.student_id = c.student_id AND sr.status IN ('active', 'completed')
       )
     ORDER BY c.listing_id, c.student_id, c.last_message_at DESC NULLS LAST`,
    [userId]
  );

  const stays = stayRows.map((s) => {
    const sid = Number(s.stay_id);
    const pair = reviewsByStay.get(sid) || {};
    const myDirection = isStudent ? "student_to_owner" : "owner_to_student";
    const counterpartDirection = isStudent ? "owner_to_student" : "student_to_owner";
    return {
      id: sid,
      listingId: Number(s.listing_id),
      listingTitle: s.listing_title || "Boarding Stay",
      listingPlace: s.listing_place || "",
      listingStatus: s.listing_status || "approved",
      roomType: s.room_type || "",
      monthlyRent: Number(s.monthly_rent || 0),
      startDate: formatDateStr(s.start_date),
      endDate: formatDateStr(s.end_date),
      status: s.stay_status,
      ownerConfirmed: Boolean(s.owner_confirmed),
      studentUserId: Number(s.student_user_id),
      studentName: s.student_name,
      studentEmail: s.student_email,
      studentPhone: s.student_phone,
      studentUniversity: s.student_university,
      ownerUserId: Number(s.owner_user_id),
      ownerName: s.owner_name,
      ownerEmail: s.owner_email,
      ownerPhone: s.owner_phone,
      myReview: pair[myDirection] || null,
      counterpartReview: pair[counterpartDirection] || null,
      studentReview: pair.student_to_owner || null,
      ownerReview: pair.owner_to_student || null,
      canReview: Boolean(s.owner_confirmed) && s.stay_status === "completed" && !pair[myDirection],
    };
  });

  const received = receivedRows.map(formatReviewRow);
  const avg =
    received.length > 0
      ? Number((received.reduce((acc, r) => acc + r.rating, 0) / received.length).toFixed(1))
      : null;

  return res.json({
    stays,
    receivedReviews: received,
    ratingSummary: {
      average: avg,
      count: received.length,
    },
    eligibleConversations: eligibleConvRows.map((c) => ({
      conversationId: Number(c.conversation_id),
      listingId: Number(c.listing_id),
      listingTitle: c.listing_title,
      roomType: c.room_type,
      studentUserId: Number(c.student_user_id),
      studentName: c.student_name,
      ownerUserId: Number(c.owner_user_id),
      ownerName: c.owner_name,
    })),
  });
}

/* ------------------------------------------------------------------ */
/* POST /api/reviews/stays                                            */
/* Owner confirms/creates a stay (or student requests confirmation)   */
/* ------------------------------------------------------------------ */
export async function createStayRecord(req, res) {
  const userId = Number(req.user.sub);
  const role = req.user.role;
  const listingIdInput = Number(req.body?.listingId);
  const conversationIdInput = Number(req.body?.conversationId);
  const studentUserIdInput = Number(req.body?.studentUserId);
  const startDate = req.body?.startDate ? String(req.body.startDate).slice(0, 10) : null;
  const endDate = req.body?.endDate ? String(req.body.endDate).slice(0, 10) : null;
  const markCompleted = Boolean(req.body?.markCompleted);

  const result = await withTransaction(async (client) => {
    let listingId = Number.isInteger(listingIdInput) && listingIdInput > 0 ? listingIdInput : null;
    let studentUserId =
      Number.isInteger(studentUserIdInput) && studentUserIdInput > 0 ? studentUserIdInput : null;

    if (Number.isInteger(conversationIdInput) && conversationIdInput > 0) {
      const convRes = await client.query(
        `SELECT c.listing_id, sp.user_id AS student_user_id, op.user_id AS owner_user_id
         FROM conversation c
         JOIN student_profile sp ON sp.student_id = c.student_id
         JOIN owner_profile op ON op.owner_id = c.owner_id
         WHERE c.conversation_id = $1`,
        [conversationIdInput]
      );
      if (convRes.rowCount === 0) return { error: "Conversation not found.", code: 404 };
      const conv = convRes.rows[0];
      if (Number(conv.student_user_id) !== userId && Number(conv.owner_user_id) !== userId) {
        return { error: "You do not have access to this conversation.", code: 403 };
      }
      listingId = listingId || Number(conv.listing_id);
      studentUserId = studentUserId || Number(conv.student_user_id);
    }

    if (!listingId) {
      return { error: "listingId is required.", code: 400 };
    }

    const listRes = await client.query(
      `SELECT l.listing_id, l.title, l.owner_id, op.user_id AS owner_user_id, u.full_name AS owner_name
       FROM listing l
       JOIN owner_profile op ON op.owner_id = l.owner_id
       JOIN user_account u ON u.user_id = op.user_id
       WHERE l.listing_id = $1 AND l.status <> 'deleted'`,
      [listingId]
    );
    if (listRes.rowCount === 0) return { error: "Listing not found.", code: 404 };
    const listing = listRes.rows[0];

    if (role === ROLES.OWNER) {
      if (Number(listing.owner_user_id) !== userId) {
        return { error: "You can only record stays for your own listings.", code: 403 };
      }
      if (!studentUserId) {
        return { error: "studentUserId or conversationId is required.", code: 400 };
      }
    } else {
      studentUserId = userId;
      if (Number(listing.owner_user_id) === userId) {
        return { error: "You cannot create a stay on your own listing.", code: 400 };
      }
    }

    const stuUserRes = await client.query(
      `SELECT user_id, full_name FROM user_account WHERE user_id = $1 AND role = 'student'`,
      [studentUserId]
    );
    if (stuUserRes.rowCount === 0) {
      return { error: "Student account not found.", code: 404 };
    }
    const studentName = stuUserRes.rows[0].full_name || "Student";
    const studentProfileId = await resolveStudentId(client, studentUserId);

    const existing = await client.query(
      `SELECT stay_id, status, owner_confirmed
       FROM stay_record
       WHERE listing_id = $1 AND student_id = $2 AND status IN ('active', 'completed')
       ORDER BY stay_id DESC
       LIMIT 1`,
      [listingId, studentProfileId]
    );

    if (existing.rowCount > 0) {
      const row = existing.rows[0];
      if (role === ROLES.OWNER) {
        const nextStatus = markCompleted ? "completed" : row.status;
        const endDateExpr =
          nextStatus === "completed" ? "COALESCE($2::date, end_date, CURRENT_DATE)" : "end_date";
        const upd = await client.query(
          `UPDATE stay_record
           SET owner_confirmed = true,
               status = $1,
               end_date = ${endDateExpr}
           WHERE stay_id = $3
           RETURNING *`,
          [nextStatus, endDate, row.stay_id]
        );
        await createNotification(client, {
          userId: studentUserId,
          type: "status_update",
          content:
            nextStatus === "completed"
              ? `${listing.owner_name} marked your stay at "${listing.title}" as completed. You can now leave a review.`
              : `${listing.owner_name} confirmed your stay at "${listing.title}".`,
          referenceType: "stay",
          referenceId: row.stay_id,
        });
        return { stay: upd.rows[0], created: false };
      }
      return { error: "A stay record already exists for this listing.", code: 409 };
    }

    const ownerConfirmed = role === ROLES.OWNER;
    const stayStatus = role === ROLES.OWNER && markCompleted ? "completed" : "active";
    const resolvedEndDateExpr =
      stayStatus === "completed" ? "COALESCE($4::date, CURRENT_DATE)" : "$4::date";

    const ins = await client.query(
      `INSERT INTO stay_record (listing_id, student_id, start_date, end_date, status, owner_confirmed)
       VALUES ($1, $2, COALESCE($3::date, CURRENT_DATE), ${resolvedEndDateExpr}, $5, $6)
       RETURNING *`,
      [listingId, studentProfileId, startDate, endDate, stayStatus, ownerConfirmed]
    );
    const stay = ins.rows[0];

    if (role === ROLES.OWNER) {
      await createNotification(client, {
        userId: studentUserId,
        type: "status_update",
        content:
          stayStatus === "completed"
            ? `${listing.owner_name} recorded your completed stay at "${listing.title}". You can now review each other.`
            : `${listing.owner_name} confirmed your stay at "${listing.title}".`,
        referenceType: "stay",
        referenceId: stay.stay_id,
      });
    } else {
      await createNotification(client, {
        userId: Number(listing.owner_user_id),
        type: "status_update",
        content: `${studentName} requested stay confirmation for "${listing.title}".`,
        referenceType: "stay",
        referenceId: stay.stay_id,
      });
    }

    return { stay, created: true };
  });

  if (result.error) {
    return res.status(result.code).json({ message: result.error });
  }

  return res.status(result.created ? 201 : 200).json({
    message:
      role === ROLES.OWNER
        ? result.stay.status === "completed"
          ? "Stay marked completed. Both parties can now submit reviews."
          : "Stay confirmed."
        : "Stay confirmation request sent to the boarding owner.",
    stay: result.stay,
  });
}

/* ------------------------------------------------------------------ */
/* PATCH /api/reviews/stays/:stayId                                   */
/* Owner confirms, completes, or cancels a stay record                */
/* ------------------------------------------------------------------ */
export async function updateStayRecord(req, res) {
  const stayId = Number(req.params.stayId);
  const userId = Number(req.user.sub);
  const statusInput = req.body?.status ? String(req.body.status).toLowerCase() : null;
  const endDate = req.body?.endDate ? String(req.body.endDate).slice(0, 10) : null;

  if (!Number.isInteger(stayId) || stayId <= 0) {
    return res.status(400).json({ message: "Invalid stay ID." });
  }
  if (statusInput && !["active", "completed", "cancelled"].includes(statusInput)) {
    return res.status(400).json({ message: "Status must be 'active', 'completed', or 'cancelled'." });
  }

  const outcome = await withTransaction(async (client) => {
    const curRes = await client.query(
      `SELECT sr.*, l.title AS listing_title, op.user_id AS owner_user_id, ou.full_name AS owner_name, sp.user_id AS student_user_id
       FROM stay_record sr
       JOIN listing l ON l.listing_id = sr.listing_id
       JOIN owner_profile op ON op.owner_id = l.owner_id
       JOIN user_account ou ON ou.user_id = op.user_id
       JOIN student_profile sp ON sp.student_id = sr.student_id
       WHERE sr.stay_id = $1`,
      [stayId]
    );
    if (curRes.rowCount === 0) return { notFound: true };
    const stay = curRes.rows[0];

    if (Number(stay.owner_user_id) !== userId) {
      return { forbidden: true };
    }

    const nextStatus = statusInput || stay.status;
    const ownerConfirmed = nextStatus === "cancelled" ? stay.owner_confirmed : true;
    const endDateExpr =
      nextStatus === "completed" ? "COALESCE($3::date, end_date, CURRENT_DATE)" : "end_date";

    const upd = await client.query(
      `UPDATE stay_record
       SET status = $1,
           owner_confirmed = $2,
           end_date = ${endDateExpr}
       WHERE stay_id = $4
       RETURNING *`,
      [nextStatus, ownerConfirmed, endDate, stayId]
    );

    if (nextStatus !== "cancelled") {
      await createNotification(client, {
        userId: Number(stay.student_user_id),
        type: "status_update",
        content:
          nextStatus === "completed"
            ? `${stay.owner_name} completed your stay at "${stay.listing_title}". You can now rate and review this stay.`
            : `${stay.owner_name} confirmed your stay at "${stay.listing_title}".`,
        referenceType: "stay",
        referenceId: stayId,
      });
    }

    return { stay: upd.rows[0] };
  });

  if (outcome.notFound) return res.status(404).json({ message: "Stay record not found." });
  if (outcome.forbidden) return res.status(403).json({ message: "Only the property owner can update this stay." });

  return res.json({
    message:
      outcome.stay.status === "completed"
        ? "Stay marked completed. Reviews are now unlocked."
        : outcome.stay.status === "cancelled"
        ? "Stay cancelled."
        : "Stay confirmed.",
    stay: outcome.stay,
  });
}

/* ------------------------------------------------------------------ */
/* POST /api/reviews                                                  */
/* Submits a student->owner or owner->student review for a completed  */
/* confirmed stay (persists on user_account even if listing expires)  */
/* ------------------------------------------------------------------ */
export async function submitStayReview(req, res) {
  const userId = Number(req.user.sub);
  const stayId = Number(req.body?.stayId);
  const rating = Number(req.body?.rating);
  const comment = String(req.body?.comment || "").trim();

  if (!Number.isInteger(stayId) || stayId <= 0) {
    return res.status(400).json({ message: "Valid stayId is required." });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: "Rating must be a whole number from 1 to 5." });
  }
  if (!comment) {
    return res.status(400).json({ message: "Please write a short review comment." });
  }
  if (comment.length > 1500) {
    return res.status(400).json({ message: "Review comment cannot exceed 1500 characters." });
  }

  const outcome = await withTransaction(async (client) => {
    const stayRes = await client.query(
      `SELECT
         sr.stay_id, sr.status, sr.owner_confirmed,
         l.title AS listing_title,
         sp.user_id AS student_user_id, su.full_name AS student_name,
         op.user_id AS owner_user_id, ou.full_name AS owner_name
       FROM stay_record sr
       JOIN student_profile sp ON sp.student_id = sr.student_id
       JOIN user_account su ON su.user_id = sp.user_id
       JOIN listing l ON l.listing_id = sr.listing_id
       JOIN owner_profile op ON op.owner_id = l.owner_id
       JOIN user_account ou ON ou.user_id = op.user_id
       WHERE sr.stay_id = $1`,
      [stayId]
    );
    if (stayRes.rowCount === 0) return { error: "Stay record not found.", code: 404 };
    const stay = stayRes.rows[0];

    const isStudent = Number(stay.student_user_id) === userId;
    const isOwner = Number(stay.owner_user_id) === userId;
    if (!isStudent && !isOwner) {
      return { error: "You are not a participant in this stay.", code: 403 };
    }

    if (!stay.owner_confirmed || stay.status !== "completed") {
      return {
        error: "Reviews can only be submitted after the stay is confirmed and completed.",
        code: 400,
      };
    }

    const direction = isStudent ? "student_to_owner" : "owner_to_student";
    const revieweeId = isStudent ? Number(stay.owner_user_id) : Number(stay.student_user_id);
    const reviewerName = isStudent ? stay.student_name : stay.owner_name;

    const dup = await client.query(
      `SELECT review_id FROM review WHERE stay_id = $1 AND direction = $2 LIMIT 1`,
      [stayId, direction]
    );
    if (dup.rowCount > 0) {
      return { error: "You have already reviewed this stay.", code: 409 };
    }

    const ins = await client.query(
      `INSERT INTO review (stay_id, reviewer_id, reviewee_id, direction, rating, comment, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'published', now())
       RETURNING review_id`,
      [stayId, userId, revieweeId, direction, rating, comment]
    );
    const reviewId = Number(ins.rows[0].review_id);

    await createNotification(client, {
      userId: revieweeId,
      type: "status_update",
      content: `${reviewerName} rated your stay at "${stay.listing_title}" ${rating}/5 stars.`,
      referenceType: "review",
      referenceId: reviewId,
    });

    const fullRes = await client.query(
      `SELECT
         r.review_id, r.stay_id, r.reviewer_id, r.reviewee_id, r.direction,
         r.rating, r.comment, r.status, r.created_at,
         ru.full_name AS reviewer_name,
         eu.full_name AS reviewee_name,
         l.listing_id, l.title AS listing_title, l.status AS listing_status, l.room_type,
         sr.start_date AS stay_start_date, sr.end_date AS stay_end_date
       FROM review r
       JOIN user_account ru ON ru.user_id = r.reviewer_id
       JOIN user_account eu ON eu.user_id = r.reviewee_id
       JOIN stay_record sr ON sr.stay_id = r.stay_id
       LEFT JOIN listing l ON l.listing_id = sr.listing_id
       WHERE r.review_id = $1`,
      [reviewId]
    );

    return { review: formatReviewRow(fullRes.rows[0]) };
  });

  if (outcome.error) {
    return res.status(outcome.code).json({ message: outcome.error });
  }

  return res.status(201).json({
    message: "Review published successfully.",
    review: outcome.review,
  });
}

/* ------------------------------------------------------------------ */
/* GET /api/reviews/user/:userId                                      */
/* Returns published reviews received by an owner or student across   */
/* ALL stays (including expired/deleted listings)                     */
/* ------------------------------------------------------------------ */
export async function getUserReviews(req, res) {
  const targetUserId = Number(req.params.userId);
  const directionParam = String(req.query.direction || "").trim();

  if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
    return res.status(400).json({ message: "Invalid user ID." });
  }

  const params = [targetUserId];
  let dirClause = "";
  if (directionParam) {
    if (!VALID_DIRECTIONS.includes(directionParam)) {
      return res.status(400).json({ message: "Invalid review direction." });
    }
    params.push(directionParam);
    dirClause = `AND r.direction = $${params.length}`;
  }

  const { rows } = await query(
    `SELECT
       r.review_id, r.stay_id, r.reviewer_id, r.reviewee_id, r.direction,
       r.rating, r.comment, r.status, r.created_at,
       ru.full_name AS reviewer_name,
       eu.full_name AS reviewee_name,
       l.listing_id, l.title AS listing_title, l.status AS listing_status, l.room_type,
       sr.start_date AS stay_start_date, sr.end_date AS stay_end_date
     FROM review r
     JOIN user_account ru ON ru.user_id = r.reviewer_id
     JOIN user_account eu ON eu.user_id = r.reviewee_id
     JOIN stay_record sr ON sr.stay_id = r.stay_id
     LEFT JOIN listing l ON l.listing_id = sr.listing_id
     WHERE r.reviewee_id = $1
       AND r.status = 'published'
       ${dirClause}
     ORDER BY r.created_at DESC, r.review_id DESC`,
    params
  );

  const formatted = rows.map(formatReviewRow);
  const averageRating =
    formatted.length > 0
      ? Number((formatted.reduce((sum, r) => sum + r.rating, 0) / formatted.length).toFixed(1))
      : null;

  return res.json({
    userId: targetUserId,
    averageRating,
    reviewCount: formatted.length,
    reviews: formatted,
  });
}
