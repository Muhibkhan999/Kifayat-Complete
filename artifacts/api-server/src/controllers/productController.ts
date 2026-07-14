import type { Request, Response } from "express";
import { Readable } from "stream";
import { randomUUID } from "node:crypto";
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

export const getPublicProducts = getProducts;

// ── GET /api/products/categories ─────────────────────────────────────────────
export const getCategories = async (_req: Request, res: Response) => {
  try {
    // Aggregate categories with real product counts from the products collection
    const aggregated = await Product.aggregate([
      { $match: { stock: { $gt: 0 }, category: { $exists: true, $ne: "" } } },
      { $group: { _id: "$category", productCount: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    const categories = aggregated.map((c) => ({
      _id: c._id,
      name: c._id,
      slug: c._id.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
      productCount: c.productCount,
    }));

    // Upsert into Category collection for reference
    await Promise.all(
      categories.map((cat) =>
        Category.findOneAndUpdate(
          { name: cat.name },
          { $setOnInsert: { name: cat.name, slug: cat.slug } },
          { upsert: true }
        )
      )
    );

    return res.status(200).json({ success: true, categories });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch categories." });
  }
};

// ── GET /api/products/:id ────────────────────────────────────────────────────
export const getProductById = async (req: Request, res: Response) => {
  try {
    let product = await Product.findById(req.params.id).lean();
    if (!product) {
      product = await Product.findOne({ slug: String(req.params.id) }).lean();
    }
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });
    const { wholesalePrice: _, ...pub } = product;
    return res.status(200).json({ success: true, product: pub });
  } catch (err) {
    console.error("getProductById error:", err);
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
    const product = await Product.findByIdAndUpdate(req.params.id, { $inc: { stock: delta } }, { new: true });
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

// ── GET /api/products/admin/all (admin) ──────────────────────────────────────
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

// ── POST /api/products (admin) ────────────────────────────────────────────────
export const createProduct = async (req: Request, res: Response) => {
  try {
    const { name, description, wholesalePrice, retailPrice, stock, category, imageUrl, sku, weight } = req.body;
    if (!name) return res.status(400).json({ success: false, message: "Name is required." });
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const product = await Product.create({ name, slug, description, wholesalePrice: wholesalePrice || 0, retailPrice: retailPrice || 0, stock: stock || 0, originalStock: stock || 0, category: category || "Uncategorized", imageUrl: imageUrl || "", sku: sku || "", weight: weight || 0 });
    if (category) {
      await Category.findOneAndUpdate({ name: category }, { $setOnInsert: { name: category, slug: slug } }, { upsert: true, new: true });
    }
    return res.status(201).json({ success: true, product });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to create product." });
  }
};

// ── CSV helpers ───────────────────────────────────────────────────────────────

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

const parseCSVBuffer = (buffer: Buffer): Promise<Record<string, string>[]> =>
  new Promise((resolve, reject) => {
    const rows: Record<string, string>[] = [];
    Readable.from(buffer.toString("utf8"))
      .pipe(csvParser({ skipComments: true }))
      .on("data", (row: Record<string, string>) => rows.push(row))
      .on("end", () => resolve(rows))
      .on("error", reject);
  });

type MappedRow = {
  productId: string; sku: string; name: string; description: string;
  wholesalePrice: number; retailPrice: number; stock: number; originalStock: number;
  category: string; imageUrl: string; weight: number; salesCount: number;
  uploadBatch: string; stockOutAt: Date | null; slug: string;
};

const mapRow = (row: Record<string, string>, batch: string): MappedRow | null => {
  const type = pickRow(row, "Type", "product_type", "type");
  if (type && type.toLowerCase() === "variation") return null;

  const name = pickRow(row, "Name", "Product Title", "title", "product_name", "product title", "item_name", "product", "item");
  if (!name) return null;

  const rawPrice = pickRow(row, "Regular price", "regular price", "Suggested Retail Price (PKR)", "suggested retail price", "retail price", "selling price", "price", "mrp", "sale price");
  const inStockFlag = pickRow(row, "In stock?", "in stock");
  const stockQty = pickRow(row, "Stock Quantity", "stock", "quantity", "qty", "inventory", "available", "units");
  const parsedQty = parseIntSafe(stockQty);
  const stockValue = stockQty !== "" ? parsedQty : (inStockFlag === "1" || inStockFlag.toLowerCase() === "yes" ? 1 : 0);

  const rawCategory = pickRow(row, "Categories", "categories", "Category", "department", "section", "cat", "group");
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
    stockOutAt: null,
    slug: "",
  };
};

// ── CSV Job Tracker ───────────────────────────────────────────────────────────

export interface CsvJob {
  status: "processing" | "done" | "error";
  total: number;
  processed: number;
  inserted: number;
  updated: number;
  skipped: number;
  message: string;
  createdAt: number;
}

const csvJobs = new Map<string, CsvJob>();

const cleanupTimer = setInterval(() => {
  const cutoff = Date.now() - 15 * 60 * 1000;
  for (const [id, job] of csvJobs) {
    if (job.status !== "processing" && job.createdAt < cutoff) csvJobs.delete(id);
  }
}, 60_000);
// Don't prevent process exit
if (typeof cleanupTimer.unref === "function") cleanupTimer.unref();

const yieldToLoop = () => new Promise<void>((r) => setImmediate(r));

async function processCSVJob(jobId: string, parsed: NonNullable<MappedRow>[], batch: string) {
  const job = csvJobs.get(jobId)!;
  job.message = "Loading existing products…";

  // Load all existing SKUs + productIds into memory for fast lookup
  const existing = await Product.find({}, { _id: 1, sku: 1, productId: 1, salesCount: 1, slug: 1 }).lean();
  const skuMap = new Map<string, string>();
  const pidMap = new Map<string, string>();
  const salesMap = new Map<string, number>();
  const slugMap = new Map<string, string>();
  for (const p of existing) {
    if (p.sku) skuMap.set(p.sku, p._id.toString());
    if (p.productId) pidMap.set(p.productId, p._id.toString());
    salesMap.set(p._id.toString(), p.salesCount);
    slugMap.set(p._id.toString(), p.slug);
  }

  // Load pricing
  const existingSettings = await Settings.findOne({});
  const catPricing: Record<string, number> =
    existingSettings?.categoryPricing instanceof Map
      ? Object.fromEntries(existingSettings.categoryPricing as Map<string, number>)
      : (existingSettings?.categoryPricing as Record<string, number>) || {};
  const globalPricing = existingSettings?.globalPricing ?? null;

  // Split into updates and inserts
  const toUpdate: Array<{ id: string; data: MappedRow }> = [];
  const toInsert: MappedRow[] = [];

  for (const p of parsed) {
    const existId = p.sku
      ? skuMap.get(p.sku)
      : p.productId
        ? pidMap.get(p.productId)
        : undefined;

    if (existId) {
      const data: MappedRow = { ...p, salesCount: salesMap.get(existId) ?? 0, slug: slugify(p.name) || slugMap.get(existId) || "" };
      if (data.stock > 0) data.stockOutAt = null;
      toUpdate.push({ id: existId, data });
    } else {
      const catPct = catPricing[p.category];
      if (catPct && p.wholesalePrice > 0) {
        p.retailPrice = Math.round(p.wholesalePrice * (1 + catPct / 100));
      } else if (globalPricing && p.wholesalePrice > 0) {
        p.retailPrice = Math.round(p.wholesalePrice * (1 + globalPricing / 100));
      }
      p.slug = slugify(p.name);
      if (p.stock > 0) p.stockOutAt = null;
      toInsert.push(p);
    }
  }

  // Auto-create categories
  const uniqueCategories = [...new Set(parsed.map((p) => p.category).filter(Boolean))];
  await Promise.all(
    uniqueCategories.map((catName) =>
      Category.findOneAndUpdate(
        { name: catName },
        { $setOnInsert: { name: catName, slug: catName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") } },
        { upsert: true },
      ),
    ),
  );

  job.message = `Processing ${toUpdate.length} updates, ${toInsert.length} inserts…`;
  const BATCH = 500;

  // Bulk updates
  for (let i = 0; i < toUpdate.length; i += BATCH) {
    const chunk = toUpdate.slice(i, i + BATCH);
    const ops = chunk.map(({ id, data }) => ({
      updateOne: { filter: { _id: id }, update: { $set: data } },
    }));
    await Product.bulkWrite(ops, { ordered: false });
    job.updated += chunk.length;
    job.processed += chunk.length;
    job.message = `Updating… ${job.updated}/${toUpdate.length}`;
    await yieldToLoop();
  }

  // Bulk inserts
  for (let i = 0; i < toInsert.length; i += BATCH) {
    const chunk = toInsert.slice(i, i + BATCH);
    try {
      await Product.insertMany(chunk, { ordered: false });
    } catch (e: any) {
      // ignore duplicate key errors (ordered:false continues on them)
      if (e?.code !== 11000) throw e;
    }
    job.inserted += chunk.length;
    job.processed += chunk.length;
    job.message = `Inserting… ${job.inserted}/${toInsert.length}`;
    await yieldToLoop();
  }

  // Period tracking
  const now = new Date();
  if (!existingSettings || !existingSettings.periodStart) {
    const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const allProds = await Product.find({}, { _id: 1, salesCount: 1 }).lean();
    const snapshot: Record<string, number> = {};
    allProds.forEach((p) => { snapshot[p._id.toString()] = p.salesCount; });
    await Settings.findOneAndUpdate({}, { periodNumber: 1, periodStart: now, periodEnd, salesSnapshot: snapshot }, { upsert: true });
  } else {
    const snapshot = (existingSettings.salesSnapshot as Record<string, number>) || {};
    const allProds = await Product.find({}, { _id: 1, salesCount: 1 }).lean();
    let newCount = 0;
    allProds.forEach((p) => {
      if (snapshot[p._id.toString()] === undefined) { snapshot[p._id.toString()] = p.salesCount; newCount++; }
    });
    if (newCount > 0) await Settings.findOneAndUpdate({}, { salesSnapshot: snapshot });
  }

  const totalProducts = await Product.countDocuments({});
  job.status = "done";
  job.message = `✅ Done! ${job.inserted} added, ${job.updated} updated. Total in DB: ${totalProducts} products.`;
}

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
    const parsed = rows.map((r) => mapRow(r, batch)).filter(Boolean) as NonNullable<MappedRow>[];

    if (!parsed.length) {
      return res.status(400).json({ success: false, message: 'No valid rows found. Ensure CSV has a "Name" or "Product Title" column.' });
    }

    const jobId = randomUUID();
    csvJobs.set(jobId, {
      status: "processing",
      total: parsed.length,
      processed: 0,
      inserted: 0,
      updated: 0,
      skipped: 0,
      message: "Starting…",
      createdAt: Date.now(),
    });

    // Return immediately, then process in background
    res.json({ success: true, jobId, total: parsed.length });

    processCSVJob(jobId, parsed, batch).catch((err) => {
      console.error("CSV job error:", err);
      const job = csvJobs.get(jobId);
      if (job) { job.status = "error"; job.message = String(err?.message ?? "Unknown error"); }
    });
  } catch (err) {
    console.error("uploadCSV error:", err);
    return res.status(500).json({ success: false, message: "Server error while processing CSV." });
  }
};

// ── GET /api/products/csv-progress/:jobId (SSE stream) ───────────────────────
export const getCsvProgress = (req: Request, res: Response) => {
  const { jobId } = req.params;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  const send = () => {
    const job = csvJobs.get(jobId);
    if (!job) {
      res.write(`data: ${JSON.stringify({ status: "error", message: "Job not found or expired." })}\n\n`);
      clearInterval(timer);
      res.end();
      return;
    }
    res.write(`data: ${JSON.stringify(job)}\n\n`);
    if (job.status !== "processing") {
      clearInterval(timer);
      setTimeout(() => res.end(), 200);
    }
  };

  send();
  const timer = setInterval(send, 600);
  req.on("close", () => clearInterval(timer));
};

// ── GET /api/products/analytics (admin) ──────────────────────────────────────
export const getAnalytics = async (_req: Request, res: Response) => {
  try {
    const [categoryStats, stockAgg, totalAgg, noImageCount, recentBatches, priceRanges] = await Promise.all([
      // Category breakdown
      Product.aggregate([
        {
          $group: {
            _id: "$category",
            count: { $sum: 1 },
            totalStock: { $sum: "$stock" },
            totalWholesaleValue: { $sum: { $multiply: ["$wholesalePrice", { $max: ["$stock", 0] }] } },
            totalRetailValue: { $sum: { $multiply: ["$retailPrice", { $max: ["$stock", 0] }] } },
            avgRetailPrice: { $avg: "$retailPrice" },
            avgWholesalePrice: { $avg: "$wholesalePrice" },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 20 },
      ]),

      // Stock health
      Product.aggregate([
        {
          $group: {
            _id: null,
            inStock: { $sum: { $cond: [{ $gt: ["$stock", 5] }, 1, 0] } },
            lowStock: { $sum: { $cond: [{ $and: [{ $gt: ["$stock", 0] }, { $lte: ["$stock", 5] }] }, 1, 0] } },
            outOfStock: { $sum: { $cond: [{ $eq: ["$stock", 0] }, 1, 0] } },
            total: { $sum: 1 },
            totalUnits: { $sum: "$stock" },
          },
        },
      ]),

      // Total inventory value
      Product.aggregate([
        {
          $group: {
            _id: null,
            totalWholesaleValue: { $sum: { $multiply: ["$wholesalePrice", { $max: ["$stock", 0] }] } },
            totalRetailValue: { $sum: { $multiply: ["$retailPrice", { $max: ["$stock", 0] }] } },
            totalProducts: { $sum: 1 },
            totalUnits: { $sum: "$stock" },
          },
        },
      ]),

      // Products with no image
      Product.countDocuments({ $or: [{ imageUrl: "" }, { imageUrl: { $exists: false } }, { imageUrl: null }] }),

      // Recent upload batches
      Product.aggregate([
        { $match: { uploadBatch: { $ne: "" } } },
        { $group: { _id: "$uploadBatch", count: { $sum: 1 } } },
        { $sort: { _id: -1 } },
        { $limit: 10 },
      ]),

      // Price range distribution
      Product.aggregate([
        {
          $bucket: {
            groupBy: "$retailPrice",
            boundaries: [0, 500, 1000, 2000, 5000, 10000, 50000],
            default: "50k+",
            output: { count: { $sum: 1 } },
          },
        },
      ]),
    ]);

    const RANGE_LABELS: Record<string | number, string> = {
      0: "Under 500",
      500: "500–1k",
      1000: "1k–2k",
      2000: "2k–5k",
      5000: "5k–10k",
      10000: "10k–50k",
      "50k+": "50k+",
    };

    return res.json({
      success: true,
      categoryBreakdown: categoryStats.map((c) => ({
        category: String(c._id || "Uncategorized"),
        count: c.count,
        totalStock: c.totalStock,
        totalWholesaleValue: Math.round(c.totalWholesaleValue),
        totalRetailValue: Math.round(c.totalRetailValue),
        avgRetailPrice: Math.round(c.avgRetailPrice),
        avgWholesalePrice: Math.round(c.avgWholesalePrice),
      })),
      stockHealth: stockAgg[0] ?? { inStock: 0, lowStock: 0, outOfStock: 0, total: 0, totalUnits: 0 },
      totalInventoryValue: totalAgg[0] ?? { totalWholesaleValue: 0, totalRetailValue: 0, totalProducts: 0, totalUnits: 0 },
      noImageCount,
      priceRanges: priceRanges.map((r) => ({
        range: RANGE_LABELS[r._id] ?? String(r._id),
        count: r.count,
      })),
      recentBatches: recentBatches.map((b) => ({
        batch: b._id,
        count: b.count,
        label: (() => {
          try {
            return new Date(b._id).toLocaleString("en-PK", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
          } catch {
            return String(b._id).substring(0, 16);
          }
        })(),
      })),
    });
  } catch (err) {
    console.error("getAnalytics error:", err);
    return res.status(500).json({ success: false, message: "Failed to fetch analytics." });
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

// GET /api/products/slug/:slug
export const getProductBySlug = async (req: Request, res: Response) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug }).lean();
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });
    const { wholesalePrice: _, ...pub } = product;
    return res.status(200).json({ success: true, product: pub });
  } catch (err) {
    console.error("getProductBySlug error:", err);
    return res.status(500).json({ success: false, message: "Failed to fetch product." });
  }
};
