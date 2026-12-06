/**
 * Bangladesh mobile normalisation — guest identity key (Run 4 / locked §13.9).
 *
 * Valid equivalent forms (same entity):
 *   +8801903219313 | 8801903219313 | 01903219313 | 1903219313
 *
 * Matching prefers last-10 digits, but only after both sides pass BD
 * country-code structure (+88 / +880 / leading 0 / bare 1[3-9]…).
 */

import { sql, type SQL, type AnyColumn } from "drizzle-orm";

export const BD_PHONE_RE = /^(?:\+?880|0)?1[3-9]\d{8}$/;

/** Strip separators and normalise to 01XXXXXXXXX. Returns null if invalid. */
export function normalisePhone(raw: string): string | null {
  const stripped = raw.replace(/[\s\-()]/g, "");
  if (!BD_PHONE_RE.test(stripped)) return null;
  if (stripped.startsWith("+880")) return "0" + stripped.slice(4);
  if (stripped.startsWith("880")) return "0" + stripped.slice(3);
  if (stripped.length === 10 && stripped.startsWith("1")) return "0" + stripped;
  return stripped;
}

export function isValidBdPhone(raw: string): boolean {
  return normalisePhone(raw) !== null;
}

/**
 * Last 10 digits of a valid BD mobile (always 1[3-9]XXXXXXXX).
 * Returns null when the number fails country-code structure checks.
 */
export function bdPhoneLast10(raw: string): string | null {
  const normalised = normalisePhone(raw);
  if (!normalised) return null;
  return normalised.slice(-10);
}

/** True when both values are valid BD mobiles and share the same last 10 digits. */
export function phonesMatch(a: string, b: string): boolean {
  const left = bdPhoneLast10(a);
  const right = bdPhoneLast10(b);
  return left !== null && right !== null && left === right;
}

/**
 * SQL predicate: phone column matches a valid BD number by last-10 digits
 * after stripping non-digits (covers +880 / 880 / 0 / bare forms in legacy rows).
 */
export function sqlPhoneMatchesLast10(
  column: AnyColumn | SQL,
  last10: string,
): SQL {
  return sql`RIGHT(REGEXP_REPLACE(${column}, '[^0-9]', ''), 10) = ${last10}`;
}
