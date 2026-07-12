import type { IUser } from "../models/User.js";

export async function touchLastActive(user: IUser) {
  try {
    const now = new Date();
    if (!user.lastActiveAt || now.getTime() - user.lastActiveAt.getTime() > 5 * 60 * 1000) {
      user.lastActiveAt = now;
      await user.save();
    }
  } catch {
    // Silently ignore
  }
}
