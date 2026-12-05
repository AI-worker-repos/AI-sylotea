/** Normalize change-request payload from API (string JSON or already-parsed object). */

export function parseChangePayload(raw: unknown): Record<string, unknown> {
  if (raw == null) return {};

  if (typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }

  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return {};
    try {
      const parsed: unknown = JSON.parse(trimmed);
      // Double-encoded JSON string
      if (typeof parsed === "string") {
        const again: unknown = JSON.parse(parsed);
        if (again && typeof again === "object" && !Array.isArray(again)) {
          return again as Record<string, unknown>;
        }
        return {};
      }
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
      return {};
    } catch {
      return {};
    }
  }

  return {};
}
