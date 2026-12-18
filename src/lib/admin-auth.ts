import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { sql } from "@/lib/db";

export const ADMIN_COOKIE = "wishlist_admin";
const SESSION_MS = 12 * 60 * 60 * 1000;
const UNSET_DIGEST = createHash("sha256").update("wishlist-admin-unset").digest();

export function passwordMatches(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD?.trim() ?? "";
  const left = createHash("sha256").update(input).digest();
  const right = expected.length > 0 ? createHash("sha256").update(expected).digest() : UNSET_DIGEST;
  const equal = left.length === right.length && timingSafeEqual(left, right);
  return expected.length > 0 && equal;
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    const key = part.slice(0, separator).trim();
    if (key === name) return part.slice(separator + 1).trim();
  }
  return null;
}

export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

async function sessionKey(): Promise<Buffer> {
  const existing = await sql<{ session_key: string }>(
    "select session_key from admin_settings where id = $1",
    ["session"],
  );
  const stored = existing[0]?.session_key;
  if (stored) return Buffer.from(stored, "base64url");

  const created = randomBytes(32).toString("base64url");
  await sql(
    `insert into admin_settings (id, session_key)
     values ($1, $2)
     on conflict (id) do nothing`,
    ["session", created],
  );
  const again = await sql<{ session_key: string }>(
    "select session_key from admin_settings where id = $1",
    ["session"],
  );
  const key = again[0]?.session_key;
  if (!key) throw new Error("admin session key missing");
  return Buffer.from(key, "base64url");
}

export async function endSession(): Promise<void> {
  await sql("delete from admin_settings where id = $1", ["session"]);
}

export async function createSessionToken(): Promise<string> {
  const key = await sessionKey();
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_MS })).toString("base64url");
  const signature = createHmac("sha256", key).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export async function hasValidSession(request: Request): Promise<boolean> {
  const token = readCookie(request, ADMIN_COOKIE);
  if (!token) return false;
  const separator = token.indexOf(".");
  if (separator <= 0) return false;
  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  const key = await sessionKey();
  const expected = createHmac("sha256", key).update(payload).digest("base64url");
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length) return false;
  if (!timingSafeEqual(actualBuffer, expectedBuffer)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: unknown };
    return typeof parsed.exp === "number" && parsed.exp > Date.now();
  } catch {
    return false;
  }
}
