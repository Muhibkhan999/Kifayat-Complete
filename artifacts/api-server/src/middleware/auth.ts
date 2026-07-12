import type { Request, Response, NextFunction } from "express";
import User from "../models/User.js";
import Session from "../models/Session.js";
import { verifyToken } from "../utils/jwt.js";
import { COOKIE_NAME, clearAuthCookie } from "../utils/cookies.js";
import { touchLastActive } from "../utils/loginLogger.js";
import type { IUser } from "../models/User.js";

// Extend Express Request to carry the user
declare global {
  namespace Express {
    interface Request {
      user: IUser;
    }
  }
}

function sendUnauthorized(res: Response, message: string) {
  clearAuthCookie(res);
  return res.status(401).json({ success: false, message });
}

export async function protect(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) return sendUnauthorized(res, "Not authenticated. Please log in.");

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (err: unknown) {
      const error = err as Error & { name?: string };
      if (error.name === "TokenExpiredError") {
        await Session.deleteOne({ token });
        return sendUnauthorized(res, "Session expired. Please log in again.");
      }
      return sendUnauthorized(res, "Invalid token. Please log in again.");
    }

    const session = await Session.findOne({ token, user: decoded.userId });
    if (!session) return sendUnauthorized(res, "Session invalidated. Please log in again.");

    const user = await User.findById(decoded.userId);
    if (!user) return sendUnauthorized(res, "User not found. Please log in again.");
    if (!user.isVerified) {
      return res.status(403).json({ success: false, message: "Email not verified." });
    }

    req.user = user;
    await touchLastActive(user);
    next();
  } catch (err) {
    console.error("Auth middleware error:", err);
    return res.status(500).json({ success: false, message: "Authentication failed." });
  }
}
