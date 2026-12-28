import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  generateAdminReportRequest,
  getAdminReportRequests,
  updateAdminReportRequest,
} from "../controllers/reportRequest.controller.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/", getAdminReportRequests);
router.post("/:id/generate", generateAdminReportRequest);
router.patch("/:id", updateAdminReportRequest);

export default router;
