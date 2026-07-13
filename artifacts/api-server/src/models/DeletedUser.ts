import mongoose, { Document, Schema } from "mongoose";

export interface IDeletedUser extends Document {
  originalId: mongoose.Types.ObjectId;
  name: string;
  email: string;
  gender: string;
  authProvider: string;
  role: string;
  isVerified: boolean;
  deletedBy: mongoose.Types.ObjectId;
  message: string;
  deletedAt: Date;
}

const deletedUserSchema = new Schema<IDeletedUser>(
  {
    originalId: { type: Schema.Types.ObjectId, default: null },
    name: { type: String, default: "" },
    email: { type: String, default: "", lowercase: true, trim: true },
    gender: { type: String, default: "" },
    authProvider: { type: String, default: "" },
    role: { type: String, default: "user" },
    isVerified: { type: Boolean, default: false },
    deletedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    message: { type: String, default: "" },
    deletedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: "deleted_users" }
);

export default mongoose.model<IDeletedUser>("DeletedUser", deletedUserSchema);
