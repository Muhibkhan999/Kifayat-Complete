import mongoose, { Document, Schema } from "mongoose";

export interface IDeletedUser extends Document {
  email: string;
  message: string;
}

const deletedUserSchema = new Schema<IDeletedUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    message: { type: String, default: "Your account has been deleted." },
  },
  { timestamps: true, collection: "deleted_users" }
);

export default mongoose.model<IDeletedUser>("DeletedUser", deletedUserSchema);
