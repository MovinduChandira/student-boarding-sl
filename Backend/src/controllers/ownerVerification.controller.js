import { query, withTransaction } from "../db.js";
import { createNotification } from "../utils/notifications.js";

const REQUIRED_CRITERIA = ["identity", "ownership", "contact"];

function mapDbStatusToUi(status) {
  const s = String(status || "pending").toLowerCase();
  if (s === "approved" || s === "verified") return "Verified";
  if (s === "rejected" || s === "not verified") return "Rejected";
  return "Pending";
}

function normaliseIncomingStatus(status) {
  const s = String(status || "").trim().toLowerCase();
  if (s === "verified" || s === "approved") return "approved";
  if (s === "rejected" || s === "not verified") return "rejected";
  if (s === "pending") return "pending";
  return null;
}

/* ------------------------------------------------------------------ */
/* GET /api/admin/owner-verifications                                 */
/* Returns all registered boarding owners with verification state      */
/* ------------------------------------------------------------------ */
export async function getOwnerVerifications(req, res) {
  const statusFilter = normaliseIncomingStatus(req.query.status);
  const search = String(req.query.q || "").trim().toLowerCase();

  const values = [];
  const conditions = [`u.role = 'owner'`];

  if (statusFilter) {
    values.push(statusFilter);
    conditions.push(`lower(coalesce(av.status, 'pending')) = $${values.length}`);
  }

  if (search) {
    values.push(`%${search}%`);
    conditions.push(`(
      lower(u.full_name) LIKE $${values.length}
      OR lower(u.email) LIKE $${values.length}
      OR lower(coalesce(op.business_address, '')) LIKE $${values.length}
      OR lower(op.nic_number) LIKE $${values.length}
      OR CAST(op.owner_id AS text) LIKE $${values.length}
    )`);
  }

  const { rows } = await query(
    `SELECT
       op.owner_id AS id,
       u.user_id AS "userId",
       u.full_name AS name,
       u.email,
       u.phone,
       op.nic_number AS nic,
       COALESCE(NULLIF(trim(op.business_address), ''), 'Not provided') AS location,
       av.verification_id AS "verificationId",
       COALESCE(av.status, 'pending') AS "rawStatus",
       COALESCE(av.checks, '{}'::jsonb) AS checks,
       COALESCE(av.remarks, '') AS remarks,
       av.decided_at AS "decidedAt",
       COALESCE(av.created_at, op.created_at, u.created_at) AS "createdAt"
     FROM owner_profile op
     JOIN user_account u ON u.user_id = op.user_id
     LEFT JOIN LATERAL (
       SELECT verification_id, status, checks, remarks, decided_at, created_at
       FROM account_verification
       WHERE user_id = op.user_id
       ORDER BY verification_id DESC
       LIMIT 1
     ) av ON true
     WHERE ${conditions.join(" AND ")}
     ORDER BY
       CASE WHEN COALESCE(av.status, 'pending') = 'pending' THEN 0 ELSE 1 END,
       COALESCE(av.created_at, op.created_at, u.created_at) DESC,
       op.owner_id DESC`,
    values
  );

  const formatted = rows.map((row) => {
    const uiStatus = mapDbStatusToUi(row.rawStatus);
    const checks =
      uiStatus === "Verified" && (!row.checks || Object.keys(row.checks).length === 0)
        ? { identity: true, ownership: true, contact: true }
        : row.checks || {};

    return {
      id: row.id,
      userId: row.userId,
      verificationId: row.verificationId,
      name: row.name,
      email: row.email,
      phone: row.phone,
      nic: row.nic,
      location: row.location,
      status: uiStatus,
      checks,
      remarks: row.remarks,
      decidedAt: row.decidedAt,
      createdAt: row.createdAt,
    };
  });

  return res.json(formatted);
}

/* ------------------------------------------------------------------ */
/* PATCH /api/admin/owner-verifications/:id                           */
/* Admin verifies, rejects (not verified), or reopens an owner        */
/* ------------------------------------------------------------------ */
export async function updateOwnerVerification(req, res) {
  const ownerId = Number(req.params.id);
  const dbStatus = normaliseIncomingStatus(req.body.status);
  const remarks = String(req.body.remarks || "").trim();
  const incomingChecks = req.body.checks && typeof req.body.checks === "object" ? req.body.checks : null;

  if (!Number.isInteger(ownerId) || ownerId <= 0) {
    return res.status(400).json({ message: "Invalid owner ID." });
  }

  if (!dbStatus) {
    return res.status(400).json({ message: "Status must be 'Verified', 'Rejected', or 'Pending'." });
  }

  let checksToSave = {};
  if (dbStatus === "pending") {
    checksToSave = {};
  } else if (incomingChecks) {
    checksToSave = {
      identity: Boolean(incomingChecks.identity),
      ownership: Boolean(incomingChecks.ownership),
      contact: Boolean(incomingChecks.contact),
    };
  }

  if (dbStatus === "approved" && incomingChecks) {
    const allChecked = REQUIRED_CRITERIA.every((key) => checksToSave[key] === true);
    if (!allChecked) {
      return res.status(400).json({ message: "Complete all verification criteria first." });
    }
  } else if (dbStatus === "approved" && !incomingChecks) {
    checksToSave = { identity: true, ownership: true, contact: true };
  }

  const updated = await withTransaction(async (client) => {
    const ownerRes = await client.query(
      `SELECT op.owner_id, op.user_id, u.full_name
       FROM owner_profile op
       JOIN user_account u ON u.user_id = op.user_id
       WHERE op.owner_id = $1`,
      [ownerId]
    );
    if (ownerRes.rowCount === 0) {
      return null;
    }

    const { user_id: targetUserId, full_name: ownerName } = ownerRes.rows[0];

    const adminRes = await client.query(`SELECT admin_id FROM admin WHERE user_id = $1`, [req.user.sub]);
    let adminId = adminRes.rows[0]?.admin_id;
    if (!adminId) {
      const fallback = await client.query(`SELECT admin_id FROM admin LIMIT 1`);
      adminId = fallback.rows[0]?.admin_id || null;
    }

    const latestRes = await client.query(
      `SELECT verification_id FROM account_verification WHERE user_id = $1 ORDER BY verification_id DESC LIMIT 1`,
      [targetUserId]
    );

    const decidedAtSql = dbStatus === "pending" ? "NULL" : "now()";
    const verifierToSet = dbStatus === "pending" ? null : adminId;
    const remarksToSet = dbStatus === "pending" ? "" : remarks;

    let savedRow;
    if (latestRes.rowCount > 0) {
      const verificationId = latestRes.rows[0].verification_id;
      const upd = await client.query(
        `UPDATE account_verification
         SET status = $1,
             verifier_id = $2,
             remarks = $3,
             checks = $4::jsonb,
             decided_at = ${decidedAtSql}
         WHERE verification_id = $5
         RETURNING verification_id, status, checks, remarks, decided_at`,
        [dbStatus, verifierToSet, remarksToSet, JSON.stringify(checksToSave), verificationId]
      );
      savedRow = upd.rows[0];
    } else {
      const ins = await client.query(
        `INSERT INTO account_verification (user_id, verifier_id, status, remarks, checks, decided_at, created_at)
         VALUES ($1, $2, $3, $4, $5::jsonb, ${decidedAtSql}, now())
         RETURNING verification_id, status, checks, remarks, decided_at`,
        [targetUserId, verifierToSet, dbStatus, remarksToSet, JSON.stringify(checksToSave)]
      );
      savedRow = ins.rows[0];
    }

    const uiStatus = mapDbStatusToUi(savedRow.status);
    await createNotification(client, {
      userId: targetUserId,
      type: "status_update",
      content:
        uiStatus === "Verified"
          ? "Your boarding owner verification has been approved."
          : uiStatus === "Rejected"
          ? `Your owner verification was marked Not Verified${remarksToSet ? `: ${remarksToSet}` : "."}`
          : "Your boarding owner verification status was set back to Pending.",
      referenceType: "verification",
      referenceId: ownerId,
    });

    return {
      id: ownerId,
      userId: targetUserId,
      name: ownerName,
      verificationId: savedRow.verification_id,
      status: uiStatus,
      checks: savedRow.checks || {},
      remarks: savedRow.remarks || "",
      decidedAt: savedRow.decided_at,
    };
  });

  if (!updated) {
    return res.status(404).json({ message: "Owner not found." });
  }

  return res.json({
    message:
      updated.status === "Verified"
        ? `${updated.name} has been verified.`
        : updated.status === "Rejected"
        ? `${updated.name}'s verification has been rejected.`
        : `${updated.name}'s verification has been reopened.`,
    verification: updated,
  });
}
