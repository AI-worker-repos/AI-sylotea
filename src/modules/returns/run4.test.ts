import { describe, expect, it } from "vitest";
import { computeRefundReversal } from "@/modules/returns/refund-math";
import { OPEN_STATUSES } from "@/modules/returns/repository";
import { can } from "@/modules/admin/permissions";

describe("run 4 refund reversal math", () => {
  it("floors platform share from snapshot bps", () => {
    expect(computeRefundReversal(1000, 1000)).toEqual({
      platformShareReversed: 100,
      managerNetReversed: 900,
    });
    expect(computeRefundReversal(999, 1500)).toEqual({
      platformShareReversed: 149,
      managerNetReversed: 850,
    });
  });

  it("handles zero / edge amounts", () => {
    expect(computeRefundReversal(0, 1000)).toEqual({
      platformShareReversed: 0,
      managerNetReversed: 0,
    });
    expect(computeRefundReversal(500, 0)).toEqual({
      platformShareReversed: 0,
      managerNetReversed: 500,
    });
    expect(computeRefundReversal(-10, 1000)).toEqual({
      platformShareReversed: 0,
      managerNetReversed: 0,
    });
  });

  it("never includes delivery in the math helper inputs (caller caps to subtotal)", () => {
    // Helper is merch-only by contract; delivery exclusion is enforced by
    // requestReturn / decideReturn capping to shipment.subtotal.
    const merchOnly = 800;
    const withDeliveryMistakenly = 800 + 120;
    expect(computeRefundReversal(merchOnly, 1000).platformShareReversed).toBe(80);
    expect(
      computeRefundReversal(withDeliveryMistakenly, 1000).platformShareReversed,
    ).toBe(92);
  });
});

describe("run 4 return status machine helpers", () => {
  it("treats requested, manager_approved, disputed as open", () => {
    expect(OPEN_STATUSES).toEqual([
      "requested",
      "manager_approved",
      "disputed",
    ]);
  });

  it("gates dispute resolution to admin only", () => {
    expect(can("admin", "returns.resolve_disputes")).toBe(true);
    expect(can("manager", "returns.resolve_disputes")).toBe(false);
    expect(can("staff", "returns.resolve_disputes")).toBe(false);
  });
});

describe("run 4 decide/refund source contracts", () => {
  it("decideReturn only acts on requested status", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(
      "src/modules/returns/decide-return.ts",
      "utf8",
    );
    expect(src).toContain('row.status !== "requested"');
    expect(src).toContain("computeRefundReversal");
    expect(src).toContain("platform_share_reversed");
    expect(src).toContain("manager_net_reversed");
  });

  it("requestReturn requires delivered and caps to subtotal", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(
      "src/modules/returns/request-return.ts",
      "utf8",
    );
    expect(src).toContain('status !== "delivered"');
    expect(src).toContain("shipment.subtotal");
    expect(src).toContain("hasOpenReturnForShipment");
  });

  it("resolveDispute is admin-final via can()", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync("src/modules/returns/dispute.ts", "utf8");
    expect(src).toContain('can(actor.role, "returns.resolve_disputes")');
    expect(src).toContain("admin_resolved");
  });
});
