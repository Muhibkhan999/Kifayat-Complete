import type { Request, Response } from "express";
import User from "../models/User.js";
import LoginHistory from "../models/LoginHistory.js";
import ActivityLog from "../models/ActivityLog.js";
import DeletedUser from "../models/DeletedUser.js";
import BlockedUser from "../models/BlockedUser.js";

// ── GET /api/users ─────────────────────────────────────────────────────────────
export const getUsers = async (req: Request, res: Response) => {
  try {
    const { q = "", page = "1", limit = "20" } = req.query;
    const pageNum = Math.max(1, parseInt(String(page)));
    const limitNum = Math.min(100, Math.max(1, parseInt(String(limit))));
    const skip = (pageNum - 1) * limitNum;

    const filter: Record<string, unknown> = {};
    if (String(q).trim()) {
      const search = String(q).trim();
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("-password -otp -otpExpiry")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      User.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      users,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) || 1 },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch users." });
  }
};

// ── GET /api/users/:id/login-history ──────────────────────────────────────────
export const getUserLoginHistory = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.params.id).select("name email");
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    const history = await LoginHistory.find({ userId: user._id })
      .sort({ loginAt: -1 })
      .limit(50)
      .lean();

    return res.json({ success: true, user: { _id: user._id, name: user.name, email: user.email }, history });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch login history." });
  }
};

// ── GET /api/users/:id/activity ───────────────────────────────────────────────
export const getUserActivity = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.params.id).select("name email");
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    const page = parseInt(String(req.query.page)) || 1;
    const limit = parseInt(String(req.query.limit)) || 20;
    const [logs, total] = await Promise.all([
      ActivityLog.find({ targetUser: user._id }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      ActivityLog.countDocuments({ targetUser: user._id }),
    ]);

    return res.json({
      success: true,
      user: { _id: user._id, name: user.name, email: user.email },
      logs,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch user activity." });
  }
};

// ── DELETE /api/users/:id ─────────────────────────────────────────────────────
export const deleteUser = async (req: Request, res: Response) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: "User not found." });
    if (target._id.toString() === req.user!._id.toString()) {
      return res.status(400).json({ success: false, message: "Cannot delete your own account." });
    }

    await DeletedUser.create({
      originalId: target._id,
      name: target.name,
      email: target.email,
      gender: target.gender || "",
      authProvider: target.authProvider || "",
      role: target.role || "user",
      isVerified: target.isVerified || false,
      deletedBy: req.user!._id,
      message: req.body.message || "",
    });

    await LoginHistory.deleteMany({ userId: target._id });
    await User.deleteOne({ _id: target._id });

    return res.json({ success: true, message: "User deleted." });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to delete user." });
  }
};

// ── POST /api/users/:id/block ─────────────────────────────────────────────────
export const blockUser = async (req: Request, res: Response) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: "User not found." });
    if (target._id.toString() === req.user!._id.toString()) {
      return res.status(400).json({ success: false, message: "Cannot block yourself." });
    }

    const existing = await BlockedUser.findOne({ email: target.email });
    if (existing) return res.status(400).json({ success: false, message: "User is already blocked." });

    await BlockedUser.create({
      userId: target._id,
      email: target.email,
      name: target.name,
      reason: req.body.reason || "Blocked by admin",
      blockedBy: req.user!._id,
    });

    return res.json({ success: true, message: "User blocked." });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to block user." });
  }
};

// ── DELETE /api/users/:id/block ───────────────────────────────────────────────
export const unblockUser = async (req: Request, res: Response) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: "User not found." });
    await BlockedUser.deleteOne({ email: target.email });
    return res.json({ success: true, message: "User unblocked." });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to unblock user." });
  }
};

// ── GET /api/users/blocked ────────────────────────────────────────────────────
export const getBlockedUsers = async (_req: Request, res: Response) => {
  try {
    const blocked = await BlockedUser.find().sort({ createdAt: -1 }).lean();
    return res.json({ success: true, blocked });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch blocked users." });
  }
};

// ── GET /api/users/deleted ────────────────────────────────────────────────────
export const getDeletedUsers = async (_req: Request, res: Response) => {
  try {
    const deleted = await DeletedUser.find().sort({ deletedAt: -1 }).lean();
    return res.json({ success: true, deleted });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch deleted users." });
  }
};
