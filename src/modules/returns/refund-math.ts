/**
 * Commission reversal math for approved refunds (Run 4).
 * Uses the shipment's snapshotted bps; delivery is never refunded.
 */

export function computeRefundReversal(
  approvedAmountBdt: number,
  rateBpsSnapshot: number,
): { platformShareReversed: number; managerNetReversed: number } {
  const amount = Math.max(0, Math.floor(approvedAmountBdt));
  const bps = Math.max(0, Math.min(10000, Math.floor(rateBpsSnapshot)));
  const platformShareReversed = Math.floor((amount * bps) / 10000);
  return {
    platformShareReversed,
    managerNetReversed: amount - platformShareReversed,
  };
}
