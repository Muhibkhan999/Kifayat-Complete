import type { Request, Response } from "express";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Settings from "../models/Settings.js";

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

// ── GET /api/products/admin/all (admin — includes wholesalePrice) ─────────────
export const getAllProductsAdmin = async (req: Request, res: Response) => {
  try {
    const { category, search, sort = "createdAt", page = "1", limit = "50" } = req.query;
    const filter: Record<string, unknown> = {};
    if (category) filter.category = { $regex: String(category), $options: "i" };
    if (search) filter.name = { $regex: String(search), $options: "i" };
    const sortMap: Record<string, Record<string, 1 | -1>> = {
      createdAt: { createdAt: -1 },
      price_asc: { retailPrice: 1 },
      price_desc: { retailPrice: -1 },
      stock_asc: { stock: 1 },
      popular: { salesCount: -1 },
    };
    const pageNum = Math.max(1, parseInt(String(page)));
    const limitNum = Math.min(200, parseInt(String(limit)));
    const [products, total] = await Promise.all([
      Product.find(filter).sort(sortMap[String(sort)] || { createdAt: -1 }).skip((pageNum - 1) * limitNum).limit(limitNum).lean(),
      Product.countDocuments(filter),
    ]);
    return res.json({ success: true, products, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch products." });
  }
};

// ── GET /api/products/out-of-stock (admin) ────────────────────────────────────
export const getOutOfStockProducts = async (_req: Request, res: Response) => {
  try {
    const products = await Product.find({ stock: 0 }).sort({ stockOutAt: -1 }).lean();
    return res.json({ success: true, products, total: products.length });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch out-of-stock products." });
  }
};

// ── POST /api/products (admin — create single product) ────────────────────────
export const createProduct = async (req: Request, res: Response) => {
  try {
    const { name, description, wholesalePrice, retailPrice, stock, category, imageUrl, sku, weight } = req.body;
    if (!name) return res.status(400).json({ success: false, message: "Name is required." });
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const product = await Product.create({ name, slug, description, wholesalePrice: wholesalePrice || 0, retailPrice: retailPrice || 0, stock: stock || 0, originalStock: stock || 0, category: category || "Uncategorized", imageUrl: imageUrl || "", sku: sku || "", weight: weight || 0 });
    // Auto-create category if missing
    if (category) {
      await Category.findOneAndUpdate({ name: category }, { $setOnInsert: { name: category, slug: slug } }, { upsert: true, new: true });
    }
    return res.status(201).json({ success: true, product });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to create product." });
  }
};

// ── POST /api/products/upload-csv (admin) ─────────────────────────────────────
const parseCSV = (buffer: Buffer): Record<string, string>[] => {
  const text = buffer.toString("utf8");
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
  return lines.slice(1).map((line) => {
    const vals: string[] = [];
    let inQuote = false, cur = "";
    for (const ch of line) {
      if (ch === '"') { inQuote = !inQuote; }
      else if (ch === "," && !inQuote) { vals.push(cur); cur = ""; }
      else cur += ch;
    }
    vals.push(cur);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = (vals[i] || "").trim().replace(/^"|"$/g, ""); });
    return row;
  });
};

const pick = (row: Record<string, string>, ...keys: string[]): string => {
  for (const k of keys) if (row[k] !== undefined && row[k] !== "") return row[k];
  return "";
};

export const uploadCSV = async (req: Request, res: Response) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "No CSV file attached." });
    const rows = parseCSV(req.file.buffer);
    if (!rows.length) return res.status(400).json({ success: false, message: "CSV is empty or unreadable." });

    const existingSettings = await Settings.findOne({});
    const catPricing: Record<string, number> = existingSettings?.categoryPricing instanceof Map
      ? Object.fromEntries(existingSettings.categoryPricing as Map<string, number>)
      : {};

    const batch = new Date().toISOString();
    let inserted = 0, updated = 0;

    for (const row of rows) {
      const name = pick(row, "Product Title", "product title", "title", "name", "Name");
      if (!name) continue;
      const rawCat = pick(row, "Category", "category", "Type", "type", "section");
      const category = rawCat ? rawCat.split(",")[0].split(">")[0].trim() : "Uncategorized";
      const wholesalePrice = parseFloat(pick(row, "Price", "price", "Wholesale Price", "wholesale_price", "cost")) || 0;
      const stock = parseInt(pick(row, "Stock", "stock", "Quantity", "quantity", "qty", "Inventory")) || 0;
      const sku = pick(row, "SKU", "sku", "code", "barcode");
      const imageUrl = pick(row, "Images", "images", "Image URL", "image url", "image", "img");
      const description = pick(row, "Description", "desc", "details", "about");

      const pct = catPricing[category] ? catPricing[category] / 100 : null;
      const retailPrice = pct !== null ? Math.ceil(wholesalePrice * (1 + pct)) : wholesalePrice;
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

      // Upsert by SKU first, then by name
      const existing = sku ? await Product.findOne({ sku }) : await Product.findOne({ name });
      if (existing) {
        existing.stock = stock;
        existing.wholesalePrice = wholesalePrice;
        existing.retailPrice = retailPrice;
        existing.uploadBatch = batch;
        if (imageUrl && !existing.imageUrl) existing.imageUrl = imageUrl;
        if (description && !existing.description) existing.description = description;
        await existing.save();
        updated++;
      } else {
        await Product.create({ name, slug, description, wholesalePrice, retailPrice, stock, originalStock: stock, category, imageUrl, sku, uploadBatch: batch });
        // auto-create category
        await Category.findOneAndUpdate({ name: category }, { $setOnInsert: { name: category, slug: category.toLowerCase().replace(/[^a-z0-9]+/g, "-") } }, { upsert: true });
        inserted++;
      }
    }

    return res.json({ success: true, message: `Imported ${rows.length} rows: ${inserted} new, ${updated} updated.`, inserted, updated });
  } catch (err) {
    console.error("uploadCSV error:", err);
    return res.status(500).json({ success: false, message: "Failed to process CSV." });
  }
};

// ── POST /api/products/update-pricing-by-category (admin) ────────────────────
export const updatePricingByCategory = async (req: Request, res: Response) => {
  try {
    const { category, percentage } = req.body;
    if (!category || typeof percentage !== "number") return res.status(400).json({ success: false, message: "category and percentage required." });
    const products = await Product.find({ category: { $regex: String(category), $options: "i" } });
    let updated = 0;
    for (const p of products) {
      if (!p.wholesalePrice) continue;
      p.retailPrice = Math.ceil(p.wholesalePrice * (1 + percentage / 100));
      await p.save();
      updated++;
    }
    await Settings.findOneAndUpdate({}, { $set: { [`categoryPricing.${category}`]: percentage } }, { upsert: true });
    return res.json({ success: true, message: `Updated ${updated} products in "${category}" at ${percentage}%.`, updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to update pricing." });
  }
};

// ── POST /api/products/update-pricing-all (admin) ─────────────────────────────
export const updatePricingAll = async (req: Request, res: Response) => {
  try {
    const { percentage } = req.body;
    if (typeof percentage !== "number") return res.status(400).json({ success: false, message: "percentage required." });
    const products = await Product.find({});
    let updated = 0;
    for (const p of products) {
      if (!p.wholesalePrice) continue;
      p.retailPrice = Math.ceil(p.wholesalePrice * (1 + percentage / 100));
      await p.save();
      updated++;
    }
    await Settings.findOneAndUpdate({}, { $set: { globalPricing: percentage } }, { upsert: true });
    return res.json({ success: true, message: `Updated ${updated} products at ${percentage}% global markup.`, updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to update pricing." });
  }
};

// ── DELETE /api/products/clear-all (admin) ────────────────────────────────────
export const clearProducts = async (_req: Request, res: Response) => {
  try {
    const result = await Product.deleteMany({});
    return res.json({ success: true, message: `Deleted ${result.deletedCount} products.`, deleted: result.deletedCount });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to clear products." });
  }
};
