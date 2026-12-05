/**
 * HMAC-signed tokens for customer invoice downloads.
 * Token encodes: orderRef, expiry (unix seconds), HMAC-SHA256 signature.
 * Signed with ADMIN_SESSION_SECRET.
 * Default TTL: 24 hours.
 */

import crypto from "node:crypto";

const DEFAULT_TTL_SECONDS = 24 * 60 * 60; // 24 hours

export function buildInvoiceToken(orderRef: string, secret: string): string {
  const exp = Math.floor(Date.now() / 1000) + DEFAULT_TTL_SECONDS;
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${orderRef}|${exp}`)
    .digest("hex");
  const raw = JSON.stringify({ ref: orderRef, exp, sig });
  return Buffer.from(raw).toString("base64url");
}

export function verifyInvoiceToken(
  token: string,
  secret: string,
): { ref: string } | null {
  try {
    const raw = Buffer.from(token, "base64url").toString("utf8");
    const { ref, exp, sig } = JSON.parse(raw) as {
      ref: string;
      exp: number;
      sig: string;
    };
    if (!ref || typeof exp !== "number" || !sig) return null;
    if (Date.now() / 1000 > exp) return null;
    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${ref}|${exp}`)
      .digest("hex");
    // Use timingSafeEqual to prevent timing attacks
    const sigBuf      = Buffer.from(sig,      "hex");
    const expectedBuf = Buffer.from(expected, "hex");
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
    return { ref };
  } catch {
    return null;
  }
}
