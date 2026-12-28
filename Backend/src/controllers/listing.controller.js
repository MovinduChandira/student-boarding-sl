import { query, withTransaction } from "../db.js";
import { checkListingPublishEligibility, ensureOwnerProfile } from "./ownerPlan.controller.js";
import { createNotification } from "../utils/notifications.js";

const DEFAULT_IMAGES_BY_TYPE = {
  "Single Room": "/images/single-room.jpg",
  "Twin Room": "/images/twin-room.jpg",
  "Shared Room": "/images/shared-room.jpg",
  "Shared Dorm": "/images/shared-dorm.jpg",
  single: "/images/single-room.jpg",
  twin: "/images/twin-room.jpg",
  shared: "/images/shared-room.jpg",
  dorm: "/images/shared-dorm.jpg",
};

function normaliseGenderPreference(pref) {
  let list = [];
  if (Array.isArray(pref)) {
    list = pref;
  } else if (typeof pref === "string") {
    const trimmed = pref.trim();
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) list = parsed;
      } catch {
        list = [trimmed];
      }
    } else if (trimmed) {
      list = trimmed.split(",");
    }
  }

  const tokens = list
    .map((v) => String(v || "").trim().toLowerCase())
    .filter(Boolean);
  const hasMale = tokens.some((t) => t === "male" || /\bmale\b/.test(t));
  const hasFemale = tokens.some((t) => t === "female" || /\bfemale\b/.test(t));

  if (hasMale && hasFemale) return "any";
  if (hasFemale) return "female";
  if (hasMale) return "male";
  return "any";
}

function parseFacilities(input) {
  if (!input) return [];
  if (Array.isArray(input)) return input;
  if (typeof input === "string") {
    try {
      const parsed = JSON.parse(input);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return input.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

function parseImageUrls(input) {
  if (!input) return [];
  if (Array.isArray(input)) return input.map((s) => String(s || "").trim()).filter(Boolean);
  if (typeof input === "string") {
    try {
      const parsed = JSON.parse(input);
      if (Array.isArray(parsed)) return parsed.map((s) => String(s || "").trim()).filter(Boolean);
    } catch {
      return [input.trim()].filter(Boolean);
    }
  }
  return [];
}

async function syncListingFacilities(client, listingId, facilities) {
  await client.query(`DELETE FROM listing_facility WHERE listing_id = $1`, [listingId]);
  for (const facName of facilities) {
    const trimmed = String(facName).trim();
    if (!trimmed) continue;
    const facRes = await client.query(
      `INSERT INTO facility (name, category)
       VALUES ($1, 'convenience')
       ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
       RETURNING facility_id`,
      [trimmed]
    );
    await client.query(
      `INSERT INTO listing_facility (listing_id, facility_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [listingId, facRes.rows[0].facility_id]
    );
  }
}

const MY_LISTINGS_SELECT = `
  SELECT
    l.listing_id AS id,
    l.title,
    l.room_type AS type,
    l.address AS place,
    l.description,
    l.monthly_rent AS rent,
    ('Rs. ' || to_char(l.monthly_rent, 'FM999,999,999') || '/ month') AS price,
    COALESCE(
      (SELECT image_url FROM listing_image li WHERE li.listing_id = l.listing_id ORDER BY is_cover DESC, image_id ASC LIMIT 1),
      '/images/single-room.jpg'
    ) AS img,
    COALESCE(
      (SELECT json_agg(li.image_url ORDER BY li.is_cover DESC, li.image_id ASC)
       FROM listing_image li
       WHERE li.listing_id = l.listing_id),
      '[]'::json
    ) AS images,
    COALESCE(
      (SELECT json_agg(f.name) FROM listing_facility lf JOIN facility f ON f.facility_id = lf.facility_id WHERE lf.listing_id = l.listing_id),
      '[]'::json
    ) AS facilities,
    CASE
      WHEN lower(coalesce(l.gender_preference, '')) = 'male' THEN '["Male"]'::json
      WHEN lower(coalesce(l.gender_preference, '')) = 'female' THEN '["Female"]'::json
      WHEN lower(coalesce(l.gender_preference, '')) = 'any' THEN '["Male", "Female"]'::json
      ELSE '[]'::json
    END AS "genderPreference",
    CASE
      WHEN l.status = 'approved' THEN 'Active'
      WHEN l.status = 'pending' THEN 'Pending'
      WHEN l.status = 'rejected' THEN 'Rejected'
      WHEN l.status = 'occupied' THEN 'Occupied'
      ELSE 'Inactive'
    END AS status,
    l.status AS "rawStatus",
    la.remarks AS "rejectionReason",
    l.created_at AS "createdAt"
  FROM listing l
  JOIN owner_profile op ON op.owner_id = l.owner_id
  LEFT JOIN LATERAL (
    SELECT remarks, decision, decided_at
    FROM listing_approval
    WHERE listing_id = l.listing_id
    ORDER BY decided_at DESC, approval_id DESC
    LIMIT 1
  ) la ON true
`;

/* ------------------------------------------------------------------ */
/* POST /api/listings                                                 */
/* Owner creates a new listing. Status 'published' becomes 'pending'   */
/* ------------------------------------------------------------------ */
export async function createListing(req, res) {
  const title = String(req.body.title || "").trim();
  const address = String(req.body.address || "").trim();
  const description = String(req.body.description || "").trim();
  const propertyType = String(req.body.propertyType || req.body.room_type || "Single Room").trim();
  const rent = Number(req.body.rent || req.body.monthly_rent);
  const statusInput = String(req.body.status || "published").toLowerCase();
  const facilities = parseFacilities(req.body.facilities);
  const genderPreference = normaliseGenderPreference(req.body.genderPreference);

  if (!title) {
    return res.status(400).json({ message: "Title is required." });
  }
  if (!address) {
    return res.status(400).json({ message: "Address is required." });
  }
  if (!rent || isNaN(rent) || rent <= 0) {
    return res.status(400).json({ message: "Rent must be a positive number." });
  }

  const { createdListing, requiresPayment, publishReason } = await withTransaction(async (client) => {
    const owner = await ensureOwnerProfile(client, req.user.sub);
    const ownerId = owner.owner_id;

    let status = "draft";
    let needsPayment = false;
    let reason = "draft";

    if (statusInput !== "draft") {
      const eligibility = await checkListingPublishEligibility(client, req.user.sub);
      if (!eligibility.allowed) {
        status = "draft";
        needsPayment = true;
        reason = "payment_required";
      } else {
        status = "pending";
        reason = eligibility.reason;
        if (eligibility.reason === "free") {
          await client.query(
            `UPDATE owner_profile SET free_listing_used = true WHERE owner_id = $1`,
            [ownerId]
          );
        }
      }
    }

    // 2. Insert into listing
    const listingRes = await client.query(
      `INSERT INTO listing
         (owner_id, university_id, title, description, room_type, gender_preference, monthly_rent, address, status, created_at)
       VALUES ($1, 1, $2, $3, $4, $5, $6, $7, $8, now())
       RETURNING *`,
      [ownerId, title, description, propertyType, genderPreference, rent, address, status]
    );
    const inserted = listingRes.rows[0];
    const listingId = inserted.listing_id;

    // 3. Insert facilities
    await syncListingFacilities(client, listingId, facilities);

    // 4. Handle images
    const uploadedFiles = req.files || [];
    if (uploadedFiles.length > 0) {
      for (let i = 0; i < uploadedFiles.length; i++) {
        const file = uploadedFiles[i];
        const imageUrl = `/uploads/${file.filename}`;
        const isCover = i === 0;
        await client.query(
          `INSERT INTO listing_image (listing_id, image_url, is_cover, uploaded_at)
           VALUES ($1, $2, $3, now())`,
          [listingId, imageUrl, isCover]
        );
      }
    } else {
      // If no file uploaded, assign default placeholder image based on property type
      const defaultImg = DEFAULT_IMAGES_BY_TYPE[propertyType] || "/images/single-room.jpg";
      await client.query(
        `INSERT INTO listing_image (listing_id, image_url, is_cover, uploaded_at)
         VALUES ($1, $2, true, now())`,
        [listingId, defaultImg]
      );
    }

    return { createdListing: inserted, requiresPayment: needsPayment, publishReason: reason };
  });

  return res.status(201).json({
    message: requiresPayment
      ? "Listing saved as draft. Complete Basic Plan payment to submit it to Admin."
      : createdListing.status === "pending"
      ? publishReason === "free"
        ? "First free listing submitted successfully for admin approval."
        : "Listing submitted successfully and delivered for admin approval."
      : "Listing saved as draft.",
    requiresPayment,
    plan: requiresPayment ? "basic" : null,
    listing: createdListing,
  });
}

/* ------------------------------------------------------------------ */
/* GET /api/listings                                                  */
/* Public & student/owner home: returns approved listings              */
/* ------------------------------------------------------------------ */
export async function getApprovedListings(req, res) {
  const queryParam = String(req.query.q || req.query.query || "").trim().toLowerCase();

  let filterClause = "WHERE l.status = 'approved'";
  const values = [];

  if (queryParam) {
    values.push(`%${queryParam}%`);
    filterClause += ` AND (
      lower(l.title) LIKE $1
      OR lower(l.address) LIKE $1
      OR lower(l.room_type) LIKE $1
      OR lower(coalesce(l.description, '')) LIKE $1
    )`;
  }

  const { rows } = await query(
    `SELECT
       l.listing_id AS id,
       l.title,
       l.room_type AS type,
       l.address AS place,
       l.description,
       l.monthly_rent AS rent,
       ('Rs. ' || to_char(l.monthly_rent, 'FM999,999,999') || '/ month') AS price,
       COALESCE(
         (SELECT image_url FROM listing_image li WHERE li.listing_id = l.listing_id ORDER BY is_cover DESC, image_id ASC LIMIT 1),
         '/images/single-room.jpg'
       ) AS img,
       COALESCE(
         (SELECT json_agg(li.image_url ORDER BY li.is_cover DESC, li.image_id ASC)
          FROM listing_image li
          WHERE li.listing_id = l.listing_id),
         '[]'::json
       ) AS images,
       l.distance_km AS "distanceKm",
       l.gender_preference AS genders,
       COALESCE(
         (SELECT json_agg(f.name) FROM listing_facility lf JOIN facility f ON f.facility_id = lf.facility_id WHERE lf.listing_id = l.listing_id),
         '[]'::json
       ) AS facilities,
       l.owner_id AS "ownerId",
       op.user_id AS "ownerUserId",
       u.full_name AS "ownerName",
       u.phone AS "ownerPhone",
       u.email AS "ownerEmail",
       (
         SELECT ROUND(AVG(rv.rating), 1)::float
         FROM review rv
         WHERE rv.reviewee_id = op.user_id AND rv.direction = 'student_to_owner' AND rv.status = 'published'
       ) AS "ownerAvgRating",
       (
         SELECT COUNT(*)::int
         FROM review rv
         WHERE rv.reviewee_id = op.user_id AND rv.direction = 'student_to_owner' AND rv.status = 'published'
       ) AS "ownerReviewCount",
       CASE
         WHEN lower(coalesce(av.status, 'pending')) IN ('approved', 'verified') THEN 'verified'
         WHEN lower(coalesce(av.status, 'pending')) IN ('rejected', 'not verified') THEN 'rejected'
         ELSE 'pending'
       END AS "ownerVerificationStatus",
       (lower(coalesce(av.status, 'pending')) IN ('approved', 'verified')) AS "ownerVerified",
       'Active' AS status,
       l.created_at AS "createdAt"
     FROM listing l
     LEFT JOIN owner_profile op ON op.owner_id = l.owner_id
     LEFT JOIN user_account u ON u.user_id = op.user_id
     LEFT JOIN LATERAL (
       SELECT status
       FROM account_verification
       WHERE user_id = op.user_id
       ORDER BY verification_id DESC
       LIMIT 1
     ) av ON true
     ${filterClause}
     ORDER BY l.created_at DESC`,
    values
  );

  return res.json(rows);
}

/* ------------------------------------------------------------------ */
/* GET /api/listings/mine                                             */
/* Authenticated owner: returns owner's listings (pending, active...) */
/* ------------------------------------------------------------------ */
export async function getMyListings(req, res) {
  const { rows } = await query(
    `${MY_LISTINGS_SELECT}
     WHERE op.user_id = $1 AND l.status <> 'deleted'
     ORDER BY l.created_at DESC`,
    [req.user.sub]
  );

  return res.json(rows);
}

/* ------------------------------------------------------------------ */
/* GET /api/listings/mine/:id                                         */
/* Authenticated owner: returns a single listing owned by the user    */
/* ------------------------------------------------------------------ */
export async function getMyListingById(req, res) {
  const listingId = Number(req.params.id);
  if (!Number.isInteger(listingId) || listingId <= 0) {
    return res.status(400).json({ message: "Invalid listing ID." });
  }

  const { rows } = await query(
    `${MY_LISTINGS_SELECT}
     WHERE op.user_id = $1 AND l.listing_id = $2 AND l.status <> 'deleted'
     LIMIT 1`,
    [req.user.sub, listingId]
  );

  if (rows.length === 0) {
    return res.status(404).json({ message: "Listing not found." });
  }

  return res.json(rows[0]);
}

/* ------------------------------------------------------------------ */
/* PUT /api/listings/:id                                              */
/* Authenticated owner: updates an existing listing owned by user     */
/* ------------------------------------------------------------------ */
export async function updateMyListing(req, res) {
  const listingId = Number(req.params.id);
  if (!Number.isInteger(listingId) || listingId <= 0) {
    return res.status(400).json({ message: "Invalid listing ID." });
  }

  const title = String(req.body.title || "").trim();
  const address = String(req.body.address || "").trim();
  const description = String(req.body.description || "").trim();
  const propertyType = String(req.body.propertyType || req.body.room_type || "Single Room").trim();
  const rent = Number(req.body.rent || req.body.monthly_rent);
  const statusInput = String(req.body.status || "published").toLowerCase();
  const facilities = parseFacilities(req.body.facilities);
  const genderPreference = normaliseGenderPreference(req.body.genderPreference);
  const keptImages = parseImageUrls(req.body.existingImages);

  if (!title) {
    return res.status(400).json({ message: "Title is required." });
  }
  if (!address) {
    return res.status(400).json({ message: "Address is required." });
  }
  if (!rent || isNaN(rent) || rent <= 0) {
    return res.status(400).json({ message: "Rent must be a positive number." });
  }

  const result = await withTransaction(async (client) => {
    const ownRes = await client.query(
      `SELECT l.listing_id, l.status, l.owner_id
       FROM listing l
       JOIN owner_profile op ON op.owner_id = l.owner_id
       WHERE l.listing_id = $1 AND op.user_id = $2 AND l.status <> 'deleted'`,
      [listingId, req.user.sub]
    );
    if (ownRes.rowCount === 0) return null;

    const currentStatus = String(ownRes.rows[0].status || "").toLowerCase();
    let nextStatus = "draft";
    let requiresPayment = false;

    if (statusInput !== "draft") {
      if (currentStatus === "draft") {
        const eligibility = await checkListingPublishEligibility(client, req.user.sub, listingId);
        if (!eligibility.allowed) {
          nextStatus = "draft";
          requiresPayment = true;
        } else {
          nextStatus = "pending";
          if (eligibility.reason === "free") {
            await client.query(
              `UPDATE owner_profile SET free_listing_used = true WHERE owner_id = $1`,
              [ownRes.rows[0].owner_id]
            );
          }
        }
      } else {
        // Any edit to a previously published/approved listing returns to admin for re-verification.
        nextStatus = "pending";
      }
    }

    const updRes = await client.query(
      `UPDATE listing
       SET title = $1,
           description = $2,
           room_type = $3,
           gender_preference = $4,
           monthly_rent = $5,
           address = $6,
           status = $7
       WHERE listing_id = $8
       RETURNING *`,
      [title, description, propertyType, genderPreference, rent, address, nextStatus, listingId]
    );

    if (["approved", "occupied", "inactive"].includes(currentStatus)) {
      await client.query(
        `INSERT INTO listing_approval (listing_id, verifier_id, decision, remarks, decided_at)
         VALUES ($1, NULL, 'pending', 'Edited by owner; awaiting admin re-verification.', now())`,
        [listingId]
      );
    }

    await syncListingFacilities(client, listingId, facilities);

    const uploadedFiles = req.files || [];
    const uploadedUrls = uploadedFiles.map((file) => `/uploads/${file.filename}`);
    const finalImages = [...keptImages, ...uploadedUrls];

    await client.query(`DELETE FROM listing_image WHERE listing_id = $1`, [listingId]);
    if (finalImages.length > 0) {
      for (let i = 0; i < finalImages.length; i++) {
        await client.query(
          `INSERT INTO listing_image (listing_id, image_url, is_cover, uploaded_at)
           VALUES ($1, $2, $3, now())`,
          [listingId, finalImages[i], i === 0]
        );
      }
    } else {
      const defaultImg = DEFAULT_IMAGES_BY_TYPE[propertyType] || "/images/single-room.jpg";
      await client.query(
        `INSERT INTO listing_image (listing_id, image_url, is_cover, uploaded_at)
         VALUES ($1, $2, true, now())`,
        [listingId, defaultImg]
      );
    }

    return { updated: updRes.rows[0], requiresPayment };
  });

  if (!result) {
    return res.status(404).json({ message: "Listing not found." });
  }

  return res.json({
    message: result.requiresPayment
      ? "Listing saved as draft. Complete Basic Plan payment to submit it to Admin."
      : result.updated.status === "pending"
      ? "Changes saved! Listing sent to Admin for verification."
      : "Draft saved successfully.",
    requiresPayment: result.requiresPayment,
    plan: result.requiresPayment ? "basic" : null,
    listing: result.updated,
  });
}

/* ------------------------------------------------------------------ */
/* PATCH /api/listings/:id/status                                     */
/* Authenticated owner: sets Inactive, Occupied, or re-activates      */
/* ------------------------------------------------------------------ */
export async function updateMyListingStatus(req, res) {
  const listingId = Number(req.params.id);
  if (!Number.isInteger(listingId) || listingId <= 0) {
    return res.status(400).json({ message: "Invalid listing ID." });
  }

  const requested = String(req.body?.status || "").trim().toLowerCase();
  if (!["inactive", "occupied", "active", "approved"].includes(requested)) {
    return res.status(400).json({ message: "Status must be Inactive, Occupied, or Active." });
  }

  const result = await withTransaction(async (client) => {
    const ownRes = await client.query(
      `SELECT l.listing_id, l.status
       FROM listing l
       JOIN owner_profile op ON op.owner_id = l.owner_id
       WHERE l.listing_id = $1 AND op.user_id = $2 AND l.status <> 'deleted'`,
      [listingId, req.user.sub]
    );
    if (ownRes.rowCount === 0) return null;

    let nextStatus = requested;
    if (requested === "active" || requested === "approved") {
      // Never bypass admin approval: only restore to 'approved' if an approval exists.
      const approvalRes = await client.query(
        `SELECT decision FROM listing_approval
         WHERE listing_id = $1
         ORDER BY decided_at DESC, approval_id DESC
         LIMIT 1`,
        [listingId]
      );
      const lastDecision = String(approvalRes.rows[0]?.decision || "").toLowerCase();
      nextStatus = lastDecision === "approved" || ownRes.rows[0].status === "approved" ? "approved" : "pending";
    }

    await client.query(`UPDATE listing SET status = $1 WHERE listing_id = $2`, [nextStatus, listingId]);
    return { listingId, status: nextStatus };
  });

  if (!result) {
    return res.status(404).json({ message: "Listing not found." });
  }

  return res.json({ message: "Listing status updated.", ...result });
}

/* ------------------------------------------------------------------ */
/* DELETE /api/listings/:id                                           */
/* Authenticated owner: deletes a listing owned by the user           */
/* ------------------------------------------------------------------ */
export async function deleteMyListing(req, res) {
  const listingId = Number(req.params.id);
  if (!Number.isInteger(listingId) || listingId <= 0) {
    return res.status(400).json({ message: "Invalid listing ID." });
  }

  const deleted = await withTransaction(async (client) => {
    const ownRes = await client.query(
      `SELECT l.listing_id
       FROM listing l
       JOIN owner_profile op ON op.owner_id = l.owner_id
       WHERE l.listing_id = $1 AND op.user_id = $2 AND l.status <> 'deleted'`,
      [listingId, req.user.sub]
    );
    if (ownRes.rowCount === 0) return false;

    // If historical records reference this listing, soft-delete it instead of violating FKs.
    const refRes = await client.query(
      `SELECT (
         EXISTS (SELECT 1 FROM stay_record WHERE listing_id = $1)
         OR EXISTS (SELECT 1 FROM conversation WHERE listing_id = $1)
         OR EXISTS (SELECT 1 FROM report WHERE listing_id = $1)
       ) AS has_refs`,
      [listingId]
    );

    if (refRes.rows[0]?.has_refs) {
      await client.query(`UPDATE listing SET status = 'deleted' WHERE listing_id = $1`, [listingId]);
      return true;
    }

    for (const table of [
      "listing_image",
      "listing_facility",
      "listing_approval",
      "favourite",
      "listing_boost",
      "boarding_inspection",
      "owner_plan",
    ]) {
      await client.query(`DELETE FROM ${table} WHERE listing_id = $1`, [listingId]);
    }
    await client.query(`DELETE FROM listing WHERE listing_id = $1`, [listingId]);
    return true;
  });

  if (!deleted) {
    return res.status(404).json({ message: "Listing not found." });
  }

  return res.json({ message: "Listing deleted." });
}

const REQUIRED_LISTING_CRITERIA = ["details", "location", "rent", "facilities", "images"];

/* ------------------------------------------------------------------ */
/* GET /api/admin/listings                                            */
/* Admin portal: all listings for approval (pending, approved, rejected)*/
/* ------------------------------------------------------------------ */
export async function getAdminApprovalListings(req, res) {
  const filterStatus = req.query.status ? String(req.query.status).toLowerCase() : null;

  const values = [];
  let filterClause = "WHERE l.status <> 'deleted'";
  if (filterStatus && ["pending", "approved", "rejected"].includes(filterStatus)) {
    values.push(filterStatus);
    filterClause = "WHERE l.status = $1";
  }

  const { rows } = await query(
    `SELECT
       l.listing_id AS id,
       l.title,
       COALESCE(u.full_name, 'Boarding Owner') AS owner,
       u.email AS "ownerEmail",
       u.phone AS "ownerPhone",
       l.monthly_rent AS rent,
       'Monthly' AS "rentPeriod",
       l.address,
       l.room_type AS "propertyType",
       l.description,
       CASE
         WHEN lower(coalesce(l.gender_preference, '')) = 'male' THEN '["Male"]'::json
         WHEN lower(coalesce(l.gender_preference, '')) = 'female' THEN '["Female"]'::json
         WHEN lower(coalesce(l.gender_preference, '')) = 'any' THEN '["Male", "Female"]'::json
         ELSE '[]'::json
       END AS "genderPreference",
       l.status,
       to_char(l.created_at, 'YYYY-MM-DD') AS "submittedAt",
       COALESCE(
         (SELECT image_url FROM listing_image li WHERE li.listing_id = l.listing_id ORDER BY is_cover DESC, image_id ASC LIMIT 1),
         '/images/single-room.jpg'
       ) AS image,
       COALESCE(
         (SELECT json_agg(li.image_url ORDER BY li.is_cover DESC, li.image_id ASC)
          FROM listing_image li
          WHERE li.listing_id = l.listing_id),
         '[]'::json
       ) AS images,
       COALESCE(
         (SELECT json_agg(f.name) FROM listing_facility lf JOIN facility f ON f.facility_id = lf.facility_id WHERE lf.listing_id = l.listing_id),
         '[]'::json
       ) AS facilities,
       COALESCE(la.checks, '{}'::jsonb) AS checks,
       la.decision AS "lastDecision",
       la.remarks AS "rejectionReason"
     FROM listing l
     LEFT JOIN owner_profile op ON op.owner_id = l.owner_id
     LEFT JOIN user_account u ON u.user_id = op.user_id
     LEFT JOIN LATERAL (
       SELECT remarks, decision, checks, decided_at
       FROM listing_approval
       WHERE listing_id = l.listing_id
       ORDER BY decided_at DESC, approval_id DESC
       LIMIT 1
     ) la ON true
     ${filterClause}
     ORDER BY l.created_at DESC`,
    values
  );

  const formatted = rows.map((row) => {
    const rawChecks = row.checks && typeof row.checks === "object" ? row.checks : {};
    let checks = rawChecks;
    if (row.status === "approved" && Object.keys(rawChecks).length === 0) {
      checks = Object.fromEntries(REQUIRED_LISTING_CRITERIA.map((k) => [k, true]));
    } else if (row.status === "pending" && row.lastDecision !== "pending") {
      checks = {};
    }
    const { lastDecision: _lastDecision, ...rest } = row;
    return { ...rest, checks };
  });

  return res.json(formatted);
}

/* ------------------------------------------------------------------ */
/* PATCH /api/admin/listings/:id/status                              */
/* Admin approves, rejects, or reopens listing                        */
/* ------------------------------------------------------------------ */
export async function updateListingStatus(req, res) {
  const listingId = Number(req.params.id);
  const status = String(req.body.status || req.body.decision || "").toLowerCase();
  const remarks = String(req.body.rejectionReason || req.body.remarks || "").trim();
  const incomingChecks =
    req.body.checks && typeof req.body.checks === "object" ? req.body.checks : null;

  if (isNaN(listingId)) {
    return res.status(400).json({ message: "Invalid listing ID." });
  }

  if (!["approved", "rejected", "pending"].includes(status)) {
    return res.status(400).json({ message: "Status must be 'approved', 'rejected', or 'pending'." });
  }

  if (status === "rejected" && !remarks) {
    return res.status(400).json({ message: "Rejection reason is required." });
  }

  let checksToSave = {};
  if (status === "pending") {
    checksToSave = {};
  } else if (incomingChecks) {
    checksToSave = Object.fromEntries(
      REQUIRED_LISTING_CRITERIA.map((key) => [key, Boolean(incomingChecks[key])])
    );
  }

  if (status === "approved" && incomingChecks) {
    const allChecked = REQUIRED_LISTING_CRITERIA.every((key) => checksToSave[key] === true);
    if (!allChecked) {
      return res.status(400).json({ message: "Complete all verification criteria first." });
    }
  } else if (status === "approved" && !incomingChecks) {
    checksToSave = Object.fromEntries(REQUIRED_LISTING_CRITERIA.map((key) => [key, true]));
  }

  const result = await withTransaction(async (client) => {
    // 1. Verify listing exists and resolve owner user ID
    const check = await client.query(
      `SELECT l.listing_id, l.title, l.status, op.user_id AS owner_user_id
       FROM listing l
       LEFT JOIN owner_profile op ON op.owner_id = l.owner_id
       WHERE l.listing_id = $1`,
      [listingId]
    );
    if (check.rowCount === 0) {
      return null;
    }
    const listingRow = check.rows[0];

    // 2. Resolve admin_id for current user
    let adminRes = await client.query(`SELECT admin_id FROM admin WHERE user_id = $1`, [req.user.sub]);
    let adminId = adminRes.rows[0]?.admin_id;
    if (!adminId) {
      // Pick existing admin or insert
      const fallback = await client.query(`SELECT admin_id FROM admin LIMIT 1`);
      adminId = fallback.rows[0]?.admin_id || 1;
    }

    // 3. Update listing status
    await client.query(`UPDATE listing SET status = $1 WHERE listing_id = $2`, [status, listingId]);

    // 4. Record approval audit decision
    const note =
      status === "approved"
        ? remarks || "Listing approved by administrator."
        : status === "pending"
        ? "Listing approval reopened by administrator."
        : remarks;

    await client.query(
      `INSERT INTO listing_approval (listing_id, verifier_id, decision, remarks, checks, decided_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, now())`,
      [listingId, adminId, status, note, JSON.stringify(checksToSave)]
    );

    if (listingRow.owner_user_id) {
      const msg =
        status === "approved"
          ? `Your listing "${listingRow.title}" was approved and is now live.`
          : status === "rejected"
          ? `Your listing "${listingRow.title}" was rejected: ${note}`
          : `Verification for "${listingRow.title}" was reopened by admin.`;
      await createNotification(client, {
        userId: listingRow.owner_user_id,
        type: "status_update",
        content: msg,
        referenceType: "listing",
        referenceId: listingId,
      });
    }

    return { listingId, status, remarks: note, checks: checksToSave };
  });

  if (!result) {
    return res.status(404).json({ message: "Listing not found." });
  }

  return res.json({
    message:
      status === "approved"
        ? "Listing approved successfully."
        : status === "pending"
        ? "Listing reopened for verification."
        : "Listing rejected successfully.",
    ...result,
  });
}
