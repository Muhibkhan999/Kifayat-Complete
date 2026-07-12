import { Router } from "express";
import { placeOrder, getMyOrders, getOrderById, getAllOrders, updateOrderStatus } from "../controllers/orderController.js";
import { protect } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/adminProtect.js";

const router = Router();

router.post("/", protect, placeOrder);
router.get("/my", protect, getMyOrders);
router.get("/admin", protect, requireAdmin, getAllOrders);
router.get("/:id", protect, getOrderById);
router.put("/:id/status", protect, requireAdmin, updateOrderStatus);

export default router;
