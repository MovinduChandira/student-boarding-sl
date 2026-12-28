import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { ROLES } from "../utils/validators.js";
import {
  createStayRecord,
  getMyStays,
  getUserReviews,
  submitStayReview,
  updateStayRecord,
} from "../controllers/review.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/stays", requireRole(ROLES.STUDENT, ROLES.OWNER), getMyStays);
router.post("/stays", requireRole(ROLES.STUDENT, ROLES.OWNER), createStayRecord);
router.patch("/stays/:stayId", requireRole(ROLES.OWNER), updateStayRecord);

router.post("/", requireRole(ROLES.STUDENT, ROLES.OWNER), submitStayReview);
router.get("/user/:userId", getUserReviews);

export default router;
