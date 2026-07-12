import { Router } from "express";
import { createReview, getProductReviews, checkReviewEligibility, deleteReview } from "../controllers/reviewController.js";
import { protect } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/adminProtect.js";

const router = Router();

router.post("/", protect, createReview);
router.get("/check/:productId", protect, checkReviewEligibility);
router.get("/:productId", getProductReviews);
router.delete("/:id", protect, requireAdmin, deleteReview);

export default router;
