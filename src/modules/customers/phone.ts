/**
 * Bangladesh mobile normalisation — guest identity key (Run 4 / locked §13.9).
 */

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
