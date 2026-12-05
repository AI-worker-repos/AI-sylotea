/**
 * Channel commission gate (Run 2).
 * Order-line commission snapshots / accrual are Run 3 — this only answers
 * whether a store may publish or sell on a channel.
 */
import type { CommissionChannel, StoreType } from "@/shared/db/schema";
import { getAcceptedCommission } from "@/modules/admin/commissions/repository";

/** House store stays sellable after rebuild even before commission seed rows. */
export const HOUSE_STORE_ID = 1;

export function channelsForStoreType(storeType: StoreType): CommissionChannel[] {
  if (storeType === "online") return ["online"];
  if (storeType === "offline") return ["offline"];
  return ["online", "offline"];
}

export function storeTypeAllowsChannel(
  storeType: StoreType,
  channel: CommissionChannel,
): boolean {
  return channelsForStoreType(storeType).includes(channel);
}

export async function hasAcceptedCommission(
  storeId: number,
  channel: CommissionChannel,
): Promise<boolean> {
  if (storeId === HOUSE_STORE_ID) return true;
  const row = await getAcceptedCommission(storeId, channel);
  return row != null;
}
