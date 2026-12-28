import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { uploadImages } from "../middleware/upload.js";
import {
  createListing,
  deleteMyListing,
  getApprovedListings,
  getMyListingById,
  getMyListings,
  updateMyListing,
  updateMyListingStatus,
} from "../controllers/listing.controller.js";

const router = Router();

// Public / student & owner feed of approved listings
router.get("/", getApprovedListings);

// Owner's own listings (Active, Pending, Rejected, Draft, Inactive, Occupied)
router.get("/mine", requireAuth, requireRole("owner"), getMyListings);
router.get("/mine/:id", requireAuth, requireRole("owner"), getMyListingById);

// Owner creates a new listing (delivers to admin approval as 'pending')
router.post(
  "/",
  requireAuth,
  requireRole("owner"),
  uploadImages.array("images", 10),
  createListing
);

// Owner updates, changes status of, or deletes their own listing
router.put(
  "/:id",
  requireAuth,
  requireRole("owner"),
  uploadImages.array("images", 10),
  updateMyListing
);
router.patch("/:id/status", requireAuth, requireRole("owner"), updateMyListingStatus);
router.delete("/:id", requireAuth, requireRole("owner"), deleteMyListing);

export default router;
