import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  deleteAdminUser,
  getAdminUsers,
  updateAdminUser,
} from "../controllers/adminUsers.controller.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/", getAdminUsers);
router.patch("/:id", updateAdminUser);
router.delete("/:id", deleteAdminUser);

export default router;
