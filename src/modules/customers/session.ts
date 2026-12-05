/**
 * Customer session helpers — HMAC-signed cookie (Edge-safe Web Crypto).
 * Cookie: customer_session = v1|<expiry>|<customerId>|<HMAC>
 */

export const CUSTOMER_COOKIE_NAME = "customer_session";
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export interface CustomerSessionPayload {
  customerId: number;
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

function buildPayloadString(expiry: number, customerId: number): string {
  return `v1|${expiry}|${customerId}`;
}

export async function createCustomerSessionValue(
  secret: string,
  customerId: number,
): Promise<string> {
  const expiry = Date.now() + SESSION_DURATION_MS;
  const payload = buildPayloadString(expiry, customerId);
  const key = await importKey(secret);
  const sigBuf = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload),
  );
  return `${payload}|${uint8ArrayToHex(sigBuf)}`;
}

export async function parseCustomerSessionValue(
  value: string,
  secret: string,
): Promise<CustomerSessionPayload | null> {
  const parts = value.split("|");
  if (parts.length !== 4 || parts[0] !== "v1") return null;
  const expiry = Number(parts[1]);
  const customerId = Number(parts[2]);
  const sig = parts[3]!;
  if (!Number.isFinite(expiry) || Date.now() > expiry) return null;
  if (!Number.isFinite(customerId) || customerId <= 0) return null;
  try {
    const key = await importKey(secret);
    const payload = buildPayloadString(expiry, customerId);
    const ok = await globalThis.crypto.subtle.verify(
      "HMAC",
      key,
      hexToArrayBuffer(sig),
      new TextEncoder().encode(payload),
    );
    if (!ok) return null;
    return { customerId, expiry };
  } catch {
    return null;
  }
}

export function customerCookieOptions(maxAgeSeconds = 30 * 24 * 60 * 60) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    maxAge: maxAgeSeconds,
    path: "/",
  };
}

export { SESSION_DURATION_MS as CUSTOMER_SESSION_DURATION_MS };
