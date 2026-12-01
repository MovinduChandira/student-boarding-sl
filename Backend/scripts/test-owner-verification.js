import jwt from "jsonwebtoken";
import config from "../src/config.js";
import app from "../src/app.js";
import pool from "../src/db.js";

function makeToken(userId, role) {
  return jwt.sign({ sub: userId, role }, config.jwt.secret, { expiresIn: "1h" });
}

async function run() {
  console.log("Starting owner verification end-to-end tests...\n");

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}`;
  const adminToken = makeToken(3, "admin");

  const uniqueSuffix = Date.now();
  const testEmail = `verify.owner.${uniqueSuffix}@example.com`;
  const testPhone = `077${String(uniqueSuffix).slice(-7)}`;
  const testNic = `2001${String(uniqueSuffix).slice(-8)}`;

  let createdUserId = null;

  try {
    // 1. Register a new owner account
    console.log("1. Registering a new owner...");
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: "owner",
        name: "Test Verification Owner",
        email: testEmail,
        phone: testPhone,
        nic: testNic,
        password: "Password123!",
      }),
    });
    const regData = await regRes.json();
    if (regRes.status !== 201) {
      throw new Error("Owner registration failed: " + JSON.stringify(regData));
    }
    createdUserId = regData.user.id;
    const ownerToken = makeToken(createdUserId, "owner");
    console.log("Registered owner user_id:", createdUserId);

    // 2. Check owner's profile immediately after registration -> must be pending
    console.log("\n2. Checking owner profile before admin decision...");
    const profBeforeRes = await fetch(`${baseUrl}/api/profile`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const profBefore = await profBeforeRes.json();
    console.log("Owner profile verificationStatus:", profBefore.verificationStatus, "verified:", profBefore.verified);
    if (profBefore.verificationStatus !== "pending" || profBefore.verified !== false) {
      throw new Error("Expected initial verificationStatus 'pending', got: " + JSON.stringify(profBefore));
    }

    // 3. Check admin owner-verifications endpoint -> new owner must appear as Pending
    console.log("\n3. Checking admin owner verifications list...");
    const adminListRes = await fetch(`${baseUrl}/api/admin/owner-verifications`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const adminList = await adminListRes.json();
    const pendingOwner = adminList.find((o) => o.userId === createdUserId);
    if (!pendingOwner) {
      throw new Error("Newly registered owner not found in /api/admin/owner-verifications!");
    }
    console.log("Found owner in admin verification list:", {
      ownerId: pendingOwner.id,
      name: pendingOwner.name,
      nic: pendingOwner.nic,
      status: pendingOwner.status,
    });
    if (pendingOwner.status !== "Pending") {
      throw new Error("Expected status 'Pending' in admin list, got: " + pendingOwner.status);
    }

    // 4. Admin rejects (marks Not Verified)
    console.log("\n4. Testing admin marking owner as Not Verified (Rejected)...");
    const rejectRes = await fetch(`${baseUrl}/api/admin/owner-verifications/${pendingOwner.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        status: "Rejected",
        checks: { identity: true, ownership: false, contact: true },
        remarks: "Ownership document unclear.",
      }),
    });
    const rejectData = await rejectRes.json();
    if (rejectRes.status !== 200) throw new Error("Reject failed: " + JSON.stringify(rejectData));

    const profRejectedRes = await fetch(`${baseUrl}/api/profile`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const profRejected = await profRejectedRes.json();
    console.log("Owner profile after rejection:", profRejected.verificationStatus, "verified:", profRejected.verified);
    if (profRejected.verificationStatus !== "rejected" || profRejected.verified !== false) {
      throw new Error("Expected verificationStatus 'rejected', got: " + JSON.stringify(profRejected));
    }

    // 5. Admin verifies owner
    console.log("\n5. Testing admin marking owner as Verified...");
    const verifyRes = await fetch(`${baseUrl}/api/admin/owner-verifications/${pendingOwner.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        status: "Verified",
        checks: { identity: true, ownership: true, contact: true },
        remarks: "All documents verified.",
      }),
    });
    const verifyData = await verifyRes.json();
    if (verifyRes.status !== 200) throw new Error("Verify failed: " + JSON.stringify(verifyData));

    const profVerifiedRes = await fetch(`${baseUrl}/api/profile`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const profVerified = await profVerifiedRes.json();
    console.log("Owner profile after verification:", profVerified.verificationStatus, "verified:", profVerified.verified);
    if (profVerified.verificationStatus !== "verified" || profVerified.verified !== true) {
      throw new Error("Expected verificationStatus 'verified', got: " + JSON.stringify(profVerified));
    }

    console.log("\nAll owner verification tests PASSED!");
  } finally {
    // Clean up test user rows
    if (createdUserId) {
      await pool.query("DELETE FROM account_verification WHERE user_id = $1", [createdUserId]);
      await pool.query("DELETE FROM owner_profile WHERE user_id = $1", [createdUserId]);
      await pool.query("DELETE FROM user_account WHERE user_id = $1", [createdUserId]);
      console.log("Cleaned up test user:", createdUserId);
    }
    server.close();
    await pool.end();
  }
}

run().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
