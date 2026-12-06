import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  normalisePhone,
  isValidBdPhone,
  bdPhoneLast10,
  phonesMatch,
} from "@/modules/customers/phone";
import { can, ROLE_PERMISSIONS } from "@/modules/admin/permissions";
import { PUBLIC_PRODUCT_COLUMNS } from "@/modules/catalog/repository";

describe("run 4 phone identity", () => {
  it("normalises BD mobiles to 01XXXXXXXXX", () => {
    expect(normalisePhone("01712345678")).toBe("01712345678");
    expect(normalisePhone("1712345678")).toBe("01712345678");
    expect(normalisePhone("+8801712345678")).toBe("01712345678");
    expect(normalisePhone("8801712345678")).toBe("01712345678");
    expect(normalisePhone("017-1234-5678")).toBe("01712345678");
    expect(normalisePhone("017 1234 5678")).toBe("01712345678");
  });

  it("treats the four common BD forms as the same entity (last 10)", () => {
    const forms = [
      "+8801903219313",
      "8801903219313",
      "01903219313",
      "1903219313",
    ];
    for (const a of forms) {
      expect(normalisePhone(a)).toBe("01903219313");
      expect(bdPhoneLast10(a)).toBe("1903219313");
      for (const b of forms) {
        expect(phonesMatch(a, b)).toBe(true);
      }
    }
  });

  it("rejects invalid / vague prefixes even when last-10 digits collide", () => {
    expect(normalisePhone("123")).toBeNull();
    expect(normalisePhone("02112345678")).toBeNull();
    expect(normalisePhone("")).toBeNull();
    expect(isValidBdPhone("0171234567")).toBe(false);
    // Same last 10 as a valid mobile, but invalid/vague prefix → not equal
    expect(phonesMatch("01903219313", "9991903219313")).toBe(false);
    expect(phonesMatch("01903219313", "0021903219313")).toBe(false);
    expect(phonesMatch("01903219313", "1234567890")).toBe(false);
    expect(bdPhoneLast10("9991903219313")).toBeNull();
  });
});

describe("run 4 permissions", () => {
  it("seeds returns and customers keys by role", () => {
    expect(can("manager", "returns.manage_own")).toBe(true);
    expect(can("admin", "returns.resolve_disputes")).toBe(true);
    expect(can("admin", "customers.read_all")).toBe(true);
    expect(can("staff", "returns.manage_own")).toBe(false);
    expect(can("manager", "returns.resolve_disputes")).toBe(false);
    expect(can("manager", "customers.read_all")).toBe(false);
  });

  it("keeps SQL role_permissions aligned with ROLE_PERMISSIONS", () => {
    const seed = readFileSync(
      "src/shared/db/migrations/002_catalog_seed.sql",
      "utf8",
    );
    for (const [role, permissions] of Object.entries(ROLE_PERMISSIONS)) {
      for (const permission of permissions) {
        expect(seed).toContain(`('${role}', '${permission}')`);
      }
    }
  });
});

describe("run 4 schema / migrations", () => {
  it("defines customers + return_requests and orders.customer_id in 001", () => {
    const schema = readFileSync(
      "src/shared/db/migrations/001_schema.sql",
      "utf8",
    );
    expect(schema).toContain("CREATE TABLE `customers`");
    expect(schema).toContain("CREATE TABLE `return_requests`");
    expect(schema).toMatch(/`customer_id`\s+int/);
    expect(schema).toContain("platform_share_reversed");
    expect(schema).toContain("manager_net_reversed");
    expect(schema).toContain("phone_verified_at");
  });

  it("does not add incremental ALTER migration files", () => {
    const files = readdirSync("src/shared/db/migrations");
    expect(files.filter((f) => /^00[4-9]_/.test(f))).toEqual([]);
    expect(files).toContain("001_schema.sql");
    expect(files).toContain("002_catalog_seed.sql");
    expect(files).toContain("003_demo_orders.sql");
  });

  it("seeds demo guests with customer_id in 003", () => {
    const demo = readFileSync(
      "src/shared/db/migrations/003_demo_orders.sql",
      "utf8",
    );
    expect(demo).toContain("INSERT IGNORE INTO `customers`");
    expect(demo).toContain("customer_id");
  });
});

describe("run 4 ownership leakage guard", () => {
  it("keeps PUBLIC_PRODUCT_COLUMNS free of owner_store_id", () => {
    expect(Object.keys(PUBLIC_PRODUCT_COLUMNS)).not.toContain("owner_store_id");
  });

  it("customer return GET mapper source omits store_id", () => {
    const src = readFileSync(
      "src/app/api/customer/returns/route.ts",
      "utf8",
    );
    expect(src).not.toMatch(/storeId|store_id|storeName/);
  });

  it("customer order detail mapper omits store fields", () => {
    const src = readFileSync(
      "src/modules/orders/repository.ts",
      "utf8",
    );
    const start = src.indexOf("export async function getOrderForCustomer");
    const end = src.indexOf("export async function listOrders(", start);
    const fn = src.slice(start, end);
    expect(fn).toContain("shipmentIndex");
    expect(fn).not.toMatch(/store_id|storeId|store_name/);
  });
});

describe("run 4 checkout attach / lock contracts", () => {
  it("placeOrder attaches customer and rejects signed-in phone mismatch", () => {
    const src = readFileSync("src/modules/orders/place-order.ts", "utf8");
    expect(src).toContain("findOrCreateByPhone");
    expect(src).toContain("getSessionCustomerRow");
    expect(src).toContain("customerId");
    expect(src).toContain("Signed-in phone does not match");
    expect(src).toContain("Signed-in email does not match");
  });

  it("customer session uses a dedicated cookie name", () => {
    const src = readFileSync("src/modules/customers/session.ts", "utf8");
    expect(src).toContain('CUSTOMER_COOKIE_NAME = "customer_session"');
    expect(src).not.toContain("admin_session");
  });
});
