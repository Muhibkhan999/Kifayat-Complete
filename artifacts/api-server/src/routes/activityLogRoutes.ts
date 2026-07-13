import { Router } from "express";
import { getActivityLogs, getActivityStats } from "../controllers/activityLogController.js";
import { protect } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/adminProtect.js";

const router = Router();
router.use(protect, requireAdmin);

router.get("/", getActivityLogs);
router.get("/stats", getActivityStats);

export default router;
