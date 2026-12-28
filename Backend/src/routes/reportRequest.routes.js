import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  createReportRequest,
  getMyReportRequests,
} from "../controllers/reportRequest.controller.js";

const router = Router();

router.use(requireAuth, requireRole("student", "owner"));

router.get("/my-requests", getMyReportRequests);
router.post("/requests", createReportRequest);

export default router;
