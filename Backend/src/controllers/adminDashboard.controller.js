import { query } from "../db.js";
import { ensureReportSchema } from "../utils/reportSchema.js";

/* ------------------------------------------------------------------ */
/* GET /api/admin/dashboard                                           */
/* Returns live overview stats, 12-month user growth, & pending items */
/* ------------------------------------------------------------------ */
export async function getAdminDashboard(_req, res) {
  await ensureReportSchema({ query });
  const [summaryRes, growthRes, pendingListingsRes, pendingOwnersRes] = await Promise.all([
    query(`
      SELECT
        (SELECT COUNT(*)::int FROM user_account WHERE role IN ('student', 'owner')) AS "totalUsers",
        (SELECT COUNT(*)::int FROM user_account WHERE role = 'student') AS students,
        (SELECT COUNT(*)::int FROM user_account WHERE role = 'owner') AS owners,
        (SELECT COUNT(*)::int FROM user_account WHERE role IN ('student', 'owner') AND COALESCE(account_status, 'active') = 'suspended') AS "suspendedUsers",
        (SELECT COUNT(*)::int FROM listing WHERE status = 'approved') AS "activeListings",
        (SELECT COUNT(*)::int FROM listing WHERE status <> 'deleted') AS "totalListings",
        (SELECT COUNT(*)::int FROM listing WHERE status = 'pending') AS "pendingListings",
        (SELECT COUNT(*)::int FROM report_request WHERE status IN ('pending', 'in_review')) AS "pendingReports",
        (
          SELECT COUNT(*)::int
          FROM owner_profile op
          JOIN user_account u ON u.user_id = op.user_id
          LEFT JOIN LATERAL (
            SELECT status
            FROM account_verification av
            WHERE av.user_id = op.user_id
            ORDER BY verification_id DESC
            LIMIT 1
          ) av ON true
          WHERE u.role = 'owner'
            AND lower(coalesce(av.status, 'pending')) = 'pending'
        ) AS "pendingOwners",
        (
          SELECT COALESCE(SUM(amount), 0)::numeric
          FROM payment
          WHERE lower(coalesce(status, '')) IN ('successful', 'paid', 'completed', 'success', 'confirmed')
            AND date_trunc('month', COALESCE(confirmed_at, initiated_at)) = date_trunc('month', now())
        ) AS "monthlyRevenue",
        (
          SELECT COALESCE(SUM(amount), 0)::numeric
          FROM payment
          WHERE lower(coalesce(status, '')) IN ('successful', 'paid', 'completed', 'success', 'confirmed')
        ) AS "totalRevenue"
    `),
    query(`
      WITH months AS (
        SELECT generate_series(
          date_trunc('month', now()) - interval '11 months',
          date_trunc('month', now()),
          interval '1 month'
        ) AS month_start
      ),
      monthly_signups AS (
        SELECT
          date_trunc('month', created_at) AS month_start,
          COUNT(*) FILTER (WHERE role = 'student')::int AS students,
          COUNT(*) FILTER (WHERE role = 'owner')::int AS owners,
          COUNT(*) FILTER (WHERE role IN ('student', 'owner'))::int AS new_users
        FROM user_account
        WHERE role IN ('student', 'owner')
          AND created_at IS NOT NULL
        GROUP BY 1
      ),
      baseline AS (
        SELECT COUNT(*)::int AS prior_users
        FROM user_account
        WHERE role IN ('student', 'owner')
          AND (created_at IS NULL OR created_at < date_trunc('month', now()) - interval '11 months')
      )
      SELECT
        to_char(m.month_start, 'Mon') AS month,
        to_char(m.month_start, 'YYYY-MM') AS "monthKey",
        COALESCE(ms.students, 0)::int AS students,
        COALESCE(ms.owners, 0)::int AS owners,
        COALESCE(ms.new_users, 0)::int AS "newUsers",
        (b.prior_users + SUM(COALESCE(ms.new_users, 0)) OVER (ORDER BY m.month_start))::int AS "totalUsers"
      FROM months m
      CROSS JOIN baseline b
      LEFT JOIN monthly_signups ms ON ms.month_start = m.month_start
      ORDER BY m.month_start ASC
    `),
    query(`
      SELECT
        l.listing_id AS id,
        l.title,
        l.address,
        l.monthly_rent AS rent,
        l.room_type AS "propertyType",
        COALESCE(u.full_name, 'Boarding Owner') AS owner,
        to_char(l.created_at, 'YYYY-MM-DD') AS "submittedAt"
      FROM listing l
      LEFT JOIN owner_profile op ON op.owner_id = l.owner_id
      LEFT JOIN user_account u ON u.user_id = op.user_id
      WHERE l.status = 'pending'
      ORDER BY l.created_at DESC
      LIMIT 5
    `),
    query(`
      SELECT
        op.owner_id AS id,
        u.full_name AS name,
        op.nic_number AS nic,
        COALESCE(NULLIF(trim(op.business_address), ''), 'Not provided') AS location,
        to_char(COALESCE(av.created_at, op.created_at, u.created_at), 'YYYY-MM-DD') AS "submittedAt"
      FROM owner_profile op
      JOIN user_account u ON u.user_id = op.user_id
      LEFT JOIN LATERAL (
        SELECT status, created_at
        FROM account_verification
        WHERE user_id = op.user_id
        ORDER BY verification_id DESC
        LIMIT 1
      ) av ON true
      WHERE u.role = 'owner'
        AND lower(coalesce(av.status, 'pending')) = 'pending'
      ORDER BY COALESCE(av.created_at, op.created_at, u.created_at) DESC
      LIMIT 5
    `),
  ]);

  const row = summaryRes.rows[0];
  const pendingRequests = Number(row.pendingListings || 0) + Number(row.pendingOwners || 0);

  return res.json({
    stats: {
      totalUsers: Number(row.totalUsers || 0),
      students: Number(row.students || 0),
      owners: Number(row.owners || 0),
      suspendedUsers: Number(row.suspendedUsers || 0),
      activeListings: Number(row.activeListings || 0),
      totalListings: Number(row.totalListings || 0),
      pendingListings: Number(row.pendingListings || 0),
      pendingOwners: Number(row.pendingOwners || 0),
      pendingReports: Number(row.pendingReports || 0),
      pendingRequests,
      monthlyRevenue: Number(row.monthlyRevenue || 0),
      totalRevenue: Number(row.totalRevenue || 0),
    },
    userGrowth: growthRes.rows,
    recentPendingListings: pendingListingsRes.rows,
    recentPendingOwners: pendingOwnersRes.rows,
  });
}
