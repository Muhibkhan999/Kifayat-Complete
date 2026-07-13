import { Router } from "express";
import { getUsers, getUserLoginHistory, getUserActivity, deleteUser, blockUser, unblockUser, getBlockedUsers, getDeletedUsers } from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/adminProtect.js";

const router = Router();
router.use(protect, requireAdmin);

router.get("/", getUsers);
router.get("/blocked", getBlockedUsers);
router.get("/deleted", getDeletedUsers);
router.get("/:id/login-history", getUserLoginHistory);
router.get("/:id/activity", getUserActivity);
router.delete("/:id", deleteUser);
router.post("/:id/block", blockUser);
router.delete("/:id/block", unblockUser);

export default router;
