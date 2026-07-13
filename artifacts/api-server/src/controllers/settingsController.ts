import type { Request, Response } from "express";
import Settings from "../models/Settings.js";
import Product from "../models/Product.js";

export const getSettings = async (_req: Request, res: Response) => {
  try {
    const settings = await Settings.findOne({}).lean();
    if (!settings) return res.json({ success: true, settings: { categoryPricing: {}, globalPricing: null } });
    const catPricing = settings.categoryPricing instanceof Map
      ? Object.fromEntries(settings.categoryPricing as Map<string, number>)
      : settings.categoryPricing || {};
    return res.json({ success: true, settings: { ...settings, categoryPricing: catPricing } });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch settings." });
  }
};

export const updateCategoryPricing = async (req: Request, res: Response) => {
  try {
    const { category, percentage } = req.body;
    if (!category || typeof percentage !== "number") {
      return res.status(400).json({ success: false, message: "category and percentage are required." });
    }

    const pct = percentage / 100;
    const settings = await Settings.findOneAndUpdate(
      {},
      { $set: { [`categoryPricing.${category}`]: percentage } },
      { upsert: true, new: true }
    );

    const products = await Product.find({ category: { $regex: String(category), $options: "i" } });
    let updated = 0;
    for (const p of products) {
      if (!p.wholesalePrice) continue;
      p.retailPrice = Math.ceil(p.wholesalePrice * (1 + pct));
      await p.save();
      updated++;
    }

    return res.json({ success: true, message: `Updated ${updated} products in "${category}" at ${percentage}% markup.`, updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to update category pricing." });
  }
};

export const updateGlobalPricing = async (req: Request, res: Response) => {
  try {
    const { percentage } = req.body;
    if (typeof percentage !== "number") {
      return res.status(400).json({ success: false, message: "percentage is required." });
    }

    const pct = percentage / 100;
    await Settings.findOneAndUpdate({}, { $set: { globalPricing: percentage } }, { upsert: true });

    const products = await Product.find({});
    let updated = 0;
    for (const p of products) {
      if (!p.wholesalePrice) continue;
      p.retailPrice = Math.ceil(p.wholesalePrice * (1 + pct));
      await p.save();
      updated++;
    }

    return res.json({ success: true, message: `Updated ${updated} products at ${percentage}% global markup.`, updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to update global pricing." });
  }
};
