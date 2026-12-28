import { query, withTransaction } from "../db.js";
import { ROLES } from "../utils/validators.js";

const MANAGED_ROLES = [ROLES.OWNER, ROLES.STUDENT];

const YEAR_MAP = {
  1: "1st Year",
  2: "2nd Year",
  3: "3rd Year",
  4: "4th Year",
  5: "5th Year",
};

function mapVerificationStatus(rawStatus) {
  const s = String(rawStatus || "pending").toLowerCase();
  if (s === "approved" || s === "verified") return "Verified";
  if (s === "rejected" || s === "not verified") return "Rejected";
  return "Pending";
}

function formatUserRow(row) {
  const base = {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || "",
    role: row.role,
    accountStatus: String(row.accountStatus || "active").toLowerCase(),
    strikeCount: Number(row.strikeCount || 0),
    emailVerified: Boolean(row.emailVerified),
    createdAt: row.createdAt,
    lastLoginAt: row.lastLoginAt,
  };

  if (row.role === ROLES.OWNER) {
    return {
      ...base,
      ownerId: row.ownerId,
      nic: row.nic || "",
      location: row.location || "",
      verificationStatus: mapVerificationStatus(row.verificationStatus),
      listingCount: Number(row.listingCount || 0),
    };
  }

  return {
    ...base,
    studentId: row.studentId,
    university: row.university || "",
    faculty: row.faculty || "",
    year: row.year ? YEAR_MAP[Number(row.year)] || `${row.year} Year` : "",
    studentRegNo: row.studentRegNo || "",
  };
}

const USER_SELECT_SQL = `
  SELECT
    u.user_id AS id,
    u.full_name AS name,
    u.email,
    u.phone,
    u.role,
    COALESCE(u.account_status, 'active') AS "accountStatus",
    COALESCE(u.strike_count, 0) AS "strikeCount",
    COALESCE(u.email_verified, false) AS "emailVerified",
    u.created_at AS "createdAt",
    u.last_login_at AS "lastLoginAt",
    op.owner_id AS "ownerId",
    op.nic_number AS nic,
    COALESCE(NULLIF(trim(op.business_address), ''), 'Not provided') AS location,
    COALESCE(av.status, 'pending') AS "verificationStatus",
    (
      SELECT COUNT(*)::int
      FROM listing l
      WHERE l.owner_id = op.owner_id AND l.status <> 'deleted'
    ) AS "listingCount",
    sp.student_id AS "studentId",
    univ.name AS university,
    sp.faculty,
    sp.year_of_study AS year,
    sp.student_reg_no AS "studentRegNo"
  FROM user_account u
  LEFT JOIN owner_profile op ON op.user_id = u.user_id
  LEFT JOIN LATERAL (
    SELECT status
    FROM account_verification
    WHERE user_id = u.user_id
    ORDER BY verification_id DESC
    LIMIT 1
  ) av ON u.role = 'owner'
  LEFT JOIN student_profile sp ON sp.user_id = u.user_id
  LEFT JOIN university univ ON univ.university_id = sp.university_id
`;

/* ------------------------------------------------------------------ */
/* GET /api/admin/users                                               */
/* Returns all boarding owner and student accounts                    */
/* ------------------------------------------------------------------ */
export async function getAdminUsers(req, res) {
  const roleFilter = String(req.query.role || "").trim().toLowerCase();
  const statusFilter = String(req.query.status || "").trim().toLowerCase();
  const search = String(req.query.q || "").trim().toLowerCase();

  const values = [];
  const conditions = [`u.role IN ('owner', 'student')`];

  if (MANAGED_ROLES.includes(roleFilter)) {
    values.push(roleFilter);
    conditions.push(`u.role = $${values.length}`);
  }

  if (["active", "suspended"].includes(statusFilter)) {
    values.push(statusFilter);
    conditions.push(`lower(coalesce(u.account_status, 'active')) = $${values.length}`);
  }

  if (search) {
    values.push(`%${search}%`);
    conditions.push(`(
      lower(u.full_name) LIKE $${values.length}
      OR lower(u.email) LIKE $${values.length}
      OR lower(coalesce(u.phone, '')) LIKE $${values.length}
      OR lower(coalesce(op.nic_number, '')) LIKE $${values.length}
      OR lower(coalesce(sp.student_reg_no, '')) LIKE $${values.length}
      OR lower(coalesce(univ.name, '')) LIKE $${values.length}
      OR CAST(u.user_id AS text) LIKE $${values.length}
    )`);
  }

  const { rows } = await query(
    `${USER_SELECT_SQL}
     WHERE ${conditions.join(" AND ")}
     ORDER BY u.created_at DESC NULLS LAST, u.user_id DESC`,
    values
  );

  return res.json(rows.map(formatUserRow));
}

/* ------------------------------------------------------------------ */
/* PATCH /api/admin/users/:id                                         */
/* Admin suspends/activates or updates strikes on owner/student acct  */
/* ------------------------------------------------------------------ */
export async function updateAdminUser(req, res) {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ message: "Invalid user ID." });
  }

  const action = String(req.body?.action || "").trim().toLowerCase();
  const requestedStatus = String(req.body?.accountStatus || req.body?.status || "").trim().toLowerCase();

  if (
    !["suspend", "activate", "add_strike", "reset_strikes"].includes(action) &&
    !["active", "suspended"].includes(requestedStatus)
  ) {
    return res.status(400).json({
      message: "Specify a valid accountStatus ('active' or 'suspended') or action.",
    });
  }

  const result = await withTransaction(async (client) => {
    const existingRes = await client.query(
      `SELECT user_id, full_name, role, COALESCE(account_status, 'active') AS account_status,
              COALESCE(strike_count, 0) AS strike_count
       FROM user_account
       WHERE user_id = $1 AND role IN ('owner', 'student')`,
      [userId]
    );
    if (existingRes.rowCount === 0) {
      return null;
    }

    const current = existingRes.rows[0];
    let nextStatus = String(current.account_status || "active").toLowerCase();
    let nextStrikes = Number(current.strike_count || 0);
    let message = "Account updated.";

    if (action === "add_strike") {
      nextStrikes = Math.min(3, nextStrikes + 1);
      if (nextStrikes >= 3) {
        nextStatus = "suspended";
        message = `${current.full_name} reached 3 strikes and has been suspended.`;
      } else {
        message = `Strike added to ${current.full_name} (${nextStrikes}/3).`;
      }
    } else if (action === "reset_strikes") {
      nextStrikes = 0;
      nextStatus = "active";
      message = `Strikes cleared and ${current.full_name}'s account is active.`;
    } else if (action === "suspend" || requestedStatus === "suspended") {
      nextStatus = "suspended";
      message = `${current.full_name}'s account has been suspended.`;
    } else if (action === "activate" || requestedStatus === "active") {
      nextStatus = "active";
      message = `${current.full_name}'s account has been activated.`;
    }

    await client.query(
      `UPDATE user_account
       SET account_status = $1, strike_count = $2
       WHERE user_id = $3`,
      [nextStatus, nextStrikes, userId]
    );

    const refreshed = await client.query(`${USER_SELECT_SQL} WHERE u.user_id = $1`, [userId]);
    return {
      message,
      user: formatUserRow(refreshed.rows[0]),
    };
  });

  if (!result) {
    return res.status(404).json({ message: "User account not found." });
  }

  return res.json(result);
}

/* ------------------------------------------------------------------ */
/* DELETE /api/admin/users/:id                                        */
/* Admin deletes a student or owner account with no blocking records  */
/* ------------------------------------------------------------------ */
export async function deleteAdminUser(req, res) {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ message: "Invalid user ID." });
  }

  try {
    const deleted = await withTransaction(async (client) => {
      const userRes = await client.query(
        `SELECT user_id, full_name, role
         FROM user_account
         WHERE user_id = $1 AND role IN ('owner', 'student')`,
        [userId]
      );
      if (userRes.rowCount === 0) return null;

      await client.query(`DELETE FROM account_verification WHERE user_id = $1`, [userId]);
      await client.query(`DELETE FROM owner_profile WHERE user_id = $1`, [userId]);
      await client.query(`DELETE FROM student_profile WHERE user_id = $1`, [userId]);
      await client.query(`DELETE FROM user_account WHERE user_id = $1`, [userId]);

      return userRes.rows[0];
    });

    if (!deleted) {
      return res.status(404).json({ message: "User account not found." });
    }

    return res.json({ message: `${deleted.full_name}'s account has been deleted.` });
  } catch (err) {
    if (err.code === "23503") {
      return res.status(409).json({
        message: "This account has existing listings or activity records. Suspend the account instead.",
      });
    }
    throw err;
  }
}
