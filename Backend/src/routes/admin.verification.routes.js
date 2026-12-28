import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  getOwnerVerifications,
  updateOwnerVerification,
} from "../controllers/ownerVerification.controller.js";

const router = Router();

// All owner verification routes require an authenticated admin
router.use(requireAuth, requireRole("admin"));

// GET /api/admin/owner-verifications - list all owners and their verification status
router.get("/", getOwnerVerifications);

// PATCH or PUT /api/admin/owner-verifications/:id - verify, reject, or reopen
router.patch("/:id", updateOwnerVerification);
router.put("/:id", updateOwnerVerification);

export default router;
