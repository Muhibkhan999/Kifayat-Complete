import { Router } from "express";
import { getSettings, updateCategoryPricing, updateGlobalPricing } from "../controllers/settingsController.js";
import { protect } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/adminProtect.js";

const router = Router();
router.use(protect, requireAdmin);

router.get("/", getSettings);
router.post("/category-pricing", updateCategoryPricing);
router.post("/global-pricing", updateGlobalPricing);

export default router;
