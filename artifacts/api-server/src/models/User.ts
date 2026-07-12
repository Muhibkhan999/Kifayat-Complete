import mongoose, { Document, Schema } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string | null;
  gender: string;
  authProvider: "email" | "google" | "manual";
  firebaseUID: string | null;
  isVerified: boolean;
  otp: string | null;
  otpExpiry: Date | null;
  role: "user" | "admin";
  lastActiveAt: Date | null;
  pendingEmail: string | null;
  pendingEmailOTP: string | null;
  pendingEmailOTPExpiry: Date | null;
  pendingPasswordOTP: string | null;
  pendingPasswordOTPExpiry: Date | null;
  pendingNewPassword: string | null;
  orderConEmail: string | null;
  orderConEmailVerified: boolean;
  pendingOrderConEmail: string | null;
  pendingOrderConEmailOTP: string | null;
  pendingOrderConEmailOTPExpiry: Date | null;
  toSafeObject(): Record<string, unknown>;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, default: null },
    gender: { type: String, required: true, enum: ["Male", "Female", "Other", "Prefer not to say"] },
    authProvider: { type: String, enum: ["email", "google", "manual"], required: true },
    firebaseUID: { type: String, default: null },
    isVerified: { type: Boolean, default: false },
    otp: { type: String, default: null },
    otpExpiry: { type: Date, default: null },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    lastActiveAt: { type: Date, default: null },
    pendingEmail: { type: String, default: null },
    pendingEmailOTP: { type: String, default: null },
    pendingEmailOTPExpiry: { type: Date, default: null },
    pendingPasswordOTP: { type: String, default: null },
    pendingPasswordOTPExpiry: { type: Date, default: null },
    pendingNewPassword: { type: String, default: null },
    orderConEmail: { type: String, default: null, lowercase: true, trim: true },
    orderConEmailVerified: { type: Boolean, default: false },
    pendingOrderConEmail: { type: String, default: null, lowercase: true, trim: true },
    pendingOrderConEmailOTP: { type: String, default: null },
    pendingOrderConEmailOTPExpiry: { type: Date, default: null },
  },
  { timestamps: true, collection: "SignupUsers" }
);

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.otp;
  delete obj.otpExpiry;
  delete obj.pendingEmailOTP;
  delete obj.pendingEmailOTPExpiry;
  delete obj.pendingPasswordOTP;
  delete obj.pendingPasswordOTPExpiry;
  delete obj.pendingNewPassword;
  delete obj.__v;
  return obj;
};

export default mongoose.model<IUser>("User", userSchema);
