import mongoose from "mongoose";

const websiteReviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String, default: "" },
    userEmail: { type: String, default: "" },
    rating: { type: Number, required: true, min: 1, max: 5 },
    question: { type: String, required: true },
    answer: { type: String, default: "" },
  },
  { timestamps: true, collection: "website_reviews" }
);

websiteReviewSchema.index({ user: 1 });
websiteReviewSchema.index({ createdAt: -1 });

export default mongoose.model("WebsiteReview", websiteReviewSchema);
