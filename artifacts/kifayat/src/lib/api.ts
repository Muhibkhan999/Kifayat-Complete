/**
 * Thin fetch wrapper for all /api/* calls.
 * Uses credentials: "include" so JWT cookies are sent automatically.
 * Throws on non-2xx with { message } from JSON body.
 */

const BASE = "/api";

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return undefined as T;
  }

  if (!res.ok) {
    const msg = (json as { message?: string })?.message || `HTTP ${res.status}`;
    const err = Object.assign(new Error(msg), json as object);
    throw err;
  }

  return json as T;
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>("GET", path, undefined, signal),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  put: <T>(path: string, body?: unknown) => request<T>("PUT", path, body),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body),
  delete: <T>(path: string) => request<T>("DELETE", path),
};

// ── Typed API helpers ────────────────────────────────────────────────────────
export interface ApiUser {
  _id: string;
  name: string;
  email: string;
  gender: string;
  role: "user" | "admin";
  authProvider: string;
  isVerified: boolean;
  orderConEmail?: string | null;
  orderConEmailVerified?: boolean;
  createdAt: string;
}

export interface ApiProduct {
  _id: string;
  name: string;
  slug: string;
  description: string;
  retailPrice: number;
  stock: number;
  category: string;
  imageUrl: string;
  salesCount: number;
  sku?: string;
  createdAt?: string;
}

export interface ApiOrder {
  _id: string;
  items: Array<{ product: string; name: string; price: number; quantity: number; imageUrl: string }>;
  totalAmount: number;
  status: string;
  createdAt: string;
}

export interface ApiReview {
  _id: string;
  user: { _id: string; name: string };
  rating: number;
  comment: string;
  createdAt: string;
}
