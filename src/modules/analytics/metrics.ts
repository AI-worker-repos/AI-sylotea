/**
 * Pure analytics math (Run 5) — snapshots minus refund reversals.
 */

export type ChannelTotals = {
  grossSales: number;
  platformShareGross: number;
  managerNetGross: number;
  platformShareReversed: number;
  managerNetReversed: number;
  platformShareNet: number;
  managerNetNet: number;
  shipmentCount: number;
  effectiveRateBps: number;
};

export type AggregateInput = {
  commissionBase: number;
  platformShare: number;
  managerNet: number;
  platformShareReversed?: number;
  managerNetReversed?: number;
};

export function emptyChannelTotals(): ChannelTotals {
  return {
    grossSales: 0,
    platformShareGross: 0,
    managerNetGross: 0,
    platformShareReversed: 0,
    managerNetReversed: 0,
    platformShareNet: 0,
    managerNetNet: 0,
    shipmentCount: 0,
    effectiveRateBps: 0,
  };
}

export function effectiveRateBps(
  platformShareGross: number,
  grossSales: number,
): number {
  if (grossSales <= 0) return 0;
  return Math.floor((platformShareGross * 10000) / grossSales);
}

export function foldShipmentTotals(rows: AggregateInput[]): ChannelTotals {
  const t = emptyChannelTotals();
  for (const row of rows) {
    t.grossSales += Math.max(0, Math.floor(row.commissionBase));
    t.platformShareGross += Math.max(0, Math.floor(row.platformShare));
    t.managerNetGross += Math.max(0, Math.floor(row.managerNet));
    t.platformShareReversed += Math.max(
      0,
      Math.floor(row.platformShareReversed ?? 0),
    );
    t.managerNetReversed += Math.max(
      0,
      Math.floor(row.managerNetReversed ?? 0),
    );
    t.shipmentCount += 1;
  }
  t.platformShareNet = Math.max(
    0,
    t.platformShareGross - t.platformShareReversed,
  );
  t.managerNetNet = Math.max(0, t.managerNetGross - t.managerNetReversed);
  t.effectiveRateBps = effectiveRateBps(t.platformShareGross, t.grossSales);
  return t;
}

/** Unsettled platform debt after refund reversals on those shipments. */
export function unsettledDebtBdt(rows: AggregateInput[]): number {
  let share = 0;
  let reversed = 0;
  for (const row of rows) {
    share += Math.max(0, Math.floor(row.platformShare));
    reversed += Math.max(0, Math.floor(row.platformShareReversed ?? 0));
  }
  return Math.max(0, share - reversed);
}
