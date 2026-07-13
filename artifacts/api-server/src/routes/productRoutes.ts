import { Router } from "express";
import multer from "multer";
import {
  getProducts, getCategories, getProductById, getSimilarProducts,
  updateStock, updateProduct, deleteProduct, getStats,
  uploadCSV, createProduct, getAllProductsAdmin, getOutOfStockProducts,
  updatePricingByCategory, updatePricingAll, clearProducts,
} from "../controllers/productController.js";
import { protect } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/adminProtect.js";

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, cb) => {
    const ok = file.mimetype === "text/csv" || file.mimetype === "application/vnd.ms-excel" || file.originalname.toLowerCase().endsWith(".csv");
    ok ? cb(null, true) : cb(new Error("Only .csv files allowed."));
  },
  limits: { fileSize: 50 * 1024 * 1024 },
});

const router = Router();

// Admin-only — must come before :id routes
router.get("/stats", protect, requireAdmin, getStats);
router.get("/admin/all", protect, requireAdmin, getAllProductsAdmin);
router.get("/out-of-stock", protect, requireAdmin, getOutOfStockProducts);
router.get("/categories", getCategories);
router.post("/", protect, requireAdmin, createProduct);
router.post("/upload-csv", protect, requireAdmin, upload.single("csv"), uploadCSV);
router.post("/update-pricing-by-category", protect, requireAdmin, updatePricingByCategory);
router.post("/update-pricing-all", protect, requireAdmin, updatePricingAll);
router.delete("/clear-all", protect, requireAdmin, clearProducts);

// Public
router.get("/", getProducts);
router.get("/:id/similar", getSimilarProducts);
router.get("/:id", getProductById);
router.patch("/:id/stock", protect, requireAdmin, updateStock);
router.put("/:id", protect, requireAdmin, updateProduct);
router.delete("/:id", protect, requireAdmin, deleteProduct);

export default router;
