/**
 * Asia/Dhaka calendar helpers for analytics windows (Run 5).
 * Mirrors orders dashboard conventions so “today/week/month” stay aligned.
 */

const BD_TZ = "Asia/Dhaka";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function zonedYmd(
  date: Date,
  timeZone: string,
): { year: number; month: number; day: number; weekday: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    weekday: get("weekday"),
  };
}

export function startOfBdDaySql(date = new Date()): string {
  const { year, month, day } = zonedYmd(date, BD_TZ);
  return `${year}-${pad2(month)}-${pad2(day)} 00:00:00`;
}

export function startOfBdWeekSql(date = new Date()): string {
  const { year, month, day, weekday } = zonedYmd(date, BD_TZ);
  const weekdayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
    weekday,
  );
  const noon = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  noon.setUTCDate(noon.getUTCDate() - Math.max(0, weekdayIndex));
  return `${noon.getUTCFullYear()}-${pad2(noon.getUTCMonth() + 1)}-${pad2(noon.getUTCDate())} 00:00:00`;
}

export function startOfBdMonthSql(date = new Date()): string {
  const { year, month } = zonedYmd(date, BD_TZ);
  return `${year}-${pad2(month)}-01 00:00:00`;
}

export function humanAge(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
}

export { BD_TZ };
