import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getAdminDashboard } from "../controllers/adminDashboard.controller.js";

const router = Router();

router.get("/", requireAuth, requireRole("admin"), getAdminDashboard);

export default router;
