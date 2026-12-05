import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * Prove lazy getters read current process.env after the module is imported
 * (simulates cPanel injecting env after the offline deploy-zip build).
 */
describe("env.server lazy getters", () => {
  const keys = [
    "ADMIN_PASSWORD",
    "ADMIN_SESSION_SECRET",
    "CUSTOMER_SESSION_SECRET",
    "DB_HOST",
    "IMG_API_KEY",
  ] as const;

  afterEach(() => {
    for (const key of keys) {
      delete process.env[key];
    }
    vi.resetModules();
  });

  it("reads ADMIN_* after module import when env is set later", async () => {
    delete process.env.ADMIN_PASSWORD;
    delete process.env.ADMIN_SESSION_SECRET;

    const env = await import("@/shared/config/env.server");

    expect(env.adminPassword()).toBeUndefined();
    expect(env.adminSessionSecret()).toBeUndefined();

    process.env.ADMIN_PASSWORD = " bootstrap-secret ";
    process.env.ADMIN_SESSION_SECRET = " session-hmac-secret ";

    // Trimmed, request-time reads — not frozen at import
    expect(env.adminPassword()).toBe("bootstrap-secret");
    expect(env.adminSessionSecret()).toBe("session-hmac-secret");
  });

  it("falls customerSessionSecret back to ADMIN_SESSION_SECRET lazily", async () => {
    delete process.env.CUSTOMER_SESSION_SECRET;
    delete process.env.ADMIN_SESSION_SECRET;

    const env = await import("@/shared/config/env.server");
    expect(env.customerSessionSecret()).toBeUndefined();

    process.env.ADMIN_SESSION_SECRET = "admin-hmac";
    expect(env.customerSessionSecret()).toBe("admin-hmac");

    process.env.CUSTOMER_SESSION_SECRET = "customer-hmac";
    expect(env.customerSessionSecret()).toBe("customer-hmac");
  });

  it("treats whitespace-only values as unset", async () => {
    const env = await import("@/shared/config/env.server");
    process.env.ADMIN_PASSWORD = "   ";
    expect(env.adminPassword()).toBeUndefined();
  });
});

describe("safeEqualUtf8 bootstrap compare", () => {
  it("returns false on length mismatch without throwing", async () => {
    const { safeEqualUtf8 } = await import("@/modules/admin/password");
    expect(safeEqualUtf8("short", "much-longer-password")).toBe(false);
    expect(safeEqualUtf8("same-length-ok!", "same-length-ok!")).toBe(true);
    expect(safeEqualUtf8("same-length-ok!", "same-length-bad")).toBe(false);
  });
});
