import crypto from "crypto";

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes

export function generateOTP(): string {
  return crypto.randomInt(100000, 999999).toString();
}

export function hashOTP(otp: string): string {
  return crypto.createHash("sha256").update(otp).digest("hex");
}

export function getOTPExpiry(): Date {
  return new Date(Date.now() + OTP_EXPIRY_MS);
}

export function isOTPExpired(otpExpiry: Date | null | undefined): boolean {
  if (!otpExpiry) return true;
  return new Date() > new Date(otpExpiry);
}
