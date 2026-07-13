import mongoose, { Document, Schema } from "mongoose";

export interface IBlockedUser extends Document {
  userId: mongoose.Types.ObjectId;
  email: string;
  name: string;
  reason: string;
  blockedBy: mongoose.Types.ObjectId;
  message: string;
}

const blockedUserSchema = new Schema<IBlockedUser>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, default: "" },
    reason: { type: String, default: "Blocked by admin." },
    blockedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    message: { type: String, default: "Your account has been blocked." },
  },
  { timestamps: true, collection: "blocked_users" }
);

export default mongoose.model<IBlockedUser>("BlockedUser", blockedUserSchema);
