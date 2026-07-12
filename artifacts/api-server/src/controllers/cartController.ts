import type { Request, Response } from "express";
import Cart from "../models/Cart.js";

export const getCart = async (req: Request, res: Response) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");
    if (!cart) return res.status(200).json({ success: true, items: [] });
    const validItems = (cart.items || []).filter((item) => item.product);
    return res.status(200).json({ success: true, items: validItems });
  } catch (err) {
    console.error("getCart error:", err);
    return res.status(500).json({ success: false, message: "Failed to fetch cart." });
  }
};

export const saveCart = async (req: Request, res: Response) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) return res.status(400).json({ success: false, message: "Items must be an array." });

    const cartItems = items
      .filter((i) => i._id && i.quantity > 0)
      .map((i) => ({ product: i._id, quantity: i.quantity }));

    if (cartItems.length === 0) {
      await Cart.findOneAndDelete({ user: req.user._id });
      return res.status(200).json({ success: true, message: "Cart cleared." });
    }

    await Cart.findOneAndUpdate({ user: req.user._id }, { items: cartItems }, { upsert: true, new: true });
    return res.status(200).json({ success: true, message: "Cart saved." });
  } catch (err) {
    console.error("saveCart error:", err);
    return res.status(500).json({ success: false, message: "Failed to save cart." });
  }
};
