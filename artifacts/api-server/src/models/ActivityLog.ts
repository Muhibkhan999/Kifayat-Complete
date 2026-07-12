import mongoose, { Document, Schema } from "mongoose";

export interface IActivityLog extends Document {
  admin?: mongoose.Types.ObjectId;
  adminName: string;
  adminEmail: string;
  action: string;
  description: string;
  ipAddress: string;
  userAgent: string;
  metadata: Record<string, unknown>;
  targetUser?: mongoose.Types.ObjectId;
}

const activityLogSchema = new Schema<IActivityLog>(
  {
    admin: { type: Schema.Types.ObjectId, ref: "User" },
    adminName: { type: String, default: "" },
    adminEmail: { type: String, default: "" },
    action: { type: String, required: true },
    description: { type: String, required: true },
    ipAddress: { type: String, default: "" },
    userAgent: { type: String, default: "" },
    metadata: { type: Schema.Types.Mixed, default: {} },
    targetUser: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, collection: "activity_logs" }
);

export default mongoose.model<IActivityLog>("ActivityLog", activityLogSchema);
