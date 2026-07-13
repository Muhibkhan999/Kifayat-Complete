import { Router } from "express";
import { createWebsiteReview, getAllWebsiteReviews, deleteWebsiteReview } from "../controllers/websiteReviewController.js";
import { protect } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/adminProtect.js";

const router = Router();

router.post("/", protect, createWebsiteReview);
router.get("/", protect, requireAdmin, getAllWebsiteReviews);
router.delete("/:id", protect, requireAdmin, deleteWebsiteReview);

export default router;
