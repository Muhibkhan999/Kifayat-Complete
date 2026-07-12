import mongoose, { Document, Schema } from "mongoose";

export interface IBlockedUser extends Document {
  email: string;
  message: string;
}

const blockedUserSchema = new Schema<IBlockedUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    message: { type: String, default: "Your account has been blocked." },
  },
  { timestamps: true, collection: "blocked_users" }
);

export default mongoose.model<IBlockedUser>("BlockedUser", blockedUserSchema);
