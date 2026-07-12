import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import Joi from "joi";
import User from "../models/User.js";
import Session from "../models/Session.js";
import BlockedUser from "../models/BlockedUser.js";
import DeletedUser from "../models/DeletedUser.js";
import { generateToken } from "../utils/jwt.js";
import { setAuthCookie, clearAuthCookie, COOKIE_NAME } from "../utils/cookies.js";
import { generateOTP, hashOTP, getOTPExpiry, isOTPExpired } from "../utils/otp.js";
import { sendOTPEmail } from "../utils/email.js";
import { logActivity } from "../utils/activityLogger.js";

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);

// ── Validation schemas ────────────────────────────────────────────────────────
const registerSchema = Joi.object({
  name: Joi.string().min(2).max(80).required(),
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().min(8).required(),
  gender: Joi.string().valid("Male", "Female", "Other", "Prefer not to say").required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().required(),
});

const verifyOTPSchema = Joi.object({
  email: Joi.string().email().lowercase().required(),
  otp: Joi.string().length(6).pattern(/^\d+$/).required(),
});

const resendOTPSchema = Joi.object({
  email: Joi.string().email().lowercase().required(),
});

// ── Helper: create session + set cookie ──────────────────────────────────────
async function issueSession(req: Request, res: Response, user: InstanceType<typeof User>, authProvider: string) {
  const token = generateToken(user as unknown as { _id: unknown; firebaseUID: null; email: string });
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await Session.create({
    user: user._id,
    token,
    userAgent: req.get("User-Agent") || "",
    ipAddress: req.ip || "",
    expiresAt,
  });

  setAuthCookie(res, token);

  await logActivity({
    user: user as unknown as Parameters<typeof logActivity>[0]["user"],
    action: "LOGIN",
    description: `User logged in via ${authProvider}`,
    req,
  });

  return res.status(200).json({
    success: true,
    user: (user as unknown as { toSafeObject: () => unknown }).toSafeObject(),
  });
}

// ── POST /api/auth/register ───────────────────────────────────────────────────
export const register = async (req: Request, res: Response) => {
  const { error, value } = registerSchema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({ success: false, message: error.details.map((d) => d.message).join("; ") });
  }

  const { name, email, password, gender } = value;

  try {
    const existing = await User.findOne({ email });
    if (existing) {
      if (!existing.isVerified) {
        return res.status(409).json({ success: false, requiresVerification: true, email, message: "Account exists but not verified. Please verify your email." });
      }
      return res.status(409).json({ success: false, message: "An account with this email already exists." });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const otp = generateOTP();

    const role = ADMIN_EMAILS.includes(email) ? "admin" : "user";

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      gender,
      authProvider: "email",
      isVerified: false,
      otp: hashOTP(otp),
      otpExpiry: getOTPExpiry(),
      role,
    });

    await sendOTPEmail(email, name, otp);

    return res.status(201).json({ success: true, email, message: "Account created. Please check your email for the verification code." });
  } catch (err) {
    console.error("Register error:", err);
    return res.status(500).json({ success: false, message: "Registration failed. Please try again." });
  }
};

// ── POST /api/auth/verify-otp ────────────────────────────────────────────────
export const verifyOTP = async (req: Request, res: Response) => {
  const { error, value } = verifyOTPSchema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({ success: false, message: error.details.map((d) => d.message).join("; ") });
  }

  const { email, otp } = value;

  try {
    const user = await User.findOne({ email, authProvider: "email" });
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });
    if (user.isVerified) return res.status(400).json({ success: false, message: "Account already verified. Please log in." });
    if (isOTPExpired(user.otpExpiry)) return res.status(400).json({ success: false, expired: true, message: "Verification code has expired. Please request a new one." });
    if (user.otp !== hashOTP(otp)) return res.status(400).json({ success: false, message: "Invalid verification code." });

    user.isVerified = true;
    user.otp = null;
    user.otpExpiry = null;
    await user.save();

    return issueSession(req, res, user as unknown as InstanceType<typeof User>, "email");
  } catch (err) {
    console.error("VerifyOTP error:", err);
    return res.status(500).json({ success: false, message: "Verification failed." });
  }
};

// ── POST /api/auth/resend-otp ────────────────────────────────────────────────
export const resendOTP = async (req: Request, res: Response) => {
  const { error, value } = resendOTPSchema.validate(req.body, { abortEarly: false });
  if (error) return res.status(400).json({ success: false, message: error.details.map((d) => d.message).join("; ") });

  const { email } = value;

  try {
    const user = await User.findOne({ email, authProvider: "email" });
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });
    if (user.isVerified) return res.status(400).json({ success: false, message: "Account already verified." });

    const otp = generateOTP();
    user.otp = hashOTP(otp);
    user.otpExpiry = getOTPExpiry();
    await user.save();

    await sendOTPEmail(email, user.name, otp);
    return res.status(200).json({ success: true, message: "New verification code sent." });
  } catch (err) {
    console.error("ResendOTP error:", err);
    return res.status(500).json({ success: false, message: "Failed to resend code." });
  }
};

// ── POST /api/auth/login ─────────────────────────────────────────────────────
export const login = async (req: Request, res: Response) => {
  const { error, value } = loginSchema.validate(req.body, { abortEarly: false });
  if (error) return res.status(400).json({ success: false, message: error.details.map((d) => d.message).join("; ") });

  const { email, password } = value;

  try {
    const blocked = await BlockedUser.findOne({ email }).lean();
    if (blocked) return res.status(403).json({ success: false, banned: true, message: (blocked as { message?: string }).message || "Your account has been blocked." });

    const deleted = await DeletedUser.findOne({ email }).lean();
    if (deleted) return res.status(403).json({ success: false, banned: true, message: (deleted as { message?: string }).message || "Your account has been deleted." });

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ success: false, message: "Invalid email or password." });

    if (user.authProvider === "google") {
      return res.status(400).json({ success: false, message: "This account uses Google sign-in." });
    }

    if (!user.isVerified) {
      return res.status(403).json({ success: false, requiresVerification: true, email, message: "Please verify your email first." });
    }

    const isMatch = await bcrypt.compare(password, user.password || "");
    if (!isMatch) return res.status(401).json({ success: false, message: "Invalid email or password." });

    return issueSession(req, res, user as unknown as InstanceType<typeof User>, "email");
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ success: false, message: "Login failed. Please try again." });
  }
};

// ── POST /api/auth/logout ────────────────────────────────────────────────────
export const logout = async (req: Request, res: Response) => {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (token) {
      await Session.deleteOne({ token });
      await logActivity({ user: req.user as unknown as Parameters<typeof logActivity>[0]["user"], action: "LOGOUT", description: "User logged out", req });
    }
    clearAuthCookie(res);
    return res.status(200).json({ success: true, message: "Logged out." });
  } catch (err) {
    console.error("Logout error:", err);
    clearAuthCookie(res);
    return res.status(200).json({ success: true, message: "Logged out." });
  }
};

// ── GET /api/auth/me ─────────────────────────────────────────────────────────
export const getMe = async (req: Request, res: Response) => {
  return res.status(200).json({ success: true, user: (req.user as unknown as { toSafeObject: () => unknown }).toSafeObject() });
};

// ── PUT /api/auth/profile ────────────────────────────────────────────────────
export const updateProfile = async (req: Request, res: Response) => {
  try {
    const { name, gender } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    if (name) user.name = name.trim();
    if (gender && ["Male", "Female", "Other", "Prefer not to say"].includes(gender)) user.gender = gender;
    await user.save();

    await logActivity({ user: user as unknown as Parameters<typeof logActivity>[0]["user"], action: "PROFILE_UPDATED", description: "Profile updated", req });

    return res.status(200).json({ success: true, user: (user as unknown as { toSafeObject: () => unknown }).toSafeObject() });
  } catch (err) {
    console.error("UpdateProfile error:", err);
    return res.status(500).json({ success: false, message: "Failed to update profile." });
  }
};

// ── DELETE /api/auth/account ─────────────────────────────────────────────────
export const deleteAccount = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    await Session.deleteMany({ user: user._id });
    await DeletedUser.create({ email: user.email, message: "Account deleted by user." });
    await User.findByIdAndDelete(user._id);
    clearAuthCookie(res);

    return res.status(200).json({ success: true, message: "Account deleted." });
  } catch (err) {
    console.error("DeleteAccount error:", err);
    return res.status(500).json({ success: false, message: "Failed to delete account." });
  }
};
