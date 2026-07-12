import ActivityLog from "../models/ActivityLog.js";
import type { Request } from "express";
import type { IUser } from "../models/User.js";

export async function logActivity({
  user,
  action,
  description,
  req,
  metadata = {},
  targetUser,
}: {
  user?: IUser | null;
  action: string;
  description: string;
  req?: Request | null;
  metadata?: Record<string, unknown>;
  targetUser?: unknown;
}) {
  try {
    const logData: Record<string, unknown> = { action, description, metadata };
    if (user) {
      logData.admin = user._id;
      logData.adminName = user.name || "Unknown";
      logData.adminEmail = user.email || "Unknown";
    }
    if (req) {
      logData.ipAddress = req.ip || "";
      logData.userAgent = req.get("User-Agent") || "";
    }
    if (targetUser) logData.targetUser = targetUser;
    await ActivityLog.create(logData);
  } catch {
    // Never break main operation
  }
}
