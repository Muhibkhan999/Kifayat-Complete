import type { Request, Response } from "express";
import Product from "../models/Product.js";
import Category from "../models/Category.js";

// ── GET /api/products ────────────────────────────────────────────────────────
export const getProducts = async (req: Request, res: Response) => {
  try {
    const { category, search, sort = "createdAt", page = "1", limit = "24" } = req.query;
    const filter: Record<string, unknown> = { stock: { $gt: 0 } };
    if (category) filter.category = { $regex: String(category), $options: "i" };
    if (search) filter.name = { $regex: String(search), $options: "i" };

    const sortMap: Record<string, Record<string, 1 | -1>> = {
      createdAt: { createdAt: -1 },
      price_asc: { retailPrice: 1 },
      price_desc: { retailPrice: -1 },
      popular: { salesCount: -1 },
    };
    const sortQuery = sortMap[String(sort)] || { createdAt: -1 };

    const pageNum = Math.max(1, parseInt(String(page)));
    const limitNum = Math.min(100, parseInt(String(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter).sort(sortQuery).skip(skip).limit(limitNum).lean(),
      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      products: products.map((p) => { const { wholesalePrice: _, ...pub } = p; return pub; }),
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    console.error("getProducts error:", err);
    return res.status(500).json({ success: false, message: "Failed to fetch products." });
  }
};

// ── GET /api/products/public ─────────────────────────────────────────────────
// Same as getProducts but no auth required
export const getPublicProducts = getProducts;

// ── GET /api/products/categories ─────────────────────────────────────────────
export const getCategories = async (_req: Request, res: Response) => {
  try {
    const categories = await Category.find().sort({ name: 1 }).lean();
    return res.status(200).json({ success: true, categories });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch categories." });
  }
};

// ── GET /api/products/:id ────────────────────────────────────────────────────
export const getProductById = async (req: Request, res: Response) => {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });
    const { wholesalePrice: _, ...pub } = product;
    return res.status(200).json({ success: true, product: pub });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch product." });
  }
};

// ── GET /api/products/:id/similar ────────────────────────────────────────────
export const getSimilarProducts = async (req: Request, res: Response) => {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });

    const similar = await Product.find({
      category: product.category,
      _id: { $ne: product._id },
      stock: { $gt: 0 },
    }).limit(6).lean();

    return res.status(200).json({
      success: true,
      products: similar.map((p) => { const { wholesalePrice: _, ...pub } = p; return pub; }),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch similar products." });
  }
};

// ── PATCH /api/products/:id/stock ────────────────────────────────────────────
export const updateStock = async (req: Request, res: Response) => {
  try {
    const { delta } = req.body;
    if (typeof delta !== "number") return res.status(400).json({ success: false, message: "delta must be a number." });

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $inc: { stock: delta } },
      { new: true }
    );
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });
    return res.status(200).json({ success: true, product });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to update stock." });
  }
};

// ── PUT /api/products/:id (admin) ─────────────────────────────────────────────
export const updateProduct = async (req: Request, res: Response) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });
    return res.status(200).json({ success: true, product });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to update product." });
  }
};

// ── DELETE /api/products/:id (admin) ─────────────────────────────────────────
export const deleteProduct = async (req: Request, res: Response) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, message: "Product deleted." });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to delete product." });
  }
};

// ── GET /api/products/stats (admin) ──────────────────────────────────────────
export const getStats = async (_req: Request, res: Response) => {
  try {
    const [total, inStock, outOfStock] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ stock: { $gt: 0 } }),
      Product.countDocuments({ stock: 0 }),
    ]);
    return res.status(200).json({ success: true, total, inStock, outOfStock });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch stats." });
  }
};
