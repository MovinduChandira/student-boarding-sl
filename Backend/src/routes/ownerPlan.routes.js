import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  checkoutOwnerPayment,
  getOwnerBilling,
  getOwnerPlans,
  selectOwnerPlan,
  updateOwnerBilling,
} from "../controllers/ownerPlan.controller.js";

const router = Router();

router.use(requireAuth, requireRole("owner"));

router.get("/plans", getOwnerPlans);
router.post("/plans/select", selectOwnerPlan);
router.get("/billing", getOwnerBilling);
router.put("/billing", updateOwnerBilling);
router.post("/payments/checkout", checkoutOwnerPayment);

export default router;
