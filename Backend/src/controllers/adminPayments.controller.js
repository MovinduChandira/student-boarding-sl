import { query, withTransaction } from "../db.js";
import { ensureBillingSchema } from "../utils/billingSchema.js";

function randomRef(prefix) {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${ts}-${rand}`;
}

async function resolveAdminId(client, userId) {
  const res = await client.query(`SELECT admin_id FROM admin WHERE user_id = $1`, [userId]);
  if (res.rowCount > 0) return res.rows[0].admin_id;
  const fallback = await client.query(`SELECT admin_id FROM admin LIMIT 1`);
  return fallback.rows[0]?.admin_id || null;
}

/* ------------------------------------------------------------------ */
/* GET /api/admin/payments                                            */
/* Returns payment summary, transactions, subscriptions, & plans      */
/* ------------------------------------------------------------------ */
export async function getAdminPayments(req, res) {
  await ensureBillingSchema({ query });

  const statusFilter = String(req.query.status || "").trim().toLowerCase();
  const planTypeFilter = String(req.query.planType || "").trim().toLowerCase();
  const search = String(req.query.q || "").trim().toLowerCase();

  const conditions = [];
  const values = [];

  if (statusFilter && statusFilter !== "all") {
    values.push(statusFilter);
    conditions.push(`lower(coalesce(p.status, '')) = $${values.length}`);
  }
  if (planTypeFilter && ["per_ad", "subscription"].includes(planTypeFilter)) {
    values.push(planTypeFilter);
    conditions.push(`lower(coalesce(pp.plan_type, '')) = $${values.length}`);
  }
  if (search) {
    values.push(`%${search}%`);
    conditions.push(`(
      lower(coalesce(u.full_name, '')) LIKE $${values.length}
      OR lower(coalesce(u.email, '')) LIKE $${values.length}
      OR lower(coalesce(p.gateway_txn_ref, '')) LIKE $${values.length}
      OR lower(coalesce(inv.invoice_no, '')) LIKE $${values.length}
      OR lower(coalesce(l.title, '')) LIKE $${values.length}
      OR CAST(p.payment_id AS text) LIKE $${values.length}
    )`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [statsRes, paymentsRes, subscriptionsRes, plansRes] = await Promise.all([
    query(`
      SELECT
        COALESCE((
          SELECT SUM(amount)::numeric
          FROM payment
          WHERE lower(coalesce(status, '')) IN ('successful', 'paid', 'completed', 'success', 'confirmed', 'refunded')
        ), 0) AS "grossRevenue",
        COALESCE((
          SELECT SUM(amount)::numeric
          FROM refund
          WHERE lower(coalesce(status, '')) = 'processed'
        ), 0) AS "totalRefunded",
        (SELECT COUNT(*)::int FROM payment WHERE lower(coalesce(status, '')) IN ('successful', 'paid', 'completed', 'success', 'confirmed')) AS "successfulCount",
        (SELECT COUNT(*)::int FROM payment WHERE lower(coalesce(status, '')) = 'pending') AS "pendingCount",
        (SELECT COUNT(*)::int FROM payment WHERE lower(coalesce(status, '')) = 'refunded') AS "refundedCount",
        (
          SELECT COUNT(*)::int
          FROM owner_plan op
          JOIN pricing_plan pp ON pp.plan_id = op.plan_id
          WHERE lower(coalesce(pp.plan_type, '')) = 'subscription'
            AND lower(coalesce(op.status, '')) = 'active'
            AND op.end_date >= CURRENT_DATE
        ) AS "activeSubscriptions"
    `),
    query(
      `SELECT
         p.payment_id AS id,
         p.owner_plan_id AS "ownerPlanId",
         p.amount,
         trim(coalesce(p.currency, 'LKR')) AS currency,
         p.gateway_txn_ref AS "txnRef",
         lower(coalesce(p.status, 'pending')) AS status,
         p.initiated_at AS "initiatedAt",
         p.confirmed_at AS "confirmedAt",
         op.owner_id AS "ownerId",
         op.listing_id AS "listingId",
         op.start_date AS "planStartDate",
         op.end_date AS "planEndDate",
         op.status AS "ownerPlanStatus",
         pp.plan_id AS "planId",
         pp.name AS "planName",
         pp.plan_type AS "planType",
         u.user_id AS "userId",
         COALESCE(u.full_name, 'Boarding Owner') AS "ownerName",
         u.email AS "ownerEmail",
         l.title AS "listingTitle",
         inv.invoice_id AS "invoiceId",
         inv.invoice_no AS "invoiceNo",
         inv.issued_at AS "invoiceIssuedAt",
         COALESCE((
           SELECT SUM(r.amount)::numeric
           FROM refund r
           WHERE r.payment_id = p.payment_id AND lower(coalesce(r.status, '')) = 'processed'
         ), 0) AS "refundedAmount",
         COALESCE((
           SELECT json_agg(json_build_object(
             'id', r.refund_id,
             'amount', r.amount,
             'reason', r.reason,
             'status', r.status,
             'ref', r.gateway_refund_ref,
             'processedAt', r.processed_at
           ) ORDER BY r.refund_id DESC)
           FROM refund r
           WHERE r.payment_id = p.payment_id
         ), '[]'::json) AS refunds
       FROM payment p
       JOIN owner_plan op ON op.owner_plan_id = p.owner_plan_id
       LEFT JOIN pricing_plan pp ON pp.plan_id = op.plan_id
       LEFT JOIN owner_profile opr ON opr.owner_id = op.owner_id
       LEFT JOIN user_account u ON u.user_id = opr.user_id
       LEFT JOIN listing l ON l.listing_id = op.listing_id
       LEFT JOIN invoice inv ON inv.payment_id = p.payment_id
       ${whereClause}
       ORDER BY COALESCE(p.confirmed_at, p.initiated_at) DESC, p.payment_id DESC`,
      values
    ),
    query(`
      SELECT
        op.owner_plan_id AS id,
        op.owner_id AS "ownerId",
        op.start_date AS "startDate",
        op.end_date AS "endDate",
        lower(coalesce(op.status, 'active')) AS status,
        COALESCE(op.auto_renew, opr.auto_renew, false) AS "autoRenew",
        pp.name AS "planName",
        pp.price,
        u.full_name AS "ownerName",
        u.email AS "ownerEmail",
        opr.selected_plan AS "selectedPlan"
      FROM owner_plan op
      JOIN pricing_plan pp ON pp.plan_id = op.plan_id
      JOIN owner_profile opr ON opr.owner_id = op.owner_id
      JOIN user_account u ON u.user_id = opr.user_id
      WHERE lower(coalesce(pp.plan_type, '')) = 'subscription'
      ORDER BY op.end_date DESC, op.owner_plan_id DESC
    `),
    query(`
      SELECT
        plan_id AS id,
        name,
        plan_type AS "planType",
        price,
        duration_days AS "durationDays",
        max_listings AS "maxListings",
        includes_boost AS "includesBoost",
        COALESCE(is_active, true) AS "isActive"
      FROM pricing_plan
      ORDER BY display_order ASC NULLS LAST, plan_id ASC
    `),
  ]);

  const s = statsRes.rows[0];
  const grossRevenue = Number(s.grossRevenue || 0);
  const totalRefunded = Number(s.totalRefunded || 0);

  return res.json({
    stats: {
      grossRevenue,
      totalRefunded,
      netRevenue: Math.max(0, grossRevenue - totalRefunded),
      successfulCount: Number(s.successfulCount || 0),
      pendingCount: Number(s.pendingCount || 0),
      refundedCount: Number(s.refundedCount || 0),
      activeSubscriptions: Number(s.activeSubscriptions || 0),
    },
    payments: paymentsRes.rows.map((p) => ({
      ...p,
      amount: Number(p.amount),
      refundedAmount: Number(p.refundedAmount || 0),
    })),
    subscriptions: subscriptionsRes.rows.map((sub) => ({
      ...sub,
      price: Number(sub.price),
    })),
    pricingPlans: plansRes.rows.map((pl) => ({
      ...pl,
      price: Number(pl.price),
      durationDays: Number(pl.durationDays || 0),
      maxListings: Number(pl.maxListings || 0),
    })),
  });
}

/* ------------------------------------------------------------------ */
/* PATCH /api/admin/payments/:id                                      */
/* Actions: confirm, fail, issue_invoice                              */
/* ------------------------------------------------------------------ */
export async function updateAdminPayment(req, res) {
  const paymentId = Number(req.params.id);
  const action = String(req.body?.action || "").trim().toLowerCase();

  if (!Number.isInteger(paymentId) || paymentId <= 0) {
    return res.status(400).json({ message: "Invalid payment ID." });
  }
  if (!["confirm", "fail", "issue_invoice"].includes(action)) {
    return res.status(400).json({ message: "Action must be 'confirm', 'fail', or 'issue_invoice'." });
  }

  const result = await withTransaction(async (client) => {
    await ensureBillingSchema(client);
    const payRes = await client.query(
      `SELECT p.*, op.owner_id, op.listing_id, pp.plan_type
       FROM payment p
       JOIN owner_plan op ON op.owner_plan_id = p.owner_plan_id
       LEFT JOIN pricing_plan pp ON pp.plan_id = op.plan_id
       WHERE p.payment_id = $1`,
      [paymentId]
    );
    if (payRes.rowCount === 0) return { error: { status: 404, message: "Payment not found." } };
    const payment = payRes.rows[0];
    const adminId = await resolveAdminId(client, req.user.sub);

    if (action === "confirm") {
      await client.query(
        `UPDATE payment
         SET status = 'successful',
             confirmed_at = COALESCE(confirmed_at, now()),
             gateway_txn_ref = COALESCE(gateway_txn_ref, $1)
         WHERE payment_id = $2`,
        [randomRef("BL-ADM"), paymentId]
      );
      await client.query(
        `UPDATE owner_plan SET status = 'active' WHERE owner_plan_id = $1`,
        [payment.owner_plan_id]
      );
      if (String(payment.plan_type || "").toLowerCase() === "subscription") {
        await client.query(
          `UPDATE owner_profile SET selected_plan = 'monthly', auto_renew = true WHERE owner_id = $1`,
          [payment.owner_id]
        );
      }
      if (payment.listing_id) {
        await client.query(
          `UPDATE listing SET status = 'pending' WHERE listing_id = $1 AND status = 'draft'`,
          [payment.listing_id]
        );
      }
      const invCheck = await client.query(`SELECT invoice_id FROM invoice WHERE payment_id = $1`, [paymentId]);
      if (invCheck.rowCount === 0) {
        await client.query(
          `INSERT INTO invoice (payment_id, invoice_no, issued_by, tax_amount, total_amount, issued_at)
           VALUES ($1, $2, $3, 0, $4, now())`,
          [paymentId, randomRef("BL-INV"), adminId, payment.amount]
        );
      }
      return { message: "Payment confirmed and invoice issued." };
    }

    if (action === "fail") {
      if (String(payment.status || "").toLowerCase() === "successful") {
        return { error: { status: 400, message: "Cannot mark a successful payment as failed. Issue a refund instead." } };
      }
      await client.query(`UPDATE payment SET status = 'failed' WHERE payment_id = $1`, [paymentId]);
      await client.query(
        `UPDATE owner_plan SET status = 'cancelled', auto_renew = false WHERE owner_plan_id = $1`,
        [payment.owner_plan_id]
      );
      return { message: "Payment marked as failed." };
    }

    // issue_invoice
    const invCheck = await client.query(`SELECT invoice_id, invoice_no FROM invoice WHERE payment_id = $1`, [paymentId]);
    if (invCheck.rowCount > 0) {
      return { message: `Invoice ${invCheck.rows[0].invoice_no} already exists.` };
    }
    const invoiceNo = randomRef("BL-INV");
    await client.query(
      `INSERT INTO invoice (payment_id, invoice_no, issued_by, tax_amount, total_amount, issued_at)
       VALUES ($1, $2, $3, 0, $4, now())`,
      [paymentId, invoiceNo, adminId, payment.amount]
    );
    return { message: `Invoice ${invoiceNo} issued.` };
  });

  if (result.error) {
    return res.status(result.error.status).json({ message: result.error.message });
  }
  return res.json(result);
}

/* ------------------------------------------------------------------ */
/* POST /api/admin/payments/:id/refund                                */
/* ------------------------------------------------------------------ */
export async function processAdminRefund(req, res) {
  const paymentId = Number(req.params.id);
  const amount = Number(req.body?.amount);
  const reason = String(req.body?.reason || "").trim();

  if (!Number.isInteger(paymentId) || paymentId <= 0) {
    return res.status(400).json({ message: "Invalid payment ID." });
  }
  if (!amount || isNaN(amount) || amount <= 0) {
    return res.status(400).json({ message: "Refund amount must be greater than 0." });
  }
  if (!reason) {
    return res.status(400).json({ message: "Refund reason is required." });
  }

  const result = await withTransaction(async (client) => {
    const payRes = await client.query(
      `SELECT p.*, op.owner_id, pp.plan_type
       FROM payment p
       JOIN owner_plan op ON op.owner_plan_id = p.owner_plan_id
       LEFT JOIN pricing_plan pp ON pp.plan_id = op.plan_id
       WHERE p.payment_id = $1`,
      [paymentId]
    );
    if (payRes.rowCount === 0) return { error: { status: 404, message: "Payment not found." } };
    const payment = payRes.rows[0];

    const payStatus = String(payment.status || "").toLowerCase();
    if (!["successful", "paid", "completed", "success", "confirmed", "refunded"].includes(payStatus)) {
      return { error: { status: 400, message: "Only successful payments can be refunded." } };
    }

    const refRes = await client.query(
      `SELECT COALESCE(SUM(amount), 0)::numeric AS refunded
       FROM refund
       WHERE payment_id = $1 AND lower(coalesce(status, '')) = 'processed'`,
      [paymentId]
    );
    const alreadyRefunded = Number(refRes.rows[0]?.refunded || 0);
    const maxRefundable = Number(payment.amount) - alreadyRefunded;

    if (amount > maxRefundable + 0.001) {
      return {
        error: {
          status: 400,
          message: `Refund exceeds remaining refundable balance (Rs. ${maxRefundable.toLocaleString()}).`,
        },
      };
    }

    const adminId = await resolveAdminId(client, req.user.sub);
    const refundRef = randomRef("BL-REF");
    await client.query(
      `INSERT INTO refund (payment_id, processed_by, amount, reason, status, gateway_refund_ref, processed_at)
       VALUES ($1, $2, $3, $4, 'processed', $5, now())`,
      [paymentId, adminId, amount, reason, refundRef]
    );

    if (alreadyRefunded + amount >= Number(payment.amount) - 0.001) {
      await client.query(`UPDATE payment SET status = 'refunded' WHERE payment_id = $1`, [paymentId]);
      if (String(payment.plan_type || "").toLowerCase() === "subscription") {
        await client.query(
          `UPDATE owner_plan SET status = 'cancelled', auto_renew = false WHERE owner_plan_id = $1`,
          [payment.owner_plan_id]
        );
        await client.query(
          `UPDATE owner_profile SET selected_plan = 'basic', auto_renew = false WHERE owner_id = $1`,
          [payment.owner_id]
        );
      }
    }

    return { message: `Refund of Rs. ${amount.toLocaleString()} processed (${refundRef}).` };
  });

  if (result.error) {
    return res.status(result.error.status).json({ message: result.error.message });
  }
  return res.status(201).json(result);
}

/* ------------------------------------------------------------------ */
/* PATCH /api/admin/payments/plans/:planId                            */
/* ------------------------------------------------------------------ */
export async function updatePricingPlan(req, res) {
  const planId = Number(req.params.planId);
  const price = Number(req.body?.price);
  const durationDays = Number(req.body?.durationDays);
  const maxListings = Number(req.body?.maxListings);
  const isActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true;

  if (!Number.isInteger(planId) || planId <= 0) {
    return res.status(400).json({ message: "Invalid plan ID." });
  }
  if (isNaN(price) || price <= 0) {
    return res.status(400).json({ message: "Price must be a positive number." });
  }
  if (!Number.isInteger(durationDays) || durationDays <= 0) {
    return res.status(400).json({ message: "Duration days must be a positive integer." });
  }
  if (!Number.isInteger(maxListings) || maxListings <= 0) {
    return res.status(400).json({ message: "Max listings must be a positive integer." });
  }

  const { rowCount, rows } = await query(
    `UPDATE pricing_plan
     SET price = $1, duration_days = $2, max_listings = $3, is_active = $4
     WHERE plan_id = $5
     RETURNING plan_id AS id, name, plan_type AS "planType", price, duration_days AS "durationDays", max_listings AS "maxListings", is_active AS "isActive"`,
    [price, durationDays, maxListings, isActive, planId]
  );

  if (rowCount === 0) {
    return res.status(404).json({ message: "Pricing plan not found." });
  }

  return res.json({
    message: `${rows[0].name} updated.`,
    plan: { ...rows[0], price: Number(rows[0].price) },
  });
}

/* ------------------------------------------------------------------ */
/* PATCH /api/admin/payments/subscriptions/:ownerPlanId               */
/* ------------------------------------------------------------------ */
export async function updateAdminSubscription(req, res) {
  const ownerPlanId = Number(req.params.ownerPlanId);
  if (!Number.isInteger(ownerPlanId) || ownerPlanId <= 0) {
    return res.status(400).json({ message: "Invalid subscription ID." });
  }

  const nextStatus = req.body?.status ? String(req.body.status).trim().toLowerCase() : null;
  const hasAutoRenew = typeof req.body?.autoRenew === "boolean";
  const autoRenew = Boolean(req.body?.autoRenew);

  if (nextStatus && !["active", "cancelled", "expired"].includes(nextStatus)) {
    return res.status(400).json({ message: "Status must be 'active', 'cancelled', or 'expired'." });
  }

  const result = await withTransaction(async (client) => {
    await ensureBillingSchema(client);
    const subRes = await client.query(`SELECT * FROM owner_plan WHERE owner_plan_id = $1`, [ownerPlanId]);
    if (subRes.rowCount === 0) return null;
    const sub = subRes.rows[0];

    const finalStatus = nextStatus || sub.status;
    const finalAutoRenew = finalStatus !== "active" ? false : hasAutoRenew ? autoRenew : Boolean(sub.auto_renew);

    await client.query(
      `UPDATE owner_plan SET status = $1, auto_renew = $2 WHERE owner_plan_id = $3`,
      [finalStatus, finalAutoRenew, ownerPlanId]
    );

    if (finalStatus !== "active") {
      await client.query(
        `UPDATE owner_profile SET selected_plan = 'basic', auto_renew = false WHERE owner_id = $1`,
        [sub.owner_id]
      );
    } else if (hasAutoRenew) {
      await client.query(
        `UPDATE owner_profile SET auto_renew = $1 WHERE owner_id = $2`,
        [finalAutoRenew, sub.owner_id]
      );
    }

    return { ownerPlanId, status: finalStatus, autoRenew: finalAutoRenew };
  });

  if (!result) {
    return res.status(404).json({ message: "Subscription not found." });
  }

  return res.json({ message: "Subscription updated.", subscription: result });
}
