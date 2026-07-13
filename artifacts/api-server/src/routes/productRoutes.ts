import { Router } from "express";
import multer from "multer";
import {
  getProducts, getCategories, getProductById, getProductBySlug, getSimilarProducts,
  updateStock, updateProduct, deleteProduct, getStats,
  uploadCSV, getCsvProgress, createProduct, getAllProductsAdmin,
  getOutOfStockProducts, updatePricingByCategory, updatePricingAll,
  clearProducts, getAnalytics,
} from "../controllers/productController.js";
import { protect } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/adminProtect.js";

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, cb) => {
    const ok =
      file.mimetype === "text/csv" ||
      file.mimetype === "application/vnd.ms-excel" ||
      file.originalname.toLowerCase().endsWith(".csv");
    ok ? cb(null, true) : cb(new Error("Only .csv files allowed."));
  },
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB
});

const router = Router();

// ── Admin routes (must come before :id) ──────────────────────────────────────
router.get("/stats",         protect, requireAdmin, getStats);
router.get("/admin/all",     protect, requireAdmin, getAllProductsAdmin);
router.get("/analytics",     protect, requireAdmin, getAnalytics);
router.get("/out-of-stock",  protect, requireAdmin, getOutOfStockProducts);
router.get("/csv-progress/:jobId", protect, requireAdmin, getCsvProgress);
router.get("/categories",    getCategories);

router.post("/",                         protect, requireAdmin, createProduct);
router.post("/upload-csv",               protect, requireAdmin, upload.single("csv"), uploadCSV);
router.post("/update-pricing-by-category", protect, requireAdmin, updatePricingByCategory);
router.post("/update-pricing-all",       protect, requireAdmin, updatePricingAll);
router.delete("/clear-all",              protect, requireAdmin, clearProducts);

// ── Public / per-product routes ───────────────────────────────────────────────
router.get("/",            getProducts);
router.get("/slug/:slug",  getProductBySlug);
router.get("/:id/similar", getSimilarProducts);
router.get("/:id",         getProductById);
router.patch("/:id/stock", protect, requireAdmin, updateStock);
router.put("/:id",         protect, requireAdmin, updateProduct);
router.delete("/:id",      protect, requireAdmin, deleteProduct);

export default router;
