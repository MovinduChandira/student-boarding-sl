import { query, withTransaction } from "../db.js";
import { ROLES } from "../utils/validators.js";
import { ensureReportSchema } from "../utils/reportSchema.js";
import { createNotification } from "../utils/notifications.js";

const STUDENT_REPORT_TYPES = ["Activity Summary", "Dispute History"];
const OWNER_REPORT_TYPES = [
  "Activity Summary",
  "Listing Performance",
  "Dispute History",
  "Payment & Billing Summary",
];

function formatDateStr(val) {
  if (!val) return "-";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toISOString().slice(0, 10);
}

async function resolveAdminId(client, userId) {
  const res = await client.query(`SELECT admin_id FROM admin WHERE user_id = $1`, [userId]);
  if (res.rowCount > 0) return res.rows[0].admin_id;
  const fallback = await client.query(`SELECT admin_id FROM admin LIMIT 1`);
  return fallback.rows[0]?.admin_id || null;
}

function formatRequestRow(row) {
  return {
    id: row.request_id,
    requesterId: row.requester_id,
    requesterName: row.requester_name || "",
    requesterEmail: row.requester_email || "",
    requesterRole: row.requester_role,
    reportType: row.report_type,
    periodMonths: Number(row.period_months || 6),
    notes: row.notes || "",
    status: row.status,
    adminNotes: row.admin_notes || "",
    generatedPayload: row.generated_payload || null,
    generatedAt: row.generated_at,
    createdAt: row.created_at,
  };
}

async function compileUserReport(client, requestRow) {
  const userId = requestRow.requester_id;
  const role = requestRow.requester_role;
  const reportType = requestRow.report_type;
  const months = Math.max(1, Math.min(24, Number(requestRow.period_months || 6)));

  const userRes = await client.query(
    `SELECT user_id, full_name, email, phone, account_status, COALESCE(strike_count, 0) AS strike_count, created_at, last_login_at
     FROM user_account WHERE user_id = $1`,
    [userId]
  );
  const user = userRes.rows[0] || {};

  if (reportType === "Dispute History") {
    const [reportsRes, strikesRes] = await Promise.all([
      client.query(
        `SELECT r.report_id, r.report_type, r.description, r.status, r.resolution_note,
                r.created_at, r.resolved_at, l.title AS listing_title,
                CASE WHEN r.reporter_id = $1 THEN 'Submitted by you' ELSE 'Filed regarding you/listing' END AS involvement
         FROM report r
         LEFT JOIN listing l ON l.listing_id = r.listing_id
         WHERE (r.reporter_id = $1 OR r.reported_user_id = $1)
           AND r.created_at >= now() - ($2 || ' months')::interval
         ORDER BY r.created_at DESC`,
        [userId, months]
      ),
      client.query(
        `SELECT strike_id, reason, is_active, issued_at
         FROM strike
         WHERE user_id = $1
         ORDER BY issued_at DESC`,
        [userId]
      ),
    ]);

    const rows = reportsRes.rows;
    const resolved = rows.filter((r) => String(r.status || "").toLowerCase() === "resolved").length;
    const open = rows.length - resolved;
    const activeStrikes = strikesRes.rows.filter((s) => s.is_active).length;

    return {
      title: `${reportType} — ${user.full_name || "User"}`,
      requesterRole: role,
      periodMonths: months,
      generatedAt: new Date().toISOString(),
      cards: [
        { label: "Total Disputes / Reports", value: String(rows.length), note: `Last ${months} months` },
        { label: "Resolved", value: String(resolved), note: "Closed by administrators" },
        { label: "Open / Pending", value: String(open), note: "Under review" },
        { label: "Active Strikes", value: `${activeStrikes} / 3`, note: `Account status: ${user.account_status || "active"}` },
      ],
      table: {
        title: "Dispute & Moderation Records",
        head: ["Date", "Category", "Role", "Listing", "Status", "Resolution Note"],
        rows: rows.map((r) => [
          formatDateStr(r.created_at),
          r.report_type || "General",
          r.involvement,
          r.listing_title || "-",
          r.status || "pending",
          r.resolution_note || r.description || "-",
        ]),
        empty: "No dispute or moderation records found in this period.",
      },
    };
  }

  if (reportType === "Listing Performance" && role === ROLES.OWNER) {
    const perfRes = await client.query(
      `SELECT
         l.listing_id,
         l.title,
         l.room_type,
         l.monthly_rent,
         l.status,
         l.created_at,
         (SELECT COUNT(*)::int FROM favourite f WHERE f.listing_id = l.listing_id) AS favourites_count,
         (SELECT COUNT(*)::int FROM conversation c WHERE c.listing_id = l.listing_id) AS inquiries_count,
         (SELECT COUNT(*)::int FROM stay_record sr WHERE sr.listing_id = l.listing_id) AS stays_count,
         (SELECT COUNT(*)::int FROM review rv JOIN stay_record sr2 ON sr2.stay_id = rv.stay_id WHERE sr2.listing_id = l.listing_id) AS reviews_count,
         (SELECT ROUND(AVG(rv.rating), 1) FROM review rv JOIN stay_record sr2 ON sr2.stay_id = rv.stay_id WHERE sr2.listing_id = l.listing_id) AS avg_rating
       FROM listing l
       JOIN owner_profile op ON op.owner_id = l.owner_id
       WHERE op.user_id = $1 AND l.status <> 'deleted'
       ORDER BY l.created_at DESC`,
      [userId]
    );

    const list = perfRes.rows;
    const totalFaves = list.reduce((s, x) => s + Number(x.favourites_count || 0), 0);
    const totalInq = list.reduce((s, x) => s + Number(x.inquiries_count || 0), 0);
    const approvedCount = list.filter((x) => x.status === "approved").length;

    return {
      title: `Listing Performance — ${user.full_name || "Boarding Owner"}`,
      requesterRole: role,
      periodMonths: months,
      generatedAt: new Date().toISOString(),
      cards: [
        { label: "Total Listings", value: String(list.length), note: `${approvedCount} active / approved` },
        { label: "Total Student Saves", value: String(totalFaves), note: "Favourites across listings" },
        { label: "Total Inquiries", value: String(totalInq), note: "Student message threads" },
        {
          label: "Total Reviews",
          value: String(list.reduce((s, x) => s + Number(x.reviews_count || 0), 0)),
          note: "Verified student feedback",
        },
      ],
      table: {
        title: "Per-Listing Performance Breakdown",
        head: ["Listing", "Room Type", "Rent (Rs.)", "Status", "Saves", "Inquiries", "Reviews (Avg)"],
        rows: list.map((l) => [
          l.title,
          l.room_type || "-",
          Number(l.monthly_rent || 0).toLocaleString(),
          l.status,
          String(l.favourites_count || 0),
          String(l.inquiries_count || 0),
          `${l.reviews_count || 0}${l.avg_rating ? ` (${l.avg_rating}★)` : ""}`,
        ]),
        empty: "No listings found for this owner.",
      },
    };
  }

  if (reportType === "Payment & Billing Summary" && role === ROLES.OWNER) {
    const payRes = await client.query(
      `SELECT
         p.payment_id,
         p.amount,
         p.status,
         p.gateway_txn_ref,
         COALESCE(p.confirmed_at, p.initiated_at) AS paid_at,
         pp.name AS plan_name,
         inv.invoice_no,
         l.title AS listing_title,
         COALESCE((SELECT SUM(r.amount) FROM refund r WHERE r.payment_id = p.payment_id AND lower(coalesce(r.status, '')) = 'processed'), 0) AS refunded
       FROM payment p
       JOIN owner_plan op ON op.owner_plan_id = p.owner_plan_id
       JOIN owner_profile opr ON opr.owner_id = op.owner_id
       LEFT JOIN pricing_plan pp ON pp.plan_id = op.plan_id
       LEFT JOIN invoice inv ON inv.payment_id = p.payment_id
       LEFT JOIN listing l ON l.listing_id = op.listing_id
       WHERE opr.user_id = $1
         AND COALESCE(p.confirmed_at, p.initiated_at) >= now() - ($2 || ' months')::interval
       ORDER BY COALESCE(p.confirmed_at, p.initiated_at) DESC`,
      [userId, months]
    );

    const rows = payRes.rows;
    const totalPaid = rows
      .filter((r) => ["successful", "paid", "completed", "refunded"].includes(String(r.status || "").toLowerCase()))
      .reduce((s, r) => s + Number(r.amount || 0), 0);
    const totalRefunded = rows.reduce((s, r) => s + Number(r.refunded || 0), 0);

    return {
      title: `Payment & Billing Summary — ${user.full_name || "Boarding Owner"}`,
      requesterRole: role,
      periodMonths: months,
      generatedAt: new Date().toISOString(),
      cards: [
        { label: "Transactions", value: String(rows.length), note: `Last ${months} months` },
        { label: "Total Paid", value: `Rs. ${totalPaid.toLocaleString()}`, note: "Confirmed payments" },
        { label: "Total Refunded", value: `Rs. ${totalRefunded.toLocaleString()}`, note: "Processed refunds" },
        { label: "Net Spend", value: `Rs. ${Math.max(0, totalPaid - totalRefunded).toLocaleString()}`, note: "After refunds" },
      ],
      table: {
        title: "Payments & Invoices",
        head: ["Date", "Invoice", "Plan / Listing", "Amount (Rs.)", "Status", "Refunded (Rs.)"],
        rows: rows.map((p) => [
          formatDateStr(p.paid_at),
          p.invoice_no || p.gateway_txn_ref || `#${p.payment_id}`,
          p.listing_title ? `${p.plan_name} (${p.listing_title})` : p.plan_name || "-",
          Number(p.amount || 0).toLocaleString(),
          p.status,
          Number(p.refunded || 0).toLocaleString(),
        ]),
        empty: "No payment transactions found in this period.",
      },
    };
  }

  // Default: Activity Summary (Student or Owner)
  if (role === ROLES.STUDENT) {
    const [countsRes, recentRes] = await Promise.all([
      client.query(
        `SELECT
           (SELECT COUNT(*)::int FROM favourite f JOIN student_profile sp ON sp.student_id = f.student_id WHERE sp.user_id = $1) AS favourites_count,
           (SELECT COUNT(*)::int FROM review r WHERE r.reviewer_id = $1) AS reviews_count,
           (SELECT COUNT(*)::int FROM conversation c JOIN student_profile sp ON sp.student_id = c.student_id WHERE sp.user_id = $1) AS inquiries_count,
           (SELECT COUNT(*)::int FROM report rp WHERE rp.reporter_id = $1) AS reports_count`,
        [userId]
      ),
      client.query(
        `SELECT 'Saved Boarding' AS kind, l.title AS detail, f.saved_at AS happened_at
         FROM favourite f
         JOIN student_profile sp ON sp.student_id = f.student_id
         JOIN listing l ON l.listing_id = f.listing_id
         WHERE sp.user_id = $1
         UNION ALL
         SELECT 'Review Submitted' AS kind, COALESCE(l.title, 'Boarding Stay') || ' (' || r.rating || '/5)' AS detail, r.created_at AS happened_at
         FROM review r
         LEFT JOIN stay_record sr ON sr.stay_id = r.stay_id
         LEFT JOIN listing l ON l.listing_id = sr.listing_id
         WHERE r.reviewer_id = $1
         UNION ALL
         SELECT 'Report Filed' AS kind, COALESCE(rp.report_type, 'Report') || ' — ' || COALESCE(rp.status, 'pending') AS detail, rp.created_at AS happened_at
         FROM report rp
         WHERE rp.reporter_id = $1
         ORDER BY happened_at DESC NULLS LAST
         LIMIT 20`,
        [userId]
      ),
    ]);
    const c = countsRes.rows[0] || {};
    return {
      title: `Student Activity Summary — ${user.full_name || "Student"}`,
      requesterRole: role,
      periodMonths: months,
      generatedAt: new Date().toISOString(),
      cards: [
        { label: "Saved Listings", value: String(c.favourites_count || 0), note: "Favourites" },
        { label: "Reviews Written", value: String(c.reviews_count || 0), note: "Boarding feedback" },
        { label: "Owner Inquiries", value: String(c.inquiries_count || 0), note: "Conversations started" },
        { label: "Reports Submitted", value: String(c.reports_count || 0), note: `Member since ${formatDateStr(user.created_at)}` },
      ],
      table: {
        title: "Recent Account Activity",
        head: ["Activity", "Details", "Date"],
        rows: recentRes.rows.map((r) => [r.kind, r.detail || "-", formatDateStr(r.happened_at)]),
        empty: "No recorded activity found.",
      },
    };
  }

  // Owner Activity Summary
  const [ownerStatsRes, ownerListingsRes] = await Promise.all([
    client.query(
      `SELECT
         (SELECT COUNT(*)::int FROM listing l JOIN owner_profile op ON op.owner_id = l.owner_id WHERE op.user_id = $1 AND l.status <> 'deleted') AS total_listings,
         (SELECT COUNT(*)::int FROM listing l JOIN owner_profile op ON op.owner_id = l.owner_id WHERE op.user_id = $1 AND l.status = 'approved') AS approved_listings,
         (SELECT COUNT(*)::int FROM conversation c JOIN owner_profile op ON op.owner_id = c.owner_id WHERE op.user_id = $1) AS inquiries_count,
         (SELECT COALESCE(av.status, 'pending') FROM account_verification av WHERE av.user_id = $1 ORDER BY av.verification_id DESC LIMIT 1) AS verification_status`,
      [userId]
    ),
    client.query(
      `SELECT l.title, l.room_type, l.monthly_rent, l.status, l.created_at
       FROM listing l
       JOIN owner_profile op ON op.owner_id = l.owner_id
       WHERE op.user_id = $1 AND l.status <> 'deleted'
       ORDER BY l.created_at DESC
       LIMIT 20`,
      [userId]
    ),
  ]);
  const os = ownerStatsRes.rows[0] || {};
  return {
    title: `Owner Activity Summary — ${user.full_name || "Boarding Owner"}`,
    requesterRole: role,
    periodMonths: months,
    generatedAt: new Date().toISOString(),
    cards: [
      { label: "Total Listings", value: String(os.total_listings || 0), note: `${os.approved_listings || 0} active` },
      { label: "Verification Status", value: String(os.verification_status || "pending"), note: "Owner NIC check" },
      { label: "Student Inquiries", value: String(os.inquiries_count || 0), note: "Conversations" },
      { label: "Strikes", value: `${user.strike_count || 0} / 3`, note: `Status: ${user.account_status || "active"}` },
    ],
    table: {
      title: "Owner Listings Overview",
      head: ["Listing", "Room Type", "Rent (Rs.)", "Status", "Created"],
      rows: ownerListingsRes.rows.map((l) => [
        l.title,
        l.room_type || "-",
        Number(l.monthly_rent || 0).toLocaleString(),
        l.status,
        formatDateStr(l.created_at),
      ]),
      empty: "No listings found for this owner.",
    },
  };
}

/* ------------------------------------------------------------------ */
/* GET /api/reports/my-requests  (Student / Owner)                    */
/* ------------------------------------------------------------------ */
export async function getMyReportRequests(req, res) {
  await ensureReportSchema({ query });
  const { rows } = await query(
    `SELECT rr.*, u.full_name AS requester_name, u.email AS requester_email
     FROM report_request rr
     JOIN user_account u ON u.user_id = rr.requester_id
     WHERE rr.requester_id = $1
     ORDER BY rr.created_at DESC, rr.request_id DESC`,
    [req.user.sub]
  );
  return res.json(rows.map(formatRequestRow));
}

/* ------------------------------------------------------------------ */
/* POST /api/reports/requests  (Student / Owner)                      */
/* ------------------------------------------------------------------ */
export async function createReportRequest(req, res) {
  await ensureReportSchema({ query });
  const role = req.user.role;
  const allowed = role === ROLES.OWNER ? OWNER_REPORT_TYPES : STUDENT_REPORT_TYPES;
  const reportType = String(req.body?.reportType || "").trim();
  const periodMonths = Number(req.body?.periodMonths || 6);
  const notes = String(req.body?.notes || "").trim();

  if (!allowed.includes(reportType)) {
    return res.status(400).json({ message: `Report type must be one of: ${allowed.join(", ")}.` });
  }
  if (![3, 6, 12].includes(periodMonths)) {
    return res.status(400).json({ message: "Reporting period must be 3, 6, or 12 months." });
  }

  const { rows } = await query(
    `INSERT INTO report_request (requester_id, requester_role, report_type, period_months, notes, status, created_at)
     VALUES ($1, $2, $3, $4, $5, 'pending', now())
     RETURNING *`,
    [req.user.sub, role, reportType, periodMonths, notes || null]
  );

  return res.status(201).json({
    message: "Report request submitted to administrators.",
    request: formatRequestRow(rows[0]),
  });
}

/* ------------------------------------------------------------------ */
/* GET /api/admin/report-requests                                     */
/* ------------------------------------------------------------------ */
export async function getAdminReportRequests(req, res) {
  await ensureReportSchema({ query });
  const statusFilter = String(req.query.status || "").trim().toLowerCase();
  const roleFilter = String(req.query.role || "").trim().toLowerCase();

  const conditions = [];
  const values = [];
  if (statusFilter && statusFilter !== "all") {
    values.push(statusFilter);
    conditions.push(`lower(rr.status) = $${values.length}`);
  }
  if (roleFilter && ["student", "owner"].includes(roleFilter)) {
    values.push(roleFilter);
    conditions.push(`lower(rr.requester_role) = $${values.length}`);
  }
  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const { rows } = await query(
    `SELECT rr.*, u.full_name AS requester_name, u.email AS requester_email
     FROM report_request rr
     JOIN user_account u ON u.user_id = rr.requester_id
     ${whereClause}
     ORDER BY CASE WHEN rr.status = 'pending' THEN 0 WHEN rr.status = 'in_review' THEN 1 ELSE 2 END,
              rr.created_at DESC, rr.request_id DESC`,
    values
  );

  return res.json(rows.map(formatRequestRow));
}

/* ------------------------------------------------------------------ */
/* POST /api/admin/report-requests/:id/generate                       */
/* Admin reviews request and generates the requested report on demand */
/* ------------------------------------------------------------------ */
export async function generateAdminReportRequest(req, res) {
  const requestId = Number(req.params.id);
  const adminNotes = String(req.body?.adminNotes || "").trim();

  if (!Number.isInteger(requestId) || requestId <= 0) {
    return res.status(400).json({ message: "Invalid request ID." });
  }

  const result = await withTransaction(async (client) => {
    await ensureReportSchema(client);
    const reqRes = await client.query(
      `SELECT rr.*, u.full_name AS requester_name, u.email AS requester_email
       FROM report_request rr
       JOIN user_account u ON u.user_id = rr.requester_id
       WHERE rr.request_id = $1`,
      [requestId]
    );
    if (reqRes.rowCount === 0) return null;

    const requestRow = reqRes.rows[0];
    const payload = await compileUserReport(client, requestRow);
    const adminId = await resolveAdminId(client, req.user.sub);

    const upd = await client.query(
      `UPDATE report_request
       SET status = 'generated',
           reviewed_by = $1,
           admin_notes = COALESCE(NULLIF($2, ''), admin_notes, 'Report generated by administrator.'),
           generated_payload = $3::jsonb,
           generated_at = now()
       WHERE request_id = $4
       RETURNING *`,
      [adminId, adminNotes, JSON.stringify(payload), requestId]
    );

    await createNotification(client, {
      userId: requestRow.requester_id,
      type: "status_update",
      content: `Your requested ${requestRow.report_type} report has been generated and is ready to view.`,
      referenceType: "report_request",
      referenceId: requestId,
    });

    return formatRequestRow({
      ...upd.rows[0],
      requester_name: requestRow.requester_name,
      requester_email: requestRow.requester_email,
    });
  });

  if (!result) {
    return res.status(404).json({ message: "Report request not found." });
  }

  return res.json({
    message: "Requested report generated and delivered to user.",
    request: result,
  });
}

/* ------------------------------------------------------------------ */
/* PATCH /api/admin/report-requests/:id                               */
/* Admin marks request in_review or rejected                          */
/* ------------------------------------------------------------------ */
export async function updateAdminReportRequest(req, res) {
  const requestId = Number(req.params.id);
  const status = String(req.body?.status || "").trim().toLowerCase();
  const adminNotes = String(req.body?.adminNotes || "").trim();

  if (!Number.isInteger(requestId) || requestId <= 0) {
    return res.status(400).json({ message: "Invalid request ID." });
  }
  if (!["in_review", "rejected"].includes(status)) {
    return res.status(400).json({ message: "Status must be 'in_review' or 'rejected'." });
  }
  if (status === "rejected" && !adminNotes) {
    return res.status(400).json({ message: "Admin note/reason is required when declining a request." });
  }

  const result = await withTransaction(async (client) => {
    await ensureReportSchema(client);
    const adminId = await resolveAdminId(client, req.user.sub);
    const upd = await client.query(
      `UPDATE report_request
       SET status = $1,
           reviewed_by = $2,
           admin_notes = $3
       WHERE request_id = $4
       RETURNING *`,
      [status, adminId, adminNotes || null, requestId]
    );
    if (upd.rowCount === 0) return null;

    const uRes = await client.query(`SELECT full_name, email FROM user_account WHERE user_id = $1`, [
      upd.rows[0].requester_id,
    ]);

    await createNotification(client, {
      userId: upd.rows[0].requester_id,
      type: "status_update",
      content:
        status === "rejected"
          ? `Your ${upd.rows[0].report_type} report request was declined: ${adminNotes}`
          : `Your ${upd.rows[0].report_type} report request is now under review.`,
      referenceType: "report_request",
      referenceId: requestId,
    });
    return formatRequestRow({
      ...upd.rows[0],
      requester_name: uRes.rows[0]?.full_name || "",
      requester_email: uRes.rows[0]?.email || "",
    });
  });

  if (!result) {
    return res.status(404).json({ message: "Report request not found." });
  }

  return res.json({
    message: status === "rejected" ? "Report request declined." : "Request marked as in review.",
    request: result,
  });
}
