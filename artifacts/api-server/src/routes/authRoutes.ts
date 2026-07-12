import { Router } from "express";
import { register, verifyOTP, resendOTP, login, logout, getMe, updateProfile, deleteAccount } from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.post("/register", register);
router.post("/verify-otp", verifyOTP);
router.post("/resend-otp", resendOTP);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);
router.delete("/account", protect, deleteAccount);

export default router;
