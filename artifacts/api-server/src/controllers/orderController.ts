import type { Request, Response } from "express";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { sendOrderConfirmationEmail } from "../utils/email.js";
import { logActivity } from "../utils/activityLogger.js";

// ── POST /api/orders ─────────────────────────────────────────────────────────
export const placeOrder = async (req: Request, res: Response) => {
  try {
    const { items, shippingDetails } = req.body;
    if (!items?.length) return res.status(400).json({ success: false, message: "Cart is empty." });
    if (!shippingDetails) return res.status(400).json({ success: false, message: "Shipping details required." });

    const orderItems: Array<{ product: unknown; name: string; price: number; quantity: number; imageUrl: string }> = [];
    let totalAmount = 0;

    for (const item of items) {
      const product = await Product.findById(item._id || item.product);
      if (!product) continue;
      if (product.stock < item.quantity) {
        return res.status(400).json({ success: false, message: `Insufficient stock for ${product.name}.` });
      }

      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.retailPrice,
        quantity: item.quantity,
        imageUrl: product.imageUrl,
      });
      totalAmount += product.retailPrice * item.quantity;

      // Decrement stock
      product.stock = Math.max(0, product.stock - item.quantity);
      product.salesCount = (product.salesCount || 0) + item.quantity;
      await product.save();
    }

    if (!orderItems.length) return res.status(400).json({ success: false, message: "No valid items in order." });

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      totalAmount,
      status: "pending",
    });

    // Send confirmation email (non-blocking)
    const confirmEmail = req.user.orderConEmail || req.user.email;
    sendOrderConfirmationEmail(confirmEmail, req.user.name, {
      _id: order._id,
      items: order.items,
      totalAmount: order.totalAmount,
      createdAt: (order as unknown as { createdAt: Date }).createdAt,
    }, shippingDetails).catch((err) => console.error("Order email error:", err));

    await logActivity({
      user: req.user as unknown as Parameters<typeof logActivity>[0]["user"],
      action: "ORDER_STATUS_CHANGED",
      description: `New order placed by ${req.user.email} for PKR ${totalAmount}`,
      req,
    });

    return res.status(201).json({ success: true, order });
  } catch (err) {
    console.error("placeOrder error:", err);
    return res.status(500).json({ success: false, message: "Failed to place order." });
  }
};

// ── GET /api/orders/my ───────────────────────────────────────────────────────
export const getMyOrders = async (req: Request, res: Response) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    return res.status(200).json({ success: true, orders });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch orders." });
  }
};

// ── GET /api/orders/:id ───────────────────────────────────────────────────────
export const getOrderById = async (req: Request, res: Response) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id }).lean();
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });
    return res.status(200).json({ success: true, order });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch order." });
  }
};

// ── GET /api/orders (admin) ───────────────────────────────────────────────────
export const getAllOrders = async (req: Request, res: Response) => {
  try {
    const { page = "1", limit = "20", status } = req.query;
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;

    const pageNum = Math.max(1, parseInt(String(page)));
    const limitNum = Math.min(100, parseInt(String(limit)));

    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip((pageNum - 1) * limitNum).limit(limitNum).populate("user", "name email").lean(),
      Order.countDocuments(filter),
    ]);

    return res.status(200).json({ success: true, orders, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch orders." });
  }
};

// ── PUT /api/orders/:id/status (admin) ───────────────────────────────────────
export const updateOrderStatus = async (req: Request, res: Response) => {
  try {
    const { status } = req.body;
    const validStatuses = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
    if (!validStatuses.includes(status)) return res.status(400).json({ success: false, message: "Invalid status." });

    const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });

    await logActivity({
      user: req.user as unknown as Parameters<typeof logActivity>[0]["user"],
      action: "ORDER_STATUS_CHANGED",
      description: `Order ${req.params.id} status changed to ${status}`,
      req,
    });

    return res.status(200).json({ success: true, order });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to update order." });
  }
};
