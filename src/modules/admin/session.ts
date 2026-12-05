/**
 * Admin session helpers — HMAC-signed cookie.
 *
 * Uses the Web Crypto API (globalThis.crypto.subtle) which is available
 * in both the Edge Runtime (proxy/middleware) and Node.js runtime.
 * No `node:crypto` import — this file is safe to use from proxy.ts.
 *
 * Cookie value formats:
 *   v1 (legacy, rejected):  <expiry-unix-ms>|<HMAC-SHA256-hex>
 *   :  |<expiry-unix-ms>|<userId>|<role>|<HMAC-SHA256-hex>
 *        HMAC covers "v2|<expiry>|<userId>|<role>"
 *
 * Bootstrap (pre–super-admin): |<expiry>|0|bootstrap|<HMAC>
 */

import type { AdminRole } from "@/shared/db/schema";

export const COOKIE_NAME = "admin_session";
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000; // 8 hours
export const BOOTSTRAP_USER_ID = 0;
export const BOOTSTRAP_ROLE = "bootstrap" as const;

export type SessionRole = AdminRole | typeof BOOTSTRAP_ROLE;

export interface AdminSessionPayload {
  userId: number;
  role: SessionRole;
  expiry: number;
}

function hexToArrayBuffer(hex: string): ArrayBuffer {
  const result = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    result[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return result.buffer as ArrayBuffer;
}

function uint8ArrayToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function importKey(secret: string): Promise<CryptoKey> {
  return globalThis.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function buildPayloadString(
  expiry: number,
  userId: number,
  role: SessionRole,
): string {
  return `v2|${expiry}|${userId}|${role}`;
}

/** Create a signed session cookie value. */
export async function createSessionValue(
  secret: string,
  userId: number,
  role: SessionRole,
): Promise<string> {
  const expiry = Date.now() + SESSION_DURATION_MS;
  const payload = buildPayloadString(expiry, userId, role);
  const key = await importKey(secret);
  const sigBuf = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload),
  );
  const sig = uint8ArrayToHex(sigBuf);
  return `${payload}|${sig}`;
}

/** Create a temporary bootstrap session (env-password owner, before first Super Admin). */
export async function createBootstrapSessionValue(secret: string): Promise<string> {
  return createSessionValue(secret, BOOTSTRAP_USER_ID, BOOTSTRAP_ROLE);
}

/**
 * Verify a session cookie and return the payload, or null if invalid/expired/legacy.
 * Edge-safe — does not touch the database.
 */
export async function parseSessionValue(
  value: string,
  secret: string,
): Promise<AdminSessionPayload | null> {
  const parts = value.split("|");
  // : | expiry | userId | role | sig  → 5 parts
  if (parts.length !== 5 || parts[0] !== "v2") return null;

  const expiryStr = parts[1]!;
  const userIdStr = parts[2]!;
  const role = parts[3] as SessionRole;
  const sig = parts[4]!;

  const expiry = Number(expiryStr);
  const userId = Number(userIdStr);
  if (!Number.isFinite(expiry) || Date.now() > expiry) return null;
  if (!Number.isFinite(userId) || userId < 0) return null;
  if (role !== "admin" && role !== "manager" && role !== "staff" && role !== "bootstrap") {
    return null;
  }
  if (role === "bootstrap" && userId !== BOOTSTRAP_USER_ID) return null;
  if (role !== "bootstrap" && userId === BOOTSTRAP_USER_ID) return null;

  try {
    const key = await importKey(secret);
    const payload = buildPayloadString(expiry, userId, role);
    const sigBytes = hexToArrayBuffer(sig);
    const ok = await globalThis.crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes,
      new TextEncoder().encode(payload),
    );
    if (!ok) return null;
    return { userId, role, expiry };
  } catch {
    return null;
  }
}

/** Verify a session cookie value. Returns true if valid and not expired. */
export async function verifySessionValue(
  value: string,
  secret: string,
): Promise<boolean> {
  return (await parseSessionValue(value, secret)) !== null;
}

export { SESSION_DURATION_MS };
