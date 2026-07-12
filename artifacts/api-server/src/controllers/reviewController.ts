import type { Request, Response } from "express";
import Review from "../models/Review.js";

// ── POST /api/reviews ─────────────────────────────────────────────────────────
export const createReview = async (req: Request, res: Response) => {
  try {
    const { productId, rating, comment } = req.body;
    if (!productId || !rating) return res.status(400).json({ success: false, message: "Product ID and rating are required." });
    if (rating < 1 || rating > 5) return res.status(400).json({ success: false, message: "Rating must be between 1 and 5." });

    const existing = await Review.findOne({ user: req.user._id, product: productId });
    if (existing) {
      existing.rating = rating;
      existing.comment = (comment || "").trim();
      await existing.save();
      return res.status(200).json({ success: true, message: "Review updated.", review: existing });
    }

    const review = await Review.create({ user: req.user._id, product: productId, rating, comment: (comment || "").trim() });
    return res.status(201).json({ success: true, message: "Review submitted.", review });
  } catch (err) {
    console.error("createReview error:", err);
    return res.status(500).json({ success: false, message: "Failed to submit review." });
  }
};

// ── GET /api/reviews/:productId ───────────────────────────────────────────────
export const getProductReviews = async (req: Request, res: Response) => {
  try {
    const reviews = await Review.find({ product: req.params.productId }).sort({ createdAt: -1 }).populate("user", "name");
    const avgRating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : 0;
    return res.status(200).json({ success: true, reviews, avgRating: Number(avgRating), totalReviews: reviews.length });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch reviews." });
  }
};

// ── GET /api/reviews/check/:productId ────────────────────────────────────────
export const checkReviewEligibility = async (req: Request, res: Response) => {
  try {
    const existingReview = await Review.findOne({ user: req.user._id, product: req.params.productId });
    return res.status(200).json({ success: true, canReview: true, hasReviewed: !!existingReview, existingReview: existingReview || null });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to check eligibility." });
  }
};

// ── DELETE /api/reviews/:id (admin) ──────────────────────────────────────────
export const deleteReview = async (req: Request, res: Response) => {
  try {
    await Review.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, message: "Review deleted." });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to delete review." });
  }
};
