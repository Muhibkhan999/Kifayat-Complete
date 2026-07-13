import type { Request, Response } from "express";
import WebsiteReview from "../models/WebsiteReview.js";

export const createWebsiteReview = async (req: Request, res: Response) => {
  try {
    const { rating, question, answer } = req.body;
    if (!rating || !question) {
      return res.status(400).json({ success: false, message: "Rating and question are required." });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: "Rating must be 1–5." });
    }
    const review = await WebsiteReview.create({
      user: req.user!._id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      rating,
      question: String(question).trim(),
      answer: answer ? String(answer).trim() : "",
    });
    return res.status(201).json({ success: true, review });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to submit review." });
  }
};

export const getAllWebsiteReviews = async (req: Request, res: Response) => {
  try {
    const page = parseInt(String(req.query.page)) || 1;
    const limit = parseInt(String(req.query.limit)) || 20;
    const [reviews, total] = await Promise.all([
      WebsiteReview.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      WebsiteReview.countDocuments(),
    ]);
    return res.json({ success: true, reviews, total, page, pages: Math.ceil(total / limit) || 1 });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch reviews." });
  }
};

export const deleteWebsiteReview = async (req: Request, res: Response) => {
  try {
    await WebsiteReview.findByIdAndDelete(req.params.id);
    return res.json({ success: true, message: "Review deleted." });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to delete review." });
  }
};
