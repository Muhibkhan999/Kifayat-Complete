import type { Request, Response } from "express";
import ActivityLog from "../models/ActivityLog.js";

export const getActivityLogs = async (req: Request, res: Response) => {
  try {
    const { page = "1", limit = "30", action } = req.query;
    const pageNum = Math.max(1, parseInt(String(page)));
    const limitNum = Math.min(100, parseInt(String(limit)));
    const filter: Record<string, unknown> = {};
    if (action) filter.action = action;

    const [logs, total] = await Promise.all([
      ActivityLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      ActivityLog.countDocuments(filter),
    ]);

    return res.json({ success: true, logs, total, page: pageNum, pages: Math.ceil(total / limitNum) || 1 });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch logs." });
  }
};

export const getActivityStats = async (_req: Request, res: Response) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [stats, recentActivity] = await Promise.all([
      ActivityLog.aggregate([
        { $group: { _id: "$action", count: { $sum: 1 }, lastActivity: { $max: "$createdAt" } } },
        { $sort: { count: -1 } },
      ]),
      ActivityLog.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
    ]);

    return res.json({ success: true, stats, recentActivity });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch stats." });
  }
};
