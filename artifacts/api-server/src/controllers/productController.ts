import type { Request, Response } from "express";
import { Readable } from "stream";
import csvParser from "csv-parser";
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

// ── CSV helpers (ported directly from original kifayat-backend) ───────────────

const norm = (s: string) => (s || "").toLowerCase().replace(/[\s\-_()/?]+/g, "");

const slugify = (name: string) => {
  if (!name) return "";
  return name.toString().toLowerCase().trim()
    .replace(/[^\w\s-]/g, "").replace(/[\s_]+/g, "-").replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "").substring(0, 200) || "product";
};

const decodeEntities = (str: string) => {
  if (!str) return "";
  return str
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#039;/g, "'")
    .replace(/&#x27;/g, "'").replace(/&#x2F;/g, "/");
};

const takeFirst = (val: string) => {
  if (!val) return "";
  return val.split(",")[0].trim();
};

const pickRow = (row: Record<string, string>, ...variants: string[]): string => {
  const r: Record<string, string> = {};
  Object.keys(row).forEach((k) => { r[norm(k)] = (row[k] || "").trim(); });
  for (const v of variants) {
    const val = r[norm(v)];
    if (val !== undefined && val !== "") return val;
  }
  return "";
};

const parseNum = (str: string) => {
  const n = parseFloat((str || "").replace(/[^0-9.]/g, ""));
  return isNaN(n) || n < 0 ? 0 : n;
};

const parseIntSafe = (str: string) => {
  const n = parseInt((str || "").replace(/[^0-9]/g, ""), 10);
  return isNaN(n) || n < 0 ? 0 : n;
};

// Stream-based CSV parser using csv-parser (same as original repo)
const parseCSVBuffer = (buffer: Buffer): Promise<Record<string, string>[]> =>
  new Promise((resolve, reject) => {
    const rows: Record<string, string>[] = [];
    Readable.from(buffer.toString("utf8"))
      .pipe(csvParser({ skipComments: true }))
      .on("data", (row: Record<string, string>) => rows.push(row))
      .on("end", () => resolve(rows))
      .on("error", reject);
  });

const mapRow = (row: Record<string, string>, batch: string) => {
  const type = pickRow(row, "Type", "product_type", "type");
  if (type && type.toLowerCase() === "variation") return null;

  const name = pickRow(row, "Product Title", "title", "name", "product_name", "product title", "item_name", "product", "item");
  if (!name) return null;

  const rawPrice = pickRow(row, "Regular price", "regular price", "Suggested Retail Price (PKR)", "suggested retail price", "retail price", "selling price", "price", "mrp", "sale price");

  const inStockFlag = pickRow(row, "In stock?", "in stock");
  const stockQty = pickRow(row, "Stock Quantity", "stock", "quantity", "qty", "inventory", "available", "units");
  const parsedQty = parseIntSafe(stockQty);
  const stockValue = stockQty !== "" ? parsedQty : (inStockFlag === "1" || inStockFlag === "yes" ? 1 : 0);

  const rawCategory = pickRow(row, "Categories", "categories", "Category", "type", "department", "section", "cat", "group");
  const rawImages = pickRow(row, "Images", "images", "Image URL", "image url", "image", "img", "img_url", "photo", "picture", "thumbnail", "image_link");
  const rawDesc = pickRow(row, "Description", "desc", "details", "about", "info", "summary", "Short description", "short description");

  return {
    productId: pickRow(row, "ID", "Product ID", "product id", "id", "product_id", "pid"),
    sku: pickRow(row, "SKU", "sku code", "sku_code", "article_no", "code", "barcode"),
    name,
    description: decodeEntities(rawDesc),
    wholesalePrice: parseNum(rawPrice),
    retailPrice: 0,
    stock: stockValue,
    originalStock: stockValue,
    category: rawCategory ? rawCategory.split(",")[0].split(">")[0].trim() : "Uncategorized",
    imageUrl: takeFirst(rawImages),
    weight: parseNum(pickRow(row, "Weight (kg)", "weight", "weight kg", "wt", "wt_kg")),
    salesCount: 0,
    uploadBatch: batch,
    stockOutAt: null as Date | null,
    slug: "",
  };
};

// ── POST /api/products/upload-csv (admin) ─────────────────────────────────────
export const uploadCSV = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No CSV file attached." });
    }

    let rows: Record<string, string>[];
    try {
      rows = await parseCSVBuffer(req.file.buffer);
    } catch {
      return res.status(400).json({ success: false, message: "Could not parse CSV. Make sure the file is valid." });
    }

    if (!rows.length) {
      return res.status(400).json({ success: false, message: "The CSV file is empty." });
    }

    const batch = new Date().toISOString();
    const parsed = rows.map((r) => mapRow(r, batch)).filter(Boolean) as NonNullable<ReturnType<typeof mapRow>>[];

    if (!parsed.length) {
      return res.status(400).json({ success: false, message: 'No valid rows found. Ensure CSV has a "Product Title" or "name" column.' });
    }

    // Load pricing settings
    const existingSettings = await Settings.findOne({});
    const catPricing: Record<string, number> = existingSettings?.categoryPricing instanceof Map
      ? Object.fromEntries(existingSettings.categoryPricing as Map<string, number>)
      : (existingSettings?.categoryPricing as Record<string, number>) || {};
    const globalPricing: number | null = existingSettings?.globalPricing ?? null;

    // Auto-create categories
    const uniqueCategories = [...new Set(parsed.map((p) => p.category).filter(Boolean))];
    for (const catName of uniqueCategories) {
      await Category.findOneAndUpdate(
        { name: catName },
        { $setOnInsert: { name: catName, slug: catName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") } },
        { upsert: true, new: true },
      );
    }

    // Merge: update existing by SKU/productId, insert new
    let inserted = 0, updated = 0;
    for (const p of parsed) {
      const existing = p.sku
        ? await Product.findOne({ sku: p.sku })
        : p.productId
          ? await Product.findOne({ productId: p.productId })
          : null;

      if (existing) {
        p.salesCount = existing.salesCount;
        if (p.stock > 0) p.stockOutAt = null;
        p.slug = slugify(p.name) || existing.slug;
        await Product.updateOne({ _id: existing._id }, { $set: p });
        updated++;
      } else {
        // Apply pricing: category % takes priority, then global %, else keep imported price
        const catPct = catPricing[p.category];
        if (catPct && p.wholesalePrice > 0) {
          p.retailPrice = Math.round(p.wholesalePrice * (1 + catPct / 100));
        } else if (globalPricing && p.wholesalePrice > 0) {
          p.retailPrice = Math.round(p.wholesalePrice * (1 + globalPricing / 100));
        }
        if (p.stock > 0) p.stockOutAt = null;
        p.slug = slugify(p.name);
        await Product.create(p);
        inserted++;
      }
    }

    // Handle report period (start 30-day tracking on first upload)
    const now = new Date();
    if (!existingSettings || !existingSettings.periodStart) {
      const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      const allProducts = await Product.find({});
      const snapshot: Record<string, number> = {};
      allProducts.forEach((p) => { snapshot[p._id.toString()] = p.salesCount; });
      await Settings.findOneAndUpdate(
        {},
        { periodNumber: 1, periodStart: now, periodEnd, salesSnapshot: snapshot },
        { upsert: true, new: true },
      );
    } else {
      // Add any new products to snapshot
      const snapshot: Record<string, number> = (existingSettings.salesSnapshot as Record<string, number>) || {};
      const allProducts = await Product.find({});
      let newCount = 0;
      allProducts.forEach((p) => {
        if (snapshot[p._id.toString()] === undefined) {
          snapshot[p._id.toString()] = p.salesCount;
          newCount++;
        }
      });
      if (newCount > 0) await Settings.findOneAndUpdate({}, { salesSnapshot: snapshot });
    }

    const totalProducts = await Product.countDocuments({});
    return res.status(200).json({
      success: true,
      message: `${inserted} new products added, ${updated} existing updated. Total: ${totalProducts} products.`,
      count: totalProducts,
      inserted,
      updated,
      batch,
    });
  } catch (err) {
    console.error("uploadCSV error:", err);
    return res.status(500).json({ success: false, message: "Server error while processing CSV." });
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
