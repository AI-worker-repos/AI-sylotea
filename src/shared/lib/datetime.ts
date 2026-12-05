/**
 * Store timestamps are Bangladesh business time (Asia/Dhaka, GMT+6).
 * MySQL DATETIME is timezone-naive; the pool uses timezone "+06:00" so
 * JS Date values are real instants. Display helpers below format them.
 */

export const BD_TIME_ZONE = "Asia/Dhaka";
export const BD_TIME_LABEL = "BD time";

function asDate(value: unknown): Date {
  if (value instanceof Date) return value;
  if (typeof value === "string" || typeof value === "number") {
    return new Date(value);
  }
  return new Date(NaN);
}

function safeDateLabel(value: unknown): string {
  if (typeof value === "string" && value.trim()) return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "—";
}

/** Absolute ISO for <time dateTime>, or empty if invalid. */
export function toDateTimeAttr(value: Date | string | number | unknown): string {
  const d = asDate(value);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

/**
 * Format in Asia/Dhaka and append "BD time" so GMT+6 is explicit.
 * Use on the server (RSC) and anywhere the viewer timezone is unknown.
 */
export function formatDateTimeBd(
  value: Date | string | number | unknown,
  opts: { dateStyle?: "full" | "long" | "medium" | "short"; timeStyle?: "full" | "long" | "medium" | "short" | null } = {},
): string {
  const d = asDate(value);
  if (Number.isNaN(d.getTime())) return safeDateLabel(value);

  const dateStyle = opts.dateStyle ?? "medium";
  const timeStyle = opts.timeStyle === null ? undefined : (opts.timeStyle ?? "short");

  try {
    const formatted = new Intl.DateTimeFormat("en-BD", {
      dateStyle,
      ...(timeStyle ? { timeStyle } : {}),
      timeZone: BD_TIME_ZONE,
    }).format(d);
    return `${formatted} (${BD_TIME_LABEL})`;
  } catch {
    return safeDateLabel(value);
  }
}

/** Date-only in Asia/Dhaka with BD label (invoices, etc.). */
export function formatDateBd(value: Date | string | number | unknown): string {
  return formatDateTimeBd(value, { dateStyle: "medium", timeStyle: null });
}

/**
 * Format in the runtime's local timezone (browser on client).
 * Includes a short zone name (e.g. GMT+6, BST).
 */
export function formatDateTimeLocal(
  value: Date | string | number | unknown,
  opts: { dateStyle?: "full" | "long" | "medium" | "short"; timeStyle?: "full" | "long" | "medium" | "short" } = {},
): string {
  const d = asDate(value);
  if (Number.isNaN(d.getTime())) return safeDateLabel(value);

  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: opts.dateStyle ?? "medium",
      timeStyle: opts.timeStyle ?? "short",
      timeZoneName: "short",
    }).format(d);
  } catch {
    return safeDateLabel(value);
  }
}
