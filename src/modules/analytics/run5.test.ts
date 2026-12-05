import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  foldShipmentTotals,
  unsettledDebtBdt,
  effectiveRateBps,
  emptyChannelTotals,
} from "@/modules/analytics/metrics";
import { humanAge } from "@/modules/analytics/date-range";
import { can, ROLE_PERMISSIONS } from "@/modules/admin/permissions";

describe("run 5 metrics math", () => {
  it("nets platform share after refund reversals", () => {
    const totals = foldShipmentTotals([
      {
        commissionBase: 1000,
        platformShare: 100,
        managerNet: 900,
        platformShareReversed: 40,
        managerNetReversed: 360,
      },
      {
        commissionBase: 500,
        platformShare: 50,
        managerNet: 450,
      },
    ]);
    expect(totals.grossSales).toBe(1500);
    expect(totals.platformShareGross).toBe(150);
    expect(totals.platformShareReversed).toBe(40);
    expect(totals.platformShareNet).toBe(110);
    expect(totals.managerNetNet).toBe(990);
    expect(totals.shipmentCount).toBe(2);
    expect(totals.effectiveRateBps).toBe(1000);
  });

  it("clamps unsettled debt at zero", () => {
    expect(
      unsettledDebtBdt([
        {
          commissionBase: 100,
          platformShare: 10,
          managerNet: 90,
          platformShareReversed: 50,
        },
      ]),
    ).toBe(0);
    expect(
      unsettledDebtBdt([
        { commissionBase: 100, platformShare: 10, managerNet: 90 },
      ]),
    ).toBe(10);
  });

  it("handles empty / zero gross for effective rate", () => {
    expect(effectiveRateBps(0, 0)).toBe(0);
    expect(emptyChannelTotals().shipmentCount).toBe(0);
  });
});

describe("run 5 permissions", () => {
  it("grants analytics and settle keys correctly", () => {
    expect(can("admin", "analytics.read_all")).toBe(true);
    expect(can("admin", "commissions.settle")).toBe(true);
    expect(can("admin", "audit.read")).toBe(true);
    expect(can("manager", "analytics.read_own")).toBe(true);
    expect(can("manager", "analytics.read_all")).toBe(false);
    expect(can("manager", "commissions.settle")).toBe(false);
    expect(can("staff", "analytics.read_own")).toBe(false);
    expect(can("staff", "audit.read")).toBe(false);
  });

  it("keeps SQL role_permissions aligned", () => {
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

describe("run 5 settlement schema", () => {
  it("defines settlement columns and index in 001", () => {
    const schema = readFileSync(
      "src/shared/db/migrations/001_schema.sql",
      "utf8",
    );
    expect(schema).toContain("`commission_settled_at`");
    expect(schema).toContain("`commission_settled_by`");
    expect(schema).toContain("`settlement_note`");
    expect(schema).toContain("idx_shipments_settlement");
    expect(schema).toContain("fk_shipments_settled_by");
  });

  it("does not add ALTER migration files", () => {
    const files = readdirSync("src/shared/db/migrations");
    expect(files.some((f) => /^004_/.test(f))).toBe(false);
    expect(files.some((f) => /alter/i.test(f))).toBe(false);
  });
});

describe("run 5 settle / review-queue contracts", () => {
  it("settle requires delivered and forbids unsettle path", () => {
    const src = readFileSync(
      "src/modules/admin/commissions/settle.ts",
      "utf8",
    );
    expect(src).toContain('status !== "delivered"');
    expect(src).toContain("commission_settled_at");
    expect(src).toContain("commission.settle");
    expect(src).toContain('can(actor.role, "commissions.settle")');
    expect(src).not.toContain("unsettle");
  });

  it("review-queue counts pending_publish and edit_pending", () => {
    const src = readFileSync("src/modules/catalog/review-queue.ts", "utf8");
    expect(src).toContain("pending_publish");
    expect(src).toContain("edit_pending");
    expect(src).toContain("hiddenByEdit");
    expect(src).toContain("oldestAge");
  });

  it("analytics repository filters delivered only", () => {
    const src = readFileSync(
      "src/modules/analytics/repository.ts",
      "utf8",
    );
    expect(src).toContain('eq(order_shipments.status, "delivered")');
    expect(src).toContain("platform_share_reversed");
    expect(src).toContain("refunded");
  });
});

describe("run 5 date helpers", () => {
  it("formats human ages", () => {
    expect(humanAge(30)).toBe("30s");
    expect(humanAge(120)).toBe("2m");
    expect(humanAge(7200)).toBe("2h");
    expect(humanAge(90000)).toBe("1d");
  });
});
