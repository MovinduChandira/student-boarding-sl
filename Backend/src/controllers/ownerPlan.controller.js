import { withTransaction } from "../db.js";
import { ensureBillingSchema } from "../utils/billingSchema.js";

function randomRef(prefix) {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${ts}-${rand}`;
}

export async function resolvePricingPlans(client) {
  const { rows } = await client.query(
    `SELECT plan_id, name, plan_type, price, duration_days, max_listings, includes_boost, is_active
     FROM pricing_plan
     ORDER BY display_order ASC NULLS LAST, plan_id ASC`
  );

  const perAd = rows.find((r) => String(r.plan_type || "").toLowerCase() === "per_ad");
  const sub = rows.find((r) => String(r.plan_type || "").toLowerCase() === "subscription");

  return {
    basic: {
      key: "basic",
      planId: perAd?.plan_id ?? 1,
      name: "Basic Plan",
      dbName: perAd?.name || "Boarding.lk Per-Ad Plan",
      planType: "per_ad",
      price: Number(perAd?.price ?? 1500),
      unit: "Ad",
      durationDays: Number(perAd?.duration_days ?? 7),
      maxListings: Number(perAd?.max_listings ?? 1),
      features: [
        "Pay only when you publish a listing",
        `${Number(perAd?.duration_days ?? 7)} days featured placement per listing`,
        "First listing is always free",
      ],
    },
    monthly: {
      key: "monthly",
      planId: sub?.plan_id ?? 2,
      name: "Monthly Plan",
      dbName: sub?.name || "Boarding.lk Monthly Listing Plan",
      planType: "subscription",
      price: Number(sub?.price ?? 5000),
      unit: "month",
      durationDays: Number(sub?.duration_days ?? 30),
      maxListings: Number(sub?.max_listings ?? 10),
      features: [
        `Up to ${Number(sub?.max_listings ?? 10)} active listings without per-listing fees`,
        "Auto-renews monthly until you switch plans",
        "Featured placement & priority support",
      ],
    },
  };
}

export async function ensureOwnerProfile(client, userId) {
  await ensureBillingSchema(client);

  let res = await client.query(
    `SELECT op.*, u.full_name, u.email, u.phone
     FROM owner_profile op
     JOIN user_account u ON u.user_id = op.user_id
     WHERE op.user_id = $1`,
    [userId]
  );

  if (res.rowCount > 0) {
    return res.rows[0];
  }

  await client.query(
    `INSERT INTO owner_profile (user_id, nic_number, free_listing_used, selected_plan, auto_renew, created_at)
     VALUES ($1, 'UNKNOWN', false, 'basic', false, now())
     ON CONFLICT (user_id) DO NOTHING`,
    [userId]
  );

  res = await client.query(
    `SELECT op.*, u.full_name, u.email, u.phone
     FROM owner_profile op
     JOIN user_account u ON u.user_id = op.user_id
     WHERE op.user_id = $1`,
    [userId]
  );
  return res.rows[0];
}

async function createInvoiceForPayment(client, paymentId, amount) {
  const invoiceNo = randomRef("BL-INV");
  const invRes = await client.query(
    `INSERT INTO invoice (payment_id, invoice_no, issued_by, tax_amount, total_amount, issued_at)
     VALUES ($1, $2, NULL, 0, $3, now())
     RETURNING *`,
    [paymentId, invoiceNo, amount]
  );
  return invRes.rows[0];
}

export async function syncSubscription(client, owner, monthlyPlanConfig) {
  const subRes = await client.query(
    `SELECT op.*, pp.plan_type,
            (op.end_date >= CURRENT_DATE) AS is_current,
            GREATEST(0, (op.end_date - CURRENT_DATE))::int AS days_left
     FROM owner_plan op
     JOIN pricing_plan pp ON pp.plan_id = op.plan_id
     WHERE op.owner_id = $1
       AND lower(coalesce(pp.plan_type, '')) = 'subscription'
       AND lower(coalesce(op.status, '')) = 'active'
     ORDER BY op.end_date DESC, op.owner_plan_id DESC
     LIMIT 1`,
    [owner.owner_id]
  );

  if (subRes.rowCount === 0) {
    return null;
  }

  const sub = subRes.rows[0];
  if (sub.is_current) {
    return sub;
  }

  // Expired active monthly subscription: auto-renew if enabled while on monthly plan.
  const shouldAutoRenew =
    Boolean(owner.auto_renew || sub.auto_renew) &&
    String(owner.selected_plan || "basic").toLowerCase() === "monthly";

  await client.query(
    `UPDATE owner_plan SET status = 'expired' WHERE owner_plan_id = $1`,
    [sub.owner_plan_id]
  );

  if (!shouldAutoRenew) {
    if (String(owner.selected_plan || "").toLowerCase() === "monthly") {
      await client.query(
        `UPDATE owner_profile
         SET selected_plan = 'basic', auto_renew = false
         WHERE owner_id = $1`,
        [owner.owner_id]
      );
      owner.selected_plan = "basic";
      owner.auto_renew = false;
    }
    return null;
  }

  const duration = Math.max(1, Number(monthlyPlanConfig.durationDays || 30));
  const newPlanRes = await client.query(
    `INSERT INTO owner_plan (owner_id, plan_id, listing_id, start_date, end_date, status, auto_renew)
     VALUES ($1, $2, NULL, CURRENT_DATE, (CURRENT_DATE + ($3 || ' days')::interval)::date, 'active', true)
     RETURNING *, (end_date >= CURRENT_DATE) AS is_current,
               GREATEST(0, (end_date - CURRENT_DATE))::int AS days_left`,
    [owner.owner_id, monthlyPlanConfig.planId, duration]
  );
  const renewed = newPlanRes.rows[0];

  const payRes = await client.query(
    `INSERT INTO payment (owner_plan_id, amount, currency, gateway_txn_ref, status, initiated_at, confirmed_at)
     VALUES ($1, $2, 'LKR', $3, 'successful', now(), now())
     RETURNING *`,
    [renewed.owner_plan_id, monthlyPlanConfig.price, randomRef("BL-AUTO")]
  );
  await createInvoiceForPayment(client, payRes.rows[0].payment_id, monthlyPlanConfig.price);

  return renewed;
}

export async function buildOwnerPlanSummary(client, userId) {
  const plans = await resolvePricingPlans(client);
  const owner = await ensureOwnerProfile(client, userId);
  const activeSub = await syncSubscription(client, owner, plans.monthly);

  const rawSelected = String(owner.selected_plan || "basic").toLowerCase();
  let selectedPlan = rawSelected === "monthly" && activeSub ? "monthly" : "basic";
  if (rawSelected === "monthly" && !activeSub) {
    await client.query(
      `UPDATE owner_profile SET selected_plan = 'basic', auto_renew = false WHERE owner_id = $1`,
      [owner.owner_id]
    );
    selectedPlan = "basic";
  }

  const listingsRes = await client.query(
    `SELECT
       l.listing_id AS id,
       l.title,
       l.room_type AS type,
       l.address AS place,
       l.status,
       l.created_at AS "createdAt",
       op_ad.owner_plan_id AS "paidPlanId",
       op_ad.end_date AS "paidValidUntil",
       pay.status AS "paymentStatus"
     FROM listing l
     LEFT JOIN LATERAL (
       SELECT op2.owner_plan_id, op2.end_date
       FROM owner_plan op2
       JOIN pricing_plan pp2 ON pp2.plan_id = op2.plan_id
       WHERE op2.listing_id = l.listing_id
         AND lower(coalesce(pp2.plan_type, '')) = 'per_ad'
       ORDER BY op2.owner_plan_id DESC
       LIMIT 1
     ) op_ad ON true
     LEFT JOIN LATERAL (
       SELECT p2.status
       FROM payment p2
       WHERE p2.owner_plan_id = op_ad.owner_plan_id
       ORDER BY p2.payment_id DESC
       LIMIT 1
     ) pay ON true
     WHERE l.owner_id = $1 AND l.status <> 'deleted'
     ORDER BY l.created_at DESC`,
    [owner.owner_id]
  );

  const listings = listingsRes.rows.map((row) => {
    const isDraft = String(row.status || "").toLowerCase() === "draft";
    const hasPerAdPayment = String(row.paymentStatus || "").toLowerCase() === "successful";
    let coverage = "Free Listing";
    let validUntil = null;

    if (hasPerAdPayment) {
      coverage = "Basic Plan (Per Listing)";
      validUntil = row.paidValidUntil;
    } else if (selectedPlan === "monthly" && activeSub && !isDraft) {
      coverage = "Monthly Plan";
      validUntil = activeSub.end_date;
    } else if (isDraft && owner.free_listing_used && !(selectedPlan === "monthly" && activeSub)) {
      coverage = "Payment Required";
    }

    return {
      id: row.id,
      title: row.title,
      type: row.type,
      place: row.place,
      status: row.status,
      coverage,
      paid: hasPerAdPayment || (selectedPlan === "monthly" && Boolean(activeSub)),
      validUntil,
      createdAt: row.createdAt,
    };
  });

  const paymentsRes = await client.query(
    `SELECT
       p.payment_id AS id,
       p.amount,
       trim(p.currency) AS currency,
       p.gateway_txn_ref AS "txnRef",
       p.status,
       p.initiated_at AS "initiatedAt",
       p.confirmed_at AS "confirmedAt",
       pp.name AS "planName",
       pp.plan_type AS "planType",
       op.listing_id AS "listingId",
       l.title AS "listingTitle",
       inv.invoice_no AS "invoiceNo",
       inv.issued_at AS "invoiceIssuedAt",
       ref.refund_id AS "refundId",
       ref.amount AS "refundAmount",
       ref.status AS "refundStatus"
     FROM payment p
     JOIN owner_plan op ON op.owner_plan_id = p.owner_plan_id
     LEFT JOIN pricing_plan pp ON pp.plan_id = op.plan_id
     LEFT JOIN listing l ON l.listing_id = op.listing_id
     LEFT JOIN invoice inv ON inv.payment_id = p.payment_id
     LEFT JOIN LATERAL (
       SELECT refund_id, amount, status
       FROM refund
       WHERE payment_id = p.payment_id
       ORDER BY refund_id DESC
       LIMIT 1
     ) ref ON true
     WHERE op.owner_id = $1
     ORDER BY COALESCE(p.confirmed_at, p.initiated_at) DESC, p.payment_id DESC`,
    [owner.owner_id]
  );

  return {
    freeListingUsed: Boolean(owner.free_listing_used),
    selectedPlan,
    planLabel: selectedPlan === "monthly" ? "Monthly Plan" : "Basic Plan",
    autoRenew: Boolean(owner.auto_renew),
    activeSubscription: activeSub
      ? {
          ownerPlanId: activeSub.owner_plan_id,
          startDate: activeSub.start_date,
          endDate: activeSub.end_date,
          status: activeSub.status,
          autoRenew: Boolean(owner.auto_renew),
          daysLeft: Number(activeSub.days_left || 0),
        }
      : null,
    plans,
    billing: {
      name: owner.billing_name || owner.full_name || "",
      email: owner.billing_email || owner.email || "",
      phone: owner.billing_phone || owner.phone || "",
      address: owner.billing_address || owner.business_address || "",
      city: owner.billing_city || owner.business_address || "",
      cardBrand: owner.card_brand || "",
      cardLast4: owner.card_last4 || "",
      cardExpiry: owner.card_expiry || "",
      autoRenew: Boolean(owner.auto_renew),
    },
    listings,
    payments: paymentsRes.rows.map((p) => ({
      ...p,
      amount: Number(p.amount),
      refundAmount: p.refundAmount != null ? Number(p.refundAmount) : null,
    })),
  };
}

export async function checkListingPublishEligibility(client, userId, listingId = null) {
  const plans = await resolvePricingPlans(client);
  const owner = await ensureOwnerProfile(client, userId);
  const activeSub = await syncSubscription(client, owner, plans.monthly);

  if (listingId) {
    const paidRes = await client.query(
      `SELECT p.payment_id
       FROM owner_plan op
       JOIN payment p ON p.owner_plan_id = op.owner_plan_id
       WHERE op.listing_id = $1
         AND op.owner_id = $2
         AND lower(coalesce(p.status, '')) = 'successful'
       LIMIT 1`,
      [listingId, owner.owner_id]
    );
    if (paidRes.rowCount > 0) {
      return { allowed: true, reason: "already_paid", owner };
    }
  }

  if (!owner.free_listing_used) {
    return { allowed: true, reason: "free", owner };
  }

  if (String(owner.selected_plan || "basic").toLowerCase() === "monthly" && activeSub) {
    return { allowed: true, reason: "monthly", owner, activeSub };
  }

  return { allowed: false, reason: "payment_required", plan: "basic", owner };
}

/* ------------------------------------------------------------------ */
/* GET /api/owner/plans                                               */
/* ------------------------------------------------------------------ */
export async function getOwnerPlans(req, res) {
  const summary = await withTransaction((client) => buildOwnerPlanSummary(client, req.user.sub));
  return res.json(summary);
}

/* ------------------------------------------------------------------ */
/* POST /api/owner/plans/select                                       */
/* Switch between Basic Plan and Monthly Plan                         */
/* ------------------------------------------------------------------ */
export async function selectOwnerPlan(req, res) {
  const requested = String(req.body?.plan || "").trim().toLowerCase();
  const planKey = requested.includes("month") ? "monthly" : requested.includes("basic") ? "basic" : null;

  if (!planKey) {
    return res.status(400).json({ message: "Plan must be 'basic' or 'monthly'." });
  }

  const outcome = await withTransaction(async (client) => {
    const plans = await resolvePricingPlans(client);
    const owner = await ensureOwnerProfile(client, req.user.sub);
    const activeSub = await syncSubscription(client, owner, plans.monthly);

    if (planKey === "basic") {
      await client.query(
        `UPDATE owner_profile
         SET selected_plan = 'basic', auto_renew = false
         WHERE owner_id = $1`,
        [owner.owner_id]
      );
      await client.query(
        `UPDATE owner_plan
         SET auto_renew = false
         WHERE owner_id = $1 AND lower(coalesce(status, '')) = 'active'`,
        [owner.owner_id]
      );
      const summary = await buildOwnerPlanSummary(client, req.user.sub);
      return { requiresPayment: false, summary, message: "Switched to Basic Plan (Pay Per Listing)." };
    }

    // Monthly Plan: if owner already has an unexpired monthly subscription, reactivate without double-charging.
    if (activeSub) {
      await client.query(
        `UPDATE owner_profile
         SET selected_plan = 'monthly', auto_renew = true
         WHERE owner_id = $1`,
        [owner.owner_id]
      );
      await client.query(
        `UPDATE owner_plan
         SET auto_renew = true
         WHERE owner_plan_id = $1`,
        [activeSub.owner_plan_id]
      );
      const summary = await buildOwnerPlanSummary(client, req.user.sub);
      return { requiresPayment: false, summary, message: "Monthly Plan is now active with auto-renewal." };
    }

    return {
      requiresPayment: true,
      plan: "monthly",
      message: "Complete payment to activate Monthly Plan.",
    };
  });

  return res.json(outcome);
}

/* ------------------------------------------------------------------ */
/* GET /api/owner/billing                                             */
/* ------------------------------------------------------------------ */
export async function getOwnerBilling(req, res) {
  const summary = await withTransaction((client) => buildOwnerPlanSummary(client, req.user.sub));
  return res.json({
    billing: summary.billing,
    payments: summary.payments,
    activeSubscription: summary.activeSubscription,
    selectedPlan: summary.selectedPlan,
    planLabel: summary.planLabel,
    freeListingUsed: summary.freeListingUsed,
  });
}

/* ------------------------------------------------------------------ */
/* PUT /api/owner/billing                                             */
/* Update owner's saved billing contact, masked card, & auto-renew    */
/* ------------------------------------------------------------------ */
export async function updateOwnerBilling(req, res) {
  const billingName = String(req.body?.name || req.body?.billingName || "").trim();
  const billingEmail = String(req.body?.email || req.body?.billingEmail || "").trim().toLowerCase();
  const billingPhone = String(req.body?.phone || req.body?.billingPhone || "").trim();
  const billingAddress = String(req.body?.address || req.body?.billingAddress || "").trim();
  const billingCity = String(req.body?.city || req.body?.billingCity || "").trim();
  const cardBrand = String(req.body?.cardBrand || "").trim().slice(0, 30);
  const cardLast4 = String(req.body?.cardLast4 || "").replace(/\D/g, "").slice(-4);
  const cardExpiry = String(req.body?.cardExpiry || "").trim().slice(0, 10);
  const hasAutoRenew = typeof req.body?.autoRenew === "boolean";
  const autoRenew = Boolean(req.body?.autoRenew);

  if (!billingName) {
    return res.status(400).json({ message: "Billing name is required." });
  }
  if (!billingEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(billingEmail)) {
    return res.status(400).json({ message: "Enter a valid receipt email." });
  }
  if (!billingCity) {
    return res.status(400).json({ message: "Billing city/area is required." });
  }

  const summary = await withTransaction(async (client) => {
    const owner = await ensureOwnerProfile(client, req.user.sub);
    const nextAutoRenew = hasAutoRenew ? autoRenew : Boolean(owner.auto_renew);

    await client.query(
      `UPDATE owner_profile
       SET billing_name = $1,
           billing_email = $2,
           billing_phone = $3,
           billing_address = $4,
           billing_city = $5,
           card_brand = COALESCE(NULLIF($6, ''), card_brand),
           card_last4 = COALESCE(NULLIF($7, ''), card_last4),
           card_expiry = COALESCE(NULLIF($8, ''), card_expiry),
           auto_renew = $9
       WHERE owner_id = $10`,
      [
        billingName,
        billingEmail,
        billingPhone || null,
        billingAddress || null,
        billingCity,
        cardBrand,
        cardLast4,
        cardExpiry,
        nextAutoRenew,
        owner.owner_id,
      ]
    );

    if (hasAutoRenew) {
      await client.query(
        `UPDATE owner_plan
         SET auto_renew = $1
         WHERE owner_id = $2 AND lower(coalesce(status, '')) = 'active'`,
        [nextAutoRenew, owner.owner_id]
      );
    }

    return buildOwnerPlanSummary(client, req.user.sub);
  });

  return res.json({
    message: "Billing details updated.",
    billing: summary.billing,
    payments: summary.payments,
    activeSubscription: summary.activeSubscription,
    selectedPlan: summary.selectedPlan,
    planLabel: summary.planLabel,
  });
}

/* ------------------------------------------------------------------ */
/* POST /api/owner/payments/checkout                                  */
/* Completes payment for Monthly Plan or Per-Listing Basic Plan       */
/* ------------------------------------------------------------------ */
export async function checkoutOwnerPayment(req, res) {
  const planKey = String(req.body?.plan || req.body?.planKey || "").trim().toLowerCase() === "monthly"
    ? "monthly"
    : "basic";
  const listingId = req.body?.listingId ? Number(req.body.listingId) : null;
  const billingInput = req.body?.billing && typeof req.body.billing === "object" ? req.body.billing : {};

  if (planKey === "basic" && (!listingId || !Number.isInteger(listingId) || listingId <= 0)) {
    return res.status(400).json({
      message: "Basic Plan is pay-per-listing. Create or select a listing to pay and publish.",
    });
  }

  const email = String(billingInput.email || req.body?.email || "").trim().toLowerCase();
  const city = String(billingInput.city || req.body?.city || "").trim();
  const name = String(billingInput.name || req.body?.cardholderName || "").trim();
  const address = String(billingInput.address || "").trim();
  const phone = String(billingInput.phone || "").trim();
  const cardBrand = String(billingInput.cardBrand || "").trim().slice(0, 30);
  const cardLast4 = String(billingInput.cardLast4 || "").replace(/\D/g, "").slice(-4);
  const cardExpiry = String(billingInput.cardExpiry || "").trim().slice(0, 10);

  const result = await withTransaction(async (client) => {
    const plans = await resolvePricingPlans(client);
    const owner = await ensureOwnerProfile(client, req.user.sub);
    const chosenPlan = plans[planKey];

    // Save provided billing contact details (never full card number/CVV)
    if (email || city || name || cardLast4) {
      await client.query(
        `UPDATE owner_profile
         SET billing_name = COALESCE(NULLIF($1, ''), billing_name),
             billing_email = COALESCE(NULLIF($2, ''), billing_email),
             billing_phone = COALESCE(NULLIF($3, ''), billing_phone),
             billing_address = COALESCE(NULLIF($4, ''), billing_address),
             billing_city = COALESCE(NULLIF($5, ''), billing_city),
             card_brand = COALESCE(NULLIF($6, ''), card_brand),
             card_last4 = COALESCE(NULLIF($7, ''), card_last4),
             card_expiry = COALESCE(NULLIF($8, ''), card_expiry)
         WHERE owner_id = $9`,
        [name, email, phone, address, city, cardBrand, cardLast4, cardExpiry, owner.owner_id]
      );
    }

    let targetListing = null;
    if (listingId) {
      const lRes = await client.query(
        `SELECT listing_id, status FROM listing WHERE listing_id = $1 AND owner_id = $2 AND status <> 'deleted'`,
        [listingId, owner.owner_id]
      );
      if (lRes.rowCount === 0) {
        return { error: { status: 404, message: "Listing not found." } };
      }
      targetListing = lRes.rows[0];
    }

    const duration = Math.max(1, Number(chosenPlan.durationDays || (planKey === "monthly" ? 30 : 7)));
    let ownerPlanRow;

    if (planKey === "monthly") {
      // Deactivate any prior active monthly subscriptions
      await client.query(
        `UPDATE owner_plan op
         SET status = 'replaced', auto_renew = false
         FROM pricing_plan pp
         WHERE op.plan_id = pp.plan_id
           AND op.owner_id = $1
           AND lower(coalesce(pp.plan_type, '')) = 'subscription'
           AND lower(coalesce(op.status, '')) = 'active'`,
        [owner.owner_id]
      );

      const insPlan = await client.query(
        `INSERT INTO owner_plan (owner_id, plan_id, listing_id, start_date, end_date, status, auto_renew)
         VALUES ($1, $2, NULL, CURRENT_DATE, (CURRENT_DATE + ($3 || ' days')::interval)::date, 'active', true)
         RETURNING *`,
        [owner.owner_id, chosenPlan.planId, duration]
      );
      ownerPlanRow = insPlan.rows[0];

      await client.query(
        `UPDATE owner_profile
         SET selected_plan = 'monthly', auto_renew = true
         WHERE owner_id = $1`,
        [owner.owner_id]
      );
    } else {
      const insPlan = await client.query(
        `INSERT INTO owner_plan (owner_id, plan_id, listing_id, start_date, end_date, status, auto_renew)
         VALUES ($1, $2, $3, CURRENT_DATE, (CURRENT_DATE + ($4 || ' days')::interval)::date, 'active', false)
         RETURNING *`,
        [owner.owner_id, chosenPlan.planId, listingId, duration]
      );
      ownerPlanRow = insPlan.rows[0];

      await client.query(
        `UPDATE owner_profile
         SET selected_plan = 'basic', auto_renew = false
         WHERE owner_id = $1`,
        [owner.owner_id]
      );
    }

    const payRes = await client.query(
      `INSERT INTO payment (owner_plan_id, amount, currency, gateway_txn_ref, status, initiated_at, confirmed_at)
       VALUES ($1, $2, 'LKR', $3, 'successful', now(), now())
       RETURNING *`,
      [ownerPlanRow.owner_plan_id, chosenPlan.price, randomRef("BL-TXN")]
    );
    const payment = payRes.rows[0];
    const invoice = await createInvoiceForPayment(client, payment.payment_id, chosenPlan.price);

    let listingPublished = false;
    if (targetListing && String(targetListing.status || "").toLowerCase() === "draft") {
      await client.query(
        `UPDATE listing SET status = 'pending' WHERE listing_id = $1`,
        [targetListing.listing_id]
      );
      listingPublished = true;
    }

    const summary = await buildOwnerPlanSummary(client, req.user.sub);
    return {
      message:
        planKey === "monthly"
          ? listingPublished
            ? "Monthly Plan activated (auto-renews monthly) and your listing was submitted to Admin for approval."
            : "Monthly Plan activated! It will renew automatically every month."
          : "Payment confirmed! Your listing has been submitted to Admin for approval.",
      payment,
      invoice,
      listingPublished,
      summary,
    };
  });

  if (result.error) {
    return res.status(result.error.status).json({ message: result.error.message });
  }

  return res.status(201).json(result);
}
