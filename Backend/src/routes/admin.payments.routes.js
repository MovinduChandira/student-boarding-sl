import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  getAdminPayments,
  processAdminRefund,
  updateAdminPayment,
  updateAdminSubscription,
  updatePricingPlan,
} from "../controllers/adminPayments.controller.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/", getAdminPayments);
router.patch("/plans/:planId", updatePricingPlan);
router.patch("/subscriptions/:ownerPlanId", updateAdminSubscription);
router.patch("/:id", updateAdminPayment);
router.post("/:id/refund", processAdminRefund);

export default router;
