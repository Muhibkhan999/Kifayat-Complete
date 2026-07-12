import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "fallback-dev-secret-change-in-production";
const JWT_EXPIRE = process.env.JWT_EXPIRE || "30d";

export function generateToken(user: { _id: unknown; firebaseUID?: string | null; email: string }) {
  return jwt.sign(
    { userId: String(user._id), firebaseUID: user.firebaseUID, email: user.email },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRE } as jwt.SignOptions
  );
}

export function verifyToken(token: string) {
  return jwt.verify(token, JWT_SECRET) as jwt.JwtPayload & { userId: string; email: string };
}
