/**
 * Admin password hashing — Node scrypt (no extra dependency).
 * Format stored in DB: scrypt$<saltHex>$<hashHex>
 */

import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

const SALT_BYTES = 16;
const KEY_LEN = 64;
const PREFIX = "scrypt";

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const derived = (await scryptAsync(password, salt, KEY_LEN)) as Buffer;
  return `${PREFIX}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== PREFIX) return false;
  const saltHex = parts[1]!;
  const hashHex = parts[2]!;
  try {
    const salt = Buffer.from(saltHex, "hex");
    const expected = Buffer.from(hashHex, "hex");
    const derived = (await scryptAsync(password, salt, expected.length)) as Buffer;
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/** Minimum password length for admin accounts. */
export const MIN_PASSWORD_LENGTH = 8;

/**
 * Constant-time UTF-8 string compare that never throws on length mismatch
 * (unlike raw `timingSafeEqual`, which RangeErrors when lengths differ).
 */
export function safeEqualUtf8(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) {
    // Touch both buffers so length mismatch isn't a pure early-return shortcut.
    timingSafeEqual(left, left);
    timingSafeEqual(right, right);
    return false;
  }
  return timingSafeEqual(left, right);
}
