/**
 * Commission snapshot helpers (Run 3).
 * Delivery is excluded from the base. Accrual is when shipment status = delivered.
 */

export type CommissionSnapshot = {
  rateBps: number;
  commissionBase: number;
  platformShare: number;
  managerNet: number;
};

export function computeCommissionSnapshot(
  merchandiseSubtotal: number,
  rateBps: number,
): CommissionSnapshot {
  const base = Math.max(0, Math.floor(merchandiseSubtotal));
  const bps = Math.max(0, Math.min(10000, Math.floor(rateBps)));
  const platformShare = Math.floor((base * bps) / 10000);
  return {
    rateBps: bps,
    commissionBase: base,
    platformShare,
    managerNet: base - platformShare,
  };
}
