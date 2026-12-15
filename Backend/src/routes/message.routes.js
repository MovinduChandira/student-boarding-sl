import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { ROLES } from "../utils/validators.js";
import {
  getMyThreads,
  markThreadRead,
  sendThreadMessage,
  startListingThread,
} from "../controllers/message.controller.js";

const router = Router();

router.use(requireAuth, requireRole(ROLES.STUDENT, ROLES.OWNER));

router.get("/threads", getMyThreads);
router.post("/threads/start", startListingThread);
router.post("/threads/:conversationId/messages", sendThreadMessage);
router.patch("/threads/:conversationId/read", markThreadRead);

export default router;
