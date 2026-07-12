import mongoose, { Document, Schema } from "mongoose";

export interface IWebsiteReview extends Document {
  user: mongoose.Types.ObjectId;
  userName: string;
  userEmail: string;
  rating: number;
  question: string;
  answer: string;
}

const websiteReviewSchema = new Schema<IWebsiteReview>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String, default: "" },
    userEmail: { type: String, default: "" },
    rating: { type: Number, required: true, min: 1, max: 5 },
    question: { type: String, required: true },
    answer: { type: String, default: "" },
  },
  { timestamps: true, collection: "website_reviews" }
);

export default mongoose.model<IWebsiteReview>("WebsiteReview", websiteReviewSchema);
