import { Router } from "express";
import {
  getProducts,
  getCategories,
  getProductById,
  getSimilarProducts,
  updateStock,
  updateProduct,
  deleteProduct,
  getStats,
} from "../controllers/productController.js";
import { protect } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/adminProtect.js";

const router = Router();

// Admin-only
router.get("/stats", protect, requireAdmin, getStats);
router.get("/categories", protect, requireAdmin, getCategories);

// Public (but auth recommended — use protect as optional gate)
router.get("/", getProducts);
router.get("/public-categories", getCategories);
router.get("/:id/similar", getProductById, getSimilarProducts);
router.get("/:id", getProductById);
router.patch("/:id/stock", protect, updateStock);
router.put("/:id", protect, requireAdmin, updateProduct);
router.delete("/:id", protect, requireAdmin, deleteProduct);

export default router;
